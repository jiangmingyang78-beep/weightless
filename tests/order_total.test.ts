import assert from "node:assert/strict";
import test from "node:test";
import { calculateOrderTotal as rawTotal } from "../benchmarks/raw_gpt/order_total.ts";
import { calculateOrderTotal as distilledTotal } from "../benchmarks/distilled_antigravity/order_total.ts";

test("order_total: behavioral equivalence on valid inputs", () => {
  const sampleItems = [
    { price: 19.99, qty: 2 },
    { price: 5.5, qty: 3 },
  ];

  assert.equal(rawTotal(sampleItems, 0.1), distilledTotal(sampleItems, 0.1));
  assert.equal(rawTotal([], 0.1), distilledTotal([], 0.1));
});

test("order_total: fault exposure fails loudly after distillation", () => {
  assert.throws(() => {
    // @ts-expect-error Intentional fault injection simulating broken upstream invariant
    distilledTotal(null, 0.1);
  }, TypeError);
});
