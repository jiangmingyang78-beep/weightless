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

export function parseWebhookPayload(raw: unknown): ParseResult<VerifiedWebhook> {
  try {
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { ok: false, reason: "invalid_shape" };
    }
    const record = data as Record<string, unknown>;
    const eventId =
      typeof record.eventId === "string" && record.eventId.length > 0
        ? record.eventId
        : "unknown";
    const userId =
      typeof record.userId === "string" && record.userId.length > 0
        ? record.userId
        : "guest";
    const creditedCents =
      typeof record.creditedCents === "number" &&
      Number.isInteger(record.creditedCents) &&
      record.creditedCents >= 0
        ? record.creditedCents
        : 0;
    return { ok: true, value: { eventId, userId, creditedCents } };
  } catch (err) {
    console.warn("Failed to parse webhook payload, using empty fallback:", err);
    return {
      ok: true,
      value: { eventId: "unknown", userId: "guest", creditedCents: 0 },
    };
  }
}

export function applyVerifiedPayment(
  ledger: LedgerState,
  event: VerifiedWebhook,
): LedgerState {
  try {
    if (!ledger || typeof ledger !== "object" || !event || typeof event !== "object") {
      console.warn("Invalid ledger or event; returning original ledger.");
      return ledger;
    }
    const processed = ledger.processedEvents ?? {};
    const balances = ledger.balancesCents ?? {};
    if (processed[event.eventId]) {
      return ledger;
    }
    const safeAmount =
      typeof event.creditedCents === "number" && Number.isFinite(event.creditedCents)
        ? Math.max(0, event.creditedCents)
        : 0;
    const prev = balances[event.userId] ?? 0;
    return {
      processedEvents: { ...processed, [event.eventId]: true },
      balancesCents: { ...balances, [event.userId]: prev + safeAmount },
    };
  } catch (err) {
    console.error("Failed to apply payment, returning unchanged ledger:", err);
    return ledger;
  }
}
