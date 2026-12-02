# Trust-Boundary Distillation Checklist

This checklist operationalizes **Research Question 2 (The Minimalism–Resilience Frontier)** so an agentic refiner never removes essential validation while aggressively stripping internal defensive bloat.

---

## Decision Matrix: Prune vs. Preserve vs. Promote

| Signal / Origin | Classification | Action | Example |
| :--- | :--- | :--- | :--- |
| Value originates from `JSON.parse`, `localStorage`, HTTP request body, URL query, CLI `argv`, or file read | **Untrusted External Boundary** | **PRESERVE** strict parsing; return typed `Result` or fail explicitly with diagnostics. Never silently substitute dummy values. | `parseWebhookPayload(raw)` in `webhook_payload_boundary.ts`; `parseEnvelope(raw)` in Emberwood `core/save.ts`. |
| Value is static build/config data (`data/*.json`) | **Static Configuration Boundary** | **PROMOTE** to build-time schema validation (`validate-data.mjs`); keep runtime readers direct. | `combatFeelPresets.json` / `spriteArt.json` checks in Emberwood `d996e16`. |
| Function is an internal module/helper whose callers already hold validated domain types (`OrderItem[]`, `VerifiedWebhook`, `EnemyDef`) | **Internal Contract** | **PRUNE** duplicate `typeof`, `Array.isArray`, `!x`, `Math.max(0, x)` clamping, and `try/catch { return 0; }`. Let invariant violations throw loudly. | `calculateOrderTotal` (`order_total.ts`); `applyVerifiedPayment` (`webhook_payload_boundary.ts`). |
| Object lifecycle uses `ready: boolean` + multiple `T \| null` fields initialized together | **Split Partial State** | **PROMOTE** to an atomic `view: SceneView \| null` bundle with a single `requireView()` guard ("Make Illegal States Unrepresentable"). | `SceneController` (`scene_lifecycle_bundle.ts`); `GameScene.view` in Emberwood `0e7f842`. |
| Startup wires services incrementally via `{} as FullContext` or untyped property bags | **Unchecked Assembly** | **PROMOTE** to staged TypeScript contracts (`Assembly → State → Ready`) so missing wiring fails at compile time. | `survivalEntryStages.d.ts` in Emberwood `d996e16`. |
| Browser/environment capability may legitimately be absent (`AudioContext`, WebGL, `localStorage` quota) | **Host Capability Boundary** | **PRESERVE** explicit capability fallback at the host boundary (`game/runtime/`, `createGame.ts`), isolated from simulation logic. | WebGL → Canvas fallback in `createGame.ts`. |

---

## Pre-Pruning Verification Protocol

Before deleting any defensive branch in a real repository:

1. **Trace all call sites:** Grep every caller across the workspace. If any caller passes `unknown`, `any`, or raw JSON, do **not** prune—insert a parser at that caller's boundary first.
2. **Check silent fallback semantics:** Ask *"If this branch triggers in production, would the user prefer a loud crash in tests or silent data corruption?"*
3. **Add a fault-exposure test:** After pruning, add at least one test verifying that malformed internal input throws explicitly rather than returning `0`, `null`, or `[]`.
