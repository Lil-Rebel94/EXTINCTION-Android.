## v1.4.4 — reusable Spinosaurus GPU vertex storage

Replaced per-frame GPU buffer reallocation with geometrically grown capacity and `bufferSubData` updates. A reusable typed-array staging buffer now holds the CPU-generated Spinosaurus vertex stream; GPU storage is reallocated only when the stream outgrows capacity. Read-only diagnostics report allocated float capacity, allocation count and update count. The mocked regression harness distinguishes allocation from updates and asserts one allocation across the 601-frame steady-state run. This reduces avoidable WebGL memory churn, but does not eliminate CPU pose/projection work or typed-array view creation, and real-driver performance remains unmeasured.

## v1.4.3 — measurable Spinosaurus Canvas fallback

Centralized the CPU triangle painter in `paintSpinoCanvasFallback()` and added explicit counters for GPU draw failures, Canvas fallback frames, and fallback triangles. The read-only rig diagnostics expose these counters. The context-loss regression now asserts that a failed GPU draw specifically paints Spinosaurus projected triangles; the previous test only observed generic Canvas fill activity, which could be satisfied by the sky/scene fallback and did not prove the animal itself was repainted. This strengthens the mocked regression test but does not replace a real Chromium `WEBGL_lose_context` test.

## v1.4.2 — WebGL context-loss fallback

The Spinosaurus dynamic-mesh pass checks `gl.isContextLost()` before issuing GPU calls. If the shared WebGL context is lost, the sky renderer returns false so the scene uses its Canvas gradient, and the current frame's retained projected Spinosaurus triangles are painted through Canvas 2D. This is a per-frame fallback; automatic WebGL context recreation is not attempted. The mocked smoke suite now includes a context-loss regression case. Actual browser/driver behaviour still requires Chromium/device validation.

## v1.4.2 — Spinosaurus GPU draw-failure fallback

Retained the already projected Spinosaurus triangle list for the current frame while attempting the dynamic WebGL draw. If the GPU draw returns false (for example, after a WebGL context loss or driver failure), the same frame is painted through the existing Canvas 2D triangle path instead of silently omitting Spinosaurus. This avoids a visible animal disappearing when the GPU overlay becomes unavailable. Runtime/QA version labels are now aligned at v1.4.2. This fallback is source-level defensive handling; actual context-loss recovery still requires a real browser test.

## v1.4.1 — WebGL1 test expectation correction

Corrected the WebGL1 smoke-test graphics-label expectation to include the active Spinosaurus mesh pass. The previous assertion still expected the old sky-only label and would fail immediately despite the dynamic mesh path being selected. Runtime rendering code is unchanged.

## v1.4.0 — shared-context dynamic WebGL Spinosaurus pass

The dedicated Spinosaurus triangle stream now uses a second shader program and a reusable dynamic vertex buffer on the **same WebGL1/WebGL2 context** already used for the sky. CPU code still evaluates the articulated rig, transforms its parts, depth-sorts triangles and produces screen-space positions/colors; those vertices are uploaded with `DYNAMIC_DRAW` and rasterized by the GPU. The GPU overlay is cleared transparent and composited over the Canvas scene before atmospheric mist/vignette. The old CPU triangle painter remains the Canvas-only fallback when WebGL setup or either shader program fails. No second graphics context is created.

This is a hybrid CPU-pose/GPU-raster pipeline, not GPU skeletal skinning. Terrain, park set dressing and the other dinosaurs remain Canvas 2D. Actual browser/GPU/TV performance and visual parity are not yet verified.

# Jurassic Terrarium

A code-first, ambient dinosaur-island project. This repository is the working home for Jurassic Terrarium.

## v1.3.0 — dedicated articulated Spinosaurus model

Spinosaurus no longer reuses the Tyrannosaurus body template. It now has a separate procedural 3D model built from 35 ellipsoid/capsule anatomical parts plus two extruded polygon meshes: a dorsal sail and a mobile tail paddle. The head has an elongated rostrum and lower jaw; the model includes separate neck sections, paired forelimbs and hindlimbs, joints, feet and toes. A deterministic pose function drives alternating limb articulation, neck pitch, body bob and tail-fin sway across shore patrol, wading and resting states.

The model is transformed and depth-sorted as 3D triangles, then projected into the existing Canvas 2D scene. This is a dedicated articulated 3D mesh/rig **on the CPU**, not a GPU dinosaur renderer or a photorealistic asset. The WebGL pass still renders only the sky. Keeping the current projection path preserves the existing browser fallback while the anatomy and animation are developed.

The QA interface now reports rig part/mesh/vertex/triangle counts and projected triangle count. Smoke tests check deterministic geometry, finite joint angles, separate sail/tail meshes, and gait-dependent hindlimb and tail motion. Real browser/GPU/TV rendering and performance remain unverified.

## v1.1.0 — herd cohesion and social signalling

