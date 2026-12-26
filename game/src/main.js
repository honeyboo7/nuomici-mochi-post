// Boot, input, camera, and deterministic ?shot=1..4 staging.
// Shot states are built through real engine steps (pick up, gather, deliver);
// only clock/position/wind are posed so the four frames tell one timeline:
// 17:42 decision fork -> 17:51 cart leg -> 17:58 tailwind glide -> 18:04 delivered.
import { createGame, interact, move, setMode, landmark, updateGust, forceGust, forceGustWarning } from "./engine.js";
import { draw } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

const params = new URLSearchParams(location.search);
const shot = Number(params.get("shot") || 0);
const s = createGame();
const view = { camX: s.x, camY: s.y, zoom: 1.0, shot, showCards: false, help: !shot, clean: params.get("clean") === "1", dusk: params.get("dusk") === "1" };

const GROUND_TO_LIGHT = [[700, 640], [860, 625], [1045, 600], [1250, 540], [1450, 475], [1685, 425]];

function stageBase() {
  // Real engine steps: gather two nodes on foot, then pick up the parcel.
  s.mode = "walk";
  for (const [x, y] of [[470, 560], [610, 470]]) { s.x = x; s.y = y; interact(s); }
  const post = landmark("post");
  s.x = post.x; s.y = post.y; interact(s); // pickup (flips the wind)
  // Pose this leg's wind: blowing toward the lighthouse (tailwind glide).
  s.windAngle = -0.24; s.windStrength = 1.05;
  s.clockMin = 17 * 60 + 42;
}

function stageShot(n) {
  stageBase();
  if (n === 1) {
    // Decision fork on the causeway: just launched into a tailwind glide,
    // ground road forking east below, four landmarks in frame.
    s.x = 700; s.y = 640; s.facing = -0.24;
    setMode(s, "glide");
    view.camX = 1120; view.camY = 605; view.zoom = 0.57; // pulled back: world fills frame, hero at the fork
    view.showCards = true; view.groundRoute = GROUND_TO_LIGHT;
    forceGustWarning(s, 4); // a gust front is minutes out: ride it or gather?
    s.message = "Wind to the lighthouse — glide fast, or stay low and gather?";
    if (view.clean) { // Variant B: closer fork camera, hero vs lighthouse focal pair
      view.camX = 1124; view.camY = 575; view.zoom = 0.66; s.message = "";
    }
  } else if (n === 2) {
    // Kite launch in Sunfall Reach: carted through the open Sun Gate,
    // barged from Coral Harbor, now Ash launches her off Kite Roost —
    // the new region's new verb, cart parked below the tower.
    s.x = 640; s.y = 350; s.mode = "walk"; interact(s); // gather (+1 stamp)
    s.x = 955; s.y = 965; setMode(s, "cart");
    s.sunGateOpen = true; // opened by this leg's east tailwind (engine rule)
    const harbor = landmark("harbor");
    s.x = harbor.x; s.y = harbor.y; interact(s); // barge: you + cart to Kite Roost
    const roost = landmark("roost");
    s.x = roost.x; s.y = roost.y; s.mode = "walk"; interact(s); // kite launch
    s.x = 1585; s.y = 1365; s.facing = -0.85; // airborne, climbing north-east
    s.playSec = 26; // keeper hint: gust in 18s, matching the 17:58 front
    s.clockMin = 17 * 60 + 51;
    view.camX = 1310; view.camY = 1275; view.zoom = 0.72;
    view.groundRoute = [[985, 1085], [820, 1300], [620, 1460], [1050, 1500],
      [1480, 1460], [1620, 1015], [1660, 720], [1685, 480]];
    view.bubbles = [
      { id: "gate", dx: 30, dy: -78 },
      { id: "roost", dx: -170, dy: -110 },
    ];
  } else if (n === 3) {
    // Gust front sweeping through: courier riding the surge band toward the
    // lighthouse, front diagonal across the frame, wind flipping behind her.
    s.stamps = 3;
    s.x = 1360; s.y = 505; s.facing = -0.3;
    setMode(s, "glide");
    forceGust(s, { x: s.x, y: s.y, dir: -0.58 }); // diagonal front across the frame
    s.clockMin = 17 * 60 + 58;
    view.camX = 1470; view.camY = 480; view.zoom = 0.92;
    view.groundRoute = [[1250, 540], [1450, 475], [1685, 425]];
    s.message = "GUST FRONT — wind flipping! Ride the surge east!";
  } else if (n === 4) {
    // Delivery settlement at the lit lighthouse, via real interact().
    s.stamps = 3; s.routeTaken = ["cart", "glide"];
    const light = landmark("lighthouse");
    s.x = light.x - 55; s.y = light.y + 62; s.mode = "walk"; s.facing = -0.6;
    interact(s); // deliver: +2 stamps, lighthouse lit, quest complete
    s.playSec = 74; // next gust a while off; keeper hint counts down
    s.clockMin = 18 * 60 + 4;
    view.camX = 1560; view.camY = 520; view.zoom = 0.92;
    view.celebrate = true;
    view.bubbles = [{ id: "lighthouse", dx: -150, dy: -110 }];
    view.settlement = {
      line: "Lighthouse lit — routes revealed",
      route: "CART → GLIDE · gust leg",
    };
  }
}

if (shot >= 1 && shot <= 4) {
  stageShot(shot);
  const t = 2.6;
  const frame = () => { draw(ctx, W, H, s, t, view); requestAnimationFrame(frame); };
  frame();
} else {
  const keys = new Set();
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === "1") setMode(s, "glide");
    if (k === "2") setMode(s, "cart");
    if (k === "3") setMode(s, "walk");
    if (k === "e" || k === " ") { e.preventDefault(); interact(s); }
    if (k === "c") view.showCards = !view.showCards;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  let last = performance.now(), t = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    updateGust(s, dt); // gust fronts sweep on their deterministic schedule
    let dx = 0, dy = 0;
    if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
    if (keys.has("d") || keys.has("arrowright")) dx += 1;
    if (keys.has("w") || keys.has("arrowup")) dy -= 1;
    if (keys.has("s") || keys.has("arrowdown")) dy += 1;
    if (dx || dy) move(s, dx, dy, dt);
    view.camX += (s.x - view.camX) * Math.min(1, dt * 4);
    view.camY += (s.y - view.camY) * Math.min(1, dt * 4);
    view.zoom = s.mode === "glide" ? 0.86 : 1.0;
    draw(ctx, W, H, s, t, view);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
