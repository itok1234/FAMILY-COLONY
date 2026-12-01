# FC WEBGL LAB — EXPERIMENTAL

**This is a separate experiment only. It is NOT the Family Colony APK, app home, or production code.** It does not replace or modify current home/login.

## Goal
Test whether a standalone Three.js/WebGL scene can provide tangible depth, simple touch interaction and mobile viewport behavior before committing to a home-screen rebuild.

## Open
Serve this folder with any static HTTP server and open `index.html`. The page imports Three.js 0.164.1 from jsDelivr, so an internet connection is required.

## Included
- Procedural floating island, path, house and trees (no downloaded artwork)
- Perspective camera, hemisphere and directional lighting, shadows
- Pointer drag rotation and object tap selection
- Adaptive viewport resizing and capped pixel ratio

## Limitations / gate
A browser CI screenshot is only a preliminary desktop Chromium proof. It is **not** proof of Android WebView compatibility, Redmi performance, visual quality, or application integration. Those require separate tests. The prototype is isolated on branch `prototype/webgl-25d-proof`.
