# Integrated feature audit — 10 Dec 2026

Base audit: `feature/babylon-bee-kingdom-3d`  
Active integration: `integration/family-colony-seven-track`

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


## Runtime verification update — 10 Dec 2026

- Workflow run `48467971470` completed green and downloaded Babylon.js 7.54.3 (6,794,120 bytes).
- Its commit step did **not** commit the downloaded file: the log says `Pinned Babylon.js runtime already current.`, because `git diff --quiet` ignores untracked files. GitHub's assets directory still does not list `babylon.js`. Therefore the green workflow was a false-positive for runtime delivery; the Android world still cannot be considered offline-ready.
- Corrected `.github/workflows/vendor-babylon-runtime.yml` in commit `7aceffc2f91f5172f57c6d1f47f68794f349f843`: it now checks that the runtime is tracked before treating it as current and uses `git add -f` so ignored/untracked runtime assets are committed.
- Acceptance remains blocked until a subsequent run proves that `app/src/main/assets/babylon.js` exists in the branch. No APK or device validation is claimed.

## Integration branch verification — 10 Dec 2026

- The candidate model directory currently contains only this manifest/README; there are no committed production GLB binaries for the male avatar, female avatar, or bee pet.
- The current mini-game Babylon module mounts decorative arena meshes and camera controls. Pointer selection only enlarges a picked mesh and changes a status label; it does not implement round rules, turn ownership, timer/state transitions, scoring, matchmaking, or multiplayer synchronization. The arenas must therefore remain classified as visual scaffolding.
- Build #1133 failed in the mini-game smoke test after the Guess Who arena was created, because the standalone test was exercising a hidden app workspace and then asserting that its canvas was visible. The preceding main app navigation smoke test passed. No APK was built by that run.
- Test harness correction committed as `7df1d8625940a4db95c1ce9569f91440558c21bf`: the standalone arena test now reveals the workspace before asserting visibility. Build #1134 was automatically queued for this commit; its result must be checked before treating the correction as verified.
- This test correction changes only test setup. It does not implement gameplay, add avatar/pet models, or change app/backend behavior.


## Build #1134 verification — 10 Dec 2026

- Workflow run `48476230994` completed with conclusion `success` on integration commit `7df1d8625940a4db95c1ce9569f91440558c21bf`.
- The browser/navigation smoke tests passed, the Debug APK was built and verified, and the APK installed/launched on the Android 11 emulator.
- Artifacts were published: `FAMILY-COLONY-BABYLON-3D-DEBUG-APK` (1,965,490 bytes) and `FAMILY-COLONY-ANDROID11-EMULATOR-EVIDENCE` (1,991,565 bytes). Both remain available until 10 Mar 2027.
- This run validates the integration test harness and emulator build only. It does not validate physical Redmi Note 8 Pro installation, final humanoid/pet assets, complete mini-game rules, or the full social/store/backend requirements.


## User checkpoint — 10 Dec 2026

The user asked to pause and mark the project at the current point. Preserve the current integration state and all prior decisions; do not reset, discard, or merge into `main`. Current build evidence and known gaps above remain in force.

## New product requirement: relationship symbols (proposal, not implemented)

- Add an optional, mutual-consent relationship-symbol feature for members, inspired by the social expression of paired accessories but visually original to FAMILY COLONY — Bee Kingdom.
- Do not copy WePlay's rope/tie or ring symbols.
- Primary proposed symbol: **Lencana Sayap Kembar** — two facing golden bee wings with a small glowing honey crystal at the center; the paired emblem may emit a joined glow when both linked members are together.
- Other proposed store cosmetics: **Liontin Dua Sarang** (paired honeycomb pendants), **Jejak Nektar** (two golden light trails meeting), and **Bunga Madu Berpasangan** (paired blossoms).
- Relationship creation must require invitation and explicit acceptance by both members. Either member can remove/end the link; do not imply marriage or legal status.
- Symbols are optional cosmetic inventory items, not access permissions or proof of legal relationship. Display only with both members' consent and provide privacy/visibility controls.
- The user wants these items purchasable in the Store at affordable prices, not premium-priced like WePlay. Pricing target to be proposed in the ordinary earnable in-app currency (e.g. Honey Coins), with low-cost tiers; no real-money pricing or premium-only gating. Exact amounts and currency mapping must be checked against the existing wallet/store schema before implementation.
- This is a product design requirement only at this checkpoint. No database, wallet, store, or member data has been changed for it.
