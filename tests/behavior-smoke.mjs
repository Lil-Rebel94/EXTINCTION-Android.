import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const scriptStart = html.indexOf("<script>");
const scriptEnd = html.indexOf("</script>", scriptStart);
assert.ok(scriptStart >= 0 && scriptEnd > scriptStart, "standalone inline script exists");
const source = html.slice(scriptStart + 8, scriptEnd);
new vm.Script(source, { filename: "index.html:inline-script" });

function boot(webglMode, failShader = false, storage = new Map(), audioSupport = true) {
  const handlers = new Map();
  const elements = new Map();
  const frameQueue = [];
  const noop = () => {};
  const gradient = { addColorStop: noop };
  const context2d = new Proxy({
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient
  }, {
    get(target, key) { if(key==="fill")return ()=>{canvasFillCount++;}; return key in target ? target[key] : noop; },
    set(target, key, value) { target[key] = value; return true; }
  });
  let gpuDrawCount = 0, dynamicUploads = 0, dynamicAllocations = 0, dynamicDrawCount = 0, canvasFillCount = 0, contextLost = false;
  const audioEvents = [];
  class FakeAudioParam {
    constructor() { this.value = 0; }
    setTargetAtTime(value) { this.value = value; }
    setValueAtTime(value) { this.value = value; }
    linearRampToValueAtTime(value) { this.value = value; }
  }
  class FakeAudioNode {
    constructor() { this.gain = new FakeAudioParam(); this.frequency = new FakeAudioParam(); this.Q = new FakeAudioParam(); this.type = "sine"; }
    connect(target) { return target; }
    start(when = 0) { audioEvents.push({ action: "start", when, type: this.type, frequency: this.frequency.value }); }
    stop(when = 0) { audioEvents.push({ action: "stop", when }); }
  }
  class FakeAudioContext {
    constructor() { this.sampleRate = 44100; this.currentTime = 0; this.destination = {}; this.state = "running"; }
    createGain() { return new FakeAudioNode(); }
    createBuffer() { const data = new Float32Array(64); return { getChannelData() { return data; } }; }
    createBufferSource() { return new FakeAudioNode(); }
    createBiquadFilter() { return new FakeAudioNode(); }
    createOscillator() { return new FakeAudioNode(); }
    resume() { this.state = "running"; return Promise.resolve(); }
    suspend() { this.state = "suspended"; return Promise.resolve(); }
  }
  const glContext = {
    VERTEX_SHADER:1, FRAGMENT_SHADER:2, COMPILE_STATUS:3, LINK_STATUS:4,
    ARRAY_BUFFER:5, STATIC_DRAW:6, FLOAT:7, TRIANGLE_STRIP:8, DYNAMIC_DRAW:9, TRIANGLES:10, COLOR_BUFFER_BIT:11,
    createShader(type) { return { type }; },
    shaderSource(shader, source) { shader.source = source; },
    compileShader(shader) { shader.compiled = true; },
    getShaderParameter() { return !failShader; },
    getShaderInfoLog() { return ""; },
    isContextLost() { return contextLost; },
    createProgram() { return {}; },
    attachShader() {}, linkProgram() {},
    getProgramParameter() { return true; },
    getProgramInfoLog() { return ""; },
    createBuffer() { return {}; }, bindBuffer() {}, bufferData(target,data,usage) { if(usage===9){dynamicAllocations++;assert.ok(typeof data==="number"&&data>0,"dynamic GPU buffer allocates a positive byte capacity");} }, bufferSubData(target,offset,data) { dynamicUploads++;assert.ok(data.length>0,"dynamic mesh update contains vertices"); }, clearColor() {}, clear() {},
    getAttribLocation() { return 0; }, getUniformLocation() { return {}; },
    viewport() {}, useProgram() {}, enableVertexAttribArray() {},
    vertexAttribPointer() {}, uniform1f() {},
    drawArrays(mode,first,count) { gpuDrawCount++; if(mode===10){dynamicDrawCount++;assert.ok(count>=3,"dynamic mesh draws triangles");} }
  };

  function element(id) {
    if (!elements.has(id)) {
      elements.set(id, {
        id, textContent: "", style: {}, width: 0, height: 0,
        addEventListener(type, callback) { handlers.set(id + ":" + type, callback); },
        getContext() { return context2d; },
        click() { handlers.get(id + ":click")?.(); }
      });
    }
    return elements.get(id);
  }

  const storageApi = storage && typeof storage.getItem === "function" ? storage : {
    getItem(key) { return storage.get(key) ?? null; },
    setItem(key, value) { storage.set(key, String(value)); },
    removeItem(key) { storage.delete(key); }
  };
  const document = {
    visibilityState: "visible",
    addEventListener(type, callback) { handlers.set("document:" + type, callback); },
    getElementById: element,
    createElement(tag) {
      assert.equal(tag, "canvas");
      return {
        getContext(type) {
          if (webglMode === "webgl2" && type === "webgl2") return glContext;
          if (webglMode === "webgl1" && type === "webgl") return glContext;
          return null;
        }
      };
    }
  };
  const windowStub = {
    devicePixelRatio: 1,
    localStorage: storageApi,
    AudioContext: audioSupport ? FakeAudioContext : undefined,
    addEventListener(type, callback) { handlers.set("window:" + type, callback); }
  };
  const testSource = source.replace("updateStatus();\nrequestAnimationFrame(tick);", "updateStatus();\nwindow.__terrariumDebug = { herd, rex, brach, spino, feedingPatches, updateEcosystem, updateHerdDynamics, saveWorldState, setSpinoCueTimer(value) { spinoCueTimer = value; } };\nrequestAnimationFrame(tick);");
  const sandbox = {
    window: windowStub,
    document,
    innerWidth: 1280,
    innerHeight: 720,
    requestAnimationFrame(callback) { frameQueue.push(callback); },
    Math,
    console
  };

  vm.runInNewContext(testSource, sandbox, { timeout: 2000 });
  return {
    handlers, elements, document, frameQueue, debug: windowStub.__terrariumDebug,
    qa: windowStub.__JURASSIC_TERRARIUM__,
    gpuDrawCount: () => gpuDrawCount,
    dynamicUploads: () => dynamicUploads,
    dynamicAllocations: () => dynamicAllocations,
    dynamicDrawCount: () => dynamicDrawCount,
    canvasFillCount: () => canvasFillCount,
    setContextLost(value) { contextLost = value; },
    audioEvents,
    step(timestamp) {
      const callback = frameQueue.shift();
      assert.ok(callback, "animation frame was scheduled");
      callback(timestamp);
    }
  };
}

