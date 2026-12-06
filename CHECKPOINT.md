# Jurassic Terrarium checkpoint

- **Current version:** v1.4.2.
- **Target:** Samsung UN85TU7000FXZA; physical TV browser, actual GPU, audio, resolution and sustained frame rate remain unverified.
- **Files changed:** `index.html`, `tests/behavior-smoke.mjs`, `README.md`, `CHECKPOINT.md`.
- **Feature:** Spinosaurus GPU draw failure now falls back to painting the same frame's retained projected triangles through Canvas 2D. This prevents a failed/invalid dynamic WebGL draw from dropping the animal for that frame. Main scene, QA snapshot and status labels are aligned to v1.4.2.
- **Architecture:** one shared WebGL context renders sky and Spinosaurus; CPU still generates poses, transforms and sorts triangles. Canvas fallback remains.
- **Validation:** exact source transformations checked for unique target blocks; full Node suite and real browser test have not been executed in this run.
- **Known limitations:** no real Chromium pixels or context-loss event has been tested; terrain and other dinosaurs remain Canvas 2D; Spinosaurus animation is CPU-generated; no photorealistic rendering.
- **Next single task:** stage this exact repository source in a local Chromium test and explicitly dispatch a WebGL context-loss event to verify that Spinosaurus remains visible through Canvas fallback.
