# Pages Deploy Status — audit trail

_Captured: 2026-05-13T19:07:27Z (UTC)_

| Check | Result |
| --- | --- |
| Pages enabled | ✅ `build_type=workflow`, source main:/ |
| Pages URL | https://jaxblack.github.io/orgflow/ |
| Last workflow run id | [25819646897](https://github.com/jaxblack/orgflow/actions/runs/25819646897) |
| Last conclusion | **failure** |
| Live HTTP code | 404 |
| Live title | `<title>Site not found &middot; GitHub Pages</title>` |

## What we found

The last 3 Pages workflow runs all failed at **`npm run build`** with:

```
vite.config.ts(4,9): error TS2591: Cannot find name 'process'.
Do you need to install type definitions for node? Try `npm i --save-dev @types/node`
```

Root cause: the scaffold's `vite.config.ts` referenced `process.env.GITHUB_PAGES`,
but `tsconfig.json` only had `"types": ["vite/client"]`. `tsc -b` ran
before `vite build` and rejected the unknown `process` symbol.

Live site at `https://jaxblack.github.io/orgflow/` was therefore returning
**HTTP 404** ("Site not found · GitHub Pages") at the time of this commit.

## Fix in this commit

`vite.config.ts` switched to Vite's `defineConfig(({ command }) => …)`
callback form, which selects `base: '/orgflow/'` for builds and `'/'` for
dev — no `process` reference, no `@types/node` dependency.

A local `npm run build` after the fix produced `dist/` cleanly
(✓ built in ~3s, only chunk-size warnings — no errors).

## Expected next state after merge

After this branch FF-merges into `main`:

1. `pages.yml` re-runs.
2. `tsc -b && vite build` succeeds.
3. Pages artifact uploads, deploy job promotes it.
4. `curl -sI https://jaxblack.github.io/orgflow/` returns 200, with
   `<title>OrgFlow — text → org / workflow + checklist</title>`.
5. README badges turn green.

If still red after merge, re-run with `gh run rerun --repo jaxblack/orgflow <id>`
or open the failing log with `gh run view --log-failed`.
