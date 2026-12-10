# Integrated feature audit — 10 Dec 2026

Branch: `feature/babylon-bee-kingdom-3d`

## Verified from source

- Android entry point loads `file:///android_asset/index.html`; the optional debug scene loads `bee-kingdom-3d.html`.
- The world HTML references sibling `./babylon.js` and `./bee-kingdom-3d.js`.
- The world JavaScript explicitly fails when `window.BABYLON` is absent. The feature branch asset listing did not contain `app/src/main/assets/babylon.js` at audit time.
- A new workflow now vendors pinned Babylon.js 7.54.3 into that exact asset path, verifies a non-empty runtime, and commits it to this feature branch. The workflow must run successfully before the missing-runtime issue can be marked resolved.
- The current human avatar source still builds the body from primitive Babylon meshes. This does not meet the natural humanoid GLB target.
- Existing human GLB candidates have a skeleton and idle/walk/wave clips, but their meshopt/quantization/texture-basis extensions must be supported and tested before runtime integration.
- The current bee candidate is static and is not accepted as the shipping animated pet.
- The existing main app has member login and Developer PIN calls to the `fc-member-auth` Supabase Edge Function.
- The app's main feature state (chat, profile/avatar, game progress, notifications and playlists) is substantially localStorage-backed. The existing audit confirms no online feature API for these systems yet.
- A wallet schema and admin RPC exist in Supabase, but the client is not yet wired to them.
- Mini-game source includes four Babylon 3D arena mounts, and the existing browser test checks the main world and all four arenas. This is evidence of 3D scene scaffolding, not proof that each game is fully implemented or cloud-persistent.

## Next implementation gates

1. Wait for and inspect the runtime-vendoring workflow result; then run browser tests and Android debug build.
2. Add GLB loader/decoder support and load candidate male/female models in a separate visual acceptance scene before replacing the active avatar.
3. Acquire or rig a detailed bee model with verified wing/flight animation; do not ship the static bee candidate as animated.
4. Design additive Supabase migrations and role-checked APIs for one-time starter grants, house ownership/upgrades, pet progression, wallet ledger, chat, profile, and game progress. Preserve existing identities and local progress through an explicit migration path.
5. Implement world facility interactions and connect them to the existing app routes; retain current building layout.
6. Add end-to-end regression tests for guest/member/Developer boundaries, existing member login, one-time gift idempotency, house permissions, pet XP/rewards, chat, music, games, wallet, and low-memory Android behavior.

No database mutation, account reset, APK release, or merge to `main` is part of this audit step.
