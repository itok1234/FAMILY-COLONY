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
- The user wants these items purchasable in the Store at affordable prices, not premium-priced like WePlay. Pricing target to be proposed in the ordinary earnable in-app currency (e.g. Honey Coins), using the agreed **Royal Koin Emas** and **Royal Koin Biru** names; no Honey Coins. Exact balance mapping and low-cost amounts must be checked against the existing wallet/store schema before implementation.
- This is a product design requirement only at this checkpoint. No database, wallet, store, or member data has been changed for it.


## Integrated execution update — relationship symbols added to the same delivery

- The user approved adding the relationship-symbol feature to the ongoing FAMILY COLONY work and explicitly asked that it be combined so it can be developed alongside the other modules. This is an additive requirement on the existing integration branch, not a separate app or a reason to restart the project.
- Relationship cosmetics are now part of the integrated scope alongside avatar/character, clothing/accessories, inventory, Store/wallet, member profile, and social interaction work.
- Avatar attachment presentation:
  - **Lencana Sayap Kembar:** small floating paired-wing emblem above/near the avatar shoulder or nameplate; keep face and silhouette unobstructed. When both linked members are nearby, allow a restrained joined-glow effect.
  - **Liontin Dua Sarang:** wearable 3D necklace/pendant on the avatar chest attachment point.
  - **Jejak Nektar:** paired golden footstep/trail particle effect while walking together; quality-scaled and performance-safe.
  - **Bunga Madu Berpasangan:** small wearable hair/clothing accessory using the avatar's accessory attachment points.
- The visuals shown in the concept images are references only. They are not shipped assets or proof of implementation. Final versions must be integrated as real runtime 3D accessories/effects that follow the rig/attachment points of the approved humanoid avatar models.
- Add one relationship feature slice to the same integration plan:
  1. Store item definitions and ordinary earnable-currency price mapping, after inspecting the existing wallet/store schema; proposed amounts remain provisional and must not be hardcoded before schema review.
  2. Inventory ownership/equip/unequip and avatar preview; only one compatible relationship cosmetic/effect slot as appropriate, with safe defaults and low-end device quality settings.
  3. Member-to-member invitation, explicit acceptance, pending/accepted/ended states, and removal by either participant.
  4. Server-side authorization and persistence; do not treat a client-side flag as proof of a relationship. Preserve member IDs, roles, wallet balances, and existing records.
  5. Mutual-consent display and privacy controls; neither participant is forced to display the symbol. It is cosmetic only, never an access grant, rank, marriage declaration, or legal-status claim.
  6. Regression coverage for invitation/acceptance/rejection/removal, privacy visibility, duplicate purchase/grant handling, inventory equip/unequip, and two-avatar proximity effects.
- Parallel integration tracks are to share this scope rather than build isolated demos: (A) avatar/rig/accessory attachment and pet assets; (B) Store, Inventory, and wallet ledger; (C) member profile/social invitation and relationship state; (D) backend authorization/persistence and idempotency; (E) Bee Kingdom 3D world and proximity/effect rendering; (F) mini-game gameplay; (G) login/roles, existing modules, and regression/device compatibility. Integrate through the existing branch and agreed interfaces; do not merge to `main` without explicit approval.
- Keep the relationship feature behind a safe feature flag until the required backend, avatar, store, and privacy tests pass. Do not mutate production wallet/member data as part of the design step.

## Workflow status update — 10 Dec 2026

