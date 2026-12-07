// main.js — Voidfarer: boot, game loop, state machine, input and the camera.
// The state is plain data so the rules can be stepped without a browser.

import { createShip, updateShip, bounceOffAsteroid, drawShip, SCAN_FUEL_COST } from './ship.js';
import {
  createWorld, updateWorld, nearestUnsurveyedSite, siteInScanRange,
  drawBackground, drawWorld, WORLD_W, WORLD_H, SCAN_RANGE,
} from './world.js';
import {
  drawHud, drawLog, drawMinimap, drawScanPrompt, drawNavHint,
  drawControlsHint, drawTitleScreen, drawWinScreen, drawAdriftScreen,
} from './hud.js';
import { ensureAudio, playScanStart, playDiscovery, playThud, playWin } from './audio.js';

export const SCAN_SECONDS = 1.2;
export const SITE_FUEL_BONUS = 20;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export function createGame() {
  const world = createWorld();
  return {
    world,
    ship: createShip(1300, 850),
    state: 'title', // title | playing | won | adrift
    log: [],
    missionTime: 0,
    scan: null, // { site, progress }
    navTarget: null, // { x, y }
    cam: { x: 660, y: 490 },
    lastScrape: -10,
  };
}

function addLog(game, text) {
  const m = Math.floor(game.missionTime / 60);
  const s = Math.floor(game.missionTime % 60);
  game.log.push({ t: `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, text });
}

function completeScan(game, site) {
  const ship = game.ship;
  ship.cargo[site.resource] += site.amount;
  ship.fuel = Math.min(100, ship.fuel + SITE_FUEL_BONUS);
  ship.sitesSurveyed += 1;
  site.surveyed = true;
  game.scan = null;
  addLog(game, `${site.name}: +${site.amount} ${site.resource}, +${SITE_FUEL_BONUS} fuel`);
  playDiscovery();
  if (ship.sitesSurveyed === 3) {
    game.state = 'won';
    playWin();
    addLog(game, 'Belt charted. All three sites surveyed.');
  }
}

// One fixed update step. input: { left, right, thrust, brake } booleans.
export function stepGame(game, input, dt) {
  const { world, ship } = game;
  if (game.state !== 'playing') {
    updateWorld(world, dt);
    return;
  }
  game.missionTime += dt;
  updateWorld(world, dt);
  updateShip(ship, input, dt);

  // Keep the ship inside the belt.
  ship.x = Math.max(20, Math.min(WORLD_W - 20, ship.x));
  ship.y = Math.max(20, Math.min(WORLD_H - 20, ship.y));

  // Bounce off rocks, with a throttled hull note.
  for (const a of world.asteroids) {
    if (bounceOffAsteroid(ship, a) && game.missionTime - game.lastScrape > 3) {
      game.lastScrape = game.missionTime;
      addLog(game, 'Hull scrape on an asteroid. Careful.');
      playThud();
    }
  }

  // Scanning: hold position in range for SCAN_SECONDS.
  if (game.scan) {
    const s = game.scan.site;
    if (s.surveyed || Math.hypot(ship.x - s.x, ship.y - s.y) > SCAN_RANGE + 20) {
      game.scan = null;
      addLog(game, `Scan of ${s.name} interrupted.`);
    } else {
      game.scan.progress += dt / SCAN_SECONDS;
      if (game.scan.progress >= 1) completeScan(game, s);
    }
  }

  // Out of fuel while still flying: adrift.
  if (ship.fuel <= 0 && game.state === 'playing') {
    game.state = 'adrift';
    addLog(game, 'Fuel exhausted. The ship is adrift.');
  }

  // Camera follows the ship, clamped to the world.
  game.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2));
  game.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));
}

export function startScan(game) {
  if (game.state !== 'playing' || game.scan) return false;
  const site = siteInScanRange(game.world, game.ship.x, game.ship.y);
  if (!site) return false;
  if (game.ship.fuel < SCAN_FUEL_COST) return false;
  game.ship.fuel -= SCAN_FUEL_COST;
  game.scan = { site, progress: 0 };
  playScanStart();
  return true;
}

// A click in world coordinates: scan the site under it, else set a nav target.
export function clickAt(game, wx, wy) {
  ensureAudio();
  if (game.state === 'title') { game.state = 'playing'; return; }
  if (game.state !== 'playing') return;
  for (const s of game.world.sites) {
    if (!s.surveyed && Math.hypot(wx - s.x, wy - s.y) <= SCAN_RANGE) {
      if (Math.hypot(game.ship.x - s.x, game.ship.y - s.y) <= SCAN_RANGE) startScan(game);
      return;
    }
  }
  game.navTarget = { x: wx, y: wy };
}

export function launchGame(game) {
  ensureAudio();
  if (game.state === 'title') game.state = 'playing';
}

export function restartGame(game) {
  const fresh = createGame();
  fresh.state = 'playing';
  return fresh;
}

// ---- rendering ----

export function drawGame(ctx, game) {
  const { world, ship } = game;
  ctx.save();
  drawBackground(ctx, world, game.cam);
  ctx.translate(-game.cam.x, -game.cam.y);
  drawWorld(ctx, world, game.cam);

  if (game.state === 'title') {
    // Hero ship idling low-left of the title, flame lit, gently bobbing.
    const bob = Math.sin(world.time * 1.2) * 6;
    drawShip(ctx, { ...ship, x: 980, y: 1080 + bob, angle: -Math.PI / 2 + 0.35, thrusting: true }, world.time);
    ctx.restore();
    drawTitleScreen(ctx, world);
    return;
  }
  drawShip(ctx, ship, world.time);

  // Nav target guide line.
  if (game.navTarget && game.state === 'playing') {
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(game.navTarget.x, game.navTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f5b942';
    ctx.beginPath();
    ctx.arc(game.navTarget.x, game.navTarget.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawHud(ctx, ship, world, game.missionTime);
  drawLog(ctx, game.log);
  drawMinimap(ctx, world, ship);
  if (game.state === 'playing') {
    const site = siteInScanRange(world, ship.x, ship.y);
    if (site) drawScanPrompt(ctx, site, game.scan ? game.scan.progress : 0);
    else {
      const { site: near, dist } = nearestUnsurveyedSite(world, ship.x, ship.y);
      if (near) drawNavHint(ctx, dist, near.name);
    }
    drawControlsHint(ctx);
  } else if (game.state === 'won') {
    drawWinScreen(ctx, ship, game.missionTime);
  } else if (game.state === 'adrift') {
    drawAdriftScreen(ctx);
  }
}

// ---- browser wiring (skipped when imported under Node) ----

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  let game = createGame();
  const keys = {};
  const input = { left: false, right: false, thrust: false, brake: false };

  function readKeys() {
    input.left = !!(keys.ArrowLeft || keys.KeyA);
    input.right = !!(keys.ArrowRight || keys.KeyD);
    input.thrust = !!(keys.ArrowUp || keys.KeyW);
    input.brake = !!(keys.ArrowDown || keys.KeyS);
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    ensureAudio();
    readKeys();
    if (e.code === 'Enter') launchGame(game);
    if (e.code === 'KeyE' || e.code === 'Space') startScan(game);
    if (e.code === 'KeyR' && (game.state === 'won' || game.state === 'adrift')) game = restartGame(game);
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    readKeys();
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (VIEW_W / rect.width);
    const sy = (e.clientY - rect.top) * (VIEW_H / rect.height);
    clickAt(game, sx + game.cam.x, sy + game.cam.y);
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepGame(game, input, dt);
    drawGame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}

if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  if (canvas) startGame(canvas);
}