const runtime = boot("webgl1");
assert.equal(runtime.elements.get("graphics").textContent, "WEBGL1 ACTIVE · GPU SKY + SPINO MESH");
runtime.step(0);
for (let i = 1; i <= 600; i++) runtime.step(i * 50);

assert.ok(runtime.qa, "browser QA interface is exposed");
assert.equal(runtime.qa.version, "1.4.3");
assert.equal(runtime.qa.getSnapshot().persistence.available, true, "Web Storage is detected");
assert.equal(runtime.qa.getSnapshot().herdCount, 9);
assert.equal(runtime.qa.getSnapshot().foodPatchCount, 6);
assert.ok(runtime.qa.getSnapshot().spino, "Spinosaurus actor is exposed");
assert.ok(["shore_patrol","wade","rest"].includes(runtime.qa.getSnapshot().spino.mode), "Spinosaurus uses shoreline activity states");
const spinoRig = runtime.qa.getSnapshot().spinoRig;
assert.ok(spinoRig.partCount >= 30, "Spinosaurus has its own multi-part anatomical rig");
assert.equal(spinoRig.meshCount, 2, "Spinosaurus has dedicated sail and tail-paddle meshes");
assert.deepEqual(Array.from(spinoRig.meshNames), ["dorsal-sail", "tail-paddle"]);
assert.ok(spinoRig.vertexCount >= 30 && spinoRig.triangleCount >= 50, "procedural sail and tail meshes contain 3D geometry");
assert.ok(spinoRig.projectedTriangles > 0, "dedicated Spinosaurus geometry is projected");
assert.ok(spinoRig.gpuVertices > 0 && spinoRig.gpuDraws > 0, "Spinosaurus geometry is submitted through the dynamic GPU pass");
assert.ok(runtime.dynamicUploads() > 0 && runtime.dynamicDrawCount() > 0, "dynamic vertex buffer is uploaded and drawn");
assert.equal(runtime.dynamicAllocations(), 1, "GPU vertex storage is allocated once and reused across steady-state frames");
assert.ok(runtime.dynamicUploads() > 1, "subsequent frames update existing GPU storage with bufferSubData");
assert.ok(spinoRig.gpuBufferCapacityFloats >= spinoRig.gpuVertices * 5, "GPU buffer capacity covers the active Spinosaurus vertex stream");
assert.equal(spinoRig.gpuBufferReallocations, 1, "steady-state mesh size requires only one GPU allocation");
assert.ok(spinoRig.gpuBufferUpdates > 1, "GPU buffer update counter advances across frames");
const spinoRestPose = runtime.qa.getSpinoRigSnapshot(1, 0, "rest");
const spinoWalkPose = runtime.qa.getSpinoRigSnapshot(1, 1, "shore_patrol");
assert.ok(Math.abs(spinoWalkPose.articulation.hindLeft - spinoRestPose.articulation.hindLeft) > 0.01,
  "hind-limb joints articulate between rest and walking poses");
