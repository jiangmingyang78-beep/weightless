import assert from "node:assert/strict";
import test from "node:test";
import {
  stepEnemyCombat as rawStep,
  type EnemyCombatState,
} from "../benchmarks/raw_gpt/combat_cooldown_fsm.ts";
import { stepEnemyCombat as distilledStep } from "../benchmarks/distilled_antigravity/combat_cooldown_fsm.ts";

test("combat_cooldown_fsm: behavioral equivalence across full cycle", () => {
  const initial: EnemyCombatState = {
    phase: "idle",
    timerSec: 0,
    cooldownSec: 0,
    inRange: true,
    windupSec: 0.4,
    attackSec: 0.2,
    recoverSec: 0.5,
  };

  let rawState = initial;
  let distilledState = initial;
  for (const dt of [0.1, 0.25, 0.2, 0.25, 0.55]) {
    const r = rawStep(rawState, dt);
    const d = distilledStep(distilledState, dt);
    assert.deepEqual(d, r);
    rawState = r.next;
    distilledState = d.next;
  }
  assert.equal(distilledState.phase, "idle");
  assert.equal(distilledState.cooldownSec, 1.0);
});

test("combat_cooldown_fsm: fault exposure fails loudly on corrupted phase or dt", () => {
  const corrupted = {
    phase: "broken_phase",
    timerSec: 0,
    cooldownSec: 0,
    inRange: true,
    windupSec: 0.4,
    attackSec: 0.2,
    recoverSec: 0.5,
  };

  // Raw GPT silently swallows invalid phase and resets to idle
  // @ts-expect-error Intentional fault injection simulating broken internal FSM state
  assert.equal(rawStep(corrupted, 0.1).next.phase, "idle");

  // Distilled Antigravity fails loudly with RangeError
  assert.throws(() => {
    // @ts-expect-error Intentional fault injection simulating broken internal FSM state
    distilledStep(corrupted, 0.1);
  }, RangeError);

  assert.throws(() => {
    distilledStep(
      {
        phase: "idle",
        timerSec: 0,
        cooldownSec: 0,
        inRange: false,
        windupSec: 0.4,
        attackSec: 0.2,
        recoverSec: 0.5,
      },
      Number.NaN,
    );
  }, RangeError);
});
