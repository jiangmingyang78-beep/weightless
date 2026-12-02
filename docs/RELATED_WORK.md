# Related Work & Theoretical Foundations

Weightless sits at the intersection of empirical AI software engineering, multi-agent self-bias mitigation, and contract-driven software architecture. This document grounds the repository's four Research Questions (RQs) in peer-reviewed literature and large-scale industry studies.

---

## 1. Empirical Studies of AI Code Bloat, Churn, and Delivery Stability

### GitClear (2024–2025) — *AI Copilot Code Quality*
* **Dataset & Scope:** Analyzed **211 million changed lines of code** across 2020–2024 in enterprise and open-source repositories.
* **Key Empirical Findings:**
  * **Moved (refactored) code collapsed** from **24.1%** of changed lines in 2020 to **9.5%** in 2024.
  * **Copy/pasted code rose** to **12.3%** by 2024, surpassing moved/refactored lines for the first time on record.
* **Relevance to Weightless:** Demonstrates that AI coding assistants systematically favor localized, self-contained generation over cross-file reuse and architectural consolidation—the exact structural drift Weightless targets via repository-aware distillation (RQ3, RQ4).

### Google DORA Reports (2024 & 2025) — *Accelerate State of DevOps* / *State of AI-assisted Software Development*
* **2024 Findings:** Reported an estimated **1.5% decrease in delivery throughput** and **7.2% decrease in delivery stability** associated with heavy AI adoption when teams increased batch sizes without commensurate verification controls.
* **2025 Findings:** Reframed AI as an **amplifier** rather than an automatic fix: while delivery throughput turned positive as workflows matured, AI adoption **continued to correlate negatively with delivery stability** in teams lacking strong internal platforms, automated testing, and feedback loops.
* **Relevance to Weightless:** Directly motivates coupling AI code synthesis with **Fail-Fast** runtime behavior and automated CI ratchets (`depcruise`, `check-hygiene`, `validate-data`) rather than letting defensive boilerplate mask defects (RQ2, RQ4).

---

## 2. Limits of Single-Model Self-Correction & Self-Bias

### Huang et al. (ICLR 2024) — *Large Language Models Cannot Self-Correct Reasoning Yet* (`arXiv:2310.01798`)
* **Authors:** Jie Huang, Xinyun Chen, Swaroop Mishra, Huaixiu Steven Zheng, Adams Wei Yu, Xinying Song, Denny Zhou.
* **Key Finding:** Under *intrinsic self-correction* (without external oracle feedback or tool execution), LLMs fail to reliably fix their own reasoning and frequently degrade correct answers into wrong ones.

### Xu et al. (ACL 2024) — *Pride and Prejudice: LLM Amplifies Self-Bias in Self-Refinement* (`arXiv:2402.11436`)
* **Authors:** Wenda Xu, Guanglei Zhu, Xuandong Zhao, Liangming Pan, Lei Li, William Yang Wang.
* **Key Finding:** Formally defines LLM **self-bias**—the tendency of a model to favor its own generated outputs—and shows that iterative self-refinement amplifies this bias rather than removing model-specific blind spots.

### Panickssery, Bowman, & Feng (NeurIPS 2024) — *LLM Evaluators Recognize and Favor Their Own Generations* (`arXiv:2404.13076`)
* **Authors:** Arjun Panickssery, Samuel R. Bowman, Shi Feng.
* **Key Finding:** Models recognize and preferentially score outputs from their own model family over alternative implementations.
* **Relevance to Weightless:** Explains **RQ1 (Heterogeneous vs. Homogeneous Refinement)**. Asking a single generator to "simplify itself" inherits its own risk-aversion prior and self-bias; splitting *divergent synthesis* from *repository-grounded pruning* across distinct agent roles and external verifiers breaks the self-preference loop.

---

## 3. Software Engineering Principles: Contracts, Fail-Fast, and Boundary Parsing

### Bertrand Meyer (1988 / 1997) — *Design by Contract* (*Object-Oriented Software Construction*)
* **Core Principle:** Software modules interact via explicit preconditions, postconditions, and invariants. A violated precondition indicates a bug in the caller, not a condition the callee should silently absorb.

