// Canvas renderer: sunset archipelago, one low western sun, layered density.
import {
  WORLD, ISLANDS, ROADS, SHORTCUT_ROAD, LANDMARKS, GATHER_NODES,
  currentQuest, destination, routeOptions, clockText, onLand, roadDistance, landmark,
} from "./engine.js";

// Deterministic PRNG so decor is identical every load / screenshot.
function rng(seed) { let a = seed; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); }
const R = rng(20261224);
const TREES = [], HOUSES = [], TUFTS = [], SPARKLES = [], ROCKS = [], FLOWERS = [];
for (let i = 0; i < 900 && TREES.length < 112; i++) {
  const x = 60 + R() * (WORLD.w - 120), y = 60 + R() * (WORLD.h - 120);
  if (!onLand(x, y) || roadDistance(x, y) < 72) continue;
  if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 125)) continue;
  TREES.push({ x, y, s: 0.58 + R() * 0.55, pink: R() < 0.2, hue: R() });
}
for (const [hx, hy] of [[250, 600], [430, 800], [300, 790], [950, 520], [1140, 730], [900, 720],
  [1560, 350], [1780, 500], [900, 1020], [1070, 1160], [1500, 1120], [1730, 950], [470, 220], [660, 400]])
  HOUSES.push({ x: hx, y: hy, s: 1.0 + R() * 0.45, roof: ["#c8554d", "#7a4a8c", "#2e7d8c", "#d98a3d"][HOUSES.length % 4] });
for (let i = 0; i < 2200 && TUFTS.length < 640; i++) {
  const x = 40 + R() * (WORLD.w - 80), y = 40 + R() * (WORLD.h - 80);
  if (onLand(x, y)) TUFTS.push({ x, y, p: R() * 6.28 });
}
for (let i = 0; i < 900; i++) SPARKLES.push({ x: R() * WORLD.w, y: R() * WORLD.h, p: R() * 6.28, s: 0.6 + R() });
for (let i = 0; i < 600 && ROCKS.length < 120; i++) {
  const x = 40 + R() * (WORLD.w - 80), y = 40 + R() * (WORLD.h - 80);
  if (!onLand(x, y) && roadDistance(x, y) > 60) ROCKS.push({ x, y, s: 0.6 + R() });
}
for (let i = 0; i < 900 && FLOWERS.length < 200; i++) {
  const x = 40 + R() * (WORLD.w - 80), y = 40 + R() * (WORLD.h - 80);
  if (onLand(x, y) && roadDistance(x, y) > 40) FLOWERS.push({ x, y, c: ["#ffd166", "#ff8fab", "#fff3e0"][i % 3] });
}

// Reef islets in the open water (density for the empty south-east channel).
const REEFS = [[1365, 765, 58, 24], [1545, 845, 44, 18], [1765, 735, 66, 26], [1935, 620, 48, 20],
  [1215, 905, 40, 16], [760, 955, 52, 21], [420, 1120, 46, 18], [1880, 930, 54, 22]];
// Roadside furniture: lamps, mailboxes and fence runs along the roads.
const LAMPS = [[610, 655], [790, 612], [960, 592], [1160, 562], [1360, 500], [470, 535], [665, 462], [1015, 760], [1160, 1042], [1560, 1018]];
const MAILBOXES = [[735, 672], [1085, 638], [1305, 568], [520, 430], [1005, 955], [1710, 520]];
const FENCES = [[[560, 668], [700, 650]], [[880, 640], [1010, 622]], [[1120, 585], [1240, 548]], [[400, 585], [455, 500]]];

let grain = null;
function makeGrain() {
  grain = document.createElement("canvas"); grain.width = grain.height = 220;
  const g = grain.getContext("2d"), img = g.createImageData(220, 220), r = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + r() * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

export function draw(ctx, W, H, s, t, view) {
  if (!grain) makeGrain();
  const zoom = view.zoom;
  const X = (x) => (x - view.camX) * zoom + W / 2;
  const Y = (y) => (y - view.camY) * zoom * 0.94 + H / 2;
  const S = zoom; // world->screen scale
  const inView = (x, y, m = 160) => { const px = X(x), py = Y(y); return px > -m && px < W + m && py > -m && py < H + m; };

  drawWater(ctx, W, H, X, Y, S, t);
  drawIslands(ctx, X, Y, S);
  drawRoads(ctx, X, Y, S, s);
  drawGatherNodes(ctx, X, Y, S, s, t);
  drawRoadside(ctx, X, Y, S, t);
  if (!view.settlement) drawRoutes(ctx, X, Y, S, s, t, view);
  drawTuftsFlowers(ctx, X, Y, S, s, t, inView);

  // Painter's order: decor, landmarks and the courier sorted by ground y.
  const actors = [];
  for (const tr of TREES) if (inView(tr.x, tr.y)) actors.push({ y: tr.y, f: () => drawTree(ctx, X(tr.x), Y(tr.y), S * tr.s, tr) });
  for (const h of HOUSES) if (inView(h.x, h.y)) actors.push({ y: h.y, f: () => drawHouse(ctx, X(h.x), Y(h.y), S * h.s, h) });
  for (const l of LANDMARKS) if (inView(l.x, l.y, 320)) actors.push({ y: l.y + 6, f: () => drawLandmark(ctx, X(l.x), Y(l.y), S, l, s, t) });
  actors.push({ y: s.y + 8, f: () => drawCourier(ctx, X(s.x), Y(s.y), S, s, t, view) });
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.f());

  if (!view.settlement) drawBeacon(ctx, X, Y, S, s, t);
  drawWind(ctx, W, H, X, Y, S, s, t, view);
  drawLabels(ctx, X, Y, S, inView, view);
  if (view.celebrate) drawPetals(ctx, W, H, t);

  // Warm grade + vignette + grain.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, "rgba(255,150,80,0.05)"); vg.addColorStop(1, "rgba(24,10,48,0.42)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = 0.045; ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = ctx.createPattern(grain, "repeat"); ctx.fillRect(0, 0, W, H); ctx.restore();

  drawHUD(ctx, W, H, s, t, view);
}

function drawWater(ctx, W, H, X, Y, S, t) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#4a3484"); g.addColorStop(0.38, "#21597e");
  g.addColorStop(0.72, "#17707e"); g.addColorStop(1, "#12486a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sunset glitter path: a warm diagonal band from the western sun.
  ctx.save(); ctx.translate(W * 0.08, H * 0.2); ctx.rotate(0.5);
  const sun = ctx.createLinearGradient(0, -H * 0.22, 0, H * 0.22);
  sun.addColorStop(0, "rgba(255,140,70,0)"); sun.addColorStop(0.5, "rgba(255,150,75,0.44)");
  sun.addColorStop(1, "rgba(255,140,70,0)");
  ctx.fillStyle = sun; ctx.fillRect(-W * 0.2, -H * 0.22, W * 1.5, H * 0.44); ctx.restore();
  const glow = ctx.createRadialGradient(W * 0.04, -H * 0.12, 10, W * 0.04, -H * 0.12, H * 0.85);
  glow.addColorStop(0, "rgba(255,170,90,0.55)"); glow.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  // Distant island silhouettes (atmospheric perspective).
  ctx.fillStyle = "rgba(70,52,110,0.55)";
  for (const [x, y, rx, ry] of [[150, 120, 260, 60], [1050, 90, 340, 70], [1980, 130, 280, 62], [420, 1290, 300, 58], [1900, 1280, 320, 60]]) {
    ctx.beginPath(); ctx.ellipse(X(x), Y(y), rx * S, ry * S, 0, 0, 6.29); ctx.fill();
  }
  // Wave arcs + glitter sparkles.
  ctx.strokeStyle = "rgba(190,230,255,0.20)"; ctx.lineWidth = Math.max(1, 1.6 * S);
  for (const sp of SPARKLES) {
    const px = X(sp.x), py = Y(sp.y);
    if (px < -20 || px > W + 20 || py < -20 || py > H + 20 || onLand(sp.x, sp.y)) continue;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + sp.p));
    ctx.globalAlpha = 0.5 * tw;
    ctx.beginPath(); ctx.arc(px, py, 7 * S * sp.s, 3.4, 5.9); ctx.stroke();
    if (sp.s > 1.25) { ctx.fillStyle = "#ffd9a0"; ctx.fillRect(px - 1, py - 1, 2.4, 2.4); }
  }
  ctx.globalAlpha = 1;
  for (const r of ROCKS) {
    const px = X(r.x), py = Y(r.y);
    if (px < -40 || px > W + 40 || py < -40 || py > H + 40) continue;
    ctx.fillStyle = "rgba(74,64,110,0.75)";
    ctx.beginPath(); ctx.ellipse(px, py, 11 * S * r.s, 6 * S * r.s, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,190,150,0.35)";
    ctx.beginPath(); ctx.ellipse(px - 4 * S, py - 3 * S, 9 * S * r.s, 4 * S * r.s, 0.3, 0, 6.29); ctx.fill();
  }
  drawReefs(ctx, X, Y, S, t);
}