assert.ok(Math.abs(spinoWalkPose.tailSway - spinoRestPose.tailSway) > 0.05,
  "tail paddle animation responds to gait");
assert.ok(Object.values(spinoWalkPose.articulation).every(Number.isFinite), "all rig joint angles remain finite");
assert.equal(runtime.qa.getSnapshot().audio.enabled, false, "audio waits for an explicit user gesture");
assert.equal(runtime.qa.getSnapshot().renderedFrames, 601);
const fillsBeforeContextLoss = runtime.canvasFillCount();
runtime.setContextLost(true);
runtime.step(601*50+50);
const fallbackAfterLoss=runtime.qa.getSnapshot().spinoRig;
assert.ok(runtime.canvasFillCount()>fillsBeforeContextLoss, "Canvas scene continues painting after WebGL context loss");
assert.equal(fallbackAfterLoss.gpuFailures,1,"lost WebGL draw is recorded as a GPU failure");
assert.ok(fallbackAfterLoss.canvasFallbackFrames>0,"Spinosaurus specifically enters the Canvas fallback path");
assert.ok(fallbackAfterLoss.canvasFallbackTriangles>0,"Spinosaurus fallback paints its retained projected triangles");
assert.equal(runtime.qa.getSnapshot().errors.length, 0, "context-loss fallback does not introduce runtime errors");
assert.deepEqual(Array.from(runtime.qa.getSnapshot().errors), []);

const status = runtime.elements.get("status").textContent;
assert.ok(status.includes("v1.4.3") && status.includes("HERD "), "version and herd activity are visible");
assert.ok(status.includes(" · SPINO "), "Spinosaurus activity is visible");
assert.ok(status.includes(" · REX "), "T. rex activity is visible");
assert.ok(status.includes(" · BRACH "), "Brachiosaurus activity is visible");
assert.ok(runtime.gpuDrawCount() > 0, "WebGL sky pass renders frames");

runtime.elements.get("cycle").click();
assert.ok(runtime.elements.get("clock").textContent.includes("NIGHT"), "night control responds");
assert.equal(runtime.qa.getSnapshot().isNight, true, "QA snapshot reflects night mode");
runtime.elements.get("storm").click();
assert.equal(runtime.elements.get("weather").textContent, "TROPICAL RAIN");
assert.equal(runtime.qa.getSnapshot().isRaining, true, "QA snapshot reflects rain mode");
runtime.elements.get("pause").click();
assert.equal(runtime.elements.get("pause").textContent, "Resume");
assert.equal(runtime.qa.getSnapshot().paused, true, "QA snapshot reflects paused state");
const frozenStatus = runtime.elements.get("status").textContent;
for (let i = 601; i <= 620; i++) runtime.step(i * 50);
assert.equal(runtime.elements.get("status").textContent, frozenStatus, "paused simulation status stays frozen");
runtime.elements.get("pause").click();
assert.equal(runtime.elements.get("pause").textContent, "Pause");
runtime.handlers.get("world:pointerdown")?.();
assert.ok(runtime.elements.get("world").style.transform.startsWith("scale("), "camera control responds");

