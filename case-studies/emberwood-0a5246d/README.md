# Emberwood combat refactor · Codex and Google Antigravity

Emberwood is a browser survival game built with Phaser and TypeScript. This case records a repository handoff focused on combat rendering and verification. The upstream commit is `0a5246d6aeefba31f77b42dbf1f1bcc7ea51eb23`.

## The handoff

| Stage | Work |
| --- | --- |
| Codex | Developed and verified Emberwood features with the maintainer and used a shared handoff document to record implementation constraints and open checks. |
| Google Antigravity | Consolidated enemy attack warnings in `TelegraphLayer`, kept persistent effects with the enemy views, and added a development-time assertion for invalid hero positions. |
| Codex | Took the outstanding mirror wisp check from the handoff, exercised it in Chrome, and added the observations to `docs/HANDOFF.md`. The maintainer requested that the refactor and verification be committed together. |

## What changed

- `EnemyEntity.js` lost 75 lines, including its duplicate attack-warning renderer. Its persistent shield and aura rendering hook stayed in place.
- `RunSession.ts` gained a development assertion that reports non-finite hero coordinates at the simulation step. This gives a concrete example of an invariant being checked where its failure becomes visible.
- The complete commit spans 23 files and includes the Ember Riposte rules and tests alongside the refactor. The selected diff shows the renderer deletion, shared math changes, and coordinate assertion. The complete commit is a record of collaboration with several changes in flight, so its size cannot establish the effect of either agent in isolation.

## What was checked

The commit was tested in an isolated snapshot. Type checking, Biome checks, the production build, and all 70 unit tests passed. The mirror wisp check ran in Chrome with WebGL (SwiftShader) and Canvas, using controlled positions in the Northern Outpost and the game's normal lamp interaction and attack commands.

| Scenario | Observed result in both renderers |
| --- | --- |
| Lamp off, followed by lamp on | The same cyan ring was visible in both states. |
| Enemy motion, windup, and hit | The ring followed the enemy and stayed visible during the windup and hit. |
| Attack inside and outside the lit radius | The enemy lost health inside the lit radius and remained immune outside it. |
| Enemy defeated | The ring was destroyed with the enemy view. |

Both runs reported zero page exceptions and zero `console.error` calls. These checks document preservation of the tested behavior. Comparing this workflow with single-model refinement would require a separate experiment with a controlled baseline.

[Selected source diff](selected-source.diff) · [Emberwood repository](https://github.com/jiangmingyang78-beep/my-codex-game1) · [Emberwood MIT license](UPSTREAM-LICENSE)
