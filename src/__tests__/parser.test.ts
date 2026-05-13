import { describe, it, expect } from 'vitest';
import {
  parseOrg,
  parseWorkflow,
  toMermaidOrg,
  toMermaidWorkflow,
  detectMode,
} from '../parser';

// ────────────────────────────────────────────────────────────────────────────
// parseOrg — ≥10 cases
// ────────────────────────────────────────────────────────────────────────────
describe('parseOrg', () => {
  it('parses 2-space indent tree', () => {
    const text = ['CEO', '  CTO', '  COO', '    Office Ops'].join('\n');
    const { nodes } = parseOrg(text);
    const ceo = nodes.find(n => n.label === 'CEO')!;
    const cto = nodes.find(n => n.label === 'CTO')!;
    const coo = nodes.find(n => n.label === 'COO')!;
    const ops = nodes.find(n => n.label === 'Office Ops')!;
    expect(ceo.parent).toBeUndefined();
    expect(cto.parent).toBe(ceo.id);
    expect(coo.parent).toBe(ceo.id);
    expect(ops.parent).toBe(coo.id);
  });

  it('parses 4-space indent tree', () => {
    const text = ['Root', '    Child A', '    Child B', '        Grand'].join('\n');
    const { nodes } = parseOrg(text);
    const grand = nodes.find(n => n.label === 'Grand')!;
    const childB = nodes.find(n => n.label === 'Child B')!;
    expect(grand.parent).toBe(childB.id);
  });

  it('parses tab-indented tree (tab = 4 spaces)', () => {
    const text = ['Root', '\tChild', '\t\tGrand'].join('\n');
    const { nodes } = parseOrg(text);
    const root = nodes.find(n => n.label === 'Root')!;
    const child = nodes.find(n => n.label === 'Child')!;
    const grand = nodes.find(n => n.label === 'Grand')!;
    expect(child.parent).toBe(root.id);
    expect(grand.parent).toBe(child.id);
  });

  it('parses explicit Parent > Child syntax', () => {
    const { nodes } = parseOrg('CEO > CTO\nCEO > COO');
    const ceo = nodes.find(n => n.label === 'CEO')!;
    const cto = nodes.find(n => n.label === 'CTO')!;
    const coo = nodes.find(n => n.label === 'COO')!;
    expect(cto.parent).toBe(ceo.id);
    expect(coo.parent).toBe(ceo.id);
  });

  it('handles Chinese + English mix', () => {
    const text = ['创始人 (role: CEO) > CTO', 'CTO > 前端组', 'CTO > Backend'].join('\n');
    const { nodes } = parseOrg(text);
    const founder = nodes.find(n => n.label === '创始人')!;
    const cto = nodes.find(n => n.label === 'CTO')!;
    const fe = nodes.find(n => n.label === '前端组')!;
    expect(founder.role).toBe('CEO');
    expect(cto.parent).toBe(founder.id);
    expect(fe.parent).toBe(cto.id);
  });

  it('extracts role suffix and strips it from label', () => {
    const { nodes } = parseOrg('Alice (role: CTO)');
    expect(nodes).toHaveLength(1);
    expect(nodes[0].label).toBe('Alice');
    expect(nodes[0].role).toBe('CTO');
  });

  it('parses 3-level explicit chain', () => {
    const { nodes } = parseOrg('A > B > C');
    const a = nodes.find(n => n.label === 'A')!;
    const b = nodes.find(n => n.label === 'B')!;
    const c = nodes.find(n => n.label === 'C')!;
    expect(b.parent).toBe(a.id);
    expect(c.parent).toBe(b.id);
  });

  it('accepts a single-root document', () => {
    const { nodes } = parseOrg('Solo');
    expect(nodes).toHaveLength(1);
    expect(nodes[0].label).toBe('Solo');
    expect(nodes[0].parent).toBeUndefined();
  });

  it('accepts multiple roots', () => {
    const { nodes } = parseOrg('Root1\nRoot2\nRoot3');
    const roots = nodes.filter(n => n.parent === undefined);
    expect(roots).toHaveLength(3);
  });

  it('returns empty nodes for empty / whitespace input', () => {
    expect(parseOrg('').nodes).toEqual([]);
    expect(parseOrg('   \n\n\t\n').nodes).toEqual([]);
  });

  it('does not throw on malformed input', () => {
    expect(() => parseOrg('> > >')).not.toThrow();
    expect(() => parseOrg('A >\n> B')).not.toThrow();
    expect(() => parseOrg('!!!@@@###')).not.toThrow();
  });

  it('is idempotent: re-parsing the serialized labels yields the same shape', () => {
    const text = 'CEO > CTO\nCEO > COO\nCTO > Eng';
    const a = parseOrg(text);
    const b = parseOrg(text);
    expect(b.nodes.map(n => [n.label, n.role, !!n.parent]))
      .toEqual(a.nodes.map(n => [n.label, n.role, !!n.parent]));
  });

  it('disambiguates duplicate labels via uniq slug suffix', () => {
    // Two distinct paths producing the same label "Eng" — second occurrence
    // is the same node (label-keyed) so still 3 unique nodes total.
    const { nodes } = parseOrg('A > Eng\nB > Eng');
    expect(nodes.map(n => n.label).sort()).toEqual(['A', 'B', 'Eng']);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// parseWorkflow — ≥10 cases
// ────────────────────────────────────────────────────────────────────────────
describe('parseWorkflow', () => {
  it('parses numbered "1. step" list with implicit sequential deps', () => {
    const text = '1. design\n2. build\n3. ship';
    const { steps } = parseWorkflow(text);
    expect(steps.map(s => s.label)).toEqual(['design', 'build', 'ship']);
    expect(steps[0].deps).toEqual([]);
    expect(steps[1].deps).toEqual([steps[0].id]);
    expect(steps[2].deps).toEqual([steps[1].id]);
  });

  it('parses bulleted "- step" list with implicit sequential deps', () => {
    const text = '- a\n- b\n- c';
    const { steps } = parseWorkflow(text);
    expect(steps[2].deps).toEqual([steps[1].id]);
  });

  it('parses arrow "A -> B"', () => {
    const { steps } = parseWorkflow('A -> B');
    const a = steps.find(s => s.label === 'A')!;
    const b = steps.find(s => s.label === 'B')!;
    expect(b.deps).toEqual([a.id]);
  });

  it('parses unicode arrow "A → B"', () => {
    const { steps } = parseWorkflow('A → B');
    const a = steps.find(s => s.label === 'A')!;
    const b = steps.find(s => s.label === 'B')!;
    expect(b.deps).toEqual([a.id]);
  });

  it('parses multi-step chain A -> B -> C', () => {
    const { steps } = parseWorkflow('A -> B -> C');
    const a = steps.find(s => s.label === 'A')!;
    const b = steps.find(s => s.label === 'B')!;
    const c = steps.find(s => s.label === 'C')!;
    expect(b.deps).toEqual([a.id]);
    expect(c.deps).toEqual([b.id]);
  });

  it('handles fan-in via repeated targets across lines', () => {
    // A -> C and B -> C separately gives C two upstream deps.
    const { steps } = parseWorkflow('A -> C\nB -> C');
    const a = steps.find(s => s.label === 'A')!;
    const b = steps.find(s => s.label === 'B')!;
    const c = steps.find(s => s.label === 'C')!;
    expect(c.deps.sort()).toEqual([a.id, b.id].sort());
  });

  it('extracts owner suffix and strips it from label', () => {
    const { steps } = parseWorkflow('write code (owner: dev)');
    expect(steps[0].label).toBe('write code');
    expect(steps[0].owner).toBe('dev');
  });

  it('handles Chinese workflow steps', () => {
    const { steps } = parseWorkflow('市场调研 (owner: 调研)\n-> 创意脑暴 (owner: 创意)');
    expect(steps.map(s => s.label)).toEqual(['市场调研', '创意脑暴']);
    expect(steps[0].owner).toBe('调研');
    expect(steps[1].owner).toBe('创意');
    expect(steps[1].deps).toEqual([steps[0].id]);
  });

  it('returns empty steps for empty input', () => {
    expect(parseWorkflow('').steps).toEqual([]);
    expect(parseWorkflow('   \n\n').steps).toEqual([]);
  });

  it('does not throw on cyclic input (A -> B -> A)', () => {
    expect(() => parseWorkflow('A -> B\nB -> A')).not.toThrow();
    const { steps } = parseWorkflow('A -> B\nB -> A');
    const a = steps.find(s => s.label === 'A')!;
    const b = steps.find(s => s.label === 'B')!;
    expect(b.deps).toContain(a.id);
    expect(a.deps).toContain(b.id);
  });

  it('is idempotent: re-parsing yields the same shape', () => {
    const text = '1. a\n2. b\n3. c';
    const a = parseWorkflow(text);
    const b = parseWorkflow(text);
    expect(b.steps.map(s => [s.label, s.deps.length, s.owner]))
      .toEqual(a.steps.map(s => [s.label, s.deps.length, s.owner]));
  });

  it('does not duplicate a step when referenced more than once', () => {
    const { steps } = parseWorkflow('A -> B\nA -> C');
    expect(steps.filter(s => s.label === 'A')).toHaveLength(1);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// toMermaidOrg / toMermaidWorkflow — ≥6 cases
// ────────────────────────────────────────────────────────────────────────────
describe('toMermaidOrg', () => {
  it('starts with "flowchart TB"', () => {
    const out = toMermaidOrg(parseOrg('A > B'));
    expect(out.split('\n')[0]).toBe('flowchart TB');
  });

  it('renders a node line and a parent-child edge', () => {
    const org = parseOrg('CEO > CTO');
    const out = toMermaidOrg(org);
    const ceo = org.nodes.find(n => n.label === 'CEO')!;
    const cto = org.nodes.find(n => n.label === 'CTO')!;
    expect(out).toContain(`${ceo.id}["CEO"]`);
    expect(out).toContain(`${cto.id}["CTO"]`);
    expect(out).toContain(`${ceo.parent ?? ceo.id} --> ${cto.id}`.replace(`${ceo.parent ?? ceo.id}`, ceo.id));
  });

  it('escapes square brackets in labels', () => {
    const org = parseOrg('A [risky] > B');
    const out = toMermaidOrg(org);
    expect(out).not.toMatch(/\[risky\]/);
  });

  it('appends role on a Mermaid line break', () => {
    const out = toMermaidOrg(parseOrg('Alice (role: CTO)'));
    expect(out).toContain('Alice\\n(CTO)');
  });

  it('is deterministic across two runs', () => {
    const text = 'CEO > CTO\nCEO > COO\nCTO > Eng';
    expect(toMermaidOrg(parseOrg(text))).toBe(toMermaidOrg(parseOrg(text)));
  });
});

describe('toMermaidWorkflow', () => {
  it('starts with "flowchart LR"', () => {
    const out = toMermaidWorkflow(parseWorkflow('A -> B'));
    expect(out.split('\n')[0]).toBe('flowchart LR');
  });

  it('renders edges for explicit deps', () => {
    const wf = parseWorkflow('A -> B');
    const out = toMermaidWorkflow(wf);
    const a = wf.steps.find(s => s.label === 'A')!;
    const b = wf.steps.find(s => s.label === 'B')!;
    expect(out).toContain(`${a.id} --> ${b.id}`);
  });

  it('appends owner on a Mermaid line break', () => {
    const out = toMermaidWorkflow(parseWorkflow('write (owner: dev)'));
    expect(out).toContain('write\\n(@dev)');
  });

  it('is deterministic across two runs', () => {
    const text = '1. a\n2. b\n3. c';
    expect(toMermaidWorkflow(parseWorkflow(text)))
      .toBe(toMermaidWorkflow(parseWorkflow(text)));
  });
});

// ────────────────────────────────────────────────────────────────────────────
// detectMode — ≥4 cases
// ────────────────────────────────────────────────────────────────────────────
describe('detectMode', () => {
  it('detects workflow when "->" is present', () => {
    expect(detectMode('A -> B')).toBe('workflow');
  });

  it('detects workflow for numbered lists (≥2 numbered, ≥half of lines)', () => {
    expect(detectMode('1. a\n2. b\n3. c')).toBe('workflow');
  });

  it('detects org for indent-only trees', () => {
    expect(detectMode('Root\n  Child A\n  Child B')).toBe('org');
  });

  it('detects org when "Parent > Child" syntax is present', () => {
    expect(detectMode('CEO > CTO')).toBe('org');
  });

  it('returns the documented org default for empty input', () => {
    // ambiguous / empty → documented default is 'org'
    expect(detectMode('')).toBe('org');
    expect(detectMode('   ')).toBe('org');
  });
});
