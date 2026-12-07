// hud.js — everything the pilot reads: fuel and cargo, the ship's log, the
// minimap, scan prompts and the title / win / adrift screens.
// All drawing is on the canvas; no DOM access at import time.

export const LOG_MAX_LINES = 7;

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(8, 16, 38, ${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(245, 185, 66, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, ship, world, missionTime) {
  // Top-left: mission plate.
  panel(ctx, 16, 14, 300, 96);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f5b942';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('VOIDFARER', 30, 38);
  ctx.fillStyle = '#9fb2cc';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`SHATTERED BELT  ·  ${fmtTime(missionTime)}`, 30, 58);

  // Fuel bar.
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(30, 68, 180, 12);
  const fw = 180 * Math.max(0, ship.fuel) / 100;
  ctx.fillStyle = ship.fuel > 25 ? '#f5b942' : '#ff6b5e';
  ctx.fillRect(30, 68, fw, 12);
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`FUEL ${Math.ceil(ship.fuel)}`, 218, 79);

  // Cargo + sites row.
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`ORE ${ship.cargo.ORE}`, 30, 100);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText(`ICE ${ship.cargo.ICE}`, 96, 100);
  ctx.fillStyle = '#b78cff';
  ctx.fillText(`RELIC ${ship.cargo.RELIC}`, 158, 100);
  ctx.fillStyle = ship.sitesSurveyed === 3 ? '#7edc8c' : '#ffd98a';
  ctx.fillText(`SITES ${ship.sitesSurveyed}/3`, 232, 100);
}

export function drawLog(ctx, log) {
  panel(ctx, 968, 14, 296, 218);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f5b942';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText("SHIP'S LOG", 984, 38);
  ctx.strokeStyle = 'rgba(245, 185, 66, 0.35)';
  ctx.beginPath();
  ctx.moveTo(984, 46);
  ctx.lineTo(1248, 46);
  ctx.stroke();
  ctx.font = '12px system-ui, sans-serif';
  const lines = log.slice(-LOG_MAX_LINES);
  lines.forEach((entry, i) => {
    const y = 66 + i * 22;
    ctx.fillStyle = '#f5b942';
    ctx.fillText(entry.t, 984, y);
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText(entry.text, 1052, y);
  });
  if (lines.length === 0) {
    ctx.fillStyle = '#9fb2cc';
    ctx.fillText('No discoveries yet. Fly to a', 984, 66);
    ctx.fillText('ringed site and press E.', 984, 88);
  }
}

export function drawMinimap(ctx, world, ship) {
  const mw = 232;
  const mh = 152;
  const mx = 16;
  const my = 720 - mh - 16;
  panel(ctx, mx, my, mw, mh, 0.78);
  ctx.fillStyle = '#f5b942';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BELT MAP', mx + 10, my + 16);
  const sx = mw / 2600;
  const sy = mh / 1700;
  // Asteroids as faint dots.
  ctx.fillStyle = 'rgba(160, 170, 195, 0.5)';
  for (const a of world.asteroids) {
    ctx.fillRect(mx + a.x * sx, my + a.y * sy, 2, 2);
  }
  // Sites: amber diamonds, green when surveyed.
  for (const s of world.sites) {
    ctx.fillStyle = s.surveyed ? '#7edc8c' : s.color;
    const cx = mx + s.x * sx;
    const cy = my + s.y * sy;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 5);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    ctx.fill();
  }
  // The ship.
  ctx.fillStyle = '#ffffff';
  const px = mx + ship.x * sx;
  const py = my + ship.y * sy;
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5b942';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawScanPrompt(ctx, site, progress) {
  ctx.textAlign = 'center';
  if (progress > 0) {
    // Scanning channel: a progress ring around the prompt.
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`SCANNING ${site.name.toUpperCase()}…`, 640, 620);
    ctx.strokeStyle = '#f5b942';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(640, 648, 16, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.3)';
    ctx.beginPath();
    ctx.arc(640, 648, 16, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`PRESS E OR CLICK TO SCAN — ${site.name.toUpperCase()}`, 640, 620);
    ctx.fillStyle = '#9fb2cc';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(site.blurb, 640, 642);
  }
}

export function drawNavHint(ctx, dist, siteName) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fb2cc';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`NEAREST SITE: ${siteName} — ${Math.round(dist)}m`, 640, 692);
}

export function drawControlsHint(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(159, 178, 204, 0.85)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('W / ↑ thrust   ·   A D / ← → steer   ·   S / ↓ brake   ·   E scan   ·   click a site to scan   ·   R restart', 640, 706);
}

function bigTitle(ctx, text, y, size, color) {
  ctx.textAlign = 'center';
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(text, 640, y);
}

export function drawTitleScreen(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  bigTitle(ctx, 'VOIDFARER', 268, 84, '#f5b942');
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHART THE SHATTERED BELT', 640, 312);
  ctx.fillStyle = '#bcd0ea';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Three sites hide in the belt. Survey them all — wreck, comet and relic —', 640, 352);
  ctx.fillText('before your fuel runs dry. Each survey salvages fuel for the next leg.', 640, 376);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', 640, 448);
  ctx.fillStyle = '#9fb2cc';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('W / ↑ thrust  ·  A D / ← → steer  ·  S / ↓ brake  ·  E scan  ·  click a site to scan', 640, 496);
  ctx.fillStyle = 'rgba(159, 178, 204, 0.8)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('A survey ship, a belt of broken rock, and three places worth reaching.', 640, 560);
}

export function drawWinScreen(ctx, ship, missionTime) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  bigTitle(ctx, 'BELT CHARTED', 268, 76, '#7edc8c');
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('All three sites surveyed. The belt is yours on the map.', 640, 316);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`TIME ${fmtTime(missionTime)}   ·   FUEL LEFT ${Math.ceil(ship.fuel)}   ·   ORE ${ship.cargo.ORE}   ·   ICE ${ship.cargo.ICE}   ·   RELIC ${ship.cargo.RELIC}`, 640, 366);
  ctx.fillStyle = '#9fb2cc';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Kestrel’s Folly  ✓     The Ice Chapel  ✓     The Silent Relic  ✓', 640, 404);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', 640, 470);
}

export function drawAdriftScreen(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  bigTitle(ctx, 'ADRIFT', 268, 76, '#ff6b5e');
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Out of fuel, drifting among the rocks.', 640, 316);
  ctx.fillStyle = '#bcd0ea';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Survey a site to salvage fuel — plan the next leg before you burn.', 640, 352);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PRESS R TO TRY AGAIN', 640, 430);
}
