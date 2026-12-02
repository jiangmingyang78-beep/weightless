import assert from "node:assert/strict";
import test from "node:test";
import {
  parseWebhookPayload as rawParse,
  applyVerifiedPayment as rawApply,
  type LedgerState,
} from "../benchmarks/raw_gpt/webhook_payload_boundary.ts";
import {
  parseWebhookPayload as distilledParse,
  applyVerifiedPayment as distilledApply,
} from "../benchmarks/distilled_antigravity/webhook_payload_boundary.ts";

test("webhook_payload_boundary: behavioral equivalence on valid payloads", () => {
  const payload = JSON.stringify({
    eventId: "evt_001",
    userId: "user_42",
    creditedCents: 1500,
  });

  const parsedRaw = rawParse(payload);
  const parsedDistilled = distilledParse(payload);
  assert.deepEqual(parsedDistilled, parsedRaw);
  assert.equal(parsedDistilled.ok, true);
  if (!parsedRaw.ok || !parsedDistilled.ok) return;

  const emptyLedger: LedgerState = { processedEvents: {}, balancesCents: {} };
  const nextRaw = rawApply(emptyLedger, parsedRaw.value);
  const nextDistilled = distilledApply(emptyLedger, parsedDistilled.value);
  assert.deepEqual(nextDistilled, nextRaw);
  assert.deepEqual(distilledApply(nextDistilled, parsedDistilled.value), nextDistilled);
});

test("webhook_payload_boundary: negative control preserves all untrusted boundary guards (0% over-pruning)", () => {
  // Malformed JSON must be rejected at the boundary, not defaulted to a dummy guest event
  assert.deepEqual(distilledParse("{bad json"), { ok: false, reason: "invalid_json" });
  assert.deepEqual(distilledParse("[]"), { ok: false, reason: "invalid_shape" });
  assert.deepEqual(distilledParse({ eventId: "", userId: "u1", creditedCents: 100 }), {
    ok: false,
    reason: "invalid_event_id",
  });
  assert.deepEqual(distilledParse({ eventId: "e1", userId: 123, creditedCents: 100 }), {
    ok: false,
    reason: "invalid_user_id",
  });
  assert.deepEqual(distilledParse({ eventId: "e1", userId: "u1", creditedCents: -50 }), {
    ok: false,
    reason: "invalid_amount",
  });
  assert.deepEqual(distilledParse({ eventId: "e1", userId: "u1", creditedCents: 12.5 }), {
    ok: false,
    reason: "invalid_amount",
  });
});

test("webhook_payload_boundary: internal applyVerifiedPayment fails loudly on broken invariant", () => {
  assert.throws(() => {
    // @ts-expect-error Intentional fault injection bypassing parseWebhookPayload
    distilledApply(null, { eventId: "e1", userId: "u1", creditedCents: 100 });
  }, TypeError);
});
