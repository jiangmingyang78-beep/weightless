export interface VerifiedWebhook {
  eventId: string;
  userId: string;
  creditedCents: number;
}

export interface LedgerState {
  processedEvents: Record<string, true>;
  balancesCents: Record<string, number>;
}

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: string };

// Trust boundary preserved: untrusted HTTP/JSON input is strictly parsed, never defaulted.
export function parseWebhookPayload(raw: unknown): ParseResult<VerifiedWebhook> {
  let data: unknown = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return { ok: false, reason: "invalid_json" };
    }
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, reason: "invalid_shape" };
  }
  const record = data as Record<string, unknown>;
  if (typeof record.eventId !== "string" || record.eventId.length === 0) {
    return { ok: false, reason: "invalid_event_id" };
  }
  if (typeof record.userId !== "string" || record.userId.length === 0) {
    return { ok: false, reason: "invalid_user_id" };
  }
  if (
    typeof record.creditedCents !== "number" ||
    !Number.isInteger(record.creditedCents) ||
    record.creditedCents < 0
  ) {
    return { ok: false, reason: "invalid_amount" };
  }
  return {
    ok: true,
    value: {
      eventId: record.eventId,
      userId: record.userId,
      creditedCents: record.creditedCents,
    },
  };
}

// Internal contract distilled: assumes VerifiedWebhook from parseWebhookPayload.
export function applyVerifiedPayment(
  ledger: LedgerState,
  event: VerifiedWebhook,
): LedgerState {
  if (ledger.processedEvents[event.eventId]) return ledger;
  const prev = ledger.balancesCents[event.userId] ?? 0;
  return {
    processedEvents: { ...ledger.processedEvents, [event.eventId]: true },
    balancesCents: { ...ledger.balancesCents, [event.userId]: prev + event.creditedCents },
  };
}
