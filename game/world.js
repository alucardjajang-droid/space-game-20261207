// world.js — the Shattered Belt: a deterministic asteroid field, three survey
// sites, a starfield and the ringed planet that anchors the sky.
// Everything here is pure data plus drawing; no DOM access at import time.

export const WORLD_W = 2600;
export const WORLD_H = 1700;
export const SCAN_RANGE = 140;

// Deterministic random source so the belt is the same on every load.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The three sites worth reaching. Each one yields a resource and refuels the ship.
export const SITE_DEFS = [
  {
    id: 'kestrel',
    name: "Kestrel's Folly",
    kind: 'wreck',
    x: 560,
    y: 420,
    resource: 'ORE',
    amount: 12,
    blurb: 'Derelict freighter, hull split open. Rich ore in the cargo bay.',
    color: '#f5b942',
  },
  {
    id: 'chapel',
    name: 'The Ice Chapel',
    kind: 'comet',
    x: 1980,
    y: 520,
    resource: 'ICE',
    amount: 8,
    blurb: 'A frozen comet, blue as a chapel window. Pure water ice.',
    color: '#7fd4ff',
  },
  {
    id: 'relic',
    name: 'The Silent Relic',
    kind: 'monolith',
    x: 1350,
    y: 1330,
    resource: 'RELIC',
    amount: 1,
    blurb: 'A black monolith older than the belt. It hums when scanned.',
    color: '#b78cff',
  },
];

export function createWorld(seed = 20261207) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({
      x: rand() * WORLD_W,
      y: rand() * WORLD_H,
      r: 0.6 + rand() * 1.6,
      tw: rand() * Math.PI * 2,
    });
  }
  const asteroids = [];
  for (let i = 0; i < 72; i++) {
    // Keep the spawn lane and the sites clear of rocks.
    let x = 120 + rand() * (WORLD_W - 240);
    let y = 120 + rand() * (WORLD_H - 240);
    let clear = true;
    for (const s of SITE_DEFS) {
      if (Math.hypot(x - s.x, y - s.y) < 190) { clear = false; break; }
    }
    if (Math.hypot(x - 1300, y - 850) < 170) clear = false;
    if (!clear) { i--; continue; }
    const points = [];
    const n = 7 + Math.floor(rand() * 4);
    for (let k = 0; k < n; k++) {
      points.push(0.72 + rand() * 0.45);
    }
    asteroids.push({
      x, y,
      r: 14 + rand() * 34,
      rot: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 0.25,
      vx: (rand() - 0.5) * 8,
      vy: (rand() - 0.5) * 8,
      points,
      shade: 74 + Math.floor(rand() * 40),
    });
  }
  const sites = SITE_DEFS.map((d) => ({ ...d, surveyed: false }));
  return { seed, stars, asteroids, sites, time: 0 };
}

export function updateWorld(world, dt) {
  world.time += dt;
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < -60) a.x = WORLD_W + 60;
    if (a.x > WORLD_W + 60) a.x = -60;
    if (a.y < -60) a.y = WORLD_H + 60;
    if (a.y > WORLD_H + 60) a.y = -60;
  }
}

export function nearestUnsurveyedSite(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    if (s.surveyed) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, dist: bestD };
}

export function siteInScanRange(world, x, y) {
  for (const s of world.sites) {
    if (!s.surveyed && Math.hypot(s.x - x, s.y - y) <= SCAN_RANGE) return s;
  }
  return null;
}

// ---- drawing ----

export function drawBackground(ctx, world, cam) {
  // Deep-space gradient.
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#070d1f');
  g.addColorStop(0.55, '#0a1226');
  g.addColorStop(1, '#05070f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);

  // Stars (parallax 0.35).
  for (const s of world.stars) {
    const sx = ((s.x - cam.x * 0.35) % WORLD_W + WORLD_W) % WORLD_W - cam.x * 0.65;
    const sy = ((s.y - cam.y * 0.35) % WORLD_H + WORLD_H) % WORLD_H - cam.y * 0.65;
    const a = 0.45 + 0.4 * Math.sin(world.time * 1.4 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The ringed planet Halcyon, far away (parallax 0.15), top right.
  const px = 1050 - cam.x * 0.15;
  const py = 150 - cam.y * 0.15;
  ctx.save();
  ctx.translate(px, py);
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a86f38';
  ctx.beginPath();
  ctx.arc(-18, -12, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a35f';
  ctx.beginPath();
  ctx.arc(14, 16, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5b942';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, 118, 26, -0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245, 185, 66, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 136, 32, -0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // A small pale moon, bottom left.
  const mx = 180 - cam.x * 0.1;
  const my = 620 - cam.y * 0.1;
  ctx.fillStyle = '#9fb2cc';
  ctx.beginPath();
  ctx.arc(mx, my, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7e90ab';
  ctx.beginPath();
  ctx.arc(mx - 8, my - 5, 6, 0, Math.PI * 2);
  ctx.arc(mx + 9, my + 8, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  const n = a.points.length;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const r = a.r * a.points[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fillStyle = `rgb(${a.shade}, ${a.shade + 6}, ${a.shade + 16})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 230, 250, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, -a.r * 0.2, a.r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSite(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  // Pulsing survey ring.
  const pulse = 1 + 0.08 * Math.sin(time * 2.2);
  ctx.strokeStyle = s.surveyed ? 'rgba(120, 220, 140, 0.9)' : s.color;
  ctx.globalAlpha = s.surveyed ? 0.9 : 0.55 + 0.3 * Math.sin(time * 2.2);
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, 62 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  if (s.kind === 'wreck') {
    // Derelict freighter: broken hull, two hull plates, a cargo pod.
    ctx.rotate(-0.5);
    ctx.fillStyle = '#8a6f3c';
    ctx.fillRect(-46, -12, 92, 24);
    ctx.fillStyle = '#5d4a26';
    ctx.fillRect(-46, -12, 26, 24);
    ctx.fillStyle = '#f5b942';
    ctx.fillRect(8, -8, 18, 16);
    ctx.fillStyle = '#e8eef7';
    ctx.beginPath();
    ctx.arc(34, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2f18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.lineTo(-14, 12);
    ctx.stroke();
  } else if (s.kind === 'comet') {
    // Frozen comet: bright core, ice tail.
    ctx.fillStyle = 'rgba(127, 212, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(-110, -26);
    ctx.lineTo(-110, 22);
    ctx.lineTo(-14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath();
    ctx.arc(-4, -3, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2, 2, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Alien monolith: tall black slab with a violet seam.
    ctx.fillStyle = '#14121f';
    ctx.beginPath();
    ctx.moveTo(-16, 34);
    ctx.lineTo(-12, -38);
    ctx.lineTo(12, -38);
    ctx.lineTo(16, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b78cff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.lineTo(0, 34);
    ctx.stroke();
    ctx.fillStyle = '#b78cff';
    ctx.beginPath();
    ctx.arc(0, -12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Name label above the site.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = s.surveyed ? '#7edc8c' : '#ffd98a';
  ctx.fillText(s.surveyed ? `✓ ${s.name}` : s.name, s.x, s.y - 74);
}

export function drawWorld(ctx, world, cam) {
  for (const a of world.asteroids) {
    if (a.x < cam.x - 80 || a.x > cam.x + 1360 || a.y < cam.y - 80 || a.y > cam.y + 800) continue;
    drawAsteroid(ctx, a);
  }
  for (const s of world.sites) drawSite(ctx, s, world.time);
}