function drawReefs(ctx, X, Y, S, t) {
  for (const [x, y, rx, ry] of REEFS) {
    const px = X(x), py = Y(y);
    if (px < -140 || px > 1420 || py < -80 || py > 800) continue;
    // Ripple rings.
    ctx.strokeStyle = "rgba(190,235,255,0.45)"; ctx.lineWidth = Math.max(1.4, 2.4 * S);
    for (let k = 0; k < 2; k++) {
      const grow = 1.18 + k * 0.3 + Math.sin(t * 1.8 + x * 0.01 + k) * 0.05;
      ctx.beginPath(); ctx.ellipse(px, py + 4 * S, rx * grow * S, ry * grow * S, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    ctx.fillStyle = "rgba(10,16,52,0.4)";
    ctx.beginPath(); ctx.ellipse(px + 12 * S, py + 10 * S, rx * S, ry * S, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#f2cd8e";
    ctx.beginPath(); ctx.ellipse(px, py, rx * S, ry * S, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#5da85c";
    ctx.beginPath(); ctx.ellipse(px - rx * 0.12 * S, py - ry * 0.22 * S, rx * 0.72 * S, ry * 0.66 * S, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#7a6a8c";
    ctx.beginPath(); ctx.ellipse(px + rx * 0.42 * S, py - ry * 0.3 * S, rx * 0.26 * S, ry * 0.42 * S, 0.3, 0, 6.29); ctx.fill();
    // Tiny palm-ish tree.
    ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 3.4 * S; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px - rx * 0.3 * S, py - ry * 0.3 * S);
    ctx.quadraticCurveTo(px - rx * 0.22 * S, py - 34 * S, px - rx * 0.05 * S, py - 46 * S); ctx.stroke();
    ctx.fillStyle = "#43a35e";
    for (const [ox, oy, r] of [[-16, -50, 15], [2, -58, 17], [18, -48, 13]]) {
      ctx.beginPath(); ctx.arc(px + (ox - rx * 0.05) * S, py + oy * S, r * S, 0, 6.29); ctx.fill();
    }
  }
}

function drawRoadside(ctx, X, Y, S, t) {
  // Fence runs: posts + two rails following the road edge.
  ctx.strokeStyle = "rgba(122,74,54,0.9)"; ctx.lineCap = "round";
  for (const [[ax, ay], [bx, by]] of FENCES) {
    const n = 7;
    for (const lift of [0, 13]) {
      ctx.lineWidth = 3 * S; ctx.beginPath();
      ctx.moveTo(X(ax), Y(ay) - lift * S); ctx.lineTo(X(bx), Y(by) - lift * S); ctx.stroke();
    }
    ctx.lineWidth = 4.4 * S;
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
      ctx.beginPath(); ctx.moveTo(X(x), Y(y) + 3 * S); ctx.lineTo(X(x), Y(y) - 19 * S); ctx.stroke();
    }
  }
  // Lamps with warm sunset glow.
  for (const [x, y] of LAMPS) {
    const px = X(x), py = Y(y);
    const glow = ctx.createRadialGradient(px, py - 52 * S, 2, px, py - 52 * S, 42 * S);
    glow.addColorStop(0, "rgba(255,220,150,0.75)"); glow.addColorStop(1, "rgba(255,220,150,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py - 52 * S, 42 * S, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#4a3350"; ctx.lineWidth = 4 * S;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 50 * S); ctx.stroke();
    ctx.fillStyle = "#ffd98a"; roundRect(ctx, px - 8 * S, py - 64 * S, 16 * S, 18 * S, 4 * S); ctx.fill();
    ctx.strokeStyle = "#4a3350"; ctx.lineWidth = 2.4 * S;
    roundRect(ctx, px - 8 * S, py - 64 * S, 16 * S, 18 * S, 4 * S); ctx.stroke();
  }
  // Mailboxes: red box, white envelope slot, post.
  for (const [x, y] of MAILBOXES) {
    const px = X(x), py = Y(y);
    ctx.fillStyle = "rgba(30,20,60,0.3)";
    ctx.beginPath(); ctx.ellipse(px + 8 * S, py + 3 * S, 17 * S, 6 * S, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 5 * S;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 30 * S); ctx.stroke();
    ctx.fillStyle = "#d95f57"; roundRect(ctx, px - 19 * S, py - 56 * S, 38 * S, 28 * S, 7 * S); ctx.fill();
    ctx.fillStyle = "#fff7e6"; ctx.fillRect(px - 12 * S, py - 50 * S, 24 * S, 6 * S);
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(px + 13 * S, py - 36 * S, 4 * S, 0, 6.29); ctx.fill();
  }
}

function islandPath(ctx, X, Y, i, grow = 0) {
  const S = X(1) - X(0), seed = i.cx * 0.013 + i.cy * 0.007;
  ctx.beginPath();
  for (let k = 0; k <= 56; k++) {
    const a = (k / 56) * Math.PI * 2;
    const wob = 1 + 0.045 * Math.sin(3 * a + seed) + 0.03 * Math.sin(7 * a + seed * 2);
    const px = X(i.cx) + Math.cos(a) * (i.rx + grow) * wob * S;
    const py = Y(i.cy) + Math.sin(a) * (i.ry + grow) * wob * S * 0.94;
    k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function drawIslands(ctx, X, Y, S) {
  for (const i of ISLANDS) {
    // Drop shadow into the water (sun low in the west -> shadow east).
    ctx.save(); ctx.translate(26 * S, 20 * S);
    ctx.fillStyle = "rgba(10,16,52,0.45)"; islandPath(ctx, X, Y, i, 14); ctx.fill(); ctx.restore();
    // Cliff face on the south-east rim.
    ctx.save(); ctx.translate(7 * S, 13 * S);
    ctx.fillStyle = "#7c4a52"; islandPath(ctx, X, Y, i, 6); ctx.fill(); ctx.restore();
    // Sand rim.
    const sand = ctx.createLinearGradient(X(i.cx - i.rx), Y(i.cy - i.ry), X(i.cx + i.rx), Y(i.cy + i.ry));
    sand.addColorStop(0, "#ffe3ae"); sand.addColorStop(0.6, "#f2cd8e"); sand.addColorStop(1, "#d99e6b");
    ctx.fillStyle = sand; islandPath(ctx, X, Y, i, 4); ctx.fill();
    // Grass: golden-green lit from the west, cooler in the east shade.
    const grass = ctx.createLinearGradient(X(i.cx - i.rx), Y(i.cy), X(i.cx + i.rx), Y(i.cy));
    grass.addColorStop(0, "#8fbf5a"); grass.addColorStop(0.45, "#5da85c"); grass.addColorStop(1, "#3d7d5e");
    ctx.fillStyle = grass; islandPath(ctx, X, Y, i, -26); ctx.fill();
    // Inner meadow patches.
    ctx.fillStyle = "rgba(255,220,140,0.16)";
    ctx.beginPath(); ctx.ellipse(X(i.cx - i.rx * 0.3), Y(i.cy - i.ry * 0.25), i.rx * 0.42 * S, i.ry * 0.34 * S, -0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(30,90,70,0.20)";
    ctx.beginPath(); ctx.ellipse(X(i.cx + i.rx * 0.35), Y(i.cy + i.ry * 0.3), i.rx * 0.36 * S, i.ry * 0.3 * S, 0.4, 0, 6.29); ctx.fill();
  }
}

function strokeRoad(ctx, X, Y, pts, width, style, dash = []) {
  ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.setLineDash(dash); ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
  ctx.stroke(); ctx.setLineDash([]);
}
function drawRoads(ctx, X, Y, S, s) {
  const roads = s.shortcutOpen ? [...ROADS, SHORTCUT_ROAD] : ROADS;
  for (const road of roads) {
    strokeRoad(ctx, X, Y, road, 30 * S, "rgba(90,55,60,0.55)");           // bridge shadow / road bed
    strokeRoad(ctx, X, Y, road, 24 * S, "#e8c491");                        // sandy road
    strokeRoad(ctx, X, Y, road, 24 * S, "rgba(255,240,200,0.25)", [2 * S, 26 * S]); // plank ticks
    strokeRoad(ctx, X, Y, road, 3 * S, "rgba(150,100,70,0.7)", [14 * S, 18 * S]);   // centre dashes
  }
  if (!s.shortcutOpen) { // the un-opened rope bridge: faint posts + dashed hint
    strokeRoad(ctx, X, Y, SHORTCUT_ROAD, 4 * S, "rgba(255,255,255,0.28)", [3 * S, 12 * S]);
  }
}

function drawGatherNodes(ctx, X, Y, S, s, t) {
  for (const n of GATHER_NODES) {
    if (s.takenNodes.has(n.id)) continue;
    const px = X(n.x), py = Y(n.y), bob = Math.sin(t * 2.4 + n.id) * 3 * S;
    ctx.fillStyle = "rgba(255,210,110,0.38)";
    ctx.beginPath(); ctx.ellipse(px, py + 4 * S, 21 * S, 8.5 * S, 0, 0, 6.29); ctx.fill();
    // Twinkling star sparkles so gather points read as collectable.
    ctx.strokeStyle = "rgba(255,240,190,0.95)"; ctx.lineWidth = Math.max(1.6, 2.6 * S); ctx.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      const a = t * 2.2 + n.id * 1.7 + k * 2.1, r = (20 + 6 * Math.sin(t * 3 + k)) * S;
      const sx = px + Math.cos(a) * r, sy = py - 16 * S + Math.sin(a) * r * 0.55, w = 6 * S;
      ctx.beginPath();
      ctx.moveTo(sx - w, sy); ctx.lineTo(sx + w, sy);
      ctx.moveTo(sx, sy - w); ctx.lineTo(sx, sy + w); ctx.stroke();
    }
    ctx.strokeStyle = "#3d7d4e"; ctx.lineWidth = 3 * S;
    ctx.beginPath(); ctx.moveTo(px, py + 6 * S); ctx.quadraticCurveTo(px + 3 * S, py - 8 * S, px, py - 16 * S + bob); ctx.stroke();
    const cols = ["#ffd166", "#b8f1cc", "#ffb3d9"];
    ctx.fillStyle = cols[n.id % 3];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.28 + t * 0.6;
      ctx.beginPath(); ctx.arc(px + Math.cos(a) * 7 * S, py - 18 * S + bob + Math.sin(a) * 5 * S, 4.6 * S, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = "#fff7e0";
    ctx.beginPath(); ctx.arc(px, py - 18 * S + bob, 4 * S, 0, 6.29); ctx.fill();
  }
}

// Hero scale: the courier is the subject, biggest on the cover fork.
const glideLift = (S) => 97 * S; // fixed altitude, independent of hero scale
function courierScale(S, view) {
  const hero = !view || !view.shot ? 1.18 : view.shot === 1 ? 1.68 : view.shot === 4 ? 1.22 : 1.3;
  return S * 1.52 * hero;
}

function drawRoutes(ctx, X, Y, S, s, t, view) {
  const d = destination(s);
  // Ground route (dashed white along the road story).
  const ground = view.groundRoute || [[s.x, s.y], [d.x, d.y]];
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 6;
  strokeRoad(ctx, X, Y, ground, 7 * S, "rgba(255,255,255,0.95)", [16 * S, 13 * S]);
  ctx.restore();
  // Glide arc (dashed gold, bowed up over the water) with chevrons. It starts
  // exactly at the courier's body so the choice reads as "from me, that way".
  const k = courierScale(S, view);
  const ax = X(s.x), ay = Y(s.y) - 34 * k - (s.mode === "glide" ? glideLift(S) : 0);
  const bx = X(d.x), by = Y(d.y) - 70 * S;
  // Start ring at the courier's feet, on the fork.
  ctx.save();
  ctx.fillStyle = "rgba(255,209,102,0.28)";
  ctx.beginPath(); ctx.ellipse(X(s.x), Y(s.y) + 8 * S, 58 * S, 19 * S, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = Math.max(3, 5 * S);
  ctx.setLineDash([10 * S, 7 * S]); ctx.lineDashOffset = -t * 30 * S;
  ctx.beginPath(); ctx.ellipse(X(s.x), Y(s.y) + 8 * S, 58 * S, 19 * S, 0, 0, 6.29); ctx.stroke();
  ctx.restore();
  const mx = (ax + bx) / 2, my = Math.min(ay, by) - Math.hypot(bx - ax, by - ay) * 0.24;
  ctx.save();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = Math.max(5, 10 * S); ctx.lineCap = "round";
  ctx.setLineDash([18 * S, 14 * S]); ctx.lineDashOffset = -t * 46 * S;
  ctx.shadowColor = "rgba(255,170,60,0.8)"; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
  ctx.setLineDash([]);
  // Solid launch segment from the body into the dashed arc (no start gap).
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const u = (i / 10) * 0.1;
    const px = (1 - u) ** 2 * ax + 2 * (1 - u) * u * mx + u ** 2 * bx;
    const py = (1 - u) ** 2 * ay + 2 * (1 - u) * u * my + u ** 2 * by;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(ax, ay, Math.max(4, 7 * S), 0, 6.29); ctx.fill();
  for (const u of [0.3, 0.55, 0.8]) {
    const px = (1 - u) ** 2 * ax + 2 * (1 - u) * u * mx + u ** 2 * bx;
    const py = (1 - u) ** 2 * ay + 2 * (1 - u) * u * my + u ** 2 * by;
    const tx = 2 * (1 - u) * (mx - ax) + 2 * u * (bx - mx), ty = 2 * (1 - u) * (my - ay) + 2 * u * (by - my);
    const a = Math.atan2(ty, tx);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * 15 * S, py + Math.sin(a) * 15 * S);
    ctx.lineTo(px + Math.cos(a + 2.5) * 13 * S, py + Math.sin(a + 2.5) * 13 * S);
    ctx.lineTo(px + Math.cos(a - 2.5) * 13 * S, py + Math.sin(a - 2.5) * 13 * S);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawTuftsFlowers(ctx, X, Y, S, s, t, inView) {
  // Grass tufts lean and wave with the wind — direction readable in-world.
  const lean = Math.cos(s.windAngle) * 12 * S, lift = Math.sin(s.windAngle) * 5 * S;
  ctx.strokeStyle = "rgba(40,102,58,0.92)"; ctx.lineWidth = Math.max(1.4, 2.8 * S); ctx.lineCap = "round";
  ctx.beginPath();
  for (const g of TUFTS) {
    if (!inView(g.x, g.y, 30)) continue;
    const px = X(g.x), py = Y(g.y), sway = Math.sin(t * 2.6 + g.p + g.x * 0.012) * 3.4 * S;
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + lean * 0.5, py - 9 * S, px + lean + sway, py - 18 * S + lift);
  }
  ctx.stroke();
  for (const f of FLOWERS) {
    if (!inView(f.x, f.y, 20)) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), 2.6 * S, 0, 6.29); ctx.fill();
  }
}

function shadow(ctx, px, py, rx, ry) {
  ctx.fillStyle = "rgba(30,20,60,0.30)";
  ctx.beginPath(); ctx.ellipse(px + rx * 0.45, py + ry * 0.4, rx, ry, 0, 0, 6.29); ctx.fill();
}

function drawTree(ctx, px, py, S, tr) {
  shadow(ctx, px, py, 26 * S, 10 * S);
  ctx.fillStyle = "#6e4630";
  ctx.fillRect(px - 3.4 * S, py - 26 * S, 6.8 * S, 26 * S);
  const greens = tr.pink ? ["#e88bb0", "#f2a7c3", "#ffd3e2"] : ["#2e7d4f", "#43a35e", "#79c26a"];
  const blobs = [[0, -52, 30], [-20, -38, 21], [20, -38, 21], [0, -34, 24]];
  blobs.forEach(([ox, oy, r], i) => {
    ctx.fillStyle = greens[Math.min(i, 2)];
    ctx.beginPath(); ctx.arc(px + ox * S, py + oy * S, r * S, 0, 6.29); ctx.fill();
  });
  ctx.fillStyle = "rgba(255,190,130,0.35)"; // sunset rim, west side
  ctx.beginPath(); ctx.arc(px - 14 * S, py - 56 * S, 15 * S, 0, 6.29); ctx.fill();
}

function drawHouse(ctx, px, py, S, h) {
  shadow(ctx, px, py, 34 * S, 12 * S);
  ctx.fillStyle = "#f6e3c2"; ctx.fillRect(px - 26 * S, py - 34 * S, 52 * S, 34 * S);
  ctx.fillStyle = "rgba(190,130,90,0.55)"; ctx.fillRect(px + 8 * S, py - 34 * S, 18 * S, 34 * S);
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(px - 33 * S, py - 32 * S); ctx.lineTo(px, py - 58 * S); ctx.lineTo(px + 33 * S, py - 32 * S);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,200,150,0.4)";
  ctx.beginPath(); ctx.moveTo(px - 33 * S, py - 32 * S); ctx.lineTo(px, py - 58 * S); ctx.lineTo(px, py - 32 * S); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd98a"; // lit window
  ctx.fillRect(px - 16 * S, py - 24 * S, 10 * S, 12 * S);
  ctx.fillStyle = "#7a4a36"; ctx.fillRect(px + 6 * S, py - 22 * S, 11 * S, 22 * S);
}

function drawLandmark(ctx, px, py, S, l, s, t) {
  if (l.id === "post") return drawPost(ctx, px, py, S, t);
  if (l.id === "windmill") return drawWindmill(ctx, px, py, S, s, t);
  if (l.id === "bell") return drawBell(ctx, px, py, S, s, t);
  if (l.id === "lighthouse") return drawLighthouse(ctx, px, py, S, s, t);
  if (l.id === "gate") return drawGate(ctx, px, py, S, s, t);
  if (l.id === "falls") return drawFalls(ctx, px, py, S, t);
}

function drawPost(ctx, px, py, S, t) {
  shadow(ctx, px, py, 62 * S, 20 * S);
  ctx.fillStyle = "#f8e8cc"; ctx.fillRect(px - 52 * S, py - 62 * S, 104 * S, 62 * S);
  ctx.fillStyle = "rgba(190,130,90,0.5)"; ctx.fillRect(px + 20 * S, py - 62 * S, 32 * S, 62 * S);
  ctx.fillStyle = "#c8554d";
  ctx.beginPath(); ctx.moveTo(px - 62 * S, py - 58 * S); ctx.lineTo(px, py - 98 * S); ctx.lineTo(px + 62 * S, py - 58 * S); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,200,150,0.45)";
  ctx.beginPath(); ctx.moveTo(px - 62 * S, py - 58 * S); ctx.lineTo(px, py - 98 * S); ctx.lineTo(px, py - 58 * S); ctx.closePath(); ctx.fill();
  // Envelope sign.
  ctx.fillStyle = "#fff7e6"; roundRect(ctx, px - 30 * S, py - 88 * S, 60 * S, 36 * S, 5 * S); ctx.fill();
  ctx.strokeStyle = "#c8554d"; ctx.lineWidth = 3.4 * S;
  ctx.beginPath(); ctx.moveTo(px - 28 * S, py - 86 * S); ctx.lineTo(px, py - 66 * S); ctx.lineTo(px + 28 * S, py - 86 * S); ctx.stroke();
  ctx.fillStyle = "#ffd98a"; ctx.fillRect(px - 40 * S, py - 44 * S, 16 * S, 18 * S);
  ctx.fillStyle = "#7a4a36"; ctx.fillRect(px + 8 * S, py - 40 * S, 18 * S, 40 * S);
  // Parcels stacked outside.
  for (const [ox, oy, r] of [[-58, -12, 0.1], [-52, -30, -0.15], [52, -10, 0.2]]) {
    ctx.save(); ctx.translate(px + ox * S, py + oy * S); ctx.rotate(r);
    ctx.fillStyle = "#d9a05b"; ctx.fillRect(-13 * S, -11 * S, 26 * S, 22 * S);
    ctx.strokeStyle = "#8a5a30"; ctx.lineWidth = 2.4 * S;
    ctx.beginPath(); ctx.moveTo(0, -11 * S); ctx.lineTo(0, 11 * S); ctx.moveTo(-13 * S, 0); ctx.lineTo(13 * S, 0); ctx.stroke();
    ctx.restore();
  }
}

function drawWindmill(ctx, px, py, S, s, t) {
  shadow(ctx, px, py, 52 * S, 18 * S);
  // Hill.
  ctx.fillStyle = "#6fae56";
  ctx.beginPath(); ctx.ellipse(px, py + 4 * S, 86 * S, 30 * S, 0, 0, 6.29); ctx.fill();
  // Tapered stone tower, lit west / shaded east.
  ctx.fillStyle = "#e8dcc4";
  ctx.beginPath(); ctx.moveTo(px - 30 * S, py); ctx.lineTo(px - 17 * S, py - 118 * S);
  ctx.lineTo(px + 17 * S, py - 118 * S); ctx.lineTo(px + 30 * S, py); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(160,110,90,0.55)";
  ctx.beginPath(); ctx.moveTo(px + 4 * S, py); ctx.lineTo(px + 6 * S, py - 118 * S);
  ctx.lineTo(px + 17 * S, py - 118 * S); ctx.lineTo(px + 30 * S, py); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8c4a5a";
  ctx.beginPath(); ctx.moveTo(px - 24 * S, py - 116 * S); ctx.lineTo(px, py - 148 * S); ctx.lineTo(px + 24 * S, py - 116 * S); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd98a"; ctx.fillRect(px - 7 * S, py - 92 * S, 13 * S, 16 * S);
  ctx.fillStyle = "#6e4630"; ctx.fillRect(px - 9 * S, py - 34 * S, 18 * S, 34 * S);
  // Sails turn with the wind; speed follows wind strength.
  const cx = px, cy = py - 128 * S, a0 = t * (0.55 + s.windStrength * 0.75);
  ctx.save(); ctx.translate(cx, cy);
  for (let k = 0; k < 4; k++) {
    ctx.save(); ctx.rotate(a0 + (k * Math.PI) / 2);
    ctx.fillStyle = "#fff3dc";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(74 * S, -13 * S); ctx.lineTo(74 * S, 9 * S); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(200,120,110,0.5)";
    ctx.beginPath(); ctx.moveTo(38 * S, -8 * S); ctx.lineTo(74 * S, -13 * S); ctx.lineTo(74 * S, 9 * S); ctx.lineTo(38 * S, 4 * S); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 3.4 * S;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(78 * S, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = "#c8554d"; ctx.beginPath(); ctx.arc(0, 0, 9 * S, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawBell(ctx, px, py, S, s, t) {
  shadow(ctx, px, py, 50 * S, 17 * S);
  ctx.fillStyle = "#e3d3b8"; ctx.fillRect(px - 26 * S, py - 132 * S, 52 * S, 132 * S);
  ctx.fillStyle = "rgba(160,110,90,0.55)"; ctx.fillRect(px + 6 * S, py - 132 * S, 20 * S, 132 * S);
  ctx.fillStyle = "#5a4a7c";
  ctx.beginPath(); ctx.moveTo(px - 36 * S, py - 128 * S); ctx.lineTo(px, py - 172 * S); ctx.lineTo(px + 36 * S, py - 128 * S); ctx.closePath(); ctx.fill();
  // Arched belfry with a golden bell that swings when rung.
  ctx.fillStyle = "#3a2f55"; roundRect(ctx, px - 17 * S, py - 126 * S, 34 * S, 44 * S, 15 * S); ctx.fill();
  const swing = s.bellRung ? Math.sin(t * 3.2) * 0.32 : Math.sin(t * 0.8) * 0.05;
  ctx.save(); ctx.translate(px, py - 122 * S); ctx.rotate(swing);
  ctx.fillStyle = "#f2b64f";
  ctx.beginPath(); ctx.moveTo(-13 * S, 30 * S); ctx.quadraticCurveTo(-11 * S, 2 * S, 0, 0);
  ctx.quadraticCurveTo(11 * S, 2 * S, 13 * S, 30 * S); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c97f2e"; ctx.fillRect(-15 * S, 28 * S, 30 * S, 6 * S);
  ctx.restore();
  if (s.bellRung) { // sound rings
    ctx.strokeStyle = "rgba(255,220,150,0.65)"; ctx.lineWidth = 3 * S;
    for (let k = 0; k < 3; k++) {
      const r = (34 + ((t * 42 + k * 26) % 78)) * S;
      ctx.globalAlpha = 0.7 - r / (150 * S);
      ctx.beginPath(); ctx.arc(px, py - 104 * S, r, -0.9, 0.9); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#ffd98a"; ctx.fillRect(px - 8 * S, py - 66 * S, 15 * S, 20 * S);
  ctx.fillStyle = "#6e4630"; ctx.fillRect(px - 10 * S, py - 36 * S, 20 * S, 36 * S);
}

function drawLighthouse(ctx, px, py, S, s, t) {
  shadow(ctx, px, py, 48 * S, 16 * S);
  ctx.fillStyle = "#5a5470";
  ctx.beginPath(); ctx.ellipse(px, py + 2 * S, 58 * S, 20 * S, 0, 0, 6.29); ctx.fill();
  // Striped tapered tower.
  const top = py - 168 * S, bot = py - 4 * S;
  for (let i = 0; i < 5; i++) {
    const y1 = bot - ((bot - top) * i) / 5, y2 = bot - ((bot - top) * (i + 1)) / 5;
    const w1 = (30 - i * 2.6) * S, w2 = (30 - (i + 1) * 2.6) * S;
    ctx.fillStyle = i % 2 ? "#f6ead6" : "#d95f57";
    ctx.beginPath(); ctx.moveTo(px - w1, y1); ctx.lineTo(px - w2, y2); ctx.lineTo(px + w2, y2); ctx.lineTo(px + w1, y1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(120,60,80,0.35)";
    ctx.beginPath(); ctx.moveTo(px + w1 * 0.25, y1); ctx.lineTo(px + w2 * 0.25, y2); ctx.lineTo(px + w2, y2); ctx.lineTo(px + w1, y1); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#3a2f55"; ctx.fillRect(px - 22 * S, top - 8 * S, 44 * S, 9 * S);
  const lit = s.lighthouseLit;
  ctx.fillStyle = lit ? "#ffe9a8" : "#9fb6c4";
  ctx.fillRect(px - 15 * S, top - 34 * S, 30 * S, 26 * S);
  ctx.fillStyle = "#c8554d";
  ctx.beginPath(); ctx.moveTo(px - 21 * S, top - 32 * S); ctx.lineTo(px, top - 56 * S); ctx.lineTo(px + 21 * S, top - 32 * S); ctx.closePath(); ctx.fill();
  if (lit) {
    // Strong beam sweeping down-left over the water toward the routes, so the
    // lit state reads at a glance (wide soft wedge + bright core + sea pool).
    const a = Math.sin(t * 0.45) * 0.1 + 2.18; // down-left, out over the water channel
    const lx = px, ly = top - 21 * S, len = 580 * S;
    for (const [half, alpha] of [[0.17, 0.55], [0.085, 0.8]]) {
      const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, len);
      grad.addColorStop(0, `rgba(255,238,175,${alpha})`);
      grad.addColorStop(0.55, `rgba(255,226,150,${alpha * 0.55})`);
      grad.addColorStop(1, "rgba(255,226,150,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(lx, ly);
      ctx.arc(lx, ly, len, a - half, a + half); ctx.closePath(); ctx.fill();
    }
    const ex = lx + Math.cos(a) * len * 0.82, ey = ly + Math.sin(a) * len * 0.82;
    ctx.fillStyle = "rgba(255,232,165,0.35)";
    ctx.beginPath(); ctx.ellipse(ex, ey, 86 * S, 24 * S, a, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,244,200,0.9)";
    ctx.beginPath(); ctx.arc(lx, ly, 20 * S, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = "#6e4630"; ctx.fillRect(px - 9 * S, py - 34 * S, 18 * S, 34 * S);
}

function drawGate(ctx, px, py, S, s, t) {
  shadow(ctx, px, py, 66 * S, 18 * S);
  // Original "Sun Gate": two coral pillars, a gently arched lintel, sun disc.
  for (const ox of [-44, 44]) {
    ctx.fillStyle = "#d95f57"; ctx.fillRect(px + (ox - 9) * S, py - 104 * S, 18 * S, 104 * S);
    ctx.fillStyle = "rgba(130,50,60,0.55)"; ctx.fillRect(px + (ox + 2) * S, py - 104 * S, 7 * S, 104 * S);
    ctx.fillStyle = "#f2b64f"; ctx.fillRect(px + (ox - 12) * S, py - 110 * S, 24 * S, 9 * S);
  }
  ctx.strokeStyle = "#c8554d"; ctx.lineWidth = 15 * S; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(px - 66 * S, py - 104 * S);
  ctx.quadraticCurveTo(px, py - 140 * S, px + 66 * S, py - 104 * S); ctx.stroke();
  ctx.strokeStyle = "rgba(255,200,150,0.6)"; ctx.lineWidth = 5 * S;
  ctx.beginPath(); ctx.moveTo(px - 66 * S, py - 110 * S);
  ctx.quadraticCurveTo(px, py - 146 * S, px + 66 * S, py - 110 * S); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(px, py - 128 * S, 17 * S, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath(); ctx.arc(px - 4 * S, py - 133 * S, 7 * S, 0, 6.29); ctx.fill();
  // Hanging lanterns sway with the wind.
  for (const ox of [-30, 0, 30]) {
    const sway = Math.sin(t * 2 + ox) * 4 * S + Math.cos(s.windAngle) * 7 * S;
    ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 2.4 * S;
    ctx.beginPath(); ctx.moveTo(px + ox * S, py - (118 - Math.abs(ox) * 0.28) * S);
    ctx.lineTo(px + ox * S + sway, py - 84 * S); ctx.stroke();
    ctx.fillStyle = "#ffb3d9";
    ctx.beginPath(); ctx.ellipse(px + ox * S + sway, py - 74 * S, 9 * S, 12 * S, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,240,200,0.8)";
    ctx.beginPath(); ctx.ellipse(px + ox * S + sway, py - 74 * S, 4.4 * S, 6 * S, 0, 0, 6.29); ctx.fill();
  }
}

function drawFalls(ctx, px, py, S, t) {
  shadow(ctx, px, py, 70 * S, 20 * S);
  // Cliff with a waterfall into a misty pool.
  ctx.fillStyle = "#6b5a78";
  ctx.beginPath(); ctx.moveTo(px - 72 * S, py); ctx.lineTo(px - 52 * S, py - 118 * S);
  ctx.lineTo(px + 58 * S, py - 118 * S); ctx.lineTo(px + 76 * S, py); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,190,150,0.30)";
  ctx.beginPath(); ctx.moveTo(px - 72 * S, py); ctx.lineTo(px - 52 * S, py - 118 * S);
  ctx.lineTo(px - 18 * S, py - 118 * S); ctx.lineTo(px - 30 * S, py); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5da85c";
  ctx.beginPath(); ctx.ellipse(px + 2 * S, py - 118 * S, 62 * S, 17 * S, 0, 0, 6.29); ctx.fill();
  const wg = ctx.createLinearGradient(0, py - 118 * S, 0, py);
  wg.addColorStop(0, "rgba(220,245,255,0.95)"); wg.addColorStop(1, "rgba(150,215,245,0.75)");
  ctx.fillStyle = wg; ctx.fillRect(px - 17 * S, py - 116 * S, 34 * S, 112 * S);
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3 * S;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    const off = ((t * 130 + k * 37) % 46) * S;
    ctx.moveTo(px + k * 7 * S, py - 116 * S + off);
    ctx.lineTo(px + k * 7 * S, py - 62 * S + off); ctx.stroke();
  }
  ctx.fillStyle = "rgba(190,235,250,0.85)";
  ctx.beginPath(); ctx.ellipse(px, py + 4 * S, 52 * S, 15 * S, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (let k = 0; k < 4; k++) {
    const mx = px + Math.sin(t * 1.3 + k * 1.7) * 26 * S;
    ctx.beginPath(); ctx.ellipse(mx, py - 6 * S - k * 5 * S, (20 - k * 3) * S, 7 * S, 0, 0, 6.29); ctx.fill();
  }
  // Rainbow in the mist — one of only a few glows.
  ctx.save(); ctx.globalAlpha = 0.4; ctx.lineWidth = 6 * S;
  ["#ff8fab", "#ffd166", "#8be0c8"].forEach((c, i) => {
    ctx.strokeStyle = c;
    ctx.beginPath(); ctx.arc(px + 8 * S, py - 4 * S, (66 - i * 8) * S, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  });
  ctx.restore();
}

function drawCourier(ctx, px, py, S, s, t, view) {
  const k = courierScale(S, view); // hero subject, biggest on the cover
  const gliding = s.mode === "glide";
  const bob = gliding ? Math.sin(t * 2.2) * 5 * k : Math.abs(Math.sin(t * 7)) * (s.mode === "walk" ? 3.4 : 1.6) * k;
  const lift = gliding ? glideLift(S) : 0;
  // Spotlight pool at the fork so the subject pops at thumbnail size.
  if (view && view.shot === 1) {
    const spot = ctx.createRadialGradient(px, py, 6, px, py, 118 * k);
    spot.addColorStop(0, "rgba(255,236,190,0.5)"); spot.addColorStop(1, "rgba(255,236,190,0)");
    ctx.fillStyle = spot;
    ctx.beginPath(); ctx.ellipse(px, py + 4 * k, 118 * k, 44 * k, 0, 0, 6.29); ctx.fill();
  }
  // Ground shadow: when gliding it drops far east/down and spreads wide,
  // with dashed altitude lines back up to the wing — height reads at once.
  if (gliding) {
    const shx = px + 62 * k, shy = py + 22 * k;
    ctx.save();
    ctx.shadowColor = "rgba(24,16,58,0.55)"; ctx.shadowBlur = 18;
    ctx.fillStyle = "rgba(24,16,58,0.42)";
    ctx.beginPath(); ctx.ellipse(shx, shy, 66 * k, 17 * k, -0.08, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255,244,220,0.65)"; ctx.lineWidth = Math.max(1.6, 2.6 * k);
    ctx.setLineDash([5 * k, 7 * k]);
    for (const ox of [-58, 0, 58]) {
      ctx.beginPath();
      ctx.moveTo(px + ox * k, py - 64 * k - lift);
      ctx.lineTo(shx + ox * 0.82 * k, shy - 6 * k);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Falling air particles under the wing.
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 9; i++) {
      const u = ((t * 0.9 + i / 9) % 1);
      const axp = px + (-70 + i * 17) * k + u * 26 * k;
      const ayp = py - 54 * k - lift + u * (54 * k + lift);
      ctx.globalAlpha = 0.85 * (1 - u);
      ctx.beginPath(); ctx.ellipse(axp, ayp, 4.6 * k, 2.4 * k, 0.5, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = "rgba(30,20,60,0.34)";
    ctx.beginPath(); ctx.ellipse(px + 12 * k, py + 6 * k, 38 * k, 12 * k, 0, 0, 6.29); ctx.fill();
  }
  const cy = py - 34 * k - lift - bob;
  // 3/4 view: body leans and face turns toward the facing/travel direction.
  const fx = clamp(Math.cos(s.facing), -1, 1);
  const lean = fx * 0.17;

  if (s.mode === "cart") drawCart(ctx, px, py, k, s, t);
  if (gliding) drawWing(ctx, px, cy, k, s, t);

  ctx.save(); ctx.translate(px, cy); ctx.rotate(lean);
  // Scarf streaming downwind (same direction as the wind arrow/ribbons),
  // drawn behind the body so its tail emerges on the downwind side.
  const wa = s.windAngle;
  const wob = Math.sin(t * 6) * 5 * k;
  const ux = Math.cos(wa), uy = Math.sin(wa);
  for (const [lw, col, off] of [[13, "#2e9db4", 0], [5.5, "#57c4d8", -3.5]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw * k; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-14 * k, (12 + off) * k);
    ctx.quadraticCurveTo(
      -14 * k + ux * 58 * k - uy * 20 * k, (12 + off) * k + uy * 34 * k + ux * 20 * k + wob,
      -14 * k + ux * 112 * k, (6 + off) * k + uy * 60 * k + wob * 1.7);
    ctx.stroke();
  }
  // Mochi body: soft pink blob, lit from the west.
  const body = ctx.createRadialGradient(-13 * k, -16 * k, 6 * k, 0, 0, 42 * k);
  body.addColorStop(0, "#ffe0ec"); body.addColorStop(0.55, "#ffb3d1"); body.addColorStop(1, "#f282b4");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30 * k, 26 * k);
  ctx.bezierCurveTo(-38 * k, -6 * k, -26 * k, -34 * k, 0, -36 * k);
  ctx.bezierCurveTo(26 * k, -34 * k, 38 * k, -6 * k, 30 * k, 26 * k);
  ctx.quadraticCurveTo(0, 34 * k, -30 * k, 26 * k);
  ctx.fill();
  ctx.strokeStyle = "rgba(122,52,92,0.85)"; ctx.lineWidth = 3.4 * k; ctx.stroke();
  // Parcel strap worn diagonally across the body, tying parcel to courier.
  if (s.carrying && s.mode !== "cart") {
    ctx.strokeStyle = "#8a5a30"; ctx.lineWidth = 7 * k; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-27 * k, -14 * k); ctx.lineTo(24 * k, 24 * k); ctx.stroke();
    ctx.strokeStyle = "#c98a45"; ctx.lineWidth = 2.6 * k;
    ctx.beginPath(); ctx.moveTo(-27 * k, -16.5 * k); ctx.lineTo(24 * k, 21.5 * k); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(2 * k, 7 * k, 4.6 * k, 0, 6.29); ctx.fill();
  }
  // Parcel on the back/side, big enough to read at thumbnail size (in cart
  // mode the parcels ride in the cart bed instead — see drawCart).
  if (s.carrying && s.mode !== "cart") {
    ctx.save(); ctx.translate(-50 * k, 18 * k); ctx.rotate(-0.13);
    ctx.fillStyle = "rgba(30,20,60,0.25)";
    roundRect(ctx, -21 * k, -16 * k, 46 * k, 40 * k, 5 * k); ctx.fill();
    ctx.fillStyle = "#e0aa5e"; roundRect(ctx, -23 * k, -20 * k, 46 * k, 40 * k, 5 * k); ctx.fill();
    ctx.fillStyle = "#c98a45"; roundRect(ctx, -23 * k, 8 * k, 46 * k, 12 * k, 5 * k); ctx.fill();
    ctx.strokeStyle = "#8a5a30"; ctx.lineWidth = 4.4 * k;
    ctx.beginPath(); ctx.moveTo(0, -20 * k); ctx.lineTo(0, 20 * k);
    ctx.moveTo(-23 * k, 0); ctx.lineTo(23 * k, 0); ctx.stroke();
    ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 2.6 * k;
    roundRect(ctx, -23 * k, -20 * k, 46 * k, 40 * k, 5 * k); ctx.stroke();
    ctx.fillStyle = "#fff7e6"; ctx.fillRect(4 * k, -16 * k, 15 * k, 12 * k);
    ctx.fillStyle = "#d95f57"; ctx.fillRect(13 * k, -15 * k, 5 * k, 6 * k);
    ctx.restore();
  }
  // Post cap, brim reaching toward the travel direction.
  const hx = fx * 6 * k;
  ctx.fillStyle = "#2e7d8c";
  ctx.beginPath(); ctx.ellipse(hx, -31 * k, 24 * k, 12 * k, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(hx - 26 * k, -33 * k, 52 * k + fx * 12 * k, 6 * k);
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(hx, -38 * k, 5.4 * k, 0, 6.29); ctx.fill();
  // Face turned 3/4 toward travel: features shift downwind/ahead.
  const ex = fx * 8 * k;
  ctx.fillStyle = "#40263a";
  ctx.beginPath(); ctx.arc(-11 * k + ex, -8 * k, 3.6 * k, 0, 6.29); ctx.arc(12 * k + ex, -8 * k, 3.6 * k, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-12.4 * k + ex, -9.6 * k, 1.3 * k, 0, 6.29); ctx.arc(10.6 * k + ex, -9.6 * k, 1.3 * k, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#40263a"; ctx.lineWidth = 2.6 * k;
  ctx.beginPath(); ctx.arc(0.5 * k + ex, 0, 6 * k, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.fillStyle = "rgba(255,110,160,0.75)"; // cheeks
  ctx.beginPath(); ctx.ellipse(-20 * k + ex, 1 * k, 7.4 * k, 4.6 * k, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(21 * k + ex, 1 * k, 7.4 * k, 4.6 * k, 0, 0, 6.29); ctx.fill();
  // Stubby feet.
  ctx.fillStyle = "#f282b4";
  const step = s.mode === "walk" ? Math.sin(t * 7) * 6 * k : 0;
  ctx.beginPath(); ctx.ellipse(-13 * k + step, 31 * k, 9 * k, 5 * k, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(13 * k - step, 31 * k, 9 * k, 5 * k, 0, 0, 6.29); ctx.fill();
  ctx.restore();
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function drawCart(ctx, px, py, k, s, t) {
  ctx.save(); ctx.translate(px, py);
  // Dust puffs + speed lines trailing behind the cart (opposite travel).
  const back = -clamp(Math.cos(s.facing), -1, 1) || -1;
  for (let i = 0; i < 6; i++) {
    const u = ((t * 1.4 + i / 6) % 1);
    const dx = back * (58 + u * 72) * k, dy = (4 - u * 14) * k;
    ctx.fillStyle = `rgba(245,225,195,${0.68 * (1 - u)})`;
    ctx.beginPath(); ctx.ellipse(dx, dy, (10 + u * 17) * k, (6 + u * 9) * k, 0, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,244,220,0.75)"; ctx.lineWidth = 4 * k; ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const yy = (-30 + i * 17) * k, len = (44 - i * 9) * k;
    ctx.beginPath(); ctx.moveTo(back * 66 * k, yy); ctx.lineTo(back * (66 * k + len), yy); ctx.stroke();
  }
  // Big readable cart bed with side rails.
  ctx.fillStyle = "#8a5630"; roundRect(ctx, -66 * k, -24 * k, 132 * k, 30 * k, 7 * k); ctx.fill();
  ctx.fillStyle = "#b57a44"; roundRect(ctx, -66 * k, -40 * k, 132 * k, 20 * k, 7 * k); ctx.fill();
  ctx.fillStyle = "#d9a05b"; roundRect(ctx, -66 * k, -44 * k, 132 * k, 9 * k, 4 * k); ctx.fill();
  ctx.strokeStyle = "#7a4a26"; ctx.lineWidth = 3.4 * k;
  for (const ox of [-44, -22, 0, 22, 44]) { ctx.beginPath(); ctx.moveTo(ox * k, -38 * k); ctx.lineTo(ox * k, -1 * k); ctx.stroke(); }
  // Parcels riding in the bed, stacked either side of the courier.
  if (s.carrying) {
    for (const [ox, oy, w, h, rot] of [[-52, -62, 40, 34, -0.08], [-48, -92, 32, 27, 0.1], [50, -60, 36, 31, 0.07]]) {
      ctx.save(); ctx.translate(ox * k, oy * k); ctx.rotate(rot);
      ctx.fillStyle = "#e0aa5e"; roundRect(ctx, -w / 2 * k, -h / 2 * k, w * k, h * k, 4 * k); ctx.fill();
      ctx.strokeStyle = "#8a5a30"; ctx.lineWidth = 3.6 * k;
      ctx.beginPath(); ctx.moveTo(0, -h / 2 * k); ctx.lineTo(0, h / 2 * k);
      ctx.moveTo(-w / 2 * k, 0); ctx.lineTo(w / 2 * k, 0); ctx.stroke();
      ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 2.4 * k;
      roundRect(ctx, -w / 2 * k, -h / 2 * k, w * k, h * k, 4 * k); ctx.stroke();
      ctx.fillStyle = "#fff7e6"; ctx.fillRect(3 * k, -h / 2 * k + 3 * k, 12 * k, 9 * k);
      ctx.restore();
    }
  }
  // Big spoked wheels.
  for (const ox of [-44, 44]) {
    ctx.fillStyle = "#4a3350"; ctx.beginPath(); ctx.arc(ox * k, 6 * k, 20 * k, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#2e1f38"; ctx.lineWidth = 3 * k;
    ctx.beginPath(); ctx.arc(ox * k, 6 * k, 20 * k, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = "#e8c491"; ctx.lineWidth = 4.4 * k;
    const a = t * 5 * -back;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(ox * k, 6 * k);
      ctx.lineTo(ox * k + Math.cos(a + i * 2.1) * 16 * k, 6 * k + Math.sin(a + i * 2.1) * 16 * k); ctx.stroke();
    }
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(ox * k, 6 * k, 5.4 * k, 0, 6.29); ctx.fill();
  }
  // Little flag on the cart streams downwind.
  ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 3.4 * k;
  ctx.beginPath(); ctx.moveTo(-60 * k, -38 * k); ctx.lineTo(-60 * k, -96 * k); ctx.stroke();
  const fw = Math.cos(s.windAngle) >= 0 ? 1 : -1;
  ctx.fillStyle = "#ff8fab";
  ctx.beginPath(); ctx.moveTo(-60 * k, -96 * k);
  ctx.quadraticCurveTo((-60 + fw * 20) * k, (-92 + Math.sin(t * 7) * 3) * k, (-60 + fw * 36) * k, -86 * k);
  ctx.quadraticCurveTo((-60 + fw * 18) * k, -84 * k, -60 * k, -80 * k);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWing(ctx, px, cy, k, s, t) {
  const flap = Math.sin(t * 2.2) * 7 * k;
  ctx.save(); ctx.translate(px, cy - 30 * k);
  ctx.fillStyle = "rgba(30,20,60,0.18)";
  ctx.beginPath(); ctx.ellipse(6 * k, 44 * k, 74 * k, 13 * k, 0, 0, 6.29); ctx.fill();
  for (const dir of [-1, 1]) {
    const g = ctx.createLinearGradient(0, 0, dir * 96 * k, 0);
    g.addColorStop(0, "#fff3dc"); g.addColorStop(1, dir < 0 ? "#ffb3d1" : "#f282b4");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * 52 * k, -26 * k - flap, dir * 100 * k, -8 * k - flap * 1.6);
    ctx.quadraticCurveTo(dir * 58 * k, 8 * k, 0, 10 * k);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(160,80,110,0.6)"; ctx.lineWidth = 2.6 * k;
    ctx.beginPath(); ctx.moveTo(dir * 8 * k, 2 * k);
    ctx.quadraticCurveTo(dir * 52 * k, -14 * k - flap, dir * 96 * k, -8 * k - flap * 1.6); ctx.stroke();
  }
  ctx.strokeStyle = "#6e4630"; ctx.lineWidth = 3.4 * k;
  ctx.beginPath(); ctx.moveTo(-14 * k, 8 * k); ctx.lineTo(0, -4 * k); ctx.lineTo(14 * k, 8 * k); ctx.stroke();
  ctx.restore();
}

function drawBeacon(ctx, X, Y, S, s, t) {
  const d = destination(s), px = X(d.x), py = Y(d.y);
  const pulse = 1 + Math.sin(t * 3) * 0.12;
  ctx.fillStyle = "rgba(255,209,102,0.16)";
  ctx.beginPath(); ctx.ellipse(px, py, 64 * S * pulse, 24 * S * pulse, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4 * S;
  ctx.beginPath(); ctx.ellipse(px, py, 52 * S * pulse, 19 * S * pulse, 0, 0, 6.29); ctx.stroke();
  const beam = ctx.createLinearGradient(0, py - 240 * S, 0, py);
  beam.addColorStop(0, "rgba(255,220,140,0)"); beam.addColorStop(1, "rgba(255,220,140,0.34)");
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(px - 15 * S, py); ctx.lineTo(px - 4 * S, py - 240 * S);
  ctx.lineTo(px + 4 * S, py - 240 * S); ctx.lineTo(px + 15 * S, py); ctx.closePath(); ctx.fill();
  // Bouncing quest marker.
  const my = py - 208 * S + Math.sin(t * 3.4) * 7 * S;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(px, my, 17 * S, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#5a3418"; ctx.font = `900 ${24 * S}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("!", px, my + 1);
}

function drawWind(ctx, W, H, X, Y, S, s, t, view) {
  const wa = s.windAngle, ux = Math.cos(wa), uy = Math.sin(wa) * 0.94;
  // Long wind ribbons streaming across the world.
  ctx.lineCap = "round";
  for (let i = 0; i < 11; i++) {
    const seed = i * 173.3;
    const bx = ((seed + t * 130 * (0.7 + s.windStrength * 0.5)) % (W + 520)) - 260;
    const by = ((i * 137.7 + Math.sin(seed) * 60) % (H + 160)) - 80;
    // Ribbons drift along the wind vector, not just screen-x.
    const cxp = bx + ux * ((t * 60 + seed) % 90), cyp = by + uy * ((t * 60 + seed) % 90);
    const ribbon = () => {
      ctx.beginPath();
      for (let u = 0; u <= 1.001; u += 0.06) {
        const along = (u - 0.5) * 400 * S;
        const wob = Math.sin(u * 9 - t * 5 + seed) * 18 * S * Math.sin(u * Math.PI);
        const px = cxp + ux * along - uy * wob, py = cyp + uy * along + ux * wob;
        u === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
    };
    // Dark underlay first so the ribbon reads over bright grass and water.
    ctx.strokeStyle = "rgba(58,32,84,0.38)";
    ctx.lineWidth = (i % 3 ? 10.5 : 14) * Math.max(0.85, S);
    ribbon(); ctx.stroke();
    ctx.strokeStyle = i % 3 ? "rgba(255,244,220,0.92)" : "rgba(255,150,198,0.95)";
    ctx.lineWidth = (i % 3 ? 6.8 : 9.6) * Math.max(0.85, S);
    ribbon(); ctx.stroke();
    // Big arrowhead at the leading tip, pointing downwind.
    const tipx = cxp + ux * 202 * S, tipy = cyp + uy * 202 * S;
    ctx.fillStyle = i % 3 ? "#fff4dc" : "#ff96c6";
    ctx.strokeStyle = "rgba(58,32,84,0.5)"; ctx.lineWidth = Math.max(1.6, 2.6 * S);
    ctx.beginPath();
    ctx.moveTo(tipx + ux * 27 * S, tipy + uy * 27 * S);
    ctx.lineTo(tipx - uy * 15 * S, tipy + ux * 15 * S);
    ctx.lineTo(tipx + uy * 15 * S, tipy - ux * 15 * S);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Drifting petals / leaves.
  for (let i = 0; i < 84; i++) {
    const speed = 60 + (i % 5) * 22;
    const px = ((i * 211.7 + t * speed * (0.6 + ux)) % (W + 80)) - 40;
    const py = ((i * 149.3 + t * speed * uy * 0.7 + Math.sin(t * 2 + i) * 14) % (H + 80) + H + 80) % (H + 80) - 40;
    ctx.fillStyle = i % 3 ? "rgba(255,205,225,0.85)" : "rgba(190,240,190,0.8)";
    ctx.save(); ctx.translate(px, py); ctx.rotate(t * 2 + i);
    ctx.beginPath(); ctx.ellipse(0, 0, 7 * S, 3.8 * S, 0, 0, 6.29); ctx.fill(); ctx.restore();
  }
  // Flags at road junctions point downwind.
  for (const [fx, fy] of [[700, 640], [1045, 600], [1250, 540], [985, 1085], [560, 330], [1450, 475]]) {
    const px = X(fx), py = Y(fy);
    if (px < -60 || px > W + 60 || py < -80 || py > H + 60) continue;
    ctx.strokeStyle = "#5a4030"; ctx.lineWidth = 4.2 * S;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 76 * S); ctx.stroke();
    const wav = Math.sin(t * 6 + fx) * 4 * S;
    ctx.fillStyle = "#ff8fab";
    ctx.beginPath();
    ctx.moveTo(px, py - 76 * S);
    ctx.quadraticCurveTo(px + ux * 30 * S, py - 71 * S + uy * 17 * S + wav, px + ux * 60 * S, py - 63 * S + uy * 33 * S + wav);
    ctx.quadraticCurveTo(px + ux * 30 * S, py - 55 * S + uy * 17 * S, px, py - 50 * S);
    ctx.closePath(); ctx.fill();
  }
}

function drawLabels(ctx, X, Y, S, inView, view) {
  ctx.font = `700 ${Math.max(12, 15 * S)}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const l of LANDMARKS) {
    if (!inView(l.x, l.y, 200)) continue;
    const px = X(l.x), py = Y(l.y) + (view && view.shot === 1 && l.id === "falls" ? -168 * S : 26 * S);
    const w = ctx.measureText(l.name).width + 18;
    ctx.fillStyle = "rgba(38,24,64,0.72)";
    roundRect(ctx, px - w / 2, py - 12, w, 24, 12); ctx.fill();
    ctx.fillStyle = "#ffe9d6"; ctx.fillText(l.name, px, py + 1);
  }
}

function drawPetals(ctx, W, H, t) {
  for (let i = 0; i < 70; i++) {
    const px = ((i * 173.3 + Math.sin(t * 1.4 + i) * 40) % W + W) % W;
    const py = ((i * 97.7 + t * (46 + (i % 4) * 16)) % (H + 40)) - 20;
    ctx.fillStyle = ["#ffb3d1", "#ffd166", "#b8f1cc", "#fff3dc"][i % 4];
    ctx.save(); ctx.translate(px, py); ctx.rotate(t * 3 + i * 1.3);
    ctx.fillRect(-5, -3, 10, 6); ctx.restore();
  }
}

// ---------------- HUD ----------------
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
}

function drawHUD(ctx, W, H, s, t, view) {
  const q = currentQuest(s), d = destination(s);
  // Title block (big on the cover, compact in play).
  const big = view.shot === 1;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.save();
  ctx.shadowColor = "rgba(20,8,40,0.65)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#fff7e6";
  ctx.font = `900 ${big ? 54 : 30}px system-ui, sans-serif`;
  ctx.fillText("MOCHI POST", 26, big ? 62 : 42);
  ctx.fillStyle = "#ffd9a8";
  ctx.font = `800 ${big ? 25 : 16}px system-ui, sans-serif`;
  ctx.fillText("The Wind Picks Your Route", 28, big ? 94 : 64);
  ctx.restore();

  // Quest banner, top centre.
  const banner = `✉ ${q.title}  →  ${d.name}`;
  ctx.font = "800 19px system-ui, sans-serif";
  const bw = ctx.measureText(banner).width + 44;
  pill(ctx, W / 2 - bw / 2, 16, bw, 40, "rgba(38,24,64,0.82)");
  ctx.strokeStyle = "rgba(255,209,102,0.8)"; ctx.lineWidth = 2;
  roundRect(ctx, W / 2 - bw / 2, 16, bw, 40, 20); ctx.stroke();
  ctx.fillStyle = "#fff3dc"; ctx.textAlign = "center";
  ctx.fillText(banner, W / 2, 43);

  drawMinimap(ctx, W, s, t, view);

  // Clock + stamps, under the minimap.
  ctx.textAlign = "left";
  const clockY = big ? 108 : 74;
  pill(ctx, 24, clockY, 224, 38, "rgba(38,24,64,0.82)");
  ctx.fillStyle = "#ffe9d6"; ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillText(`${clockText(s)}    ★ ${s.stamps} stamps`, 42, clockY + 25);

  if (view.settlement) drawSettlement(ctx, W, H, s, view);
  if (view.showCards) drawRouteCards(ctx, W, H, s);
  else drawModeChips(ctx, W, H, s);

  // Wind compass, bottom right.
  const cx = W - 74, cy = H - 74;
  ctx.fillStyle = "rgba(38,24,64,0.85)";
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.85)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 6.29); ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.windAngle);
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(26, 0); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.moveTo(42, 0); ctx.lineTo(22, -11); ctx.lineTo(22, 11); ctx.closePath(); ctx.fill();
  ctx.restore();
  // WIND label lives inside the compass, identical in every shot.
  ctx.fillStyle = "#ffe9d6"; ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.save(); ctx.shadowColor = "rgba(20,8,40,0.9)"; ctx.shadowBlur = 4;
  ctx.fillText("WIND", cx, cy + 41); ctx.restore();

  // Message toast.
  if (s.message && !view.settlement) {
    ctx.font = "700 17px system-ui, sans-serif";
    const mw = ctx.measureText(s.message).width + 40;
    // Toast sits clear above the route cards and their ACTIVE tag (no overlap).
    pill(ctx, W / 2 - mw / 2, H - (view.showCards ? 200 : 182), mw, 36, "rgba(38,24,64,0.85)");
    ctx.fillStyle = "#fff3dc"; ctx.textAlign = "center";
    ctx.fillText(s.message, W / 2, H - (view.showCards ? 176 : 158));
  }

  if (view.help) {
    ctx.font = "700 15px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,243,220,0.92)";
    ctx.fillText("WASD / arrows move · 1 GLIDE  2 CART  3 WALK · E pick up / gather / deliver", 26, H - 18);
  }
}

function drawRouteCards(ctx, W, H, s) {
  const opts = routeOptions(s);
  const cw = 302, gap = 18, total = cw * 3 + gap * 2;
  let x = W / 2 - total / 2;
  const baseY = H - 140;
  for (const o of opts) {
    const h = o.active ? 126 : 106, y = baseY + (126 - h);
    ctx.save();
    ctx.shadowColor = "rgba(16,6,36,0.6)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.fillStyle = o.active ? "#fff3dc" : "#342454"; // fully opaque: nothing bleeds through
    roundRect(ctx, x, y, cw, h, 18); ctx.fill();
    ctx.restore();
    if (o.active) {
      ctx.strokeStyle = "#ff8fab"; ctx.lineWidth = 5;
      roundRect(ctx, x, y, cw, h, 18); ctx.stroke();
    }
    const ink = o.active ? "#40263a" : "#e8dcff";
    const sub = o.active ? "#8a5a70" : "#b9a8dd";
    ctx.fillStyle = o.active ? "#ff8fab" : "rgba(255,209,102,0.9)";
    ctx.beginPath(); ctx.arc(x + 36, y + 36, 23, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "900 29px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.fillText(String(o.n), x + 36, y + 47);
    ctx.textAlign = "left"; ctx.fillStyle = ink; ctx.font = "900 30px system-ui, sans-serif";
    ctx.fillText(o.label, x + 68, y + 47);
    ctx.font = "900 34px system-ui, sans-serif"; ctx.fillStyle = o.active ? "#d95f57" : "#ffd166";
    ctx.textAlign = "right"; ctx.fillText(`${o.seconds}s`, x + cw - 18, y + 47);
    // Cost line: wind word quiet, the price/gain loud in a coloured chip.
    ctx.textAlign = "left"; ctx.font = "800 17px system-ui, sans-serif"; ctx.fillStyle = sub;
    const windTxt = o.wind ? `${o.wind} · ` : "";
    ctx.fillText(windTxt, x + 22, y + h - 18);
    const cost = `${o.note.includes("skips") ? "✕ " : o.note.includes("gather") ? "✿ " : ""}${o.note}`;
    ctx.font = "900 18px system-ui, sans-serif";
    const costW = ctx.measureText(cost).width + 20;
    const costX = x + 22 + ctx.measureText(windTxt).width;
    ctx.fillStyle = o.active ? "#ffe0ec" : "#4a3572";
    roundRect(ctx, costX, y + h - 41, costW, 29, 14); ctx.fill();
    ctx.fillStyle = o.active ? "#c2436e" : "#ffd166";
    ctx.fillText(cost, costX + 10, y + h - 20);
    if (o.active) {
      ctx.fillStyle = "#d95f57"; roundRect(ctx, x + cw - 112, y - 14, 94, 27, 13); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("ACTIVE", x + cw - 65, y + 5);
    }
    x += cw + gap;
  }
}

function drawModeChips(ctx, W, H, s) {
  const opts = routeOptions(s);
  let x = 24;
  const y = H - 130;
  for (const o of opts) {
    const w = o.active ? 208 : 170, h = o.active ? 94 : 80, yy = y + (94 - h);
    ctx.fillStyle = o.active ? "#fff3dc" : "#342454"; // fully opaque
    roundRect(ctx, x, yy, w, h, 16); ctx.fill();
    if (o.active) { ctx.strokeStyle = "#ff8fab"; ctx.lineWidth = 4; roundRect(ctx, x, yy, w, h, 16); ctx.stroke(); }
    ctx.fillStyle = o.active ? "#ff8fab" : "rgba(255,209,102,0.9)";
    ctx.beginPath(); ctx.arc(x + 29, yy + 29, 18, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "900 22px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(String(o.n), x + 29, yy + 37);
    ctx.textAlign = "left";
    ctx.fillStyle = o.active ? "#40263a" : "#e8dcff";
    ctx.font = `900 ${o.active ? 25 : 21}px system-ui, sans-serif`;
    ctx.fillText(o.label, x + 54, yy + 38);
    ctx.font = "800 16px system-ui, sans-serif";
    ctx.fillStyle = o.active ? "#d95f57" : "#ffd166";
    ctx.fillText(`${o.seconds}s · ${o.wind}`, x + 20, yy + h - 18);
    x += w + 14;
  }
}

function drawMinimap(ctx, W, s, t, view) {
  const mw = 220, mh = 142, mx = W - mw - 18, my = 16;
  ctx.save();
  ctx.shadowColor = "rgba(16,6,36,0.55)"; ctx.shadowBlur = 16;
  ctx.fillStyle = "rgba(24,32,74,0.92)"; roundRect(ctx, mx, my, mw, mh, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,209,102,0.8)"; ctx.lineWidth = 2;
  roundRect(ctx, mx, my, mw, mh, 14); ctx.stroke();
  const px = (x) => mx + 8 + (x / WORLD.w) * (mw - 16);
  const py = (y) => my + 8 + (y / WORLD.h) * (mh - 16);
  ctx.fillStyle = "#5da85c";
  for (const i of ISLANDS) {
    ctx.beginPath();
    ctx.ellipse(px(i.cx), py(i.cy), (i.rx / WORLD.w) * (mw - 16), (i.ry / WORLD.h) * (mh - 16), 0, 0, 6.29);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(232,196,145,0.9)"; ctx.lineWidth = 2;
  const roads = s.shortcutOpen ? [...ROADS, SHORTCUT_ROAD] : ROADS;
  for (const road of roads) {
    ctx.beginPath();
    road.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
    ctx.stroke();
  }
  const d = destination(s);
  // Both candidate routes, dashed, anchored to real coords.
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
  ctx.beginPath();
  (view.groundRoute || [[s.x, s.y], [d.x, d.y]]).forEach(([x, y], i) => (i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
  ctx.stroke();
  ctx.strokeStyle = "#ffd166";
  ctx.beginPath(); ctx.moveTo(px(s.x), py(s.y));
  ctx.quadraticCurveTo(px((s.x + d.x) / 2), py(Math.min(s.y, d.y) - 190), px(d.x), py(d.y)); ctx.stroke();
  ctx.setLineDash([]);
  for (const l of LANDMARKS) {
    if (l.id === d.id) continue;
    ctx.fillStyle = "#ffe9d6";
    ctx.beginPath(); ctx.arc(px(l.x), py(l.y), 4.4, 0, 6.29); ctx.fill();
  }
  // Target: big gold star with a white outline, readable at thumbnail size.
  ctx.save(); ctx.translate(px(d.x), py(d.y));
  ctx.fillStyle = "#ffd166"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6 : 13;
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  // Player: large pink dot, white ring, pulsing halo.
  ctx.strokeStyle = "rgba(255,143,171,0.75)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px(s.x), py(s.y), 14 + Math.sin(t * 4) * 2.4, 0, 6.29); ctx.stroke();
  ctx.fillStyle = "#ff8fab"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(px(s.x), py(s.y), 8.4, 0, 6.29); ctx.fill(); ctx.stroke();
  // Wind arrow on the map.
  ctx.save(); ctx.translate(mx + 26, my + mh - 24); ctx.rotate(s.windAngle);
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(10, 0); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(8, -6); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(255,233,214,0.9)"; ctx.font = "800 11px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(s.shortcutOpen ? "MAP · shortcut open" : "MAP", mx + 10, my + 18);
}

function drawSettlement(ctx, W, H, s, view) {
  const pw = 430, ph = 300, x = W - pw - 30, y = H - ph - 120;
  ctx.save();
  ctx.shadowColor = "rgba(16,6,36,0.65)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#fff6e3"; roundRect(ctx, x, y, pw, ph, 20); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#d95f57"; ctx.lineWidth = 4; roundRect(ctx, x, y, pw, ph, 20); ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#d95f57"; ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText("✉ DELIVERED!", x + 28, y + 52);
  ctx.fillStyle = "#40263a"; ctx.font = "800 20px system-ui, sans-serif";
  ctx.font = "800 19px system-ui, sans-serif"; ctx.fillText(view.settlement.line, x + 28, y + 86);
  // Stamp row: one stamp per stamp earned, perforated look.
  ctx.font = "800 16px system-ui, sans-serif"; ctx.fillStyle = "#8a5a70";
  ctx.fillText("STAMPS", x + 28, y + 122);
  for (let i = 0; i < Math.min(s.stamps, 10); i++) {
    const sx = x + 28 + i * 40, sy = y + 134;
    ctx.fillStyle = ["#ffb3d1", "#ffd166", "#b8f1cc", "#a8d8ff"][i % 4];
    roundRect(ctx, sx, sy, 32, 40, 4); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
    roundRect(ctx, sx + 3, sy + 3, 26, 34, 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#7a3a55"; ctx.font = "900 17px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("✉", sx + 16, sy + 27); ctx.textAlign = "left";
  }
  // The route actually taken, highlighted — the choice is on the record.
  ctx.fillStyle = "#ffe9b8"; roundRect(ctx, x + 20, y + 192, pw - 40, 44, 12); ctx.fill();
  ctx.strokeStyle = "#f2b64f"; ctx.lineWidth = 2.4; roundRect(ctx, x + 20, y + 192, pw - 40, 44, 12); ctx.stroke();
  ctx.fillStyle = "#8a5a70"; ctx.font = "900 15px system-ui, sans-serif";
  ctx.fillText("ROUTE", x + 34, y + 220);
  ctx.fillStyle = "#40263a"; ctx.font = "900 20px system-ui, sans-serif";
  ctx.fillText(view.settlement.route, x + 100, y + 221);
  ctx.font = "800 20px system-ui, sans-serif";
  ctx.fillText(`Time ${clockText(s)}   ·   Quests ${s.questsDone}/12   ·   ★ ${s.stamps}`, x + 28, y + 262);
  ctx.fillStyle = "#2e7d8c"; ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillText(`Next: ${currentQuest(s).title} →`, x + 28, y + 288);
}
