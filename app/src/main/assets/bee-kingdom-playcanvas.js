import * as pc from "./vendor/playcanvas.mjs";

const canvas = document.getElementById("beeKingdom3D");
const world = document.querySelector(".world");
if (!canvas || !world) throw new Error("Bee Kingdom PlayCanvas host is missing");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lowMemory = Number(navigator.deviceMemory || 4) <= 3;
const lowCore = Number(navigator.hardwareConcurrency || 4) <= 4;
const quality = lowMemory || lowCore ? "low" : "standard";
const dprCap = quality === "low" ? 1 : 1.35;

function fallback(reason) {
  canvas.hidden = true;
  world.dataset.renderMode = "2.5d";
  world.dataset.renderFallback = reason;
}

try {
  const gl = canvas.getContext("webgl2", {
    alpha: true, antialias: false, depth: true, stencil: false,
    powerPreference: "low-power", preserveDrawingBuffer: false
  });
  if (!gl) throw new Error("WebGL 2 tidak tersedia");

  const app = new pc.Application(canvas, {
    graphicsDeviceOptions: {
      alpha: true, antialias: false, depth: true, stencil: false,
      powerPreference: "low-power"
    },
    mouse: false, touch: false, keyboard: false
  });

  app.setCanvasFillMode(pc.FILLMODE_NONE);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.scene.ambientLight = new pc.Color(0.58, 0.65, 0.78);
  app.scene.toneMapping = pc.TONEMAP_ACES;
  app.scene.gammaCorrection = pc.GAMMA_SRGB;

  const camera = new pc.Entity("Bee Kingdom Camera");
  camera.addComponent("camera", {
    clearColor: new pc.Color(0, 0, 0, 0),
    projection: pc.PROJECTION_ORTHOGRAPHIC,
    orthoHeight: 5.7,
    nearClip: 0.1,
    farClip: 100
  });
  camera.setPosition(0, 8.5, 10);
  camera.lookAt(0, 0, 0);
  app.root.addChild(camera);

  const sun = new pc.Entity("Soft Kingdom Light");
  sun.addComponent("light", {
    type: pc.LIGHTTYPE_DIRECTIONAL,
    color: new pc.Color(1, 0.91, 0.72),
    intensity: 1.15,
    castShadows: quality !== "low",
    shadowResolution: quality === "low" ? 512 : 1024
  });
  sun.setEulerAngles(42, 28, 0);
  app.root.addChild(sun);

  function material(color, metalness = 0, gloss = 0.35) {
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(color[0], color[1], color[2]);
    m.metalness = metalness;
    m.gloss = gloss;
    m.update();
    return m;
  }
  const mats = {
    grass: material([0.19, 0.43, 0.28]),
    path: material([0.68, 0.56, 0.36]),
    wall: material([0.91, 0.76, 0.48]),
    roof: material([0.25, 0.17, 0.13]),
    gold: material([0.91, 0.65, 0.22], 0.22, 0.55),
    leaf: material([0.22, 0.52, 0.31]),
    water: material([0.17, 0.53, 0.68], 0.1, 0.6)
  };
  function box(name, position, scale, mat) {
    const e = new pc.Entity(name);
    e.addComponent("render", { type: "box", material: mat });
    e.setLocalPosition(position[0], position[1], position[2]);
    e.setLocalScale(scale[0], scale[1], scale[2]);
    app.root.addChild(e);
    return e;
  }
  function sphere(name, position, scale, mat) {
    const e = new pc.Entity(name);
    e.addComponent("render", { type: "sphere", material: mat });
    e.setLocalPosition(position[0], position[1], position[2]);
    e.setLocalScale(scale[0], scale[1], scale[2]);
    app.root.addChild(e);
    return e;
  }

  // Compact, low-poly island scene. The existing HTML building controls remain the
  // accessible interaction layer and continue routing to the established modules.
  box("Floating Kingdom Island", [0, -0.55, 0], [10.4, 0.65, 6.4], mats.grass);
  box("Golden Main Path", [0, -0.18, 0.55], [1.05, 0.12, 4.9], mats.path);
  box("Community House", [-3.05, 0.15, -1.15], [1.45, 1.05, 1.25], mats.wall);
  box("Community Roof", [-3.05, 0.82, -1.15], [1.75, 0.28, 1.55], mats.roof);
  box("Colony Hall", [0, 0.38, -1.55], [1.85, 1.65, 1.6], mats.wall);
  box("Colony Hall Roof", [0, 1.42, -1.55], [2.1, 0.3, 1.85], mats.gold);
  box("Arcade House", [3.05, 0.15, -1.15], [1.45, 1.05, 1.25], mats.wall);
  box("Arcade Roof", [3.05, 0.82, -1.15], [1.75, 0.28, 1.55], mats.roof);
  box("Music Hall", [-2.45, 0.05, 2.0], [1.5, 0.85, 1.2], mats.wall);
  box("Music Roof", [-2.45, 0.62, 2.0], [1.75, 0.25, 1.45], mats.gold);
  for (let i = 0; i < (quality === "low" ? 5 : 9); i++) {
    const x = -4 + (i % 5) * 2;
    const z = i < 5 ? -2.65 : 2.55;
    sphere("Garden Tree Canopy " + i, [x, 0.45, z], [0.62, 0.85, 0.62], mats.leaf);
    box("Garden Tree Trunk " + i, [x, 0.02, z], [0.18, 0.75, 0.18], mats.roof);
  }
  sphere("Honey Pond", [3.6, -0.12, 2.15], [1.2, 0.13, 0.72], mats.water);

  const bee = sphere("Flying Bee", [0, 1.65, 1.25], [0.34, 0.23, 0.28], mats.gold);
  const stripe = box("Bee Stripe", [0, 1.65, 1.25], [0.12, 0.25, 0.3], mats.roof);
  const resize = () => {
    const rect = world.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    app.resizeCanvas(canvas.width, canvas.height);
  };
  new ResizeObserver(resize).observe(world);
  resize();

  let elapsed = 0;
  app.on("update", dt => {
    if (reducedMotion) return;
    elapsed += Math.min(dt, 0.05);
    const y = 1.65 + Math.sin(elapsed * 2.1) * 0.12;
    bee.setLocalPosition(Math.sin(elapsed * 0.65) * 0.32, y, 1.25);
    stripe.setLocalPosition(Math.sin(elapsed * 0.65) * 0.32, y, 1.25);
  });
  app.start();
  world.dataset.renderMode = "playcanvas-webgl2";
  world.dataset.renderQuality = quality;
  window.__FC_PLAYCANVAS__ = { app, quality, engine: "PlayCanvas", webgl: 2 };
} catch (error) {
  console.warn("PlayCanvas fallback:", error);
  fallback(String(error && error.message || error));
}
