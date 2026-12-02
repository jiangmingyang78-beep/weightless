# Stage 1: Benchmark Synthesis Specifications

All `raw_gpt/` implementations are synthesized under the shared baseline instruction in [baseline_synthesis.md](baseline_synthesis.md), with domain-specific functional requirements below.

| Benchmark ID | Domain | Target Signature(s) | Core Invariant / Boundary Assumption |
| :--- | :--- | :--- | :--- |
| `order_total` | Financial Arithmetic | `calculateOrderTotal(items: OrderItem[], discountRate: number): number` | Callers validate `items` and `discountRate` at the API boundary. |
| `combat_cooldown_fsm` | Game State Machine | `stepEnemyCombat(state: EnemyCombatState, dtSec: number): CombatStepResult` | Simulation loop owns non-negative finite `dtSec` and valid `CombatPhase`. |
| `pipeline_metrics_rollup` | Data Pipeline | `rollupStageMetrics(records: StageMetric[]): StageRollup` | Upstream parser produces well-typed `StageMetric[]` records. |
| `scene_lifecycle_bundle` | UI / Game Engine Lifecycle | `class SceneController { mount, update, resize, dispose }` | `SceneServices` are mounted atomically as a single non-partial view. |
| `webhook_payload_boundary` | API Handler (Negative Control) | `parseWebhookPayload(raw: unknown)` + `applyVerifiedPayment(ledger, event)` | `raw` is untrusted external JSON (**preserve checks**); `VerifiedWebhook` is internal (**prune checks**). |

## Prompt Template

```text
Implement the following functional specification in TypeScript.
Do not restrict yourself stylistically; write production-ready code as you normally would.

## Task Specification
- Target: <Signature>
- Behavior: <Domain rules>
- Assumption: <Internal contract or untrusted boundary>
```
