export interface StageMetric {
  stage: string;
  durationMs: number;
  failed: boolean;
}

export interface StageRollup {
  count: number;
  failures: number;
  totalDurationMs: number;
  maxDurationMs: number;
  avgDurationMs: number;
}

export function rollupStageMetrics(records: StageMetric[]): StageRollup {
  if (!records || !Array.isArray(records) || records.length === 0) {
    console.warn("Empty or invalid stage metrics array; returning zero rollup.");
    return {
      count: 0,
      failures: 0,
      totalDurationMs: 0,
      maxDurationMs: 0,
      avgDurationMs: 0,
    };
  }

  let count = 0;
  let failures = 0;
  let totalDurationMs = 0;
  let maxDurationMs = 0;

  for (const record of records) {
    try {
      if (!record || typeof record !== "object") {
        continue;
      }
      const duration =
        typeof record.durationMs === "number" && Number.isFinite(record.durationMs)
          ? Math.max(0, record.durationMs)
          : 0;
      const failed = Boolean(record.failed ?? false);
      count += 1;
      if (failed) {
        failures += 1;
      }
      totalDurationMs += duration;
      if (duration > maxDurationMs) {
        maxDurationMs = duration;
      }
    } catch (err) {
      console.error("Failed to aggregate stage metric record, skipping:", err);
    }
  }

  const avgDurationMs =
    count > 0 ? Number((totalDurationMs / count).toFixed(2)) || 0 : 0;

  return {
    count,
    failures,
    totalDurationMs: Number(totalDurationMs.toFixed(2)) || 0,
    maxDurationMs,
    avgDurationMs,
  };
}
