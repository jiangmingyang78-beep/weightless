# Dual-Agent Handoff Protocol (Codex ↔ Google Antigravity)

Longitudinal work in the Emberwood repository (`my-codex-game1`) revealed that cross-model code quality depends as much on **handoff state discipline** as on individual model prompts. Without structured handoffs and automated ratchets, each agent turn either duplicates earlier checks or silently erodes prior simplifications.

---

## 1. Asymmetric Role Specialization

| Agent Role | Strengths | Assigned Responsibilities |
| :--- | :--- | :--- |
| **Synthesis / Feature Agent (e.g., Codex)** | Fast end-to-end feature scaffolding, test expansion, browser reproduction, localized bug fixes | Implement gameplay/UI features, reproduce defects in real browser sessions, write regression specs, update handoff records. |
| **Distillation / Architecture Agent (e.g., Google Antigravity)** | Cross-file contract inspection, dead-code/cycle elimination, boundary consolidation | Audit defensive bloat, enforce `game → core/systems → data` layering, collapse partial flags into atomic bundles, tighten CI ratchets. |

**Non-overwrite rule:** Neither agent reverts or overwrites verified work from the other agent's immediately preceding turn without explicit maintainer confirmation.

---

## 2. Two-Tier Handoff Artifacts

Emberwood separates *cross-turn continuity* from *deep auditability* using two synchronized Markdown files:

1. **Compact Baton (`docs/HANDOFF.md`, strictly ≤ 60 lines):**
   - **Tool & Changed Files:** Files touched + current line counts (flagging any file ≥ 240 lines for split planning).
   - **Verified Items:** Exact commands run, unit/E2E pass counts, and tested scenarios.
   - **Unverified & Known Risks:** Explicit list of deferred checks (e.g., mobile hardware, Firefox/WebKit, long sessions) so the next agent does not assume coverage.
   - **Locked Interfaces & Constraints:** Public exports, `WeakMap` state ownership, save versions, and contracts that must not break.
   - **Next Turn Tasks:** 1–2 concrete, ordered next actions.
2. **Standalone Evidence Packet (`docs/AI_HANDOFF.md`):**
   - Self-contained brief suitable for pasting into a web assistant: task, baseline commit, uncommitted changes, reproduction commands, acceptance criteria, minimal source excerpts, and test results.

---

## 3. Automated CI Ratchets Against Drift

Instead of relying solely on prompt reminders ("keep code clean"), Emberwood encodes architectural invariants as **fail-closed build gates**:

1. **Runtime Cycle Gate (`dependency-cruiser` + `@swc/core`):**
   - `require("@swc/core")` up front so parser failures fail closed instead of silently miscounting TypeScript type edges.
   - `no-circular-runtime` error rule + `depcruise-budget.json` pinned at `0` warnings.
2. **Monotonic Hygiene Ratchet (`check-hygiene.mjs` + `hygiene-baseline.json`):**
   - Scans `src/frontend/src/` for files > 300 lines, TypeScript escape hatches (`as any`, bare `@ts-ignore`/`@ts-expect-error`), and empty `catch {}` blocks.
   - Only allows baseline counts to move downward (`Math.min(cur, prev)`).
3. **Dead-Code Gate (`knip`):**
   - Prevents unused files, dependencies, and orphaned exports from accumulating after refactors.
4. **Build-Time Data Gate (`validate-data.mjs`):**
   - Validates 20 core game tables and 21 auxiliary JSON tables at build time (references, enums, palette symbols, frame bounds), eliminating the need for speculative runtime guards inside render loops.
5. **Bundle Size Ceiling (`check-bundle-budget.mjs`):**
   - Enforces gzip-9 total and largest-chunk ceilings so new abstractions or dependencies cannot quietly bloat client delivery.