The Gallimimus-like herd now has a lightweight two-dimensional flocking layer: nearby animals gently steer toward local neighbours, avoid crowding, and remain within bounded home ranges. Brief social-contact states blend a subtle head-lowering pose between nearby animals. Threat awareness propagates locally from an alert or fleeing animal instead of requiring every dinosaur to be directly beside the T. rex. Herd depth positions and the social state are included in local saves. The read-only QA snapshot reports average nearest-neighbour spacing, alert count, social pairs and propagated alerts.

## v1.0.0 — persistent ambient world

The scene now saves a compact, versioned world snapshot to browser localStorage: animal positions and activity states, predator cooldown, feeding-patch biomass, day/night, weather, and camera view. It saves after environment/camera changes, every 15 seconds, when the page is hidden, and on pagehide. On return, saved animals and food levels are restored; vegetation regrows during up to six hours of offline time. Corrupt or incompatible saves are ignored, and browsers that deny storage continue with a fresh, unsaved world.

Persistence is local to the browser origin/device; no account, network service, or external database is used. The payload is small and stores simulation state only, not media or assets. Samsung's platform documentation lists Web Storage support for Tizen 5.5 and a 5 MB per-app Web Storage limit; exact persistence on the user's TV/browser remains unverified. See [TV compatibility notes](./docs/TV_COMPATIBILITY.md).

The QA interface now reports persistence availability/status and exposes a save-now diagnostic. The Node smoke test covers reload restoration, offline vegetation regrowth, malformed saves, and blocked-storage fallback. The browser visual harness also checks local save capability when the browser permits it.

## v0.9.0 — browser visual QA harness

The film roster has also been researched into a working baseline: **15 confirmed living dinosaur taxa across the trilogy, plus Pteranodon as a separate flying reptile**. Brief/background animals, prop-only references, and uncertain candidates are separated in [docs/SPECIES_ROSTER.md](./docs/SPECIES_ROSTER.md).

The standalone scene now exposes a read-only diagnostic snapshot at `window.__JURASSIC_TERRARIUM__` (render-frame count, canvas dimensions, selected renderer path, animal activity states, food patch count, control state, and captured runtime errors). A dependency-free browser test page at **[tests/browser-visual.html](./tests/browser-visual.html)** loads the scene in an iframe, samples the rendered canvas for nonblank visual output, checks animation progress and runtime errors, and exercises day/night, rain, pause and resume.

Run the browser check from the repository root with a local static server:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/tests/browser-visual.html`. The page reports each check in the browser; it requires no packages, external assets, or network APIs. The Node mocked-runtime test remains available separately.

## v0.8.0 — herbivore feeding and vegetation regrowth

Open **[index.html](./index.html)** in a modern browser. The page is self-contained and uses the browser's built-in Canvas 2D and optional WebGL APIs. It loads no external libraries, assets, fonts, APIs, or paid services.

### Included in this test

- Procedurally drawn island, distant mountains, lagoon, waterfall, mist, clouds, forest, visitor-centre-inspired lodge, perimeter fence, service road, and safari vehicle.
- Animated stylized Tyrannosaurus, Brachiosaurus, Gallimimus-like herd, and Spinosaurus shoreline visitor.
- Deterministic per-animal activity state machines: herd foraging, walking, alert pauses, fleeing and rest; T. rex patrol, scan, stalking, close-range pursuit and rest; Brachiosaurus browsing, walking and rest.
- Predator response: the herd raises alerts when the T. rex approaches; it can stalk a nearby animal, trigger a short pursuit, and cause the target to flee, with a cooldown to prevent constant re-triggering.
- Six procedural feeding patches support herbivore target selection, approach movement, feeding/consumption, head-lowering poses, and gradual vegetation regrowth.
- Smooth gait/browse blending, bounded roaming around each animal's home range, and a live behaviour readout.
- Optional WebGL2/WebGL1 shader-rendered sky gradient, composited into the Canvas 2D scene; shader setup failures retain the Canvas 2D fallback.
- Day/night toggle, tropical-rain toggle, pause/resume, camera-view shift, gesture-gated ambient sound, and keyboard shortcuts (**Space**, **N**, **R**).
- Responsive canvas sizing and a capped device-pixel ratio for a lighter first-run experience.

### Run locally

1. Download `index.html` from this repository.
2. Open it in a current desktop or mobile browser.
3. Use the on-screen controls, or Space / N / R on a keyboard. Select **Enable sound** once to start the procedural soundscape; select **Mute sound** to silence it.

No build step or external dependency is required. A stable HTTP(S) origin is recommended for persistent world state; browser storage behaviour for direct `file://` pages varies. For a local test, run `python3 -m http.server 8000` from the repository root and open `http://localhost:8000/`.

### Tests

Run the mocked browser/runtime smoke test with Node.js:

```sh
node tests/behavior-smoke.mjs
```

