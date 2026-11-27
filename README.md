# Weightless: Stripping LLM Defensive Bloat via Cross-Model Agentic Distillation

![Status](https://img.shields.io/badge/status-experimental_research-blue)
![Paradigm](https://img.shields.io/badge/pipeline-GPT_%E2%86%92_Google_Antigravity-purple)
![Focus](https://img.shields.io/badge/focus-AI_Code_Distillation_%26_Fail--Fast_Systems-teal)

> **An empirical investigation into heterogeneous multi-model code refinement: using GPT for divergent synthesis and Google Antigravity for repository-aware pruning of over-defensive boilerplate.**

---

## Featured case study · Codex × Google Antigravity

**Emberwood combat refactor (`0a5246d`).** Codex helped develop the game and its combat feedback. Antigravity consolidated overlapping attack-warning rendering and checked which defensive handling could be replaced by explicit contracts. Codex then checked the mirror wisp's retained aura in Chrome with WebGL and Canvas.

The duplicate renderer removal deleted 75 lines from `EnemyEntity.js`. The resulting snapshot passed 70 unit tests and a production build. The browser check also verified that the aura follows the wisp and disappears on defeat.

[Read the case study and inspect the source diff](case-studies/emberwood-0a5246d/README.md)

---

## 1. Abstract & Motivation

Large Language Models (LLMs) such as GPT exhibit a pronounced **Defensive Code Bloat (DCB)** bias. Because conversational models are trained to produce self-contained, crash-resistant snippets in isolation—without visibility into upstream invariants or downstream callers—they systematically inject speculative safety scaffolding into generated code:

*   Blanket `try/catch` blocks that swallow exceptions and return silent fallback values.
*   Redundant `null`, `undefined`, and runtime type checks on values already guaranteed by callers or static types.
*   Speculative edge-case branches that cannot be reached under actual system contracts.

While harmless in standalone scripts, accumulating this defensive armor across a real codebase introduces severe engineering debt. It **inflates cyclomatic complexity**, **degrades human and AI comprehension** by burying domain logic under noise, and **violates Fail-Fast principles** by converting loud, diagnosable bugs into silent state corruption.

**Weightless** explores an alternative architectural pattern: decoupling **code synthesis** from **defensive pruning** across two distinct agentic environments. GPT rapidly generates functionally complete drafts; **Google Antigravity** then operates with full repository awareness to strip provably redundant guards, enforce strict Fail-Fast semantics, and distill the implementation to its essential logic.

---

## 2. Core Research Questions

This repository serves as both a working pipeline and an experimental testbed for studying four open questions in AI-assisted software engineering:

1.  **Heterogeneous vs. Homogeneous Refinement:** Does cross-model handoff (GPT → Google Antigravity) reduce defensive bloat more effectively than asking the originating model to self-simplify, given that self-refinement often inherits the generator's own risk-aversion bias?
2.  **The Minimalism–Resilience Frontier:** Where is the boundary between *speculative defensive boilerplate* (safe and beneficial to remove) and *essential trust-boundary validation* (critical to retain)?
3.  **Repository-Context Grounding:** How accurately can an agentic IDE leverage cross-file call graphs, schemas, and type signatures to prove that an internal guard is dead code?
4.  **Longitudinal Context Efficiency:** Does aggressively pruning defensive code improve the accuracy and token efficiency of *subsequent* AI-assisted feature iterations on the same codebase?

---

## 3. Taxonomy of Defensive Code Bloat

To move beyond subjective "clean code" refactoring, Weightless classifies defensive patterns into explicit pruning targets versus protected boundaries:

| Category | Typical GPT Pattern | Engineering Harm | Distillation Action |
| :--- | :--- | :--- | :--- |
| **Silent Failure Masking** | `try { ... } catch { return null; }` | Hides root causes; causes cascading downstream corruption | **Prune** — let errors propagate or fail explicitly at the source |
| **Redundant Invariant Guards** | Checking `if (!user)` inside private helpers when callers guarantee `user` | Inflates branching paths and obscures contractual ownership | **Prune** — enforce invariants at module boundaries only |
| **Speculative Polyfills & Fallbacks** | Multi-layer `a ?? b ?? c ?? "default"` chains for fixed configs | Masks configuration typos and schema drift | **Prune** — require explicit, valid configuration state |
| **Defensive Type Coercion** | `Array.isArray(x) ? x : [x]` on strictly typed internal arrays | Encourages loose contracts and unpredictable runtime shapes | **Prune** — rely on static types and schema contracts |
| **Trust-Boundary Validation** | Sanitizing external API payloads, user input, or disk I/O | *None — protects system integrity against untrusted sources* | **Preserve** — strictly retained at system ingress points |

---

## 4. Illustrative Example: Before & After Distillation

### Stage 1: Raw GPT Output (Over-Defensive)
```typescript
export function calculateOrderTotal(items: OrderItem[], discountRate: number): number {
  if (!items || !Array.isArray(items) || items.length === 0) {
    console.warn("Invalid or empty items array provided; returning 0.");
    return 0;
  }

  const safeDiscount =
    typeof discountRate === "number" && !Number.isNaN(discountRate)
      ? Math.min(Math.max(discountRate, 0), 1)
      : 0;

  let subtotal = 0;
  for (const item of items) {
    try {
      if (item && typeof item.price === "number" && typeof item.qty === "number") {
        subtotal += Math.max(0, item.price) * Math.max(0, item.qty);
      }
    } catch (err) {
      console.error("Failed to process item, skipping:", err);
    }
  }

  return Number((subtotal * (1 - safeDiscount)).toFixed(2)) || 0;
}
```
*Observed issues:* Silently clamps invalid negative discounts instead of flagging upstream bugs; silently skips malformed items; wraps pure arithmetic in `try/catch`; duplicates checks already enforced by TypeScript and upstream schema validation.

### Stage 2: Google Antigravity Distilled Output (Fail-Fast & Contract-Aligned)
```typescript
export function calculateOrderTotal(items: OrderItem[], discountRate: number): number {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return Number((subtotal * (1 - discountRate)).toFixed(2));
}
```
*Distillation rationale:* Verified across repository call sites that `items` and `discountRate` are validated at the API ingress boundary. Stripping speculative guards reduces the function from 22 lines (cyclomatic complexity 9) to 4 lines (cyclomatic complexity 1), while ensuring any broken upstream invariant surfaces immediately during testing.

---

## 5. Methodology: The Synthesis–Distillation Pipeline

The experimental workflow operates in four structured phases:

1.  **Divergent Synthesis (GPT):** Generate baseline implementations from functional specifications without overly restrictive stylistic prompts, capturing natural LLM defensive tendencies as the control artifact.
2.  **Cross-File Contract Analysis (Google Antigravity):** Feed the generated modules into Google Antigravity, where the agent inspects call sites, type definitions, and data schemas across the workspace to separate *internal calls* from *untrusted boundaries*.
3.  **Policy-Guided Pruning:** Execute custom Antigravity refactoring rules and workflows that strip targeted defensive patterns (Section 3) while enforcing Fail-Fast error propagation.
4.  **Behavioral Invariance Verification:** Run two distinct test suites against both raw and distilled artifacts:
    *   **Core Functional Suite:** Verifies 100% behavioral equivalence on all valid domain inputs.
    *   **Fault-Exposure Suite:** Verifies that deliberately malformed internal states *fail loudly* (throwing explicit exceptions) rather than silently returning corrupted fallback values.

---

## 6. Evaluation Framework & Metrics

Every experimental run logs structured before-and-after telemetry to quantify the trade-offs of defensive code removal:

| Metric | Measurement Method | Target Direction |
| :--- | :--- | :--- |
| **Token & LOC Compression Ratio** | Raw vs. distilled non-comment lines and tokenizer count | Minimize |
| **Cyclomatic Complexity Delta ($\Delta M$)** | Static AST branch analysis per function | Minimize |
| **Silent-Failure Elimination Rate** | Count of exception-swallowing / fallback branches removed | Maximize |
| **Core Regression Rate** | Percentage of valid-input unit/integration tests failing post-distillation | 0% (Strict invariant) |
| **Fault Surface Latency** | Steps between fault injection and explicit error detection | Minimize (Fail-Fast) |
| **Over-Pruning Rate** | Count of legitimate external-boundary checks erroneously stripped | 0% (Safety constraint) |

---

## 7. Repository Structure

*   `prompts/` — Standardized generation prompts used to produce baseline GPT implementations.
*   `rules/` — Google Antigravity refactoring rulesets and Fail-Fast distillation policies.
*   `benchmarks/` — Paired code samples (`raw_gpt/` vs. `distilled_antigravity/`) across multiple domains (data pipelines, state machines, API handlers, game logic).
*   `tests/` — Dual verification suites covering valid-path equivalence and fault-exposure assertions.
*   `metrics/` — AST analysis scripts and complexity comparison reports.

---

## 8. Open Challenges & Future Directions

*   **Automated Boundary Inference:** Developing reliable heuristics so the refining agent never strips validation on untrusted external inputs (HTTP payloads, serialized files, user forms) even when static types are present.
*   **Multi-Turn Drift Analysis:** Measuring how quickly defensive bloat re-accumulates when GPT is asked to modify an already-distilled file over 5–10 consecutive iterations.
*   **Failure-Mode Categorization:** Mapping domains where *Fail-Fast* is strictly superior (compilers, financial calculations, deterministic simulations) against domains where *graceful degradation* remains necessary (UI rendering, distributed telemetry).

---

## 9. Contributing & Citation

Contributions of benchmark cases, AST metric scripts, and alternative distillation rulesets are welcome. If you encounter an interesting edge case where defensive pruning exposed a hidden upstream bug—or accidentally broke a legitimate boundary guard—please open an issue with the minimal reproducible pair.

```bibtex
@misc{weightless2026,
  title  = {Weightless: Stripping LLM Defensive Bloat via Cross-Model Agentic Distillation},
  author = {Contributors},
  year   = {2026},
  note   = {Experimental study on GPT-to-Antigravity code simplification and Fail-Fast refactoring}
}
```

## License

MIT License — see `LICENSE` for details.
