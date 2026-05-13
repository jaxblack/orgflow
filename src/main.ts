import { detectMode, parseOrg, parseWorkflow, toMermaidOrg, toMermaidWorkflow, type Mode } from './parser';
import { renderMermaid, getLastMermaidCode } from './render';
import { buildChecklist, djb2, renderChecklist, exportChecklist, importChecklist } from './checklist';
import { EXAMPLES, CATEGORY_LABELS, type Example, type ExampleCategory } from './examples';
import { expandWithLLM, getKey, setKey, clearKey, getEndpoint, setEndpoint, getModel, setModel, LLMNotConfiguredError } from './llm';

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = document.querySelector(sel);
  if (!el) throw new Error(`missing element: ${sel}`);
  return el as T;
};

const inputText = $<HTMLTextAreaElement>('#inputText');
const modeSelect = $<HTMLSelectElement>('#modeSelect');
const exampleSelect = $<HTMLSelectElement>('#exampleSelect');
const categorySelect = $<HTMLSelectElement>('#categorySelect');
const renderBtn = $<HTMLButtonElement>('#renderBtn');
const llmExpandBtn = $<HTMLButtonElement>('#llmExpandBtn');
const llmBtn = $<HTMLButtonElement>('#llmBtn');
const diagram = $<HTMLDivElement>('#diagram');
const errorPanel = $<HTMLDivElement>('#errorPanel');
const checklistEl = $<HTMLUListElement>('#checklist');
const exportChkBtn = $<HTMLButtonElement>('#exportChk');
const importChkBtn = $<HTMLButtonElement>('#importChk');
const importFile = $<HTMLInputElement>('#importFile');
const copyMermaidBtn = $<HTMLButtonElement>('#copyMermaidBtn');
const downloadSvgBtn = $<HTMLButtonElement>('#downloadSvgBtn');
const downloadPngBtn = $<HTMLButtonElement>('#downloadPngBtn');
const toast = $<HTMLSpanElement>('#toast');
const splitter = $<HTMLDivElement>('#splitter');

const llmModal = $<HTMLDialogElement>('#llmModal');
const llmEndpoint = $<HTMLInputElement>('#llmEndpoint');
const llmModel = $<HTMLInputElement>('#llmModel');
const llmKey = $<HTMLInputElement>('#llmKey');
const llmSave = $<HTMLButtonElement>('#llmSave');
const llmClearBtn = $<HTMLButtonElement>('#llmClear');

// ─── Examples + category filter ─────────────────────────────────────────
const CATEGORY_LS_KEY = 'orgflow:examples:lastCategory';
const ALL_CATEGORIES = '__all__';

function usedCategories(): ExampleCategory[] {
  const seen = new Set<ExampleCategory>();
  for (const ex of EXAMPLES) seen.add(ex.category);
  return [...seen].sort();
}

function populateCategoryDropdown(): void {
  // Keep the leading 'All' option that's already in index.html; append the rest.
  for (const cat of usedCategories()) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = CATEGORY_LABELS[cat] ?? cat;
    categorySelect.appendChild(opt);
  }
  const saved = localStorage.getItem(CATEGORY_LS_KEY);
  if (saved && (saved === ALL_CATEGORIES || usedCategories().includes(saved as ExampleCategory))) {
    categorySelect.value = saved;
  }
}

function filteredExamples(): Example[] {
  const cat = categorySelect.value;
  if (!cat || cat === ALL_CATEGORIES) return EXAMPLES;
  return EXAMPLES.filter(e => e.category === cat);
}

function populateExampleDropdown(): void {
  // Preserve the leading placeholder "— 选择示例 —" option (index 0).
  while (exampleSelect.options.length > 1) exampleSelect.remove(1);
  for (const ex of filteredExamples()) {
    const opt = document.createElement('option');
    opt.value = ex.id;
    opt.textContent = ex.name;
    exampleSelect.appendChild(opt);
  }
}

populateCategoryDropdown();
populateExampleDropdown();

