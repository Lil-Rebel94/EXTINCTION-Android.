# Jurassic Terrarium checkpoint

- **Current version:** v1.4.1 (test-only correction; runtime remains v1.4.0).
- **Target:** Samsung UN85TU7000FXZA; real TV browser, audio, frame rate, resolution and long-run stability remain unverified.
- **Files changed:** `tests/behavior-smoke.mjs`, `README.md`, `CHECKPOINT.md`.
- **Fix:** corrected the WebGL1 smoke-test assertion. The live page reports `WEBGL1 ACTIVE · GPU SKY + SPINO MESH`; the old test incorrectly expected `WEBGL1 ACTIVE · GPU SKY`. WebGL2 assertion already matched.
- **Source inspection:** same WebGL context owns the sky and dynamic Spinosaurus program/buffer. CPU still builds, transforms and sorts triangles, then uploads interleaved screen-space position/RGB vertices for GPU rasterization. Canvas triangle painter remains the no-WebGL/shader-failure fallback.
- **Validation:** inspected exact source and confirmed the mismatch; updated the assertion. The complete Node suite was not executed in this run. No real browser/GPU/TV rendering test was performed.
- **Known limitations:** Spinosaurus pose/vertex generation remains CPU-side; other dinosaurs, terrain and set dressing remain Canvas 2D. Mock GL tests do not establish real-driver compatibility. Photorealism is not achieved.
- **Next single task:** execute the exact repository build in local Chromium and capture a real rendered frame plus console/WebGL diagnostics before migrating more geometry.
