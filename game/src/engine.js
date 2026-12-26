// Mochi Post — DOM-free engine: wind, traversal modes, routes, quests.
// All numbers shown in the HUD/README are derived from the data below.

export const WORLD = { w: 2100, h: 1720 };

export const ZONES = [
  { id: "westwind", name: "Westwind Isles" },
  { id: "lantern", name: "Lantern Reach" },
  { id: "sunfall", name: "Sunfall Reach" },
];

// Eight functional landmarks. `fn` is implemented in interact().
// Every landmark has a named keeper/recipient NPC who waves at the door.
export const LANDMARKS = [
  { id: "post", name: "Mochi Post Office", x: 330, y: 690, zone: "westwind", fn: "pick up parcels", npc: { name: "Postmaster Piu", coat: "#2e7d8c", hat: "#d95f57" } },
  { id: "windmill", name: "Windmill Hill", x: 560, y: 285, zone: "westwind", fn: "keeper reads the next gust; turn the wind", npc: { name: "Keeper Bram", coat: "#8a5a30", hat: "#f2b64f" } },
  { id: "bell", name: "Bell Tower", x: 1045, y: 600, zone: "lantern", fn: "ring to open the shortcut", npc: { name: "Bell-ringer Noll", coat: "#5a4a7c", hat: "#ffd166" } },
  { id: "lighthouse", name: "Lantern Lighthouse", x: 1685, y: 405, zone: "lantern", fn: "light reveals routes", npc: { name: "Keeper Luma", coat: "#7a4a8c", hat: "#ffd166" } },
  { id: "gate", name: "Sun Gate", x: 985, y: 1085, zone: "sunfall", fn: "opens the Sunfall shortcut in a tailwind or gust", npc: { name: "Gatekeeper Sol", coat: "#c8554d", hat: "#fff3dc" } },
  { id: "falls", name: "Waterfall Isle", x: 1620, y: 1010, zone: "sunfall", fn: "mist-melon gather bonus", npc: { name: "Falls Keeper Miri", coat: "#2e7d6c", hat: "#b8f1cc" } },
  { id: "harbor", name: "Coral Harbor", x: 620, y: 1460, zone: "sunfall", fn: "barge carries you and the cart to Kite Roost", npc: { name: "Harbourmaster Coral", coat: "#d95f57", hat: "#2e7d8c" } },
  { id: "roost", name: "Kite Roost", x: 1480, y: 1460, zone: "sunfall", fn: "kite launch into a glide", npc: { name: "Kite-maker Ash", coat: "#3a6ea8", hat: "#ff8fab" } },
];
export const NPCS = LANDMARKS.map((l) => ({ landmark: l.id, ...l.npc }));
// One-line keeper dialogue, shown as speech bubbles near each keeper.
export const KEEPER_LINES = {
  windmill: "Gust coming — mind the flip!",
  lighthouse: "You rode the gust in!",
  gate: "East wind? Gate's open!",
  falls: "Mist melons: double stamps!",
  harbor: "Barge takes you + cart east!",
  roost: "Wind's up — launching you!",
};

// Islands are ellipses; land test is analytic so tests and renderer agree.
export const ISLANDS = [
  { id: "home", cx: 360, cy: 700, rx: 282, ry: 208, zone: "westwind" },
  { id: "mill", cx: 560, cy: 310, rx: 248, ry: 168, zone: "westwind" },
  { id: "bell", cx: 1050, cy: 650, rx: 298, ry: 216, zone: "lantern" },
  { id: "light", cx: 1680, cy: 425, rx: 266, ry: 184, zone: "lantern" },
  { id: "falls", cx: 1620, cy: 1025, rx: 284, ry: 192, zone: "sunfall" },
  { id: "gate", cx: 980, cy: 1100, rx: 250, ry: 160, zone: "sunfall" },
  { id: "harbor", cx: 620, cy: 1475, rx: 275, ry: 178, zone: "sunfall" },
  { id: "roost", cx: 1480, cy: 1475, rx: 290, ry: 182, zone: "sunfall" },
];

