import assert from "node:assert/strict";
import test from "node:test";
import { rollupStageMetrics as rawRollup } from "../benchmarks/raw_gpt/pipeline_metrics_rollup.ts";
import { rollupStageMetrics as distilledRollup } from "../benchmarks/distilled_antigravity/pipeline_metrics_rollup.ts";

test("pipeline_metrics_rollup: behavioral equivalence on valid inputs", () => {
  const sample = [
    { stage: "parse", durationMs: 12.4, failed: false },
    { stage: "validate", durationMs: 8.1, failed: true },
    { stage: "emit", durationMs: 25.0, failed: false },
  ];

  assert.deepEqual(distilledRollup(sample), rawRollup(sample));
  assert.deepEqual(distilledRollup([]), rawRollup([]));
});

test("pipeline_metrics_rollup: fault exposure fails loudly on broken contracts", () => {
  // Raw GPT silently returns zero rollup on null
  // @ts-expect-error Intentional fault injection simulating broken upstream contract
  assert.equal(rawRollup(null).count, 0);

  // Distilled Antigravity throws TypeError immediately
  assert.throws(() => {
    // @ts-expect-error Intentional fault injection simulating broken upstream contract
    distilledRollup(null);
  }, TypeError);

  assert.throws(() => {
    // @ts-expect-error Intentional fault injection simulating corrupted item inside array
    distilledRollup([null]);
  }, TypeError);
});
