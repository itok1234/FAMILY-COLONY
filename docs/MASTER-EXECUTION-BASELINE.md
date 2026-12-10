# FAMILY COLONY — Master Execution Baseline

Status: active development baseline, not a completion report.
Branch: `integration/family-colony-seven-track`
Base: `feature/babylon-bee-kingdom-3d` at `5e164807833a9c192caddd50a7528058d9388305`
Default branch `main` is out of scope. Do not merge this branch without explicit owner approval.

## Locked product decisions

- Visual direction: Hybrid Premium 2.5D + real 3D.
- Primary app orientation: portrait.
- Theme: Bee Kingdom; navy, gold, emerald.
- Babylon.js is the 3D runtime; use the vendored local runtime, not a mandatory CDN.
- Humanoid male/female avatars must be actual rigged human models, not bee-shaped or rounded toy placeholders.
- Bee companion must be a real recognizable honey bee with animated wings and appropriate companion behavior.
- Each registered member owns one personal house. Member House replaces the standalone topic Room Chat as the primary private social room.
- Visitors (members or guests) request entry; the owner accepts/denies and can remove visitors. Authorization must be enforced server-side.
- Store, Inventory and Royal Wallet are one connected economy. Purchases must be server-authoritative and ledger-backed.
- Keep Developer Login: five logo taps reveal the gate; six-digit PIN is verified by the backend. Keep Developer Center and role separation.
- Four target 3D games: Guess Who, Royal Bomb, Royal Murder Mystery, Royal Dice.
- Existing member identities, authentication, roles, balances and progression must not be reset.

## Verified starting point (2026-12-10)

- Latest integration branch: `feature/babylon-bee-kingdom-3d`.
- Latest commit: `5e164807833a9c192caddd50a7528058d9388305`.
- Android workflow run #1130 (run ID `48470063707`) completed successfully. Its jobs report browser/navigation smoke tests, debug APK build/verification, and Android 11 emulator install/launch all successful.
- The build verifies local `app/src/main/assets/babylon.js`, and the tree contains `bee-kingdom-3d.html/js`, `mini-games-3d.js`, Supabase migration/function sources, and an asset manifest.
- Workflow artifacts exist: `FAMILY-COLONY-BABYLON-3D-DEBUG-APK` and `FAMILY-COLONY-ANDROID11-EMULATOR-EVIDENCE`. Artifact presence is not physical-device proof.
- The current HTML app still contains a separate `roomChat` module, describes Store as demo/no transactions, and stores substantial app data in localStorage. These are unfinished migration/integration items, not features to duplicate.
- The mini-game file mounts Babylon scenes, but visual 3D scenes alone do not prove complete gameplay or multiplayer behavior.
- The model manifest explicitly says human/bee candidate binaries are not yet approved for shipping; the static bee candidate is rejected until rigged/animated.
- Developer PIN login code and migration are present; preserve and regression-test them.
- Android manifest previously used unspecified orientation. This branch changes the Android activity to portrait to match the locked design baseline.

## Seven parallel workstreams

### 1. App shell, visual system, login and navigation
- Standardize all member-facing screens on the locked portrait hybrid system.
- Preserve member username/password login, guest access and the hidden Developer Login flow.
- Upgrade login, home, profile, member area, settings, Store, Inventory, Wallet and Developer Center.
- Replace old 2D presentation only after its functional behavior has a tested 2.5D/3D replacement.
- Keep 2D UI controls/panels where they improve readability and performance.

### 2. Humanoid avatars and bee companion
- Integrate licensed local GLB assets only after source/license/hash and mesh/material/skeleton/animation inspection.
- Preview male and female humanoids in the Babylon scene; validate face/body proportions and idle/walk/run/interactions.
- Implement wardrobe starter outfit and inventory-backed equipment.
- Rig/animate the bee (wing flap, flight/follow/idle) and persist ownership, level and XP.
- Do not ship static or placeholder models as final.

### 3. Babylon.js Bee Kingdom world
- Keep the local Babylon runtime and existing scene as the base; extend rather than recreate.
- Complete world environment, buildings, collisions, camera, movement, entry/exit and navigation.
- Add adaptive quality tiers and memory/performance safeguards for Android devices.
- Test portrait layout and actual Android WebView/WebGL behavior.

### 4. Member House and social rooms
- Model one persistent house per registered member, keyed to the stable member ID.
- Implement owner settings, open/closed state, visitor request, accept/deny, kick/remove and visitor roster.
- Enforce all access decisions in backend policies/functions; never rely on client-side hiding.
- Move the old Room Chat behavior into Member House without losing needed chat history.
- Add real-time text chat first; voice room capability must be separately implemented and tested.
- Add room presence, moderation and reconnect behavior.

### 5. Store, Inventory and Royal Wallet
- Define a server-owned catalog, item ownership/inventory, wallet ledger and transaction history.
- Connect Fashion, Pet, House/Furniture, Item and Premium categories.
- Make purchase, grant, equip, refund/admin adjustment idempotent and auditable.
- Preserve existing balances and migration history; no client-authoritative currency or rewards.
- Give new eligible members their approved starter house, outfit and bee pet exactly once.

### 6. Four 3D mini-games and community facilities
- Audit existing game rules/UI before changing presentation.
- Complete Guess Who, Royal Bomb, Royal Murder Mystery and Royal Dice gameplay, rounds, scoring, results and player state.
- Separate Babylon arena rendering from game rules/state; verify all actions, not just canvas presence.
- Integrate Music House, Colony Hall, Arcade and community announcements with permissions and mobile UI.

### 7. Backend, administration, security and integration
- Audit Supabase project configuration, deployed migrations/functions, RLS and client integration.
- Keep Developer PIN and role separation; audit the special developer/member identity mapping.
- Define stable API/data contracts for member, avatar, pet, house, visitor, chat, catalog, inventory, wallet and games.
- Add server-side validation, audit logs, rate limits and transaction idempotency.
- Preserve current data; use additive migrations and explicit rollback plans.
- Add regression tests for login, roles, Developer Login, existing member records and balances.

## Integration and release gates

1. Every workstream works on this branch or coordinated feature branches based on this baseline; no direct writes to `main`.
2. Before replacing a legacy screen/module, document its current functions and prove the replacement preserves required behavior.
3. Each database change is additive, reviewed, backed up and tested against existing records.
4. Run HTML/JS checks, browser tests, Babylon scene tests, API/RLS tests, and Android build/emulator tests after integration.
5. Test on a physical Redmi Note 8 Pro before claiming device compatibility. Android 11 emulator success is not physical-device proof.
6. A green build is not a release. Verify APK contents, signature, install/update behavior, launch, navigation, login, 3D rendering and critical workflows.
7. Do not delete old 2D code until its required behavior is migrated and regression-tested.
8. Do not merge to `main`, reset database/accounts/roles, or distribute an APK as final without explicit approval and evidence.

## Immediate next implementation order (parallel)

- Track 1: apply portrait baseline and audit the existing mobile shell before visual refactoring.
- Track 2: inspect actual candidate GLBs and produce visual/skeleton/animation evidence; reject unrigged bee.
- Track 3: extend the existing Babylon world and connect actual humanoid assets.
- Track 4: design schema/API for member houses, owner moderation and migration of existing room-chat history.
- Track 5: design server-authoritative catalog/inventory/wallet ledger and safe migration.
- Track 6: audit all four existing game flows and add gameplay-level tests before expanding scenes.
- Track 7: verify deployed Supabase configuration, RLS, functions and data-preservation strategy; establish shared API contracts.

This document is the locked implementation contract. Update progress and evidence here; do not silently change product decisions.
