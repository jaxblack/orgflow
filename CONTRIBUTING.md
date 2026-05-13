# Contributing to OrgFlow

Thanks for considering a contribution! OrgFlow is a tiny zero-backend static site, so the loop is fast.

## Run locally

```bash
npm install
npm run dev          # vite dev server, hot reload
# open http://localhost:5173
npm run build        # production build into dist/
npm run preview      # serve the prod build locally
npm run typecheck    # tsc --noEmit
```

Requires Node ≥ 18.

## How deploy works

- Push to `main` → `.github/workflows/pages.yml` runs.
- The workflow installs deps, runs `npm run build` (with `GITHUB_PAGES=true` historically; the current `vite.config.ts` switches base on Vite's `command === 'build'` so the env var is no longer required), uploads `dist/` as a Pages artifact, then deploys.
- The live site lands at <https://jaxblack.github.io/orgflow/>. Badges in `README.md` show workflow + live status.
- Deploy concurrency is `pages`, so a new push cancels an in-flight deploy.

## Where to add things

| Goal | File |
| --- | --- |
| Add a new example | `src/examples.ts` (push to the array, fill `id` / `title` / `mode` / `text`) |
| Tweak the parser | `src/parser.ts` (`parseOrg`, `parseWorkflow`, `detectMode`) |
| Change Mermaid rendering | `src/render.ts` (single entry: `renderMermaid`) |
| Edit checklist behaviour | `src/checklist.ts` |
| Style / layout / responsive | `src/style.css` (3-col grid, splitter, mobile tabs <900px) |
| Add a UI control | `index.html` + wire-up in `src/main.ts` |

## Tests

A parser test suite is being added on the `skypool-plan-63ba5906-parser-tests` branch. Once merged, run with `npm test`. Until then please at minimum:

1. `npm run typecheck`
2. `npm run build`
3. Manually exercise the affected example(s) in `npm run dev`.

## Debugging Mermaid render errors

- The preview pane shows the raw Mermaid error + the failing source. Copy the source into <https://mermaid.live> for a richer error message.
- Most failures come from unsupported characters in node ids — quote them: `A["my node"] --> B`.
- Mermaid is loaded dynamically in `src/render.ts` via `import('mermaid')`; if the build chunk size warning bothers you, that lazy-load is why the initial paint is fine.

## Privacy & secrets

- API keys for the optional LLM expansion live **only** in the user's browser `localStorage`.
- `.gitignore` blocks `.env`, `.env.*`, `*.key`, `secrets/`. Don't commit any.
- A privacy gate runs in CI-style follower scripts (`grep` for `sk-*`, `bearer …`, `api_key=…`) before push.

## Pull requests

- Branch name: `feat/<short>` or `fix/<short>` for human PRs; agent branches use `skypool-plan-<id>-<task>`.
- Keep diffs small; one feature per PR.
- README badges should stay green — if you break the build, fix it in the same PR.
