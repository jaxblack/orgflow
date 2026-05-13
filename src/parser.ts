// Pure parsers — no DOM, no IO. Used by main.ts and (later) unit tests.

export interface OrgNode { id: string; label: string; role?: string; parent?: string; }
export interface Org { nodes: OrgNode[]; }
export interface WorkflowStep { id: string; label: string; deps: string[]; owner?: string; }
export interface Workflow { steps: WorkflowStep[]; }

export type Mode = 'org' | 'workflow';

const slug = (s: string): string =>
  s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'n';

// Disambiguate slugs by suffixing _2, _3, ... when collisions happen.
function uniq(taken: Set<string>, base: string): string {
  if (!taken.has(base)) { taken.add(base); return base; }
  let i = 2;
  while (taken.has(`${base}_${i}`)) i++;
  const v = `${base}_${i}`;
  taken.add(v);
  return v;
}

function stripBullet(line: string): string {
  return line.replace(/^[\s]*(?:[-*•]|\d+[.\)])\s+/, '');
}

function leadingIndent(line: string): number {
  const m = /^(\s*)/.exec(line);
  if (!m) return 0;
  // tabs count as 4 spaces
  return m[1].replace(/\t/g, '    ').length;
}

/**
 * detectMode — heuristic mode detection.
 *  - presence of `->` arrows → workflow
 *  - numbered lines (1. 2.) → workflow
 *  - presence of `>` parent/child OR pure indent tree → org
 *  - default → org
 */
export function detectMode(text: string): Mode {
  if (/->/.test(text)) return 'workflow';
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const numbered = lines.filter(l => /^\d+[.\)]\s+/.test(l)).length;
  if (numbered >= 2 && numbered >= lines.length / 2) return 'workflow';
  if (lines.some(l => l.includes('>'))) return 'org';
  // mostly indented bullets → org tree
  const indented = text.split(/\r?\n/).filter(l => /^\s+\S/.test(l)).length;
  if (indented >= 2) return 'org';
  return 'org';
}

/**
 * parseOrg — accepts two syntaxes (mixable):
 *   1) `Parent > Child` per line. The same Parent may repeat.
 *   2) Indent-based tree (each level deeper indent = child of nearest shallower line).
 *
 * Optional role suffix:  `name (role: CTO)`  → role=CTO
 */
export function parseOrg(text: string): Org {
  const taken = new Set<string>();
  const byLabel = new Map<string, string>(); // label → id
  const nodes: OrgNode[] = [];

  const ensure = (label: string, parent?: string): OrgNode => {
    let id = byLabel.get(label);
    if (id) {
      const n = nodes.find(x => x.id === id)!;
      if (parent && !n.parent) n.parent = parent;
      return n;
    }
    id = uniq(taken, slug(label));
    byLabel.set(label, id);
    const roleM = /\(\s*role\s*:\s*([^)]+)\)/i.exec(label);
    const cleanLabel = label.replace(/\(\s*role\s*:[^)]+\)/i, '').trim();
    const node: OrgNode = { id, label: cleanLabel, parent };
    if (roleM) node.role = roleM[1].trim();
    nodes.push(node);
    return node;
  };

  const rawLines = text.split(/\r?\n/);
  // indent-stack approach: stack of [indentLevel, id]
  const stack: Array<{ indent: number; id: string }> = [];

  for (const raw of rawLines) {
    if (!raw.trim()) continue;
    const indent = leadingIndent(raw);
    const line = stripBullet(raw).trim();
    if (line.includes('>')) {
      // explicit parent > child[ > grandchild ...]
      const parts = line.split('>').map(s => s.trim()).filter(Boolean);
      let prevId: string | undefined;
      for (const p of parts) {
        const n = ensure(p, prevId);
        prevId = n.id;
      }
      // reset stack so subsequent indent lines don't link weirdly.
      stack.length = 0;
      if (prevId) stack.push({ indent, id: prevId });
      continue;
    }
    // pop deeper or equal entries
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const parent = stack.length ? stack[stack.length - 1].id : undefined;
    const n = ensure(line, parent);
    stack.push({ indent, id: n.id });
  }

  return { nodes };
}

/**
 * parseWorkflow — accepts numbered/bulleted lines.
 *   - `A -> B` (or `A → B`) creates dependency edge from A to B.
 *   - `(owner: Foo)` extracts owner from a step label.
 *   - bare lines become sequential steps with implicit dep on previous step.
 */
export function parseWorkflow(text: string): Workflow {
  const taken = new Set<string>();
  const byLabel = new Map<string, string>();
  const steps: WorkflowStep[] = [];

  const ensureStep = (rawLabel: string): WorkflowStep => {
    const ownerM = /\(\s*owner\s*:\s*([^)]+)\)/i.exec(rawLabel);
    const label = rawLabel.replace(/\(\s*owner\s*:[^)]+\)/i, '').trim();
    const key = label.toLowerCase();
    let id = byLabel.get(key);
    if (id) return steps.find(s => s.id === id)!;
    id = uniq(taken, slug(label));
    byLabel.set(key, id);
    const step: WorkflowStep = { id, label, deps: [] };
    if (ownerM) step.owner = ownerM[1].trim();
    steps.push(step);
    return step;
  };

  const addDep = (s: WorkflowStep, depId: string) => {
    if (depId && depId !== s.id && !s.deps.includes(depId)) s.deps.push(depId);
  };

  let lastSequential: WorkflowStep | undefined;
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  for (const raw of lines) {
    const line = stripBullet(raw);
    if (/->|→/.test(line)) {
      const parts = line.split(/->|→/).map(s => s.trim()).filter(Boolean);
      let prev: WorkflowStep | undefined;
      for (const p of parts) {
        const s = ensureStep(p);
        if (prev) addDep(s, prev.id);
        prev = s;
      }
      lastSequential = prev;
    } else {
      const s = ensureStep(line);
      if (lastSequential && lastSequential.id !== s.id) addDep(s, lastSequential.id);
      lastSequential = s;
    }
  }

  return { steps };
}

const escapeMermaid = (s: string): string =>
  s.replace(/"/g, '\\"').replace(/[\[\]]/g, ' ').slice(0, 80);

export function toMermaidOrg(org: Org): string {
  const lines: string[] = ['flowchart TB'];
  for (const n of org.nodes) {
    const label = n.role ? `${n.label}\\n(${n.role})` : n.label;
    lines.push(`  ${n.id}["${escapeMermaid(label)}"]`);
  }
  for (const n of org.nodes) {
    if (n.parent) lines.push(`  ${n.parent} --> ${n.id}`);
  }
  return lines.join('\n');
}

export function toMermaidWorkflow(wf: Workflow): string {
  const lines: string[] = ['flowchart LR'];
  for (const s of wf.steps) {
    const label = s.owner ? `${s.label}\\n(@${s.owner})` : s.label;
    lines.push(`  ${s.id}["${escapeMermaid(label)}"]`);
  }
  for (const s of wf.steps) {
    for (const d of s.deps) lines.push(`  ${d} --> ${s.id}`);
  }
  return lines.join('\n');
}
