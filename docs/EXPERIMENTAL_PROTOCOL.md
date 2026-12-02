# Experimental Protocol & Evaluation Design

This document specifies how Weightless evaluates defensive-code distillation reproducibly across both **controlled micro-benchmarks** (`benchmarks/`) and **longitudinal repository case studies** (`case-studies/`).

---

## 1. Controlled Four-Arm Study Design

To isolate the effect of cross-model handoff and repository-aware tooling from prompt engineering alone, controlled runs compare four experimental arms starting from identical task specifications (`prompts/benchmark_specs.md`):

| Arm | Synthesis Model | Refinement / Verification Agent | Purpose |
| :--- | :--- | :--- | :--- |
| **Arm A (Baseline)** | GPT (unconstrained synthesis) | None | Captures natural defensive boilerplate baseline (`benchmarks/raw_gpt/`). |
| **Arm B (Homogeneous Self-Refine)** | GPT | Same GPT model prompted with `rules/antigravity_fail_fast.md` | Controls for prompt-level instruction alone without cross-model or IDE graph context (tests RQ1). |
| **Arm C (Heterogeneous Distillation)** | GPT | Google Antigravity with workspace call-site & type context | Evaluates cross-model distillation (`benchmarks/distilled_antigravity/`). |
| **Arm D (Distillation + Ratchet CI)** | GPT / Codex | Antigravity + monotonic CI gates (`check-hygiene`, `depcruise`, `validate-data`) | Measures multi-turn bloat re-accumulation across $N \ge 5$ consecutive feature turns (tests RQ4). |

*Current repository status:* The repository ships runnable paired artifacts and deterministic verification suites for **Arm A** (`benchmarks/raw_gpt/`) and **Arm C** (`benchmarks/distilled_antigravity/`). **Arm B** and multi-turn **Arm D** synthetic runs are defined here as the replication protocol for controlled follow-up experiments.

---

## 2. Operational Metric Definitions (`metrics/analyze.mjs`)

All static metrics are computed deterministically by `metrics/analyze.mjs` after lexically stripping `//` comments, `/* ... */` block comments, and string/template contents:

1. **SLOC (Source Lines of Code):** Count of non-empty lines remaining after comment stripping.
   $$\text{SLOC Compression Ratio} = \frac{\text{SLOC}_{\text{distilled}}}{\text{SLOC}_{\text{raw}}}$$
2. **Token Count:** Lexical count of identifiers, numeric literals, string literals, operators, and punctuation tokens.
3. **Cyclomatic Complexity ($M$):**
   $$M = 1 + \left|\{\texttt{if}, \texttt{for}, \texttt{while}, \texttt{case}, \texttt{catch}\}\right| + \left|\{\texttt{\&\&}, \texttt{||}, \texttt{??}\}\right| + \left|\{\text{ternary } \texttt{?}\}\right|$$
   *(Optional chaining `?.` and TypeScript optional property/parameter annotations `?:` are explicitly excluded from ternary `?` counting.)*
4. **Silent-Failure Surface ($\text{SFB}$):** Lexical count of `catch` keywords, `console.warn`/`console.error` calls, nullish coalescing `??`, and zero-masking `|| 0` fallbacks.
   *Construct note:* At an explicit parse boundary (such as `webhook_payload_boundary.ts`), a `try/catch` that returns `{ ok: false, reason: "invalid_json" }` or a dictionary default `balances[userId] ?? 0` is **legitimate boundary or domain semantics**, not silent corruption. `metrics/report.json` therefore reports `internal_contracts` separately from `trust_boundary_controls`.
5. **Runtime Type Guards ($\text{RTG}$):** Count of `typeof`, `Array.isArray`, `Number.isNaN`, `Number.isFinite`, and `instanceof`.
6. **Dynamic Invariance Checks (`node --test tests/*.test.ts`):**
   * **Core Regression Rate:** Must equal **0%** across all valid-input equivalence tests.
   * **Fault-Exposure Assertion:** Broken internal states must throw explicit exceptions (`TypeError`, `RangeError`, or `Error`) instead of returning silent fallback values.
   * **Over-Pruning Rate (Negative Control):** Must equal **0%** across untrusted-input boundary assertions in `tests/webhook_payload_boundary.test.ts`.

---

## 3. Threats to Validity

| Validity Dimension | Threat | Mitigation / Honest Bound |
| :--- | :--- | :--- |
| **Construct Validity** | Lexical regex counting approximates AST cyclomatic complexity and treats boundary `catch` / `?? 0` identically to silent masking. | Comments/strings and TS `?.`/`?:` are stripped lexically; unit tests (`tests/analyze_metrics.test.ts`) verify edge cases; negative controls are reported in a separate summary bucket. |
| **Internal Validity** | Real-world Emberwood commits (`0a5246d`, `0e7f842`, `arch-ratchets`, `d996e16`) occurred during live game development with multiple concurrent goals, not in a blinded RCT. | Case studies explicitly label observational scope and note where single-model baselines were not run. |
| **External Validity** | Synthetic benchmarks are small TypeScript modules (8–92 SLOC) and may not represent distributed systems or weakly typed languages. | Balanced by longitudinal case studies from a 450+ file Phaser/TypeScript codebase (`my-codex-game1`). |
| **Conclusion Validity** | Comparing only Arm A vs. Arm C in the shipped benchmarks demonstrates the structural gap between raw synthesis and distilled code, not statistical superiority over Arm B across prompts. | Protocol explicitly specifies Arm B (self-refine) and multi-turn Arm D for comparative significance testing. |
