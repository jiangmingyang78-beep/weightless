# Emberwood architectural ratchets · Preventing multi-turn AI drift

This longitudinal case documents how **monotonically tightening CI ratchets** were introduced in Emberwood (`my-codex-game1`) to prevent defensive boilerplate, dead exports, and circular runtime dependencies from re-accumulating across multi-turn Codex ↔ Google Antigravity iterations (Research Question 4).

The case spans three consecutive commits on `refactor/architecture-v1`:
- `5124fd9` (2026-12-01): `chore(arch): add depcruise/knip guardrails and remove unused template files`
- `25e772f` (2026-12-01): `chore: add validate:data and check:hygiene gates`
- `4c2d68c` (2026-12-02): `refactor(architecture): eliminate runtime dependency cycles`

## The multi-turn drift problem

In multi-agent iteration, an earlier simplification pass is easily eroded by subsequent feature additions: a new helper re-introduces an empty `catch {}`, a quick fix adds an `as any` escape hatch, or a cross-module import re-creates a runtime cycle. Without automated ratchets, maintainers must manually re-audit the codebase after every AI session.

## Three enforced ratchets

| Gate | Mechanism | Measured effect in Emberwood |
| --- | --- | --- |
| **Dead-code & dependency pruning** (`5124fd9`) | `knip` + `dependency-cruiser` boundary rules (`game → core/systems → data`) | Removed unused template UI/backend files; reduced frontend direct runtime dependencies from **59 → 5**. |
| **Monotonic hygiene ratchet** (`25e772f`) | `scripts/check-hygiene.mjs` + `scripts/hygiene-baseline.json` | Tracks `>300`-line files, `as any` / bare `@ts-ignore` / `@ts-expect-error` escape hatches, and empty `catch {}` blocks. Passing `--update-baseline` applies `Math.min(cur, prev)`, allowing debt only to shrink, never grow. |
| **Zero-cycle runtime gate** (`4c2d68c`) | `.dependency-cruiser.cjs` (`no-circular-runtime`) + `scripts/depcruise-budget.json` | Broke remaining `systems/movement.ts` ↔ `combat/riposte.ts` and `inventory.ts` → `runElements.ts` → `loot.ts` → `inventory.ts` cycles; tightened circular warnings from **38 → 0** across **512 modules / 1,853 dependencies**. |

## The silent tooling fallback incident (`4c2d68c`)

A notable finding during cycle cleanup directly illustrates **Fail-Fast** at the tooling layer:
- When running under a restricted Windows account where native `@swc/core` could not load its cache, `dependency-cruiser` **silently fell back** to a less accurate TypeScript parser and reported 33 circular warnings.
- Once native `@swc/core` was restored, the true graph revealed 31 representative cycle findings (**9 runtime-only** and **22 involving erased type edges**).
- After eliminating all runtime cycles, `.dependency-cruiser.cjs` was hardened to `require("@swc/core")` up front so the gate **fails closed** rather than silently falling back to an inaccurate parser.

## What was checked

- At `4c2d68c`: `pnpm typecheck`, `pnpm fix`, `pnpm check`, `pnpm depcruise`, `pnpm depcruise:budget`, `pnpm validate:data`, `pnpm check:hygiene`, `pnpm knip`, `pnpm test` (**394/394 unit tests**, including 5 new dependency-cycle tests), `pnpm build`, `pnpm check:production`, and Chrome headless Adventure smoke (**1/1**) all passed.
- Dependency Cruiser reported **0 errors, 0/0 warnings** across 512 modules and 1,853 dependencies.

[Selected source diff](selected-source.diff) · [Emberwood repository](https://github.com/jiangmingyang78-beep/my-codex-game1) · [Emberwood MIT license](UPSTREAM-LICENSE)
