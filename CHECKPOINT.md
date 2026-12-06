# Jurassic Terrarium checkpoint

- **Current version:** v1.4.2.
- **Target:** Samsung UN85TU7000FXZA; physical TV browser, actual GPU, audio, resolution and sustained frame rate remain unverified.
- **Files changed:** `index.html`, `tests/behavior-smoke.mjs`, `README.md`, `CHECKPOINT.md`.
- **Feature:** Spinosaurus GPU rendering checks `gl.isContextLost()`. When the shared WebGL context is lost, the sky returns to Canvas and the current Spinosaurus frame is repainted from retained projected triangles through Canvas 2D.
- **Architecture:** one shared WebGL context renders sky and Spinosaurus; CPU still generates poses, transforms and sorts triangles. Canvas fallback remains.
- **Validation:** inline scene and smoke-test module syntax compiled successfully in the V8 tool runtime. A mocked context-loss regression test was added but the full Node suite was not executed. No real browser/GPU/TV test was performed.
- **Known limitations:** real driver context-loss behavior is unverified; terrain and other dinosaurs remain Canvas 2D; Spinosaurus animation is CPU-generated; no photorealistic rendering.
- **Next single task:** run the exact build in local Chromium and dispatch a real WebGL context-loss event to verify that the animal remains visible through Canvas fallback.
