# Bee Kingdom production 3D asset manifest

This folder is reserved for locally packaged production GLB assets. Runtime loading must remain offline-capable; do not add a mandatory CDN dependency.

## Required files

- `human_male.glb`: natural human male avatar, textured, humanoid skeleton, idle/walk/run clips.
- `human_female.glb`: natural human female avatar, textured, humanoid skeleton, idle/walk/run clips.
- `bee_pet.glb`: recognizable honey bee with head, thorax, striped abdomen, antennae, six legs and animated wings (or a separately rigged wing animation).

## Acceptance before integration

1. Record the exact source URL, creator, license, version and SHA-256 for every asset.
2. Inspect the GLB container, mesh/material/texture counts, skeleton and animation clip names.
3. Preview each model in the Babylon.js scene at the intended game scale.
4. Confirm no missing texture or external network requests.
5. Test portrait Android 11 emulator performance and memory before physical Redmi testing.
6. Keep existing member data, login, wardrobe progression and pet XP/level state intact.

## Candidate sources researched (not yet imported)

- Tevy Casual Walker, CC0 1.0, 56-bone humanoid, idle/walk/wave/look-around: https://tevy.dev/models/casual-walker
- Mint Honey Bee, CC0 1.0, static GLB; wing animation/rigging still required: https://mint.gg/free-3d-models/honey-bee
- TuriaArt 3d-gen-TU, MakeHuman-based CC0 human generator: https://github.com/TuriaArt/3d-gen-TU

These are research candidates only. No model is considered integrated until its actual binary is committed here and passes the inspection gates above.
