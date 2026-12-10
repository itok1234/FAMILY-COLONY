# Bee Kingdom 3D Asset Package

This directory contains the pinned GLB candidates currently wired into the Babylon.js scene loader.

- `human_male_candidate.glb` — Tevy Casual Walker, CC0 1.0.
- `human_female_candidate.glb` — Tevy Hiker, CC0 1.0.
- `honey_bee_rigged_candidate.glb` — Honey Bee by vinish.dev, CC BY 4.0; attribution is recorded in SOURCES.txt.
- `../babylonjs.loaders.min.js` — Babylon.js 7.54.3 glTF loader UMD bundle.

The human GLBs declare EXT_meshopt_compression and KHR_texture_basisu. Babylon's glTF loader supports these extensions, but may load decoder/transcoder resources from the Babylon CDN by default. Offline decoder packaging and Android runtime visual acceptance remain required before this asset set is considered production-ready.

The static Mint bee candidate is intentionally excluded from the shipped model directory because it has no skeleton or animation clips.

Status: structurally inspected; not yet visually accepted on Android hardware.


## Offline decoder packaging

The male/female humanoid GLBs require both `EXT_meshopt_compression` and `KHR_texture_basisu`. Android debug and release workflows now vendor the Meshopt decoder, Babylon KTX2 decoder, Basis transcoder JS/WASM, UASTC WASM variants, and Zstd WASM into `assets/decoders/`. The 3D runtime points Babylon's decoder configuration at these packaged local assets. A successful build alone is not visual acceptance: offline model-load health and Android emulator logs must confirm all three GLBs load.