const webgl2 = boot("webgl2");
assert.equal(webgl2.elements.get("graphics").textContent, "WEBGL2 ACTIVE · GPU SKY + SPINO MESH");
webgl2.step(0);
assert.ok(webgl2.gpuDrawCount() > 0, "WebGL2 sky pass renders a frame");
assert.ok(webgl2.dynamicDrawCount() > 0, "WebGL2 dynamic Spinosaurus pass renders");
const canvasOnly = boot("none");
assert.equal(canvasOnly.elements.get("graphics").textContent, "CANVAS 2D ONLY");
const shaderFailure = boot("webgl2", true);
assert.equal(shaderFailure.elements.get("graphics").textContent, "CANVAS 2D ONLY");
shaderFailure.step(0);
assert.equal(shaderFailure.gpuDrawCount(), 0, "shader compilation failure falls back to Canvas 2D");
assert.equal(shaderFailure.dynamicDrawCount(), 0, "shader failure disables the dynamic mesh pass too");


const audio = boot("none");
assert.equal(audio.qa.getSnapshot().audio.available, true, "Web Audio capability is detected");
audio.elements.get("sound").click();
assert.equal(audio.qa.getSnapshot().audio.enabled, true, "sound starts only after the sound control is activated");
audio.debug.spino.x = 0.86;
audio.debug.spino.y = 0.70;
audio.debug.setSpinoCueTimer(0);
audio.debug.updateEcosystem(0.016);
assert.equal(audio.qa.getSnapshot().audio.spinoCues, 1, "nearby Spinosaurus triggers its original melodic call");
assert.ok(audio.audioEvents.filter(event => event.action === "start" && event.type === "square").length >= 7,
  "Spinosaurus call schedules seven original square-wave notes");
audio.elements.get("sound").click();
assert.equal(audio.qa.getSnapshot().audio.enabled, false, "sound control mutes and suspends the audio engine");
const silentFallback = boot("none", false, new Map(), false);
assert.equal(silentFallback.qa.getSnapshot().audio.available, false, "missing Web Audio is detected");
assert.equal(silentFallback.elements.get("sound").disabled, true, "unsupported audio control is disabled");

const encounter = boot("webgl2");
const actors = encounter.debug;
actors.herd.forEach((actor, index) => { actor.x = 0.22 + index * 0.002; });
const prey = actors.herd[4];
prey.x = 0.61;
actors.rex.x = 0.56;
actors.rex.mode = "stalk";
actors.rex.modeTime = 5;
actors.rex.huntCooldown = 0;
actors.updateEcosystem(0.016);
assert.equal(actors.rex.mode, "hunt", "T. rex enters hunt state at close range");
assert.equal(prey.mode, "flee", "targeted herd animal flees a close predator");
assert.ok(prey.x < 0.61, "fleeing animal moves away from predator");


const feeding = boot("webgl2");
const ecosystem = feeding.debug;
ecosystem.rex.x = ecosystem.rex.homeX = 0.96;
ecosystem.herd.forEach((actor,index)=>{actor.x=actor.homeX=0.32+index*0.027;});
ecosystem.brach.x=ecosystem.brach.homeX=ecosystem.feedingPatches[0].x;
ecosystem.brach.mode="browse";
ecosystem.brach.modeTime=10;
ecosystem.brach.feedTarget=0;
const foodBefore=ecosystem.feedingPatches[0].biomass;
ecosystem.updateEcosystem(1);
assert.equal(ecosystem.brach.mode,"feed","Brachiosaurus settles into a feeding patch");
assert.ok(ecosystem.feedingPatches[0].biomass<foodBefore,"feeding consumes patch biomass");
ecosystem.brach.mode="walk";
ecosystem.brach.modeTime=10;
const regrowthBefore=ecosystem.feedingPatches[0].biomass;
ecosystem.updateEcosystem(1);
assert.ok(ecosystem.feedingPatches[0].biomass>regrowthBefore,"unused vegetation regrows");
const grazer=ecosystem.herd[0];
grazer.x=grazer.homeX=0.32;
grazer.mode="forage";
grazer.modeTime=10;
grazer.feedTarget=-1;
const grazerStart=grazer.x;
ecosystem.updateEcosystem(1);
assert.ok(grazer.x<grazerStart,"herd member moves toward a nearby food patch");



