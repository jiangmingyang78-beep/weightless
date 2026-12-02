# Emberwood minimalism–resilience frontier · Silent wiring defect & build-time validation

This case documents commit `d996e16ff370d8edfd50968165ff2a5d762a130d` (`fix(survival): harden startup and data validation`, 2026-12-02) in Emberwood (`my-codex-game1`). It provides a concrete empirical anchor for **Research Question 2 (The Minimalism–Resilience Frontier)**: distinguishing where runtime defensive fallbacks mask real bugs versus where compile-time and build-time contracts eliminate them without runtime bloat.

## The production wiring defect

In Survival mode, clicking a fuel button in the camp panel failed in production despite passing `tsc --noEmit` and **402/402 unit tests**:

1. `src/frontend/src/survival/main.js` cast an initially empty object `{}` directly to the full `SurvivalRunContext` type, disabling type-checking of startup assembly order.
2. `src/frontend/src/survival/survivalEntryLaunch.js` constructed a fresh parameter bag when calling `bindSurvivalInputs`, supplying **74 keys** where `inputBindings.js` consumed **75**—omitting `canReachCell`.
3. `inputBindings.js` wrapped the lookup in a deferred closure `(cell) => deps.canReachCell(cell)` and passed it to `inputCampPanels.js`.
4. Startup and opening the panel succeeded; clicking a fuel item threw `deps.canReachCell is not a function` at runtime.

## Why defensive fallback would have been the wrong fix

A typical LLM defensive patch at the call site—`deps.canReachCell?.(cell) ?? false`—would have suppressed the `TypeError` and silently turned campfire fueling into a no-op whenever the player clicked wood, converting a loud wiring defect into silent broken gameplay.

## What changed (contract-aligned hardening)

1. **Staged startup contracts (`survivalEntryStages.d.ts`, `main.js`, `survivalEntryLaunch.js`, `inputBindings.js`):**
   Split the monolithic context assertion into staged types (`SurvivalEntryAssembly` → state initialization → farming wiring → `launchSurvivalEntry`), replaced the 75-key untyped bag with explicit `campReach` and required `canvas` checks before binding input, and kept `clearRaidPaths` deferred lookup intact for dev hot-reload.
2. **Build-time semantic validation (`scripts/validate-data.mjs`, `scripts/data-validation/*.ts`):**
   Extended build-time data validation to cover **21 auxiliary JSON tables** (textures, frame bounds, palette symbols, particle/audio enums, spawn/reward IDs, and tech prerequisites) so malformed static assets fail during `pnpm validate:data` rather than requiring runtime guards in Phaser render loops.

## What was checked

| Check | Result |
| --- | --- |
| Build-time data gate (`pnpm validate:data`) | Verified 21 auxiliary tables; explicitly tested against **11 syntax-valid malformed JSON fixtures** (missing PNG, out-of-range frames, invalid palette symbols, invalid effect enums, unknown enemy IDs, duplicate stages)—all 11 were rejected with exit code 1 and file/field diagnostics. |
| Unit tests (`pnpm test`) | **423/423** passed (including 21/21 new auxiliary data tests). |
| Static & architecture gates | `pnpm typecheck`, `pnpm check`, `pnpm fix`, `pnpm depcruise`, `pnpm check:hygiene`, `pnpm build`, `pnpm check:production`, and bundle budgets all passed. |
| Browser checks (historical P2 startup verification) | Development Chrome verified missing `#game` canvas throws explicitly before input binding and hot-reload preserves `clearRaidPaths`; production Chrome verified hearth fueling and world switching. |

[Selected source diff](selected-source.diff) · [Emberwood repository](https://github.com/jiangmingyang78-beep/my-codex-game1) · [Emberwood MIT license](UPSTREAM-LICENSE)