The test checks inline-script parsing, WebGL2/WebGL1/Canvas-only paths, shader-failure fallback, animation-frame execution, Spinosaurus shoreline activity and persistence, gesture-gated procedural audio, the original seven-note proximity cue, mute and silent fallback, herd cohesion/separation, local alarm propagation, social contact and saved herd depth, predator pursuit/fleeing, food seeking, vegetation consumption/regrowth, local save/reload, offline regrowth, corrupt-save handling, storage denial, page lifecycle saves, and the main controls using stubbed browser APIs. It is not a substitute for a real browser/GPU or speaker test.

### Important limits

This is an **early playable visual prototype**, not the promised photorealistic terrarium. Dinosaur bodies are assembled from procedural low-poly ellipsoid parts and projected through Canvas 2D; they are not finished anatomical models, true GPU 3D meshes, or skeletal rigs. The animals have deterministic ambient activity states and bounded roaming. Herbivores can seek nearby food patches, feed, lower their heads, and consume vegetation that gradually regrows. Successful predation and territorial boundaries are not implemented. Spinosaurus is now present as a fourth stylized dinosaur group with shoreline patrol/wading/rest states. The optional procedural soundscape uses Web Audio and starts only after a user gesture; its real output and support on the target TV have not been verified. Basic herd cohesion, spacing, local alarm propagation and brief social contact are now simulated; this remains a small stylized behaviour model, not a complete ecological or anatomical simulation. Versioned local persistence now saves the current animals, activity states, feeding-patch biomass, and environment settings, but it has not been tested on the target TV. The current predator system models stalking and fleeing only; it does not simulate kills or carcass feeding. The scene remains a hybrid renderer: only the sky gradient uses an optional WebGL2/WebGL1 shader pass, while terrain, structures, weather, vegetation and dinosaur geometry are drawn through Canvas 2D. This is not a true 3D dinosaur renderer or evidence of TV compatibility. The researched 15-species living-dinosaur roster plus Pteranodon is documented, but only four of the 15 dinosaur taxa are currently represented in the running scene: T. rex, Brachiosaurus, Gallimimus and Spinosaurus. Pteranodon and the remaining 11 dinosaur taxa are not yet implemented.

The Samsung UN85TU7000FXZA browser has **not** been tested. Samsung's published 2020 TV web-engine baseline is Tizen 5.5 / Chromium M69; its documentation lists WebGL generally but does not establish WebGL2 for this target. Samsung's general specification lists 1920×1080 application resolution even on 4K models. See [TV compatibility notes](./docs/TV_COMPATIBILITY.md). Actual resolution, frame rate, remote-control navigation, sleep/wake behaviour, and long-duration stability remain unverified. Do not treat this prototype as a 4K/60–120 FPS or TV-validated build.

## Project principles

- Original procedural code and artwork; no ripped film models, textures, footage, or soundtrack.
- Free and local-first; no paid APIs, GitHub Actions, or Codespaces.
- Distinguish confirmed on-screen species from uncertain background identifications before locking the final film roster.
- Treat visual quality and TV performance as measured engineering targets, not assumptions.

## Changelog

- **v0.1.0** — first repository-hosted, self-contained playable island scene.
- **v0.2.0** — autonomous activity state machines, bounded roaming, blended poses, live behaviour readout, and a Node-based mocked runtime smoke test.
- **v0.3.0** — runtime WebGL2/WebGL1 capability detection with explicit Canvas 2D fallback.
- **v0.4.0** — first active GPU-rendered pass: shader-based day/night sky gradient on WebGL2 or WebGL1, with Canvas 2D fallback.
- **v0.5.0** — predator-prey encounter states: T. rex stalking and short pursuit, herd alerting, targeted fleeing, and pursuit cooldown.
- **v0.6.0** — first procedural low-poly T. rex mesh.
- **v0.7.0** — procedural low-poly mesh renderer extended to the sauropod and herd groups.
- **v0.8.0** — herbivores seek, approach and feed from six procedural vegetation patches; biomass is consumed and regrows, with visible head-lowering poses.
- **v0.9.0** — read-only runtime diagnostics and a dependency-free browser visual smoke-test page for actual canvas pixels, frame progression, runtime errors, and ambient controls.
- **v1.0.0** — versioned local world persistence for animals, activity states, food biomass and environment settings; 15-second/event-driven saves, capped offline vegetation regrowth, malformed-save rejection, and storage-denial fallback.
- **v1.1.0** — local herd cohesion/separation steering, short social-contact states, nearby alarm propagation, depth-position persistence, and herd QA metrics.
- **v1.2.0** — procedural Spinosaurus shoreline actor with persistent patrol/wading/rest states, synthesized wind/water/insect/rain ambience, gesture-gated audio and an original seven-note proximity call.
- **v1.3.0** — replaced the shared T. rex-based Spinosaurus silhouette with a dedicated 35-part articulated 3D mesh/rig, extruded dorsal sail and animated tail-paddle meshes, limb/neck gait poses, projected-geometry diagnostics and deterministic rig tests.
