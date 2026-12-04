# Jurassic Terrarium checkpoint

- **Current version:** v1.4.0
- **Target:** Samsung UN85TU7000FXZA; real TV browser, audio, frame rate, resolution and long-run stability remain unverified.
- **Files changed:** `index.html`, `tests/behavior-smoke.mjs`, `README.md`, `CHECKPOINT.md`.
- **Feature:** added a second shader program plus a reusable `DYNAMIC_DRAW` vertex buffer on the existing WebGL1/WebGL2 context. Spinosaurus geometry is transformed and depth-sorted on CPU, packed as interleaved screen-space position/RGB vertices, uploaded each frame, and GPU-rasterized as triangles. The transparent GPU canvas is composited over the Canvas scene before mist/vignette. No second context is created.
- **Fallback:** when WebGL or shader setup fails, the Spinosaurus retains its previous Canvas 2D triangle painter. The main scene remains usable through Canvas-only fallback.
- **Tests added:** smoke harness now asserts dynamic buffer uploads, triangle draw calls, GPU vertex counts, WebGL2 path, and shader-failure fallback. Main inline script syntax was checked after modification; test harness syntax is checked separately.
- **Known limitations:** CPU still builds and transforms the Spinosaurus triangles; this is not GPU skeletal skinning. Only Spinosaurus uses the dynamic GPU mesh pass; all other dinosaurs, terrain and set dressing remain Canvas 2D. Mocked GL tests do not prove shader compilation or pixels on a real driver. No Chromium screenshot or Samsung TV test has been performed. Photorealism is not achieved.
- **Next single task:** build a real local Chromium execution harness for this exact standalone page and capture a nonblank screenshot plus WebGL console/error output before migrating additional geometry.
