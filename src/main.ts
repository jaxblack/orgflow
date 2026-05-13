import { detectMode, parseOrg, parseWorkflow, toMermaidOrg, toMermaidWorkflow, type Mode } from './parser';
import { renderMermaid } from './render';
import { buildChecklist, djb2, renderChecklist, exportChecklist, importChecklist } from './checklist';
import { EXAMPLES } from './examples';
import { expandWithLLM, getKey, setKey, clearKey, getEndpoint, setEndpoint, getModel, setModel, LLMNotConfiguredError } from './llm';

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = document.querySelector(sel);
  if (!el) throw new Error(`missing element: ${sel}`);
  return el as T;
};

const inputText = $<HTMLTextAreaElement>('#inputText');
const modeSelect = $<HTMLSelectElement>('#modeSelect');
const exampleSelect = $<HTMLSelectElement>('#exampleSelect');
const renderBtn = $<HTMLButtonElement>('#renderBtn');
const llmExpandBtn = $<HTMLButtonElement>('#llmExpandBtn');
const llmBtn = $<HTMLButtonElement>('#llmBtn');
const diagram = $<HTMLDivElement>('#diagram');
const errorPanel = $<HTMLDivElement>('#errorPanel');
const checklistEl = $<HTMLUListElement>('#checklist');
const exportChkBtn = $<HTMLButtonElement>('#exportChk');
const importChkBtn = $<HTMLButtonElement>('#importChk');
const importFile = $<HTMLInputElement>('#importFile');

const llmModal = $<HTMLDialogElement>('#llmModal');
const llmEndpoint = $<HTMLInputElement>('#llmEndpoint');
const llmModel = $<HTMLInputElement>('#llmModel');
const llmKey = $<HTMLInputElement>('#llmKey');
const llmSave = $<HTMLButtonElement>('#llmSave');
const llmClearBtn = $<HTMLButtonElement>('#llmClear');

// Populate examples dropdown.
for (const ex of EXAMPLES) {
  const opt = document.createElement('option');
  opt.value = ex.id; opt.textContent = ex.name;
  exampleSelect.appendChild(opt);
}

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
