# FAMILY COLONY — Integrated delivery plan

Target branch: `feature/babylon-bee-kingdom-3d`
Protected: `main`, existing member records, Supabase authentication, roles, Royal Wallet, and existing user progress.

This is one integrated application delivery. Workstreams may be developed independently on the feature branch, but they are not accepted as complete until integrated and tested together.

## Parallel workstreams

| Track | Scope | Acceptance evidence |
|---|---|---|
| A. Runtime and app shell | Package Babylon.js locally, WebView routing, portrait/responsive controls, startup/error handling | APK contains engine and all referenced assets; offline/local asset smoke test |
| B. Identity and member access | Existing member username/password flow, guest access, Developer PIN route, role permissions | Existing accounts authenticate; no registration/password reset flow introduced without approval; roles preserved |
| C. Human avatar | Male/female selection, natural human proportions, face/hair/clothing, starter outfits, rigged idle/walk/run, customization | Imported rigged models and animation clips visible in Babylon; visual review rejects toy-like primitive avatar |
| D. Bee pet and progression | Detailed bee model, wing/flight animation, follow, XP/level/skills, training and battle | Bee reads/writes existing progress; rewards and skills affect gameplay, not visual-only |
| E. 3World and facilities | Preserve palace, existing village layout; member residences, shop, Mini Game Center, Hall Castle, Palace, Bar/social venue, Pet Training Area, Battle Stadium | Every facility has a working interaction and navigation path in the same world |
| F. Homes and starter gifts | One-time member gift (house, starter outfit, bee pet); guest gets no gift; house ownership, visits, access permissions, upgrades | Idempotent grant; ownership and upgrade state persist; no duplicate grants |
| G. Social and game modules | Chat, profile/avatar, Music House, existing mini-games, notifications and social facilities | End-to-end interaction tests; existing content and progress retained |
| H. Economy and backend | Supabase schema/RLS/Edge Functions, Member Management, Royal Wallet, inventory and upgrade persistence | Additive migrations only; authorization tests; no destructive reset |
| I. Quality and release | Browser tests, Android emulator, low-memory/performance checks, signed APK and iOS feasibility assessment | Integrated test report; emulator proof separate from physical Redmi Note 8 Pro proof |

## Dependency order

1. Audit existing screens, scripts, database schema, Edge Functions, and workflows before changing behavior.
2. Fix the packaged Babylon runtime and asset loading first; all 3D tracks depend on it.
3. Implement additive backend contracts for ownership, starter-gift idempotency, house upgrades, and pet progression before wiring UI.
4. Integrate avatar/pet, facilities, mini-games, social, and economy into the same 3World/app shell.
5. Run end-to-end regression tests against existing login, roles, member data, chat, music, wallet, and gameplay.
6. Produce a release candidate only after the avatar/pet visual gate and integrated smoke tests pass.

## Confirmed initial audit findings

- `bee-kingdom-3d.html` references `./babylon.js`, but the feature branch asset tree currently contains no `babylon.js` file. Resolve this before claiming the world is packaged/self-contained.
- `bee-kingdom-3d.js` currently contains procedural world/avatar/pet logic; imported human GLB integration is not yet confirmed.
- The app shell `index.html` is a large existing application (about 309 KB); modify it carefully and preserve existing modules.
- Android app ID remains `com.cdl.familycolonyv5d`, minSdk 23, targetSdk 35, Java 17.
- Existing Supabase Edge Function and SQL migrations are present. Any new data model must be additive and must not reset existing records.
- Candidate humanoid GLBs have been staged for inspection; the static bee candidate is not accepted as a shippable animated pet.

## Non-negotiable safeguards

- All work stays on `feature/babylon-bee-kingdom-3d`.
- Do not edit or merge to `main` without explicit approval.
- Do not reset databases, accounts, roles, wallet balances, or saved pet progress.
- No demo replacement of the working app; no fake/visual-only feature claims.
- Do not ask the user to download an APK until avatar and bee visual review passes.
- Android emulator success is not physical Redmi device proof.
- iOS support requires a separately verified iOS packaging/distribution path; Android APK evidence does not prove iPhone readiness.
