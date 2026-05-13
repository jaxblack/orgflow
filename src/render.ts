// Mermaid is dynamically imported to keep first paint cheap.
let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;

async function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(mod => {
      const m = mod.default;
      m.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'strict' });
      return m;
    });
  }
  return mermaidPromise;
}

// Last successfully-rendered Mermaid source — used by Copy/Download buttons.
let lastMermaidCode = '';
export function getLastMermaidCode(): string { return lastMermaidCode; }

export async function renderMermaid(container: HTMLElement, code: string): Promise<void> {
  try {
    const mermaid = await getMermaid();
    const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const { svg } = await mermaid.render(id, code);
    container.innerHTML = svg;
    lastMermaidCode = code;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    container.innerHTML = '';
    const pre = document.createElement('pre');
    pre.className = 'error';
    pre.textContent = 'Mermaid render failed:\n' + msg + '\n\n--- code ---\n' + code;
    container.appendChild(pre);
  }
}