### Jim Shore (IEEE Software, 2004, ed. Martin Fowler) — *Fail Fast*
* **Core Principle:** Defensive fallbacks that swallow unexpected state or guess default values delay failure detection and corrupt downstream state. Failing immediately and visibly at the point of invariant violation drastically lowers fault localization time.

### Alexis King (2019) — *Parse, Don't Validate*
* **Core Principle:** Boolean validators check an invariant and discard the proof, forcing downstream functions to re-check the same inputs defensively. Parsers transform untrusted input *at the system boundary* into constrained types that preserve proof structurally ("make illegal states unrepresentable").
* **Relevance to Weightless:** Directly underpins `rules/antigravity_fail_fast.md`, `rules/trust_boundary_checklist.md`, the `webhook_payload_boundary` negative-control benchmark, and the `SceneView` / `parseEnvelope` distillations in Emberwood (`0e7f842`).

---

## 4. Literature-to-Research-Question Traceability Matrix

| Research Question | Theoretical / Empirical Anchor | Weightless Operationalization |
| :--- | :--- | :--- |
| **RQ1: Heterogeneous vs. Homogeneous Refinement** | Huang et al. (ICLR 2024), Xu et al. (ACL 2024), Panickssery et al. (NeurIPS 2024) | 4-arm protocol comparing single-model self-refinement vs. cross-model `GPT → Antigravity` distillation ([EXPERIMENTAL_PROTOCOL.md](EXPERIMENTAL_PROTOCOL.md)). |
| **RQ2: Minimalism–Resilience Frontier** | Meyer (DbC), Shore (2004 Fail Fast), King (2019 Parse, Don't Validate) | `webhook_payload_boundary.ts` negative control (0% over-pruning), [trust_boundary_checklist.md](../rules/trust_boundary_checklist.md), and [Emberwood `d996e16`](../case-studies/emberwood-d996e16/README.md). |
| **RQ3: Repository-Context Grounding** | GitClear (2024–2025) moved vs. copied code; Shore (2004) | Cross-file invariant checks in [Emberwood `0a5246d`](../case-studies/emberwood-0a5246d/README.md) & [`0e7f842`](../case-studies/emberwood-0e7f842/README.md), plus `scene_lifecycle_bundle.ts`. |
| **RQ4: Longitudinal Context Efficiency & Drift** | GitClear (2024–2025), DORA (2024–2025) delivery stability gap | Monotonic CI ratchets (`check-hygiene.mjs`, `no-circular-runtime`) in [Emberwood `arch-ratchets`](../case-studies/emberwood-arch-ratchets/README.md) & [DUAL_AGENT_HANDOFF_PROTOCOL.md](DUAL_AGENT_HANDOFF_PROTOCOL.md). |

---

## References

- GitClear (2025). *AI Copilot Code Quality: Evaluating 2024's Increased Defect Rate with Data* (2020–2024 dataset, 211M changed lines).
- DORA / Google Cloud (2024, 2025). *Accelerate State of DevOps Report 2024* & *State of AI-assisted Software Development 2025*.
- Huang, J., Chen, X., Mishra, S., Zheng, H. S., Yu, A. W., Song, X., & Zhou, D. (2024). *Large Language Models Cannot Self-Correct Reasoning Yet*. ICLR 2024 (`arXiv:2310.01798`).
- Xu, W., Zhu, G., Zhao, X., Pan, L., Li, L., & Wang, W. Y. (2024). *Pride and Prejudice: LLM Amplifies Self-Bias in Self-Refinement*. ACL 2024 (`arXiv:2402.11436`).
- Panickssery, A., Bowman, S. R., & Feng, S. (2024). *LLM Evaluators Recognize and Favor Their Own Generations*. NeurIPS 2024 (`arXiv:2404.13076`).
- Shore, J. (2004). *Fail Fast*. IEEE Software, 21(5), 21–25 (ed. Martin Fowler).
- Meyer, B. (1997). *Object-Oriented Software Construction* (2nd ed.). Prentice Hall.
- King, A. (2019). *Parse, Don't Validate*.