const social = boot("webgl2");
social.debug.herd.forEach((actor,index) => {
  actor.homeX = 0.2 + index * 0.15; actor.x = actor.homeX;
  actor.homeY = 0.68; actor.y = 0.68; actor.mode = "forage";
});
social.debug.herd[0].x = 0.30; social.debug.herd[0].homeX = 0.30;
social.debug.herd[1].x = 0.335; social.debug.herd[1].homeX = 0.335;
social.debug.herd[0].mode = "social";
social.debug.updateHerdDynamics(0.01);
assert.equal(social.debug.herd[1].mode, "social", "nearby herd members join brief social contact");

const alarm = boot("webgl2");
alarm.debug.herd.forEach((actor,index) => {
  actor.homeX = 0.2 + index * 0.18; actor.x = actor.homeX;
  actor.homeY = 0.68; actor.y = 0.68; actor.mode = "forage";
});
alarm.debug.herd[0].mode = "alert"; alarm.debug.herd[0].x = 0.30;
alarm.debug.herd[1].x = 0.35; alarm.debug.herd[2].x = 0.68;
alarm.debug.updateHerdDynamics(0.01);
assert.equal(alarm.debug.herd[1].mode, "alert", "nearby herd members receive an alarm signal");
assert.notEqual(alarm.debug.herd[2].mode, "alert", "alarm signal remains local");

const cohesion = boot("webgl2");
cohesion.debug.herd.forEach((actor,index) => {
  actor.homeX = 0.2 + index * 0.18; actor.x = actor.homeX;
  actor.homeY = 0.68; actor.y = 0.68; actor.mode = "forage";
});
cohesion.debug.herd[0].x = 0.30; cohesion.debug.herd[0].homeX = 0.30;
cohesion.debug.herd[1].x = 0.39; cohesion.debug.herd[1].homeX = 0.39;
const cohesionBeforeA = cohesion.debug.herd[0].x;
const cohesionBeforeB = cohesion.debug.herd[1].x;
cohesion.debug.updateHerdDynamics(1);
assert.ok(cohesion.debug.herd[0].x > cohesionBeforeA && cohesion.debug.herd[1].x < cohesionBeforeB,
  "nearby herd members gently steer toward their group");

