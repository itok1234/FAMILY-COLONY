# FC 3D OPEN WORLD LAB — Test Plan

This is an isolated gameplay experiment on branch `prototype/webgl-25d-proof`. It is not the FAMILY COLONY production app or an APK. The existing WebGL island camera proof remains intact.

## New playable prototype
- Three.js real-time 3D scene with a controllable third-person avatar.
- Keyboard and touch joystick movement; run toggle; camera orbit by dragging.
- Open exploration bounds without level/ticket gates; buildings and areas are reachable.
- A 3D community-house interior can be entered with ACTION and exited back to the island with ACTION.
- Proximity-based ACTION interactions, a walkable interior/exit transition, simple job start/completion, and room/activity interaction feedback.
- Mobile-friendly capped pixel ratio and responsive portrait/landscape canvas.

## Automated checks
GitHub Actions launches Chromium and checks WebGL/avatar initialization, touch-control layout, job interaction and completion, keyboard movement, landscape resizing, and JavaScript errors. This is browser CI evidence only, not a real Android performance result.

## Explicit limitations / next gates
- Art is procedural placeholder geometry, not final avatar/production assets.
- Jobs are interaction-flow simulations, not a real economy or server-backed employment system.
- Multiplayer, persistent accounts, chat, cloud saves, and the five production mini-games are not implemented in this lab.
- No APK build or main-app integration is implied.
- Before integration: test on Redmi Note 8 Pro, profile frame time/RAM/thermal behavior, refine avatar/animation/assets, expand the interior system into distinct streamed zones, and separately validate server-backed systems.
- Keep FAMILY COLONY production branch, existing login, and APK untouched until explicit integration approval.
