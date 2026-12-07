// ship.js — the survey ship Voidfarer: thrust, drift, rotation and the hull.
// Pure physics plus drawing; no DOM access at import time.

export const SHIP_RADIUS = 16;
export const THRUST_ACCEL = 260;
export const TURN_RATE = 3.4;
export const MAX_SPEED = 330;
export const DRAG = 0.14;
export const THRUST_FUEL_PER_SEC = 9;
export const SCAN_FUEL_COST = 2;

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    thrusting: false,
    fuel: 100,
    cargo: { ORE: 0, ICE: 0, RELIC: 0 },
    sitesSurveyed: 0,
  };
}

// input: {left, right, thrust, brake} — all booleans.
export function updateShip(ship, input, dt) {
  if (input.left) ship.angle -= TURN_RATE * dt;
  if (input.right) ship.angle += TURN_RATE * dt;

  ship.thrusting = false;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST_ACCEL * dt;
    ship.vy += Math.sin(ship.angle) * THRUST_ACCEL * dt;
    ship.fuel = Math.max(0, ship.fuel - THRUST_FUEL_PER_SEC * dt);
    ship.thrusting = true;
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }

  // Light drag, then a soft speed cap.
  ship.vx *= Math.max(0, 1 - DRAG * dt);
  ship.vy *= Math.max(0, 1 - DRAG * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

// Bounce off an asteroid: reflect the velocity and push the ship out.
export function bounceOffAsteroid(ship, a) {
  let dx = ship.x - a.x;
  let dy = ship.y - a.y;
  let d = Math.hypot(dx, dy);
  const minD = a.r + SHIP_RADIUS;
  if (d >= minD) return false;
  // Dead centre: push along the ship's motion, else to the right.
  if (d === 0) {
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > 0) { dx = ship.vx / sp; dy = ship.vy / sp; }
    else { dx = 1; dy = 0; }
    d = 1;
  }
  const nx = dx / d;
  const ny = dy / d;
  const dot = ship.vx * nx + ship.vy * ny;
  if (dot < 0) {
    ship.vx -= 2 * dot * nx;
    ship.vy -= 2 * dot * ny;
    ship.vx *= 0.7;
    ship.vy *= 0.7;
  }
  ship.x = a.x + nx * minD;
  ship.y = a.y + ny * minD;
  return true;
}

export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 26 + Math.sin(time * 34) * 7;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.lineTo(0, 14 + flick);
    ctx.lineTo(7, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(-4, 14);
    ctx.lineTo(0, 14 + flick * 0.55);
    ctx.lineTo(4, 14);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a swept survey dart, navy with an amber spine.
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(13, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5b942';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(4, 8);
  ctx.lineTo(-4, 8);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#12233d';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(0, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Wing tips.
  ctx.fillStyle = '#f5b942';
  ctx.fillRect(-14, 8, 4, 4);
  ctx.fillRect(10, 8, 4, 4);

  ctx.restore();
}
