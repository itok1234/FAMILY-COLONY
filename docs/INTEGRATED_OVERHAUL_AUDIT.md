# FAMILY COLONY Integrated Overhaul — Audit checkpoint

**Scope:** `feature/family-colony-integrated-overhaul`  
**Audited baseline:** `8a3546117e4f9625f236a8964e450da7ce8c12bf`  
**Checkpoint purpose:** preserve the integrated branch and improve CI coverage without resetting data, changing role/auth policy, or merging to `main`.

## Findings

| Area | Current implementation observed | Status / risk |
|---|---|---|
| Login / Member | Member login and activation call the `fc-member-auth` Supabase Edge Function; session refresh is handled in the HTML layer. | Backend authentication exists in source; physical-device and backend contract tests remain required. |
| Developer | PIN login/setup and password-change paths; Developer access is gated separately from Member. | Do not change PIN, role, or bootstrap policy during visual work. |
| Guest | Recommendation-code login and guest application flow; guest session is stored separately. | Guest content and local UI are not proof of server-backed persistence. |
| Home / 2.5D | Responsive HTML/CSS scene composition, layered artwork, landmark/service tiles and motion effects. | The Home scene is WebView/CSS, not a Godot 3D scene. Visual quality and real-device touch/layout QA remain open. |
| Profile | Avatar, photos/frames and profile fields are part of the local application state. | Local-only state is not cross-device synchronization. |
| Chat | Group/private/room messages, image handling and voice recording are present in the HTML app. | Message stores are local; the UI explicitly describes demo/local behavior. Realtime cross-device delivery is not verified. |
| Games | Multiple game modules and reward interactions exist in the HTML app. | Client-side game/reward state is not authoritative and must not be treated as secure currency accounting. |
| Settings / Navigation | Responsive navigation and settings-related controls are in the single-page HTML app. | Full behavior needs device-level regression; avoid sweeping navigation changes. |
| Android bridge | WebView uses Android asset hosting, constrained navigation, file chooser and audio permission; a narrow bridge launches the separate Godot Activity and passes short-lived credentials. | Static source review only; native permission, lifecycle and token handling need emulator/device tests. |
| 3D world | Godot world scene, session gate, avatar controller, room manager and chat/multiplayer scripts are packaged into the APK. | World session is gated, but room/network systems are foundations; backend/realtime production behavior is not verified. |
| Persistence | App state is merged with schema defaults and stored in WebView LocalStorage; auth session is held in sessionStorage. | Device-local storage, backups, migration, and privacy remain important; clearing WebView data can affect local state. Do not migrate/delete without a verified backup and mapping. |

## Backend auth/session review

- Member credentials are verified through Supabase Auth; the Edge Function then checks the linked member record and active status.
- Activation codes are hashed, time-limited and consumed through a server-only RPC that links the Auth UID. The function attempts to delete a newly created Auth account when code consumption fails.
- Developer PIN storage is hashed in the database. The verification function tracks failed attempts and applies a temporary lock; Developer session issuance checks the reserved Developer member and Auth link.
- Guest recommendation codes are hashed, one-use and time-limited; guest tokens are stored as hashes and guest sessions expire. Guest applications are server-validated.
- The world-session Edge Function validates the bearer token, member/Auth UID link and active status before returning a constrained world-permission snapshot. Developer is mapped to ordinary world-player permissions.
- Static review did not alter any of these flows. Deployment secrets must remain in Supabase environment configuration; do not put service-role or bootstrap secrets into the app/repository.

## Concrete CI defects fixed in this checkpoint

1. **Android emulator ABI mismatch:** the smoke workflow requested an x86_64 emulator while the default debug APK was filtered to ARM ABIs. Added a dedicated `fcEmulatorX86_64` build property for the smoke-only APK.
2. **Package suffix mismatch:** the smoke workflow previously attempted to launch `onlinetest13`, while the current debug build uses `onlinetest15`. The workflow now installs/launches the matching package.
3. **Smoke coverage was not automatic:** added a branch/path trigger for the integrated-overhaul branch so the embedded-world startup test can run on changes.
4. **Godot validation branch coverage:** the Godot validation workflow now includes the integrated-overhaul branch and relevant WebView/native source paths.
5. **Chat voice-stop handler:** removed a duplicate function definition that overrode timer cleanup; manual stop now clears the 15-second auto-stop timer consistently.

## Guardrails

- No login/role/PIN/bootstrap logic was changed.
- No database, roster, wallet, migration or chat data was reset or migrated.
- No backend schema or production credentials were changed.
- No merge to `main` or baseline branch was performed.
- CI emulator startup uses deliberately invalid session credentials only to exercise the embedded-world launch/gate path; it is not an authenticated gameplay test.

## Remaining release gates

- Test Member, Developer, Guest, logout/session refresh and recovery on a physical Android device.
- Test profile persistence, chat image/audio handling, game flows and Settings on-device.
- Verify actual world session with valid backend credentials, movement/action controls, room isolation, presence and chat.
- Move authoritative economy, role, game reward and cross-device chat writes to verified backend paths before production.
- Review embedded legacy migration roster/privacy exposure in the public source before production distribution; this checkpoint deliberately did not remove it.
- Keep the 2.5D Home and separate Godot world distinct in acceptance criteria: successful APK build does not prove the Home visual is complete or that the world is live multiplayer.
