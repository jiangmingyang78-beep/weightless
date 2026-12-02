# Emberwood defensive simplification pass · Codex and Google Antigravity

Emberwood is a browser survival game built with Phaser 3.90.0 and TypeScript. This case documents an explicit **defensive-code distillation pass** performed by Google Antigravity on top of Codex-developed runtime and save-system modules. The upstream commit is `0e7f8428cf65c19b11376c9c33c3ba853465586d` (`refactor: sync latest archive and simplify defensive checks`, 2026-11-28).

## The handoff

| Stage | Work |
| --- | --- |
| Codex | Synced and localized the Adventure, Eternal, and Survival runtime modules, save migrations, and handoff documentation across the repository. |
| Google Antigravity | Audited `src/frontend/src/` for speculative defensive checks, consolidated JSON parsing at boundaries, replaced partial scene flags with an atomic `SceneView` bundle, and stripped dead/redundant runtime guards while leaving untrusted save and browser fallbacks intact. |

## What changed

1. **Atomic scene lifecycle (`src/frontend/src/game/scenes/GameScene.ts`):**
   Replaced `ready: boolean` plus six nullable fields (`scenery`, `entities`, `keys`, `telegraphLayer`, `combatFeel`, `torchlight`) and three non-null assertions (`!`) with a single `private view: SceneView | null = null` built atomically in `build()` and torn down via `this.cleanups`. This eliminates scattered `if (!this.ready || !this.scenery ...)` guards across frame updates and resize callbacks.
2. **Parse-boundary consolidation (`src/frontend/src/shared/metaUnlocks.js`, `src/frontend/src/core/meta.ts`):**
   Moved `JSON.parse` error handling into `parseMetaDocument(raw)` at the storage boundary (returning `null` on malformed JSON), removing the nested `try/catch` inside `saveMeta`.
3. **Result-based save envelope parsing (`src/frontend/src/core/save.ts`):**
   Replaced throwing `unwrap()` + `futureSave()` control flow across four callers with non-throwing discriminated-union helpers `parseEnvelope(raw)` and `parseSnapshot(state, systems)`.
4. **Dead and redundant guard removal (`src/frontend/src/game/feedback/TelegraphLayer.ts`, `src/frontend/src/game/atmosphere/CombatMotionVfxLayer.ts`):**
   Removed the unreachable `!def` check in `resolveTelegraphMove` after verifying `getEnemy` returns a non-nullable `EnemyDef`, and simplified `!(rangePx > 0) || !Number.isFinite(rangePx)` to `!(rangePx > 0)` (`NaN > 0` already evaluates to `false`).

## Preserved trust boundaries

All external trust boundaries remained protected during distillation:
- Untrusted `localStorage` payload parsing and save-version migration (`snapshot.ts`, `snapshotReaders.ts`, `snapshotFields.ts`).
- Static JSON data validators (`dataValidator.ts`, `schemaChecks.ts`, `survivalOverrides.js`).
- Headless browser rendering and Web Audio initialization fallbacks (`createGame.ts`, `sfx.ts`, `BootScene.ts`, `TitleScene.ts`).

## What was checked

| Check | Result |
| --- | --- |
| `pnpm typecheck` (`tsc --noEmit`) | Passed with 0 errors. |
| `pnpm fix` (`biome check --write src`, 281 files) | Passed. |
| `pnpm test` (`node tests/run-unit-tests.mjs`) | 167/167 unit tests passed (save v1–v4 migration, export/import, future-slot protection, stale-tab checks, data validation, and spatial/survival rules). |
| `pnpm build` (`vite build && pnpm copy:env`) | Production bundle built cleanly. |

## Unverified scope & residual risks

- Browser E2E (`pnpm test:e2e`) and live playtesting of `SceneView` lifecycle teardown were deferred to the next turn.
- Simplifying `!(rangePx > 0) || !Number.isFinite(rangePx)` to `!(rangePx > 0)` leaves `Infinity` unhandled if an upstream data table ever supplies an infinite range (`NaN`, `0`, and negative numbers remain rejected).

[Selected source diff](selected-source.diff) · [Emberwood repository](https://github.com/jiangmingyang78-beep/my-codex-game1) · [Emberwood MIT license](UPSTREAM-LICENSE)
