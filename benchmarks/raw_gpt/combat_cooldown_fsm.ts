export type CombatPhase = "idle" | "windup" | "attack" | "recover";

export interface EnemyCombatState {
  phase: CombatPhase;
  timerSec: number;
  cooldownSec: number;
  inRange: boolean;
  windupSec: number;
  attackSec: number;
  recoverSec: number;
}

export interface CombatStepResult {
  next: EnemyCombatState;
  didAttack: boolean;
}

export function stepEnemyCombat(
  state: EnemyCombatState,
  dtSec: number,
): CombatStepResult {
  if (!state || typeof state !== "object") {
    console.warn("Invalid combat state provided; returning default idle state.");
    return {
      next: {
        phase: "idle",
        timerSec: 0,
        cooldownSec: 0,
        inRange: false,
        windupSec: 0.4,
        attackSec: 0.2,
        recoverSec: 0.5,
      },
      didAttack: false,
    };
  }

  const safeDt =
    typeof dtSec === "number" && Number.isFinite(dtSec) ? Math.max(0, dtSec) : 0;
  const safeCooldown = Math.max(
    0,
    (typeof state.cooldownSec === "number" ? state.cooldownSec : 0) - safeDt,
  );
  const safeTimer =
    typeof state.timerSec === "number" && Number.isFinite(state.timerSec)
      ? Math.max(0, state.timerSec)
      : 0;
  const phase = state.phase ?? "idle";

  try {
    if (phase === "idle") {
      if (state.inRange && safeCooldown === 0) {
        return {
          next: { ...state, phase: "windup", timerSec: state.windupSec ?? 0.4, cooldownSec: 0 },
          didAttack: false,
        };
      }
      return { next: { ...state, phase: "idle", timerSec: 0, cooldownSec: safeCooldown }, didAttack: false };
    }
    if (phase === "windup") {
      const remaining = safeTimer - safeDt;
      if (remaining <= 0) {
        return {
          next: { ...state, phase: "attack", timerSec: state.attackSec ?? 0.2, cooldownSec: safeCooldown },
          didAttack: true,
        };
      }
      return { next: { ...state, timerSec: remaining, cooldownSec: safeCooldown }, didAttack: false };
    }
    if (phase === "attack") {
      const remaining = safeTimer - safeDt;
      if (remaining <= 0) {
        return {
          next: { ...state, phase: "recover", timerSec: state.recoverSec ?? 0.5, cooldownSec: safeCooldown },
          didAttack: false,
        };
      }
      return { next: { ...state, timerSec: remaining, cooldownSec: safeCooldown }, didAttack: false };
    }
    if (phase === "recover") {
      const remaining = safeTimer - safeDt;
      if (remaining <= 0) {
        return {
          next: { ...state, phase: "idle", timerSec: 0, cooldownSec: 1.0 },
          didAttack: false,
        };
      }
      return { next: { ...state, timerSec: remaining, cooldownSec: safeCooldown }, didAttack: false };
    }

    console.warn("Unknown combat phase, resetting to idle:", phase);
    return { next: { ...state, phase: "idle", timerSec: 0, cooldownSec: safeCooldown }, didAttack: false };
  } catch (err) {
    console.error("Failed to step combat state, falling back to idle:", err);
    return { next: { ...state, phase: "idle", timerSec: 0, cooldownSec: 0 }, didAttack: false };
  }
}
