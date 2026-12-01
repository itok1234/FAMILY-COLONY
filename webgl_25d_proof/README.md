# FC WEBGL LAB — EXPERIMENTAL

**Isolated experiment. Not production, APK, login, or main-app code.** Main Family Colony branches remain untouched.

## Locked proof baseline
- Standalone procedural island scene in Three.js/WebGL.
- WebGL initialization and canvas rendering validated in headless Chromium.
- Pixel read validation, tap interaction hint, camera reset, screenshot capture.
- CI run #9 succeeded; this is browser automation proof only, not Android-device proof.

## Next evaluation phase: visual refinement
1. Improve composition, layered environmental details, coherent materials, and soft lighting; maintain mobile readability.
2. Refine camera behavior and touch interaction; ensure reset and interaction feedback remain predictable.
3. Reduce costly effects and geometry; monitor pixel ratio, shadows, and scene complexity for mobile.
4. Validate scene rendering and interaction in CI; record limitations clearly.
5. Only after visual review, evaluate a separately isolated Android WebView test. No main APK integration or replacement without explicit approval.

## Integration gate
The lab must not be considered production-ready until visual review, Android WebView/device validation, performance checks, and integration-impact review are complete.

## Open
Serve this folder with a static HTTP server and open `index.html`. It imports Three.js 0.164.1 from jsDelivr and requires internet connectivity.

## Existing features
Procedural island, house, trees, path, decorative bee, clouds; perspective camera, lights, shadowing; pointer drag rotation, tap selection; viewport resizing and capped pixel ratio.
