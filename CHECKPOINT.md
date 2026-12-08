# Jurassic Terrarium checkpoint

- **Current version:** v1.4.4.
- **Target:** Samsung UN85TU7000FXZA; Tizen 5.5 / Chromium M69 is the Samsung 2020-generation reference, not a query of the user's firmware. Real TV browser, GPU, audio, resolution and sustained frame rate remain unverified.
- **Files changed:** `index.html`, `tests/behavior-smoke.mjs`, `README.md`, `CHECKPOINT.md`.
- **Feature:** centralized Spinosaurus Canvas triangle fallback and added measurable diagnostics: GPU failures, Canvas fallback frames, and Canvas fallback triangles.
- **Regression improvement:** smoke assertions distinguish GPU buffer allocations from per-frame updates and verify one allocation during the 601-frame steady-state test. Existing context-loss assertions still check Spinosaurus-specific Canvas fallback counters. The previous generic Canvas fill assertion could pass because the sky/scene fallback painted, even if the dinosaur itself was not.
- **Architecture:** one shared WebGL context renders sky and Spinosaurus; CPU still generates poses, transforms and sorts triangles. Canvas fallback remains.
- **Validation:** edits were applied to the fetched v1.4.3 source and test files. Full Node suite and real Chromium rendering were not executed in this run.
- **Known limitations:** actual driver context-loss behaviour remains unverified; terrain and other dinosaurs remain Canvas 2D; Spinosaurus animation is CPU-generated; no photorealistic rendering.
- **Next single task:** stage this exact committed build in real Chromium and measure GPU upload/allocation behaviour plus rendered-pixel output before extending GPU rendering to additional species.