// Road graph (polylines). Segments over water render as plank bridges.
export const ROADS = [
  [[330, 690], [520, 665], [700, 640], [860, 625], [1045, 600]],          // post -> bell (causeway)
  [[360, 620], [430, 480], [500, 380], [560, 300]],                        // post -> windmill
  [[560, 320], [760, 420], [920, 520], [1045, 600]],                       // windmill -> bell
  [[1045, 600], [1250, 540], [1450, 475], [1685, 425]],                    // bell -> lighthouse
  [[1045, 660], [1010, 850], [985, 1085]],                                 // bell -> sun gate
  [[985, 1085], [1250, 1060], [1470, 1035], [1620, 1015]],                 // gate -> falls
  [[1685, 480], [1660, 720], [1620, 980]],                                 // lighthouse -> falls
  [[985, 1085], [840, 1260], [680, 1400], [620, 1460]],                    // sun gate -> coral harbor
  [[1620, 1015], [1560, 1240], [1500, 1400], [1480, 1460]],                // falls -> kite roost
  [[620, 1460], [900, 1505], [1200, 1505], [1480, 1460]],                  // harbor -> roost causeway
];
// Shortcut: a rope bridge bell -> falls, opened by ringing the bell / gathering.
export const SHORTCUT_ROAD = [[1100, 720], [1300, 820], [1480, 930], [1600, 990]];

// Gather nodes (starfruit / wind reeds / mist melons). Walk-only.
export const GATHER_NODES = [
  [470, 560], [610, 470], [640, 350], [820, 560], [930, 700], [1150, 520],
  [1330, 610], [1500, 430], [900, 820], [1080, 980], [1350, 1010], [1520, 900],
  [240, 820], [560, 800], [1200, 760], [1750, 560], [420, 300], [1010, 470],
  [500, 1400], [720, 1520], [620, 1370], [1350, 1400], [1610, 1520], [1480, 1365],
  [850, 1150], [1750, 1100], [1100, 1180],
].map(([x, y], i) => ({ id: i, x, y, kind: ["starfruit", "wind reed", "mist melon", "coral shell"][i % 4] }));

// 18 quests from 3 templates: deliver / gather / light.
export const QUESTS = [
  { template: "deliver", title: "Parcel for the Lighthouse", from: "post", to: "lighthouse", need: 1 },
  { template: "gather", title: "Wind Reeds for the Mill", from: "windmill", to: "windmill", need: 3 },
  { template: "deliver", title: "Bell-Rope Parcel", from: "post", to: "bell", need: 1 },
  { template: "light", title: "Light the Sun Gate Lanterns", from: "gate", to: "gate", need: 2 },
  { template: "deliver", title: "Melons for the Falls Keeper", from: "post", to: "falls", need: 1 },
  { template: "gather", title: "Starfruit for the Post Office", from: "post", to: "post", need: 3 },
  { template: "light", title: "Relight the Lighthouse", from: "lighthouse", to: "lighthouse", need: 1 },
  { template: "deliver", title: "Sails for Windmill Hill", from: "post", to: "windmill", need: 1 },
  { template: "gather", title: "Mist Melons for the Bell", from: "bell", to: "bell", need: 3 },
  { template: "deliver", title: "Festival Ribbons to the Gate", from: "post", to: "gate", need: 1 },
  { template: "light", title: "Ring & Light the Bell Tower", from: "bell", to: "bell", need: 1 },
  { template: "deliver", title: "The Sunset Parcel", from: "post", to: "lighthouse", need: 1 },
  { template: "deliver", title: "Coral Ink for the Harbor", from: "post", to: "harbor", need: 1 },
  { template: "gather", title: "Kite Reeds for the Roost", from: "roost", to: "roost", need: 3 },
  { template: "light", title: "Lanterns of Coral Harbor", from: "harbor", to: "harbor", need: 2 },
  { template: "deliver", title: "A Kite Frame for Ash", from: "post", to: "roost", need: 1 },
  { template: "gather", title: "Mist Melons under the Falls", from: "falls", to: "falls", need: 3 },
  { template: "light", title: "Light the Roost Beacon", from: "roost", to: "roost", need: 1 },
];

