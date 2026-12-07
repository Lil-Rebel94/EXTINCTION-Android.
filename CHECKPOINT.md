# Jurassic Terrarium checkpoint

- **Current version:** v1.4.3.
- **Target:** Samsung UN85TU7000FXZA; Tizen 5.5 / Chromium M69 is the Samsung 2020-generation reference, not a query of the user's firmware. Real TV browser, GPU, audio, resolution and sustained frame rate remain unverified.
- **Files changed:** `index.html`, `tests/behavior-smoke.mjs`, `README.md`, `CHECKPOINT.md`.
- **Feature:** centralized Spinosaurus Canvas triangle fallback and added measurable diagnostics: GPU failures, Canvas fallback frames, and Canvas fallback triangles.
- **Regression improvement:** the context-loss test now checks Spinosaurus-specific fallback counters and retained projected triangle count. The previous generic Canvas fill assertion could pass because the sky/scene fallback painted, even if the dinosaur itself was not.
- **Architecture:** one shared WebGL context renders sky and Spinosaurus; CPU still generates poses, transforms and sorts triangles. Canvas fallback remains.
- **Validation:** source replacements were applied against the fetched v1.4.2 files. Full Node suite and real Chromium rendering were not executed in this run; GitHub DNS is unavailable from the local container, so the exact source could not be staged for local Chromium.
- **Known limitations:** actual driver context-loss behaviour remains unverified; terrain and other dinosaurs remain Canvas 2D; Spinosaurus animation is CPU-generated; no photorealistic rendering.
- **Next single task:** stage this exact committed build in Chromium and exercise the real `WEBGL_lose_context` extension, verifying both the normal GPU frame and the Spinosaurus Canvas fallback with screenshot/pixel evidence.
