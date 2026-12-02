import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeSource,
  buildReport,
  stripCommentsAndStrings,
} from "../metrics/analyze.mjs";

test("stripCommentsAndStrings removes comments and string literals without changing line count", () => {
  const sample = [
    "// if (fake && branch) typeof x",
    "const msg = 'while (true) { catch (e) {} }';",
    "const real = a && b;",
  ].join("\n");

  const stripped = stripCommentsAndStrings(sample);
  assert.equal(stripped.split("\n").length, 3);
  const metrics = analyzeSource(sample);
  assert.equal(metrics.sloc, 2);
  assert.equal(metrics.cyclomatic_complexity, 2); // 1 base + 1 real `&&`
  assert.equal(metrics.runtime_type_guards, 0);
  assert.equal(metrics.silent_failure_branches, 0);
});

test("analyzeSource ignores TypeScript optional annotations and optional chaining as ternary branches", () => {
  const sample = `
    export interface Demo { opt?: number; }
    export function read(d?: Demo): number | undefined {
      return d?.opt;
    }
  `;
  const metrics = analyzeSource(sample);
  assert.equal(metrics.cyclomatic_complexity, 1);
});

test("buildReport covers all 5 paired benchmarks and preserves negative-control boundary guards", () => {
  const report = buildReport();
  assert.equal(report.benchmarks.length, 5);

  const order = report.benchmarks.find((b) => b.benchmark_id === "order_total");
  assert.ok(order);
  assert.ok(order.distilled_antigravity.sloc < order.raw_gpt.sloc);
  assert.equal(order.distilled_antigravity.silent_failure_branches, 0);

  const webhook = report.benchmarks.find(
    (b) => b.benchmark_id === "webhook_payload_boundary",
  );
  assert.ok(webhook);
  assert.equal(webhook.category, "trust_boundary_negative_control");
  // Boundary parser retains all 6 untrusted input guards while internal apply drops redundant checks
  assert.equal(webhook.distilled_antigravity.runtime_type_guards, 6);
  assert.ok(
    webhook.distilled_antigravity.silent_failure_branches <
      webhook.raw_gpt.silent_failure_branches,
  );
  assert.equal(
    report.summary.internal_contracts.distilled_antigravity.silent_failure_branches,
    0,
  );
});