export const MODES = {
  glide: { id: "glide", label: "GLIDE", base: 165, canGather: false, crossesWater: true },
  cart: { id: "cart", label: "CART", base: 215, offRoad: 68, canGather: false, crossesWater: false },
  walk: { id: "walk", label: "WALK", base: 92, canGather: true, crossesWater: false },
};
export const MODE_ORDER = ["glide", "cart", "walk"];

// Gust fronts: on a deterministic schedule a front sweeps downwind across
// the archipelago. Inside the front band the wind surges along the front's
// travel direction (ride it and glide flies); behind the front the wind has
// flipped to the incoming direction, so the best route for the next leg can
// reverse. Warning phase lets the player choose: launch and ride the gust,
// or stay low and gather while it passes.
export const GUST = {
  period: 54,      // seconds of play per gust cycle
  warningAt: 36,   // cycle second the "gust incoming" warning starts
  sweepAt: 44,     // cycle second the front enters the world
  sweepDur: 10,    // seconds for the front to cross the whole map
  width: 320,      // front band width, world units
  surge: 78,       // extra glide speed inside the band, aligned with it
  bandStrength: 1.65,
  behindStrength: 1.3,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

export function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

export function onLand(x, y) {
  return ISLANDS.some((i) => ((x - i.cx) / i.rx) ** 2 + ((y - i.cy) / i.ry) ** 2 <= 1);
}
function segDist(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}
export function roadDistance(x, y, shortcutOpen = false) {
  const roads = shortcutOpen ? [...ROADS, SHORTCUT_ROAD] : ROADS;
  let best = Infinity;
  for (const road of roads)
    for (let i = 0; i < road.length - 1; i++)
      best = Math.min(best, segDist(x, y, road[i], road[i + 1]));
  return best;
}
export const onRoad = (x, y, shortcutOpen = false) => roadDistance(x, y, shortcutOpen) <= 34;
// Steep ground (mill hill + falls cliff): carts cannot climb it.
export function isSteep(x, y) {
  return dist(x, y, 560, 285) < 95 || dist(x, y, 1620, 960) < 105;
}

export function createGame() {
  return {
    x: 380, y: 700, vx: 0, vy: 0, facing: 0, altitude: 0,
    mode: "walk",
    // Wind blows TOWARD this angle (radians, screen coords). Flips each leg.
    windAngle: -0.32, windStrength: 1, leg: 0,
    questIndex: 0, carrying: false, gathered: 0, stamps: 0,
    delivered: 0, questsDone: 0, clockMin: 17 * 60 + 24,
    shortcutOpen: false, lighthouseLit: false, bellRung: false,
    sunGateOpen: false, fallsBonusTaken: false, harborLit: false, roostLit: false,
    kiteLaunch: null, parkedCart: null,
    takenNodes: new Set(), routeTaken: [], legStartMin: null,
    message: "Pick up the parcel at the Post Office (E)",
    finished: false,
    // Gust-front state; advanced by updateGust() from the main loop.
    playSec: 0,
    gust: {
      phase: "calm", cycle: 0, frontPos: -9999, dir: -0.32,
      incomingAngle: -0.32 + Math.PI, secondsTo: GUST.sweepAt, flips: 0,
    },
    gustAppliedCycle: -1,
  };
}

export function currentQuest(s) { return QUESTS[s.questIndex % QUESTS.length]; }
export function destination(s) {
  const q = currentQuest(s);
  return landmark(s.carrying || q.template !== "deliver" ? q.to : q.from);
}

// --- Gust fronts -------------------------------------------------------
// Projection of a point onto the front's travel axis (world centre = 0).
function gustProj(s, x, y) {
  return (x - WORLD.w / 2) * Math.cos(s.gust.dir) + (y - WORLD.h / 2) * Math.sin(s.gust.dir);
}
export function inGustBand(s, x = s.x, y = s.y) {
  return s.gust.phase === "sweep" && Math.abs(gustProj(s, x, y) - s.gust.frontPos) <= GUST.width / 2;
}
// The wind actually blowing at a point: surge inside the front band, the
// flipped incoming wind behind it, the old wind ahead of it.
export function effectiveWind(s, x = s.x, y = s.y) {
  if (s.gust.phase === "sweep") {
    const p = gustProj(s, x, y);
    if (Math.abs(p - s.gust.frontPos) <= GUST.width / 2)
      return { angle: s.gust.dir, strength: GUST.bandStrength, inBand: true, behind: false };
    if (p < s.gust.frontPos)
      return { angle: s.gust.incomingAngle, strength: GUST.behindStrength, inBand: false, behind: true };
  }
  return { angle: s.windAngle, strength: s.windStrength, inBand: false, behind: false };
}

// Deterministic schedule: same play time, same gust, every run.
export function gustScheduleAt(playSec) {
  const cycle = Math.floor(playSec / GUST.period);
  const t = playSec - cycle * GUST.period;
  const phase = t >= GUST.sweepAt ? "sweep" : t >= GUST.warningAt ? "warning" : "calm";
  return { cycle, t, phase, secondsTo: Math.max(0, GUST.sweepAt - t) };
}

function applyGustFlip(s) {
  s.windAngle = s.gust.incomingAngle;
  s.windStrength = GUST.behindStrength;
  s.leg += 1;
  s.gust.flips += 1;
  s.gustAppliedCycle = s.gust.cycle;
  s.message = "The gust has passed — the wind has flipped!";
}

// Advance play time and the gust front. Called every frame by the main loop
// (and directly by tests). Steps internally so transitions fire exactly once.
export function updateGust(s, dt) {
  if (dt <= 0) return s.gust;
  let left = dt;
  while (left > 0) {
    const step = Math.min(left, 0.1);
    left -= step;
    const before = s.gust.phase;
    s.playSec += step;
    const sch = gustScheduleAt(s.playSec);
    if (sch.cycle !== s.gust.cycle && s.gust.phase === "sweep" && s.gustAppliedCycle !== s.gust.cycle)
      applyGustFlip(s); // front finished crossing during this step
    s.gust.cycle = sch.cycle;
    s.gust.phase = sch.phase;
    s.gust.secondsTo = sch.secondsTo;
    if (sch.phase === "warning" && before === "calm") {
      // Front will travel downwind; behind it the wind flips most of the
      // way round (deterministic wobble per cycle, never a full repeat).
      s.gust.dir = s.windAngle;
      s.gust.incomingAngle = s.windAngle + Math.PI * (0.88 + ((sch.cycle * 29) % 5) * 0.05);
      s.message = "Gust incoming — ride it, or stay low and gather?";
    }
    if (sch.phase === "sweep") {
      if (before !== "sweep") s.message = "GUST FRONT — wind flipping! Ride the surge!";
      const u = (sch.t - GUST.sweepAt) / GUST.sweepDur;
      s.gust.frontPos = -1550 + 3100 * u;
    } else {
      s.gust.frontPos = -9999;
    }
  }
  return s.gust;
}

// Pose a gust for screenshot staging / tests: front centred on (x,y),
// travelling along `dir`, flipping the wind behind it.
export function forceGust(s, { x = s.x, y = s.y, dir = s.windAngle } = {}) {
  s.gust.phase = "sweep";
  s.gust.dir = dir;
  s.gust.incomingAngle = dir + Math.PI * 0.94;
  s.gust.frontPos = gustProj(s, x, y);
  s.gust.secondsTo = 0;
  return s.gust;
}
export function forceGustWarning(s, secondsTo = 4) {
  s.gust.phase = "warning";
  s.gust.dir = s.windAngle;
  s.gust.incomingAngle = s.windAngle + Math.PI * 0.94;
  s.gust.frontPos = -9999;
  s.gust.secondsTo = secondsTo;
  return s.gust;
}

// Wind component along a travel direction: +1 full tailwind, -1 full headwind.
export function windAlong(s, angle, x = s.x, y = s.y) {
  const w = effectiveWind(s, x, y);
  return Math.cos(angle - w.angle) * w.strength;
}

// Effective speed of a mode heading `angle` from (x,y). The heart of the hook.
export function modeSpeed(s, modeId, angle, x = s.x, y = s.y) {
  if (modeId === "glide") {
    let v = MODES.glide.base + windAlong(s, angle, x, y) * 115;
    if (inGustBand(s, x, y)) // riding the front: surge along its travel
      v += GUST.surge * Math.max(0, Math.cos(angle - s.gust.dir));
    return Math.max(45, v);
  }
  if (modeId === "cart") return onRoad(x, y, s.shortcutOpen) ? MODES.cart.base : MODES.cart.offRoad;
  return MODES.walk.base + windAlong(s, angle, x, y) * 10; // wind barely helps on foot
}

// Numbered route cards for the current destination. Honest estimates:
// glide = straight line at wind-adjusted speed; cart/walk = road distance
// (road detour factor, shortened when the shortcut is open).
export function routeOptions(s) {
  const d = destination(s);
  const straight = dist(s.x, s.y, d.x, d.y);
  const angle = Math.atan2(d.y - s.y, d.x - s.x);
  // Sun Gate shortcut only pays on Sunfall legs, and only once opened by
  // a tailwind/gust; the bell rope bridge helps everywhere else.
  const roadFactor = s.sunGateOpen && d.zone === "sunfall" ? 1.02
    : s.shortcutOpen ? 1.12 : 1.32;
  const roadDist = straight * roadFactor;
  const gathersOnWay = GATHER_NODES.filter(
    (n) => !s.takenNodes.has(n.id) && segDist(n.x, n.y, [s.x, s.y], [d.x, d.y]) < 105
  ).length;
  const tail = windAlong(s, angle);
  const windWord = tail > 0.45 ? "TAILWIND" : tail < -0.45 ? "HEADWIND" : "CROSSWIND";
  return MODE_ORDER.map((id, i) => {
    let seconds, note;
    if (id === "glide") {
      seconds = straight / modeSpeed(s, "glide", angle);
      note = inGustBand(s) ? "riding the gust!"
        : s.gust.phase === "warning" ? "gust incoming"
        : gathersOnWay ? `skips ${gathersOnWay} gather${gathersOnWay > 1 ? "s" : ""}` : "over the water";
    } else if (id === "cart") {
      seconds = roadDist / MODES.cart.base;
      note = s.sunGateOpen && d.zone === "sunfall" ? "sun gate shortcut"
        : s.shortcutOpen ? "shortcut open" : "no gathering";
    } else {
      seconds = roadDist / modeSpeed(s, "walk", angle);
      note = gathersOnWay ? `gather +${gathersOnWay}` : "gather on foot";
    }
    return {
      n: i + 1, id, label: MODES[id].label, seconds: Math.round(seconds * 4), // game-seconds
      wind: id === "glide" ? windWord : id === "walk" ? "on foot" : "flat road",
      note, active: s.mode === id,
    };
  });
}

export function setMode(s, modeId) {
  if (!MODES[modeId]) return false;
  if (modeId !== "glide" && !onLand(s.x, s.y) && !onRoad(s.x, s.y, s.shortcutOpen)) {
    s.message = "No landing here — glide to shore first";
    return false;
  }
  if (modeId !== s.mode) s.routeTaken.push(modeId);
  s.mode = modeId;
  s.altitude = modeId === "glide" ? 1 : 0;
  if (modeId !== "glide") s.kiteLaunch = null; // landing ends the launch
  return true;
}

// Move with a unit-ish direction for dt seconds. Returns distance travelled.
export function move(s, dx, dy, dt) {
  const len = Math.hypot(dx, dy);
  if (!len || dt <= 0) return 0;
  dx /= len; dy /= len;
  const angle = Math.atan2(dy, dx);
  // Sub-step so a long frame can never jump a shoreline or a steep slope.
  const steps = Math.max(1, Math.ceil(dt / 0.04));
  let travelled = 0;
  for (let i = 0; i < steps; i++) {
    const speed = modeSpeed(s, s.mode, angle);
    const nx = clamp(s.x + dx * speed * (dt / steps), 30, WORLD.w - 30);
    const ny = clamp(s.y + dy * speed * (dt / steps), 30, WORLD.h - 30);
    if (s.mode !== "glide") {
      if (!(onLand(nx, ny) || onRoad(nx, ny, s.shortcutOpen))) {
        s.message = "Deep water — glide, or take a bridge"; break;
      }
      if (s.mode === "cart" && isSteep(nx, ny)) { s.message = "Too steep for the cart"; break; }
    }
    travelled += dist(s.x, s.y, nx, ny);
    s.x = nx; s.y = ny; s.facing = angle;
    s.clockMin += dt / steps / 12; // 1 game minute per 12s of travel
  }
  return travelled;
}

function flipWind(s) {
  s.leg += 1;
  // Each new leg the wind swings to a new quarter — yesterday's tailwind
  // is tomorrow's headwind, so the best route keeps changing.
  s.windAngle += Math.PI * (0.72 + ((s.leg * 37) % 10) / 22);
  s.windStrength = 0.8 + ((s.leg * 53) % 5) / 10;
}

export function nearLandmark(s, radius = 95) {
  return LANDMARKS.find((l) => dist(s.x, s.y, l.x, l.y) <= radius) || null;
}

// Sun Gate opens only when the wind can carry the lanterns east, or while
// a gust front is passing — the shortcut itself is wind-gated.
export function sunGateCanOpen(s) {
  return inGustBand(s) || windAlong(s, 0) > 0.35;
}
// Windmill keeper's hint: when the next gust lands and where the wind blows.
export function windHint(s) {
  const dirs = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
  const a = ((effectiveWind(s).angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const secondsToGust = s.gust.phase === "sweep" ? 0
    : Math.max(0, Math.ceil(gustScheduleAt(s.playSec).secondsTo));
  return { secondsToGust, direction: dirs[Math.round(a / (Math.PI / 4)) % 8], phase: s.gust.phase };
}

// E-key interaction: pick up / deliver / gather / landmark functions.
export function interact(s) {
  const q = currentQuest(s);
  const here = nearLandmark(s);

  // Gather first when standing on a node on foot.
  if (s.mode === "walk") {
    const node = GATHER_NODES.find((n) => !s.takenNodes.has(n.id) && dist(s.x, s.y, n.x, n.y) < 46);
    if (node) {
      s.takenNodes.add(node.id);
      // Waterfall mist bonus: nodes in the falls spray yield a second stamp.
      const falls = landmark("falls");
      const bonus = dist(node.x, node.y, falls.x, falls.y) < 300 ? 1 : 0;
      s.gathered += 1; s.stamps += 1 + bonus;
      s.message = bonus ? `Gathered ${node.kind} in the falls mist (+2 stamps)`
        : `Gathered ${node.kind} (+1 stamp)`;
      if (q.template === "gather" && s.gathered >= q.need) completeQuest(s);
      return "gather";
    }
  }
  if (!here) { s.message = "Nothing here — follow the dashed route"; return null; }
  if (s.mode === "glide") { s.message = "Land first (1/2/3) to hand over the parcel"; return null; }

  if (q.template === "deliver" && !s.carrying && here.id === q.from) {
    s.carrying = true; s.routeTaken = [s.mode]; s.legStartMin = s.clockMin;
    flipWind(s);
    s.message = `Parcel aboard → ${landmark(q.to).name}. The wind has turned!`;
    return "pickup";
  }
  if (q.template === "deliver" && s.carrying && here.id === q.to) {
    s.carrying = false; s.delivered += 1; s.stamps += 2;
    if (here.id === "lighthouse") s.lighthouseLit = true;
    if (here.id === "bell") { s.bellRung = true; s.shortcutOpen = true; }
    s.message = `Delivered to ${here.name}! (+2 stamps)`;
    completeQuest(s);
    return "deliver";
  }
  if (q.template === "light" && here.id === q.to) {
    if (here.id === "lighthouse") s.lighthouseLit = true;
    if (here.id === "bell") { s.bellRung = true; s.shortcutOpen = true; }
    if (here.id === "harbor") s.harborLit = true;
    if (here.id === "roost") s.roostLit = true;
    if (here.id === "gate") s.sunGateOpen = true;
    s.stamps += 2; s.message = `${here.name} is lit! (+2 stamps)`;
    completeQuest(s);
    return "light";
  }
  // Landmark functions usable any time:
  if (here.id === "windmill") {
    const hint = windHint(s);
    s.windAngle += Math.PI / 2;
    s.message = `Keeper Bram: gust in ${hint.secondsToGust}s / 54s cycle, wind to the ${hint.direction}. Sails turn it a quarter round`;
    return "wind";
  }
  if (here.id === "gate") {
    if (s.sunGateOpen) { s.message = "Sun Gate stands open — the Sunfall shortcut is yours"; return "gate-open"; }
    if (!sunGateCanOpen(s)) {
      s.message = "Gatekeeper Sol: the gate opens only in an east tailwind or a gust";
      return "gate-closed";
    }
    s.sunGateOpen = true;
    s.message = "The Sun Gate lanterns swing open — Sunfall shortcut unlocked!";
    return "gate";
  }
  if (here.id === "falls") {
    if (s.fallsBonusTaken) { s.message = "Miri: the mist melons here yield double stamps"; return "visit"; }
    s.fallsBonusTaken = true; s.stamps += 2;
    s.message = "Miri shares mist melons from the spray (+2 stamps)";
    return "falls-bonus";
  }
  if (here.id === "harbor") {
    const roost = landmark("roost");
    s.x = roost.x - 70; s.y = roost.y + 30;
    s.message = "Coral's barge carries you and the cart across to Kite Roost";
    return "barge";
  }
  if (here.id === "roost") {
    s.roostLit = true;
    // The cart stays parked below the tower while the kite carries you off.
    s.parkedCart = { x: here.x - 262, y: here.y + 19 }; // on the dashed causeway road below/west of tower, wheels on the road
    setMode(s, "glide");
    s.kiteLaunch = { from: "roost", anchorX: here.x + 66, anchorY: here.y - 40, altitude: 1 };
    s.message = "Gust leg next — glide while the wind holds, cart when it flips";
    return "kite";
  }
  if (here.id === "bell" && !s.shortcutOpen) {
    s.bellRung = true; s.shortcutOpen = true;
    s.message = "The bell rings — the rope-bridge shortcut opens!";
    return "shortcut";
  }
  if (here.id === "lighthouse") {
    s.lighthouseLit = true;
    s.message = "The lighthouse beam reveals every route";
    return "light";
  }
  s.message = `${here.name}: ${here.fn}`;
  return "visit";
}

function completeQuest(s) {
  s.questsDone += 1;
  s.questIndex += 1;
  s.gathered = 0;
  flipWind(s);
  if (s.questsDone >= QUESTS.length) s.finished = true;
}

export function clockText(s) {
  const m = Math.floor(s.clockMin) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export const VOLUME = {
  zones: ZONES.length, landmarks: LANDMARKS.length, quests: QUESTS.length,
  templates: [...new Set(QUESTS.map((q) => q.template))].length,
  modes: MODE_ORDER.length, gatherNodes: GATHER_NODES.length, npcs: NPCS.length,
  gustPeriodSec: GUST.period,
};