- Release workflow run `48478717187` (Build #77) completed successfully: signed Release APK verification and Android 11 emulator install/launch passed. This is emulator evidence only, not physical Redmi Note 8 Pro proof or final product acceptance.
- Debug workflow run `48478722172` (Build #1136) failed during the Babylon 3D browser smoke test before APK build. The main Bee Kingdom navigation smoke test passed; the 3D test then threw `ReferenceError: arenaLabelText is not defined` at `tests/babylon-bee-kingdom-3d.cjs:70`. The APK build and emulator steps were skipped. This is a test-harness failure to fix, not evidence that the relationship feature or full game implementation is complete.
- Next immediate engineering action: correct the undefined test variable using the intended stage-label assertion, rerun the debug smoke/build, then continue the combined module work. Do not claim the failed debug run produced a new APK.


## Currency naming correction — user-confirmed terminology

- The previously agreed FAMILY COLONY currency names are **Royal Koin Emas** and **Royal Koin Biru**.
- These names supersede the illustrative placeholder “Honey Coins” used in the earlier relationship-symbol proposal. Do not introduce Honey Coins as a third currency or rename either Royal Koin.
- Store prices, relationship-symbol prices, rewards, wallet display, and transaction records must use the existing agreed Royal Koin Emas / Royal Koin Biru model. Before assigning any item to either currency or setting amounts, inspect the existing Royal Wallet schema and prior agreed mapping; do not guess which currency is used for which purchase.
- Preserve all existing wallet balances and ledger history. No currency conversion, renaming, reset, or balance mutation is authorized by this clarification.


## Debug Build #1137 verification — 10 Dec 2026

- Fixed the undefined `arenaLabelText` test reference in commit `f5d6b7df7059ed0182ec0575f3e6b6fd3f3d0ec3`. The smoke assertion now reads the rendered `.fc3d-label` element directly.
- Workflow run `48481011457` (Debug #1137) completed successfully on that commit. Tracked Android source validation, embedded HTML/JavaScript validation, Bee Kingdom browser/navigation smoke tests, Debug APK build and verification, and Android 11 emulator install/launch all passed.
- Artifacts: `FAMILY-COLONY-BABYLON-3D-DEBUG-APK` (1,965,507 bytes; SHA-256 `d38b2f97983c464b912896c305ac8ecdaae3b59b8d7c57412448fe541c3e8ae3`) and `FAMILY-COLONY-ANDROID11-EMULATOR-EVIDENCE` (1,991,967 bytes). Artifact expiry: 10 Mar 2027.
- This is a successful debug build and emulator smoke test, not proof of physical Redmi Note 8 Pro installation, production humanoid/animated bee assets, completed mini-game rules, or complete backend/store/social functionality.
- The currency naming correction above is authoritative: **Royal Koin Emas** and **Royal Koin Biru** only. Do not use the stale Honey Coins wording in the earlier relationship proposal; item pricing and currency assignment remain pending inspection of the existing wallet/store implementation.
- Next work remains additive on this integration branch: inspect the actual Royal Wallet/store schema and existing app routes, then implement/test isolated feature slices without touching `main` or mutating member balances/records.


## Wallet/store schema inspection — 10 Dec 2026

- Inspected the committed Supabase wallet foundation at `supabase/migrations/202611220001_family_colony_core.sql`.
- The current schema exposes a single `fc_wallets.balance` integer/bigint balance per member and a single `fc_wallet_transactions` ledger with signed `amount`. It does not define separate Royal Koin Emas and Royal Koin Biru balances, currency identifiers, or per-currency ledger partitions.
- The wallet write path is staff-only through `fc_admin_adjust_wallet`; authenticated members have read access to their own wallet and staff can read wallets. No safe member purchase/debit RPC or Store item catalogue is established by this migration.
- Consequently, the names Royal Koin Emas and Royal Koin Biru remain the confirmed product terminology, but their separate storage/mapping and transaction semantics cannot be inferred from the current schema. Do not attach prices to either currency, debit balances, or add relationship-item purchases until the existing intended mapping is recovered and a backward-compatible design is reviewed.
- No migration was applied and no wallet/member data was changed during this inspection.
- The mini-game module remains visual-stage scaffolding: its Babylon scenes animate decorative meshes and allow selection highlighting; game rules, turns, scoring, matchmaking, and authoritative multiplayer state are not implemented by that module.
- The production asset directory still contains no committed GLB files for the final male/female humanoid avatars or animated bee pet. Do not present primitive placeholder meshes or the static candidate as the approved shipping assets.


## Visual implementation pass — 10 Dec 2026

- Commit `e9c643fef4b9626312a7dcfdd635cd2a47f94df7` adds a first additive visual pass to `app/src/main/assets/bee-kingdom-3d.js` on the integration branch only.
- Added tailored avatar surface details (collar, placket, buttons, belt/clasp, cuffs, iris and eye catchlights) and the original **Lencana Sayap Kembar** relationship emblem as a wearable child of the avatar transform. It follows avatar position/rotation and is not a rope or ring.
- This pass still uses procedural Babylon meshes. It is not a production humanoid GLB, rigged character animation, or proof of realistic human visual quality. The existing animated bee scene remains procedural; final pet model quality is still open.
- No database, member accounts, Royal Koin Emas/Royal Koin Biru balances, production auth, or `main` branch was changed.
- A workflow run for this commit has not yet been returned by the commit-run lookup. Browser validation, APK build, emulator screenshots, and physical Redmi Note 8 Pro validation remain pending. Do not call this APK ready or claim visual acceptance until those checks and a real screenshot are reviewed.


## Living-world visual pass — 10 Dec 2026

- Commit `1d045f8c5d4d1b2eb408ac4f378bd7d5962443fc` adds a lightweight animated environment pass to `app/src/main/assets/bee-kingdom-3d.js` on the integration branch.
- Added 22 floating nectar motes, a softly pulsing palace beacon, and subtle motion on the two royal standards. These effects use local Babylon meshes/materials only; no external runtime or asset dependency was added.
- Existing avatar, pet, house, scene routes, and member data paths were not replaced or migrated by this change. This is an incremental environment animation improvement, not acceptance of the final realistic humanoid GLB or final animated pet model.
- Commit-run lookup for this exact SHA returned no workflow runs at the time of this note. Browser validation, APK build, emulator capture, and physical-device testing remain unverified. Do not offer a new APK or claim a new emulator screenshot until a workflow produces those artifacts.


## Emulator and avatar integration update — 10 Dec 2026

- Debug workflow run #1147 (48497188817) completed successfully on commit dcfbd8e84d3ce739c533e2faaeb12833bedd635c: all browser/navigation tests, Debug APK verification, and Android 11 emulator install/launch passed.
- Emulator evidence artifact: FAMILY-COLONY-ANDROID11-EMULATOR-EVIDENCE (2,071,541 bytes). It contains the actual Android 11 home and world screenshots plus runtime logs.
- The world screenshot confirms the locally packaged rigged male humanoid GLB loaded and the scene reported “3D rigged aktif · male”. This is an improvement over the previous primitive-only avatar. The kingdom architecture and landscape are still visibly low-poly/procedural and do not yet meet the premium target.
- Follow-up commit ae1e2732860abbb8649947001ad5b952ec4289b9 adjusts portrait camera radius and moves the animated bee companion toward the avatar's shoulder for better visibility. Debug run #1148 (48498401570) and signed Release run #86 (48498401581) are running against this commit; their results and new emulator screenshots must be inspected before accepting the adjustment.
- Physical Redmi Note 8 Pro install/performance remains untested. Android 11 emulator success is not physical-device acceptance.
- Mini-games remain 3D visual stages, not complete playable multiplayer games. Store, two-currency wallet ledger, server-backed house/member/social progression, and production animated bee GLB still require implementation and regression coverage.
- No database, account, role, wallet, or member records were changed. No merge to main was performed.
