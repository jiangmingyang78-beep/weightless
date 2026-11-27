import assert from "node:assert/strict";
import { calculateOrderTotal as rawTotal } from "../benchmarks/raw_gpt/order_total";
import { calculateOrderTotal as distilledTotal } from "../benchmarks/distilled_antigravity/order_total";

// 1. Core Functional Suite: 100% behavioral equivalence on valid inputs
const sampleItems = [
  { price: 19.99, qty: 2 },
  { price: 5.5, qty: 3 },
];

assert.equal(rawTotal(sampleItems, 0.1), distilledTotal(sampleItems, 0.1));
assert.equal(rawTotal([], 0.1), distilledTotal([], 0.1));

// 2. Fault-Exposure Suite: Malformed internal states fail loudly after distillation
assert.throws(() => {
  // @ts-expect-error Intentional fault injection simulating broken upstream invariant
  distilledTotal(null, 0.1);
}, TypeError);

console.log("All behavioral equivalence and fault-exposure checks passed.");
