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
  if (!Number.isFinite(dtSec) || dtSec < 0) {
    throw new RangeError(`Invalid combat step dtSec: ${dtSec}`);
  }
  const cooldownSec = Math.max(0, state.cooldownSec - dtSec);

  switch (state.phase) {
    case "idle":
      return state.inRange && cooldownSec === 0
        ? { next: { ...state, phase: "windup", timerSec: state.windupSec, cooldownSec: 0 }, didAttack: false }
        : { next: { ...state, timerSec: 0, cooldownSec }, didAttack: false };
    case "windup": {
      const remaining = state.timerSec - dtSec;
      return remaining <= 0
        ? { next: { ...state, phase: "attack", timerSec: state.attackSec, cooldownSec }, didAttack: true }
        : { next: { ...state, timerSec: remaining, cooldownSec }, didAttack: false };
    }
    case "attack": {
      const remaining = state.timerSec - dtSec;
      return remaining <= 0
        ? { next: { ...state, phase: "recover", timerSec: state.recoverSec, cooldownSec }, didAttack: false }
        : { next: { ...state, timerSec: remaining, cooldownSec }, didAttack: false };
    }
    case "recover": {
      const remaining = state.timerSec - dtSec;
      return remaining <= 0
        ? { next: { ...state, phase: "idle", timerSec: 0, cooldownSec: 1.0 }, didAttack: false }
        : { next: { ...state, timerSec: remaining, cooldownSec }, didAttack: false };
    }
    default: {
      const unreachable: never = state.phase;
      throw new RangeError(`Unknown combat phase: ${String(unreachable)}`);
    }
  }
}
