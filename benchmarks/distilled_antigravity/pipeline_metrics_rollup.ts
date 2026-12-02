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
  if (records.length === 0) {
    return { count: 0, failures: 0, totalDurationMs: 0, maxDurationMs: 0, avgDurationMs: 0 };
  }

  let failures = 0;
  let totalDurationMs = 0;
  let maxDurationMs = 0;

  for (const record of records) {
    if (record.failed) failures += 1;
    totalDurationMs += record.durationMs;
    if (record.durationMs > maxDurationMs) maxDurationMs = record.durationMs;
  }

  return {
    count: records.length,
    failures,
    totalDurationMs: Number(totalDurationMs.toFixed(2)),
    maxDurationMs,
    avgDurationMs: Number((totalDurationMs / records.length).toFixed(2)),
  };
}