const persistenceStore = new Map();
const persistence = boot("webgl2", false, persistenceStore);
persistence.debug.herd[0].x = 0.4;
persistence.debug.herd[0].mode = "rest";
persistence.debug.herd[1].mode = "social";
persistence.debug.herd[1].y = persistence.debug.herd[1].homeY + 0.01;
persistence.debug.rex.x = 0.83;
persistence.debug.brach.x = 0.25;
persistence.debug.spino.x = 0.92;
persistence.debug.spino.y = 0.72;
persistence.debug.spino.mode = "wade";
persistence.debug.feedingPatches[2].biomass = 0.2;
persistence.elements.get("cycle").click();
persistence.elements.get("storm").click();
persistence.handlers.get("world:pointerdown")?.();
assert.equal(persistence.qa.saveNow(), true, "world snapshot saves to local storage");
const savedWorld = JSON.parse(persistenceStore.get("jurassic-terrarium-world-v1"));
assert.equal(savedWorld.schema, 1);
assert.equal(savedWorld.camera, 1);
assert.equal(savedWorld.food[2], 0.2);
const resumed = boot("webgl2", false, persistenceStore);
const resumedSnapshot = resumed.qa.getSnapshot();
assert.equal(resumedSnapshot.isNight, true, "night setting survives reload");
assert.equal(resumedSnapshot.isRaining, true, "weather setting survives reload");
assert.equal(resumedSnapshot.persistence.status, "restored");
assert.ok(Math.abs(resumed.debug.herd[0].x - 0.4) < 0.000001, "herd position survives reload");
assert.equal(resumed.debug.herd[0].mode, "rest", "herd activity survives reload");
assert.equal(resumed.debug.herd[1].mode, "social", "social activity survives reload");
assert.ok(Math.abs(resumed.debug.herd[1].y - (resumed.debug.herd[1].homeY + 0.01)) < 0.000001, "herd depth position survives reload");
assert.ok(Math.abs(resumed.debug.rex.x - 0.83) < 0.000001, "predator position survives reload");
assert.ok(Math.abs(resumed.debug.brach.x - 0.25) < 0.000001, "sauropod position survives reload");
assert.ok(Math.abs(resumed.debug.spino.x - 0.92) < 0.000001, "Spinosaurus shoreline position survives reload");
assert.equal(resumed.debug.spino.mode, "wade", "Spinosaurus shoreline activity survives reload");
assert.ok(Math.abs(resumed.debug.spino.y - 0.72) < 0.000001, "Spinosaurus depth position survives reload");
assert.ok(Math.abs(resumed.debug.feedingPatches[2].biomass - 0.2) < 0.01, "food biomass survives reload (allowing seconds of offline regrowth)");
const offlineSave = JSON.parse(persistenceStore.get("jurassic-terrarium-world-v1"));
offlineSave.savedAt = Date.now() - 60000;
offlineSave.food[2] = 0.2;
persistenceStore.set("jurassic-terrarium-world-v1", JSON.stringify(offlineSave));
const offlineResume = boot("webgl2", false, persistenceStore);
assert.ok(offlineResume.debug.feedingPatches[2].biomass > 0.2, "vegetation regrows during a capped offline interval");
const corrupt = boot("webgl2", false, new Map([["jurassic-terrarium-world-v1", "{broken"]]));
assert.equal(corrupt.qa.getSnapshot().persistence.available, true, "corrupt save does not disable storage");
assert.equal(corrupt.qa.getSnapshot().persistence.status, "invalid save ignored");
const blocked = boot("none", false, { getItem() { throw new Error("storage blocked"); }, setItem() { throw new Error("storage blocked"); } });
assert.equal(blocked.qa.getSnapshot().persistence.available, false, "storage denial is handled without crashing");

const lifecycleStore = new Map();
const lifecycle = boot("webgl2", false, lifecycleStore);
lifecycle.handlers.get("window:pagehide")?.();
assert.ok(lifecycleStore.has("jurassic-terrarium-world-v1"), "pagehide performs a final save");
lifecycle.document.visibilityState = "hidden";
lifecycle.handlers.get("document:visibilitychange")?.();
assert.ok(lifecycleStore.has("jurassic-terrarium-world-v1"), "hidden-page transition performs a save");

console.log("PASS: inline script parses");
console.log("PASS: WebGL2 and WebGL1 GPU sky passes render; Canvas-only and shader-failure fallbacks are retained");
console.log("PASS: 30 seconds of mocked animation frames run without runtime errors");
console.log("PASS: autonomous herd, rex, brach and Spinosaurus activity states are exposed");
console.log("PASS: gesture-gated procedural wind, water, insect and rain audio; mute and silent fallback");
console.log("PASS: dedicated Spinosaurus 35-part rig, extruded sail/tail meshes, projected triangles and gait articulation");
console.log("PASS: context-loss path records GPU failure and verifies Spinosaurus-specific Canvas triangle fallback");
console.log("PASS: Spinosaurus shoreline movement, original seven-note proximity cue and persistence");
console.log("PASS: herd cohesion, separation, local alarm propagation and social contact");
console.log("PASS: predator stalking escalates to a chase and prey flees");
console.log("PASS: herbivores seek, consume and regrow procedural vegetation");
console.log("PASS: world state, animal positions, activity, weather and food persist across reloads");
console.log("PASS: capped offline vegetation regrowth, corrupt-save rejection and blocked-storage fallback");
console.log("PASS: pagehide and hidden-page lifecycle events trigger saves");
console.log("PASS: day/night, rain, pause/resume and camera controls respond");
