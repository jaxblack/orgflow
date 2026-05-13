// PRIVACY: API key lives ONLY in localStorage. Never commit a key. Never log a key.
// .gitignore blocks .env / .env.* / *.key / secrets/.

const KEY_K = 'orgflow:llm:key';
const KEY_ENDPOINT = 'orgflow:llm:endpoint';
const KEY_MODEL = 'orgflow:llm:model';

export class LLMNotConfiguredError extends Error {
  constructor() { super('LLM not configured: open 🔑 settings to paste your key.'); }
}

export function getKey(): string | null {
  try { return localStorage.getItem(KEY_K); } catch { return null; }
}
export function setKey(k: string): void {
  try { localStorage.setItem(KEY_K, k); console.info('[llm] key updated'); } catch {}
}
export function clearKey(): void {
  try { localStorage.removeItem(KEY_K); console.info('[llm] key cleared'); } catch {}
}

export function getEndpoint(): string {
  try { return localStorage.getItem(KEY_ENDPOINT) || (import.meta.env.VITE_DEFAULT_LLM_ENDPOINT as string | undefined) || 'https://api.openai.com/v1/chat/completions'; }
  catch { return 'https://api.openai.com/v1/chat/completions'; }
}
export function setEndpoint(v: string): void { try { localStorage.setItem(KEY_ENDPOINT, v); } catch {} }

export function getModel(): string {
  try { return localStorage.getItem(KEY_MODEL) || (import.meta.env.VITE_DEFAULT_LLM_MODEL as string | undefined) || 'gpt-4o-mini'; }
  catch { return 'gpt-4o-mini'; }
}
export function setModel(v: string): void { try { localStorage.setItem(KEY_MODEL, v); } catch {} }

export type LLMMode = 'org' | 'workflow';

const SYSTEM_PROMPT = `You convert messy human descriptions into a clean, parseable text outline.
- For mode=org: output one relationship per line in the form "Parent > Child" (use ASCII '>'). Add "(role: X)" inline if relevant.
- For mode=workflow: output one step per line. Use "->" between steps to declare order. Use "(owner: Name)" inline for owners.
- NEVER add commentary, only the outline. Keep the user's original language.`;

export async function expandWithLLM(rawText: string, mode: LLMMode): Promise<string> {
  const key = getKey();
  if (!key) throw new LLMNotConfiguredError();
  const endpoint = getEndpoint();
  const model = getModel();
  const body = {
    model,
    temperature: 0,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `mode=${mode}\n\n${rawText}` },
    ],
  };
  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
  } catch (e) {
    // Sanitize: never include the key in the surfaced error.
    throw new Error('LLM request failed (network).');
  }
  if (!res.ok) {
    const status = res.status;
    let snippet = '';
    try { snippet = (await res.text()).slice(0, 200); } catch {}
    throw new Error(`LLM request failed (HTTP ${status}): ${snippet}`);
  }
  const json: any = await res.json();
  const content = json?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('LLM response missing choices[0].message.content');
  return content.trim();
}
