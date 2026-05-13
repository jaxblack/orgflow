import type { Workflow, WorkflowStep } from './parser';

export interface ChecklistItem { id: string; label: string; owner?: string; done: boolean; }

// djb2 — tiny stable hash; used for the localStorage key so different inputs
// have independent checkbox state but the same input keeps state across reloads.
export function djb2(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export function buildChecklist(wf: Workflow): ChecklistItem[] {
  return wf.steps.map((s: WorkflowStep) => ({ id: s.id, label: s.label, owner: s.owner, done: false }));
}

const KEY_PREFIX = 'orgflow:checklist:';

export function loadState(hash: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + hash);
    return raw ? JSON.parse(raw) as Record<string, boolean> : {};
  } catch { return {}; }
}

export function saveState(hash: string, state: Record<string, boolean>): void {
  try { localStorage.setItem(KEY_PREFIX + hash, JSON.stringify(state)); } catch {}
}

export function renderChecklist(
  ul: HTMLElement,
  items: ChecklistItem[],
  hash: string,
): void {
  const persisted = loadState(hash);
  ul.innerHTML = '';
  for (const it of items) {
    const li = document.createElement('li');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = `chk_${hash}_${it.id}`;
    cb.checked = persisted[it.id] ?? it.done;
    if (cb.checked) li.classList.add('done');
    cb.addEventListener('change', () => {
      persisted[it.id] = cb.checked;
      saveState(hash, persisted);
      li.classList.toggle('done', cb.checked);
    });
    const label = document.createElement('label');
    label.htmlFor = cb.id;
    label.textContent = it.owner ? `${it.label}  (@${it.owner})` : it.label;
    li.appendChild(cb);
    li.appendChild(label);
    ul.appendChild(li);
  }
}

export function exportChecklist(items: ChecklistItem[], hash: string): string {
  const persisted = loadState(hash);
  const enriched = items.map(it => ({ ...it, done: persisted[it.id] ?? it.done }));
  return JSON.stringify({ hash, items: enriched }, null, 2);
}

export function importChecklist(hash: string, json: string): boolean {
  try {
    const obj = JSON.parse(json) as { hash?: string; items?: ChecklistItem[] };
    if (!obj.items) return false;
    const next: Record<string, boolean> = {};
    for (const it of obj.items) next[it.id] = !!it.done;
    saveState(hash, next);
    return true;
  } catch { return false; }
}