categorySelect.addEventListener('change', () => {
  localStorage.setItem(CATEGORY_LS_KEY, categorySelect.value);
  const prev = exampleSelect.value;
  populateExampleDropdown();
  // Keep current selection if still in filtered list, else reset.
  if ([...exampleSelect.options].some(o => o.value === prev)) {
    exampleSelect.value = prev;
  } else {
    exampleSelect.value = '';
  }
});

function effectiveMode(text: string): Mode {
  const v = modeSelect.value;
  return v === 'auto' ? detectMode(text) : (v as Mode);
}

function showError(msg: string | null) {
  if (!msg) { errorPanel.hidden = true; errorPanel.textContent = ''; return; }
  errorPanel.hidden = false; errorPanel.textContent = msg;
}

async function rerender() {
  showError(null);
  const text = inputText.value.trim();
  if (!text) { diagram.innerHTML = ''; checklistEl.innerHTML = ''; return; }
  const mode = effectiveMode(text);
  try {
    if (mode === 'org') {
      const org = parseOrg(text);
      await renderMermaid(diagram, toMermaidOrg(org));
      checklistEl.innerHTML = '';
    } else {
      const wf = parseWorkflow(text);
      await renderMermaid(diagram, toMermaidWorkflow(wf));
      const items = buildChecklist(wf);
      const hash = djb2(text);
      renderChecklist(checklistEl, items, hash);
    }
  } catch (e) {
    showError(e instanceof Error ? e.message : String(e));
  }
}

renderBtn.addEventListener('click', () => void rerender());
inputText.addEventListener('input', () => {
  // light debounce
  window.clearTimeout((window as any).__t);
  (window as any).__t = window.setTimeout(rerender, 250);
});
modeSelect.addEventListener('change', () => void rerender());

exampleSelect.addEventListener('change', () => {
  const ex = EXAMPLES.find(e => e.id === exampleSelect.value);
  if (!ex) return;
  inputText.value = ex.text;
  modeSelect.value = ex.mode;
  void rerender();
});

llmBtn.addEventListener('click', () => {
  llmEndpoint.value = getEndpoint();
  llmModel.value = getModel();
  llmKey.value = getKey() ?? '';
  llmModal.showModal();
});
llmSave.addEventListener('click', () => {
  setEndpoint(llmEndpoint.value.trim());
  setModel(llmModel.value.trim());
  if (llmKey.value) setKey(llmKey.value);
});
llmClearBtn.addEventListener('click', () => {
  clearKey();
  llmKey.value = '';
});

llmExpandBtn.addEventListener('click', async () => {
  const text = inputText.value.trim();
  if (!text) return;
  const mode = effectiveMode(text);
  try {
    llmExpandBtn.disabled = true;
    const out = await expandWithLLM(text, mode);
    inputText.value = out;
    await rerender();
  } catch (e) {
    if (e instanceof LLMNotConfiguredError) {
      showError(e.message);
      llmModal.showModal();
    } else {
      showError(e instanceof Error ? e.message : String(e));
    }
  } finally {
    llmExpandBtn.disabled = false;
  }
});

exportChkBtn.addEventListener('click', () => {
  const text = inputText.value.trim();
  if (!text) return;
  const wf = parseWorkflow(text);
  const items = buildChecklist(wf);
  const hash = djb2(text);
  const blob = new Blob([exportChecklist(items, hash)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `orgflow-checklist-${hash}.json`; a.click();
  URL.revokeObjectURL(url);
});

importChkBtn.addEventListener('click', () => importFile.click());
importFile.addEventListener('change', async () => {
  const f = importFile.files?.[0];
  if (!f) return;
  const text = await f.text();
  const hash = djb2(inputText.value.trim());
  const ok = importChecklist(hash, text);
  if (ok) await rerender(); else showError('checklist import failed: invalid JSON');
  importFile.value = '';
});

// ----- Diagram export helpers -----

function showToast(msg: string, ms = 1500) {
  toast.textContent = msg;
  toast.hidden = false;
  toast.classList.remove('fade');
  window.setTimeout(() => {
    toast.classList.add('fade');
    window.setTimeout(() => { toast.hidden = true; }, 220);
  }, ms);
}

function tsName(ext: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `orgflow-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.${ext}`;
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
}

function getCurrentSvgString(): string | null {
  const svg = diagram.querySelector('svg');
  if (!svg) return null;
  const cloned = svg.cloneNode(true) as SVGElement;
  // Ensure required namespaces are explicit so the file works standalone.
  if (!cloned.getAttribute('xmlns')) cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (!cloned.getAttribute('xmlns:xlink')) cloned.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  return new XMLSerializer().serializeToString(cloned);
}

copyMermaidBtn.addEventListener('click', async () => {
  const code = getLastMermaidCode();
  if (!code) { showToast('Nothing to copy yet'); return; }
  try {
    await navigator.clipboard.writeText(code);
    showToast('Copied!');
  } catch {
    // Fallback: offer a download instead.
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, tsName('mmd'));
    URL.revokeObjectURL(url);
    showToast('Clipboard blocked — downloaded .mmd');
  }
});

downloadSvgBtn.addEventListener('click', () => {
  const svgStr = getCurrentSvgString();
  if (!svgStr) { showToast('No diagram yet'); return; }
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, tsName('svg'));
  URL.revokeObjectURL(url);
});

