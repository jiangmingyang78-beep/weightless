import assert from "node:assert/strict";
import test from "node:test";
import {
  SceneController as RawSceneController,
  type SceneServices,
} from "../benchmarks/raw_gpt/scene_lifecycle_bundle.ts";
import { SceneController as DistilledSceneController } from "../benchmarks/distilled_antigravity/scene_lifecycle_bundle.ts";

function makeRecorder(log: string[], failOnDispose = false): SceneServices {
  return {
    renderer: {
      renderFrame: (dtMs) => log.push(`render:${dtMs}`),
      resize: (w, h) => log.push(`resize:${w}x${h}`),
      destroy: () => {
        if (failOnDispose) throw new Error("WebGL context lost during destroy");
        log.push("destroy");
      },
    },
    input: {
      poll: () => log.push("poll"),
      detach: () => log.push("detach"),
    },
    audio: {
      sync: () => log.push("audio"),
      muteAll: () => log.push("mute"),
    },
    hud: {
      draw: (frame) => log.push(`hud:${frame}`),
      unmount: () => log.push("unmount"),
    },
  };
}

test("scene_lifecycle_bundle: behavioral equivalence across valid lifecycle", () => {
  const rawLog: string[] = [];
  const distilledLog: string[] = [];

  const raw = new RawSceneController();
  const distilled = new DistilledSceneController();

  raw.mount(makeRecorder(rawLog));
  distilled.mount(makeRecorder(distilledLog));

  raw.update(16);
  distilled.update(16);
  raw.resize(1280, 720);
  distilled.resize(1280, 720);
  raw.dispose();
  distilled.dispose();

  assert.deepEqual(distilledLog, rawLog);
});

test("scene_lifecycle_bundle: fault exposure surfaces unmounted access and dispose errors", () => {
  const raw = new RawSceneController();
  const distilled = new DistilledSceneController();

  // Raw GPT silently no-ops when update() is called before mount()
  assert.doesNotThrow(() => raw.update(16));

  // Distilled Antigravity fails loudly on unmounted update/resize
  assert.throws(() => distilled.update(16), /not mounted/);
  assert.throws(() => distilled.resize(800, 600), /not mounted/);

  // Distilled Antigravity surfaces cleanup failures instead of swallowing them
  distilled.mount(makeRecorder([], true));
  assert.throws(() => distilled.dispose(), /WebGL context lost/);
});
