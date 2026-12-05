# FAMILY COLONY — Integration Audit

Audit date: 2026-12-05  
Scope: integration branch only. This document records code-level findings; it does not claim live backend access or production readiness.

## Verified in source

- The Bee Kingdom active-home SVG artwork matches the checked-in reference SVG exactly.
- The four illustrated home destinations route to existing app modules.
- Guest entry is explicit and remains role `Tamu`; guest navigation excludes management and Developer controls.
- The hidden Developer gate is opened by five taps and submits a six-digit PIN to the `fc-member-auth` Edge Function.
- Member username/password authentication and activation are implemented in the same Edge Function.
- A Supabase migration creates server-side wallet and wallet-transaction tables, plus a staff-only wallet-adjustment RPC.
- Local app state is stored under `fc_bee_kingdom_premium_v1`; no blanket localStorage clear is present.

## Confirmed integration gaps

- The Android WebView loads the app from local HTML assets.
- In `index.html`, the only network calls found are to `fc-member-auth` for authentication, activation, Developer controls, and app status/management actions, plus Supabase logout.
- No client calls were found for wallet reads/writes, chat messages, room chat, game progress, profile/avatar, notifications, mission claims, achievements, or music playlists.
- The Developer Cloud Integration screen is a separate Firebase diagnostic: it stores a Firebase web config locally and can run an anonymous Auth/Firestore canary read-write-cleanup test. That diagnostic does not connect the app's feature modules or migrate member records.
- Authentication and the existing wallet schema use Supabase, while the planned feature-data model in the diagnostic page is Firestore. This split backend has not yet been reconciled into one approved source of truth.
- Group Chat explicitly labels its messages, gifts, and transactions as local-only.
- Profile/avatar, settings, game state, and the main application database are saved through browser localStorage. This is device-local storage, not cross-device cloud sync.
- The wallet SQL foundation exists, but the app does not yet call its wallet tables or RPC. Do not treat that schema alone as a functioning in-app online wallet.
- The current browser smoke suite verifies screen visibility and navigation, not server persistence or all privileged workflows.

## Safe implementation order

1. Keep the Bee Kingdom artwork and current guest entry unchanged.
2. Define and review the canonical server data model for members, wallet ledger, chat, rooms, game progress, profile, missions, achievements, and notifications. Reuse existing tables where they exist; do not create duplicate member identities.
3. Add authenticated, role-checked server APIs/RPCs and row-level security. Never put service-role credentials in the APK or browser.
4. Add a migration/compatibility layer that reads existing local data without deleting or overwriting it. Any import must be idempotent, previewable, and explicitly approved before applying.
5. Connect each module to its server API and retain a clear offline state when the user is a guest or disconnected.
6. Extend automated tests to cover member/Developer/guest permissions, server persistence, retries, and Android install/launch.
7. Only then mark the full app integration as complete.

## Data safety rules

- Do not call `localStorage.clear()`, reset the app database, or rewrite existing member rows as part of integration.
- Do not seed fake member records or assign privileged roles to guests.
- Do not claim cross-device sync based only on local browser tests.
- Keep all changes on the integration branch until the owner explicitly approves a merge.