downloadPngBtn.addEventListener('click', async () => {
  const svgStr = getCurrentSvgString();
  if (!svgStr) { showToast('No diagram yet'); return; }
  try {
    // Determine pixel size from the live SVG bbox; fall back to a sane default.
    const liveSvg = diagram.querySelector('svg') as SVGSVGElement | null;
    const rect = liveSvg?.getBoundingClientRect();
    const w = Math.max(1, Math.round((rect?.width || 1024) * 2));
    const h = Math.max(1, Math.round((rect?.height || 768) * 2));
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG image load failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d context unavailable');
    ctx.fillStyle = '#0e1116';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    const dataUrl = canvas.toDataURL('image/png');
    triggerDownload(dataUrl, tsName('png'));
  } catch (e) {
    showToast('PNG export failed; SVG works.');
    console.warn('[png export]', e instanceof Error ? e.message : e);
  }
});

// ----- Split-pane resizer (desktop only; CSS hides splitter on mobile) -----

const SPLIT_KEY = 'orgflow:layout:splitX';
try {
  const saved = localStorage.getItem(SPLIT_KEY);
  if (saved) document.documentElement.style.setProperty('--split-x', saved);
} catch {}

let dragging = false;
let startX = 0;
let startGridLeftPx = 0;
let gridEl: HTMLElement | null = null;

splitter.addEventListener('pointerdown', (ev) => {
  dragging = true;
  splitter.classList.add('dragging');
  splitter.setPointerCapture(ev.pointerId);
  startX = ev.clientX;
  gridEl = splitter.parentElement as HTMLElement;
  const styles = getComputedStyle(gridEl);
  const cols = styles.gridTemplateColumns.split(' ');
  startGridLeftPx = parseFloat(cols[0]) || gridEl.getBoundingClientRect().width * 0.3;
  ev.preventDefault();
});
splitter.addEventListener('pointermove', (ev) => {
  if (!dragging || !gridEl) return;
  const totalW = gridEl.getBoundingClientRect().width;
  const next = Math.max(160, Math.min(totalW * 0.7, startGridLeftPx + (ev.clientX - startX)));
  // Express new left column as fr proportional to remaining preview column.
  // Simple: set as px so it sticks while dragging.
  document.documentElement.style.setProperty('--split-x', `${Math.round(next)}px`);
});
const endDrag = (ev: PointerEvent) => {
  if (!dragging) return;
  dragging = false;
  splitter.classList.remove('dragging');
  try { splitter.releasePointerCapture(ev.pointerId); } catch {}
  try {
    const v = document.documentElement.style.getPropertyValue('--split-x');
    if (v) localStorage.setItem(SPLIT_KEY, v.trim());
  } catch {}
};
splitter.addEventListener('pointerup', endDrag);
splitter.addEventListener('pointercancel', endDrag);

// Auto-load the first workflow example on first visit so the page isn't empty.
if (!inputText.value) {
  const first = EXAMPLES.find(e => e.mode === 'workflow') ?? EXAMPLES[0];
  if (first) {
    inputText.value = first.text;
    modeSelect.value = first.mode;
    exampleSelect.value = first.id;
    void rerender();
  }
}
