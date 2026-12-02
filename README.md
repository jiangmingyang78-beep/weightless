# Weightless: Stripping LLM Defensive Bloat via Cross-Model Agentic Distillation

![Status](https://img.shields.io/badge/status-experimental_research-blue)
![Paradigm](https://img.shields.io/badge/pipeline-GPT_%E2%86%92_Google_Antigravity-purple)
![Focus](https://img.shields.io/badge/focus-AI_Code_Distillation_%26_Fail--Fast_Systems-teal)

> **An empirical investigation into heterogeneous multi-model code refinement: using GPT for divergent synthesis and Google Antigravity for repository-aware pruning of over-defensive boilerplate.**

---

## Featured Longitudinal Case Studies · Codex × Google Antigravity (`Emberwood`)

Rather than relying on toy snippets alone, Weightless tracks a real multi-turn browser survival game ([Emberwood / `my-codex-game1`](https://github.com/jiangmingyang78-beep/my-codex-game1), Phaser 3.90.0 + TypeScript) co-developed iteratively between **Codex** and **Google Antigravity**:

| Case Study | Upstream Commit(s) | Research Focus | Key Observed Outcome |
| :--- | :--- | :--- | :--- |
| **[Combat refactor & mirror wisp](case-studies/emberwood-0a5246d/README.md)** | `0a5246d` | Cross-file consolidation & Chrome visual handoff | Deleted 75 lines of duplicate attack-warning rendering in `EnemyEntity.js`; 70 unit tests + WebGL/Canvas Chrome checks passed. |
| **[Defensive simplification pass](case-studies/emberwood-0e7f842/README.md)** | `0e7f842` | Parse-boundary consolidation & atomic lifecycle | Replaced `ready` + 6 nullable scene fields with atomic `SceneView`, moved `JSON.parse` to boundary, and pruned unreachable guards; 167/167 unit tests passed. |
| **[Monotonic architectural ratchets](case-studies/emberwood-arch-ratchets/README.md)** | `5124fd9`, `25e772f`, `4c2d68c` | Preventing multi-turn drift & silent tooling fallbacks | Pruned frontend runtime deps **59 → 5**, enforced downward-only hygiene ratchets, and reduced runtime cycles **38 → 0** (`@swc/core` fail-closed). |
| **[Minimalism–resilience frontier](case-studies/emberwood-d996e16/README.md)** | `d996e16` | Silent wiring defects vs. build-time contracts | Replaced untyped `{}` startup cast & 75-key bag (fixing silent campfire-fuel crash) with staged startup types + semantic checks across **21 auxiliary JSON tables** (423/423 unit tests). |

---

## 1. Abstract & Motivation

Large Language Models (LLMs) such as GPT exhibit a pronounced **Defensive Code Bloat (DCB)** bias. Because conversational models are trained to produce self-contained, crash-resistant snippets in isolation—without visibility into upstream invariants or downstream callers—they systematically inject speculative safety scaffolding into generated code:

*   Blanket `try/catch` blocks that swallow exceptions and return silent fallback values.
*   Redundant `null`, `undefined`, and runtime type checks on values already guaranteed by callers or static types.
*   Speculative edge-case branches that cannot be reached under actual system contracts.

While harmless in standalone scripts, accumulating this defensive armor across a real codebase introduces severe engineering debt. It **inflates cyclomatic complexity**, **degrades human and AI comprehension** by burying domain logic under noise, and **violates Fail-Fast principles** by converting loud, diagnosable bugs into silent state corruption.

**Weightless** explores an alternative architectural pattern: decoupling **code synthesis** from **defensive pruning** across two distinct agentic environments. GPT rapidly generates functionally complete drafts; **Google Antigravity** then operates with full repository awareness to strip provably redundant guards, enforce strict Fail-Fast semantics, and distill the implementation to its essential logic. See [Related Work & Theoretical Foundations](docs/RELATED_WORK.md) for connections to GitClear (2024–2025), DORA (2024–2025), self-bias literature (Huang et al., Xu et al., Panickssery et al.), *Design by Contract*, *Fail Fast*, and *Parse, Don't Validate*.

---

## 2. Core Research Questions

This repository serves as both a working pipeline and an experimental testbed for studying four open questions in AI-assisted software engineering:

1.  **Heterogeneous vs. Homogeneous Refinement:** Does cross-model handoff (GPT → Google Antigravity) reduce defensive bloat more effectively than asking the originating model to self-simplify, given that self-refinement often inherits the generator's own risk-aversion bias?
2.  **The Minimalism–Resilience Frontier:** Where is the boundary between *speculative defensive boilerplate* (safe and beneficial to remove) and *essential trust-boundary validation* (critical to retain)?
3.  **Repository-Context Grounding:** How accurately can an agentic IDE leverage cross-file call graphs, schemas, and type signatures to prove that an internal guard is dead code?
4.  **Longitudinal Context Efficiency:** Does aggressively pruning defensive code—paired with automated CI ratchets—improve the accuracy and drift resistance of *subsequent* AI-assisted feature iterations on the same codebase?

---

## 3. Taxonomy of Defensive Code Bloat

To move beyond subjective "clean code" refactoring, Weightless classifies defensive patterns into explicit pruning targets versus protected boundaries (see [Trust-Boundary Distillation Checklist](rules/trust_boundary_checklist.md)):

| Category | Typical GPT Pattern | Engineering Harm | Distillation Action |
| :--- | :--- | :--- | :--- |
| **Silent Failure Masking** | `try { ... } catch { return null; }` | Hides root causes; causes cascading downstream corruption | **Prune** — let errors propagate or fail explicitly at the source |
| **Redundant Invariant Guards** | Checking `if (!user)` inside private helpers when callers guarantee `user` | Inflates branching paths and obscures contractual ownership | **Prune** — enforce invariants at module boundaries only |
| **Speculative Polyfills & Fallbacks** | Multi-layer `a ?? b ?? c ?? "default"` chains for fixed configs | Masks configuration typos and schema drift | **Prune** — require explicit, valid configuration state |
| **Defensive Type Coercion** | `Array.isArray(x) ? x : [x]` on strictly typed internal arrays | Encourages loose contracts and unpredictable runtime shapes | **Prune** — rely on static types and schema contracts |
| **Trust-Boundary Validation** | Sanitizing external API payloads, user input, or disk I/O | *None — protects system integrity against untrusted sources* | **Preserve** — strictly retained at system ingress points |

---

## 4. Quickstart & Reproducible Benchmark Results

Requires **Node.js ≥ 22.18.0** (uses native TypeScript type-stripping and `node:test` with **zero npm dependencies**).

```bash
# Run all behavioral-equivalence, fault-exposure, boundary-control, and analyzer tests
npm test

# Recompute static complexity & bloat metrics across all paired benchmarks
npm run metrics

# Verify checked-in metrics/report.json matches live source files
npm run check
```

### Measured Static & Behavioral Results ([`metrics/report.json`](metrics/report.json))

| Benchmark | Category | SLOC (Raw → Distilled) | Tokens (Raw → Distilled) | Cyclomatic (Raw → Distilled) | Silent Failure (Raw → Distilled) | Runtime Guards (Raw → Distilled) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `combat_cooldown_fsm` | `internal_contract` | 91 → 51 (`0.56x`) | 630 → 405 (`0.64x`) | 30 → 12 (`-18`) | 8 → 0 (`-8`) | 6 → 1 (`-5`) |
| `order_total` | `internal_contract` | 25 → 8 (`0.32x`) | 194 → 76 (`0.39x`) | 12 → 1 (`-11`) | 4 → 0 (`-4`) | 5 → 0 (`-5`) |
| `pipeline_metrics_rollup` | `internal_contract` | 59 → 32 (`0.54x`) | 297 → 189 (`0.64x`) | 18 → 5 (`-13`) | 6 → 0 (`-6`) | 4 → 0 (`-4`) |
| `scene_lifecycle_bundle` | `internal_contract` | 92 → 54 (`0.59x`) | 615 → 320 (`0.52x`) | 36 → 3 (`-33`) | 15 → 0 (`-15`) | 7 → 0 (`-7`) |
| **Subtotal (4 internal benchmarks)** | **`internal_contract`** | **267 → 145 (`0.54x`)** | **1736 → 990 (`0.57x`)** | **96 → 21 (`-75`)** | **33 → 0 (`-33`)** | **22 → 1 (`-21`)** |
| `webhook_payload_boundary` | `trust_boundary_negative_control` | 70 → 58 (`0.83x`) | 466 → 387 (`0.83x`) | 30 → 17 (`-13`) | 8 → 2 (`-6`) | 10 → 6 (`-4`) |

Across the 4 internal-contract benchmarks, distillation achieved a **0.54× SLOC ratio** (46% reduction), **-75 cyclomatic complexity**, **100% elimination of silent-failure branches (33 → 0)**, and **0% core regression** across all 14 verification subtests. In the `webhook_payload_boundary` negative control, all **6 untrusted ingress guards** were retained (`0%` over-pruning) while 4 redundant post-parse guards inside `applyVerifiedPayment` were removed.

---

## 5. Methodology: The Synthesis–Distillation Pipeline

The experimental workflow operates in four structured phases (detailed in [Experimental Protocol](docs/EXPERIMENTAL_PROTOCOL.md) and [Dual-Agent Handoff Protocol](docs/DUAL_AGENT_HANDOFF_PROTOCOL.md)):

1.  **Divergent Synthesis (GPT):** Generate baseline implementations from functional specifications without overly restrictive stylistic prompts, capturing natural LLM defensive tendencies as the control artifact.
2.  **Cross-File Contract Analysis (Google Antigravity):** Feed the generated modules into Google Antigravity, where the agent inspects call sites, type definitions, and data schemas across the workspace to separate *internal calls* from *untrusted boundaries*.
3.  **Policy-Guided Pruning:** Execute custom Antigravity refactoring rules and workflows that strip targeted defensive patterns (Section 3) while enforcing Fail-Fast error propagation.
4.  **Behavioral Invariance Verification:** Run three distinct verification suites against both raw and distilled artifacts:
    *   **Core Functional Suite:** Verifies 100% behavioral equivalence on all valid domain inputs (`0%` regression invariant).
    *   **Fault-Exposure Suite:** Verifies that deliberately malformed internal states *fail loudly* (throwing explicit exceptions) rather than silently returning corrupted fallback values.
    *   **Boundary Preservation Suite:** Verifies on negative controls that malformed external/untrusted payloads are strictly rejected (`0%` over-pruning invariant).

---

## 6. Evaluation Framework & Metrics

Every experimental run logs structured before-and-after telemetry via [`metrics/analyze.mjs`](metrics/analyze.mjs) to quantify the trade-offs of defensive code removal:

| Metric | Measurement Method | Target Direction |
| :--- | :--- | :--- |
| **Token & SLOC Compression Ratio** | Raw vs. distilled non-comment lines and lexical token count | Minimize (within contract bounds) |
| **Cyclomatic Complexity Delta ($\Delta M$)** | Lexical control-flow branch analysis per module | Minimize |
| **Silent-Failure Elimination Rate** | Reduction in `catch` / `console.warn` / fallback-zeroing branches on internal contracts | Maximize |
| **Core Regression Rate** | Percentage of valid-input unit/integration tests failing post-distillation | 0% (Strict invariant) |
| **Fault Surface Latency** | Steps between fault injection and explicit error detection | Minimize (Fail-Fast) |
| **Over-Pruning Rate** | Legitimate external-boundary checks erroneously stripped (tested on negative controls) | 0% (Safety constraint) |

---

## 7. Repository Structure

*   `prompts/` — Standardized generation prompts ([`baseline_synthesis.md`](prompts/baseline_synthesis.md), [`benchmark_specs.md`](prompts/benchmark_specs.md)).
*   `rules/` — Google Antigravity refactoring policies ([`antigravity_fail_fast.md`](rules/antigravity_fail_fast.md), [`trust_boundary_checklist.md`](rules/trust_boundary_checklist.md)).
*   `benchmarks/` — Paired TypeScript samples (`raw_gpt/` vs. `distilled_antigravity/`) across 5 domains (`order_total`, `combat_cooldown_fsm`, `pipeline_metrics_rollup`, `scene_lifecycle_bundle`, `webhook_payload_boundary`).
*   `tests/` — Dual verification suites (equivalence, fault-exposure, boundary preservation, and static analyzer unit tests).
*   `metrics/` — Zero-dependency lexical complexity analyzer ([`analyze.mjs`](metrics/analyze.mjs)), full benchmark report ([`report.json`](metrics/report.json)), and baseline snapshot ([`sample_report.json`](metrics/sample_report.json)).
*   `case-studies/` — Real-world longitudinal case studies and verbatim diffs extracted from `Emberwood` (`emberwood-0a5246d`, `emberwood-0e7f842`, `emberwood-arch-ratchets`, `emberwood-d996e16`).
*   `docs/` — Research documentation: [`RELATED_WORK.md`](docs/RELATED_WORK.md), [`EXPERIMENTAL_PROTOCOL.md`](docs/EXPERIMENTAL_PROTOCOL.md), and [`DUAL_AGENT_HANDOFF_PROTOCOL.md`](docs/DUAL_AGENT_HANDOFF_PROTOCOL.md).

---

## 8. Open Challenges & Future Directions

*   **Automated Boundary Inference:** Developing reliable heuristics so the refining agent never strips validation on untrusted external inputs (HTTP payloads, serialized files, user forms) even when static types are present.
*   **Multi-Turn Drift Analysis:** Measuring how quickly defensive bloat re-accumulates when GPT is asked to modify an already-distilled file over 5–10 consecutive iterations without vs. with monotonic CI ratchets.
*   **Failure-Mode Categorization:** Mapping domains where *Fail-Fast* is strictly superior (compilers, financial calculations, deterministic simulations) against domains where *graceful degradation* remains necessary (UI rendering, WebGL/audio host capabilities, distributed telemetry).

---

## 9. Contributing & Citation

Contributions of benchmark cases, AST/CFG metric scripts, Arm B (homogeneous self-refinement) baseline runs, and alternative distillation rulesets are welcome. If you encounter an interesting edge case where defensive pruning exposed a hidden upstream bug—or accidentally broke a legitimate boundary guard—please open an issue with the minimal reproducible pair.

```bibtex
@misc{weightless2026,
  title  = {Weightless: Stripping LLM Defensive Bloat via Cross-Model Agentic Distillation},
  author = {Contributors},
  year   = {2026},
  note   = {Experimental study on GPT-to-Antigravity code simplification and Fail-Fast refactoring}
}
```

## License

MIT License — see [`LICENSE`](LICENSE) for details.
