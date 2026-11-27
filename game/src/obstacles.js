// Everything Tom must dodge, collect or hide in: fences, hay bales, low
// branches, rolling pumpkins, falling carving knives, kitchen ovens, gravy
// puddles, corn, drumsticks and haystacks. Each kind knows its size, how it
// moves and how it is drawn; the world decides when one appears.

import { FIELD, PALETTE } from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_HAYBALE = 'haybale';
export const KIND_BRANCH = 'branch';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_GRAVY = 'gravy';
export const KIND_CORN = 'corn';
export const KIND_DRUMSTICK = 'drumstick';
export const KIND_HAYSTACK = 'haystack';

/** Jump over it. */
export const JUMPABLE = new Set([KIND_FENCE, KIND_HAYBALE, KIND_PUMPKIN, KIND_OVEN]);
/** Slide under it. */
export const SLIDEABLE = new Set([KIND_BRANCH]);
/** Worth picking up. */
export const PICKUP = new Set([KIND_CORN, KIND_DRUMSTICK]);

export function createObstacle(kind, x, rng) {
  const groundY = FIELD.groundY;
  switch (kind) {
    case KIND_FENCE:
      return { kind, x, y: groundY - 64, w: 46, h: 64, hit: false };
    case KIND_HAYBALE:
      return { kind, x, y: groundY - 56, w: 72, h: 56, hit: false };
    case KIND_BRANCH:
      return { kind, x, y: groundY - 118, w: 56, h: 58, hit: false };
    case KIND_PUMPKIN:
      return { kind, x, y: groundY - 48, w: 56, h: 48, roll: 0, hit: false };
    case KIND_KNIFE:
      return { kind, x, y: -90, w: 26, h: 76, state: 'warn', timer: 0.8, vy: 0, hit: false };
    case KIND_OVEN:
      return { kind, x, y: groundY - 80, w: 64, h: 80, flame: 0, flameOn: rng.chance(0.5), hit: false };
    case KIND_GRAVY:
      return { kind, x, y: groundY - 12, w: 120, h: 14, hit: false, slipped: false };
    case KIND_CORN:
      return { kind, x, y: groundY - (rng.chance(0.5) ? 96 : 168), w: 26, h: 26, bob: rng.range(0, 6), taken: false };
    case KIND_DRUMSTICK:
      return { kind, x, y: groundY - 128, w: 30, h: 30, bob: rng.range(0, 6), taken: false };
    case KIND_HAYSTACK:
      return { kind, x, y: groundY - 92, w: 122, h: 92, hit: false };
    default:
      return { kind, x, y: groundY - 40, w: 40, h: 40, hit: false };
  }
}

export function updateObstacle(ob, dt, speed) {
  ob.x -= speed * dt;
  if (ob.kind === KIND_PUMPKIN) {
    // The world passes a faster speed for a rolling pumpkin; the roll
    // animation just follows how far it travelled.
    ob.roll += dt * 7;
  }
  if (ob.kind === KIND_KNIFE) {
    if (ob.state === 'warn') {
      ob.timer -= dt;
      if (ob.timer <= 0) {
        ob.state = 'fall';
        ob.vy = 60;
      }
    } else if (ob.state === 'fall') {
      ob.vy += 2600 * dt;
      ob.y += ob.vy * dt;
      if (ob.y >= FIELD.groundY - ob.h) {
        ob.y = FIELD.groundY - ob.h;
        ob.state = 'stuck';
        ob.timer = 0.9;
      }
    } else {
      ob.timer -= dt;
    }
  }
  if (ob.kind === KIND_OVEN) {
    ob.flame += dt;
    if (ob.flame > 1.15) {
      ob.flame = 0;
      ob.flameOn = !ob.flameOn;
    }
  }
  if (ob.kind === KIND_CORN || ob.kind === KIND_DRUMSTICK) ob.bob += dt * 3;
}

/** The box that hurts Tom, or null when this kind never hurts. */
export function obstacleBox(ob) {
  if (ob.kind === KIND_HAYSTACK || ob.kind === KIND_CORN || ob.kind === KIND_DRUMSTICK) return null;
  if (ob.kind === KIND_KNIFE) {
    if (ob.state === 'warn') return null;
    return { x: ob.x + 4, y: ob.y + 6, w: ob.w - 8, h: ob.h - 6 };
  }
  if (ob.kind === KIND_OVEN && ob.flameOn) {
    // The flame licks just above the oven: deadly to a turkey running
    // through it on the ground, but a good jump clears it with room.
    return { x: ob.x, y: ob.y - 10, w: ob.w, h: ob.h + 10 };
  }
  return { x: ob.x + 3, y: ob.y + 3, w: ob.w - 6, h: ob.h - 3 };
}

/** True while this obstacle is still on screen or falling. */
export function obstacleAlive(ob) {
  if (ob.x + ob.w < -80) return false;
  if (ob.kind === KIND_KNIFE && ob.state === 'stuck' && ob.timer <= 0) return false;
  if (ob.kind === KIND_GRAVY && ob.slipped) return false;
  if ((ob.kind === KIND_CORN || ob.kind === KIND_DRUMSTICK) && ob.taken) return false;
  return true;
}

function drawFence(ctx, ob) {
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(ob.x, ob.y + 8, 6, ob.h - 8);
  ctx.fillRect(ob.x + ob.w - 6, ob.y + 8, 6, ob.h - 8);
  ctx.fillRect(ob.x - 4, ob.y + 12, ob.w + 8, 9);
  ctx.fillRect(ob.x - 4, ob.y + 36, ob.w + 8, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(ob.x - 4, ob.y + 12, ob.w + 8, 3);
}

function drawHaybale(ctx, ob) {
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, 12, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBranch(ctx, ob) {
  ctx.strokeStyle = PALETTE.branch;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ob.x - 16, ob.y - 6);
  ctx.lineTo(ob.x + ob.w + 10, ob.y + 18);
  ctx.stroke();
  ctx.fillStyle = '#5da24a';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(ob.x + 4 + i * 12, ob.y + 2 + (i % 2) * 14, 11, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.arc(ob.x + ob.w - 8, ob.y + 30, 5, 0, Math.PI * 2);
  ctx.arc(ob.x + 14, ob.y + 34, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPumpkin(ctx, ob) {
  ctx.save();
  ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
  ctx.rotate(ob.roll);
  ctx.fillStyle = PALETTE.pumpkin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.pumpkinDark;
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(i * 9, 0, 8, 22, 0, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a6b2f';
  ctx.fillRect(-3, -30, 6, 10);
  ctx.restore();
}

function drawKnife(ctx, ob) {
  if (ob.state === 'warn') {
    // Telegraph: a shadow where it will land, and a warning flash.
    ctx.fillStyle = 'rgba(60, 10, 10, 0.3)';
    ctx.beginPath();
    ctx.ellipse(ob.x + ob.w / 2, FIELD.groundY + 4, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 83, 64, 0.85)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ob.x + ob.w / 2, 0);
    ctx.lineTo(ob.x + ob.w / 2, FIELD.groundY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff5340';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', ob.x + ob.w / 2, 60 + Math.sin(ob.timer * 30) * 4);
    return;
  }
  ctx.save();
  ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-9, -ob.h / 2 + 12);
  ctx.lineTo(9, -ob.h / 2 + 12);
  ctx.lineTo(0, ob.h / 2 - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-8, -ob.h / 2, 16, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(-5, -ob.h / 2 + 18, 3, 30);
  ctx.restore();
}

function drawOven(ctx, ob) {
  ctx.fillStyle = PALETTE.ovenBody;
  ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
  ctx.fillStyle = '#22222a';
  ctx.fillRect(ob.x + 10, ob.y + 12, ob.w - 20, 40);
  ctx.fillStyle = '#ff9a2a';
  ctx.fillRect(ob.x + 16, ob.y + 18, ob.w - 32, 28);
  ctx.fillStyle = '#dfe5ec';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(ob.x + 18 + i * 26, ob.y + 60, 16, 6);
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.arc(ob.x + ob.w - 14, ob.y + 14, 5, 0, Math.PI * 2);
  ctx.fill();
  if (ob.flameOn) {
    const flames = PALETTE.ovenFire;
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = flames[i % 3];
      ctx.beginPath();
      const fx = ob.x + 10 + i * ((ob.w - 28) / 2);
      const fh = 34 + Math.sin(ob.flame * 18 + i * 2) * 10;
      ctx.moveTo(fx, ob.y);
      ctx.quadraticCurveTo(fx + 8, ob.y - fh, fx + 18, ob.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawGravy(ctx, ob) {
  ctx.fillStyle = PALETTE.gravy;
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, ob.y + 4, ob.w / 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 140, 0.5)';
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2 - 18, ob.y + 2, 16, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCorn(ctx, ob) {
  const bobY = Math.sin(ob.bob) * 4;
  ctx.save();
  ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2 + bobY);
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(0, 16);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 80, 0, 0.5)';
  for (let i = -1; i <= 1; i += 1) ctx.fillRect(i * 4 - 1, -8, 2, 14);
  ctx.restore();
}

function drawDrumstick(ctx, ob) {
  const bobY = Math.sin(ob.bob) * 4;
  ctx.save();
  ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2 + bobY);
  ctx.rotate(-0.4);
  ctx.fillStyle = PALETTE.drumstick;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f6ead2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(22, -4);
  ctx.moveTo(12, 0);
  ctx.lineTo(22, 4);
  ctx.stroke();
  ctx.restore();
}

export function drawHaystack(ctx, ob) {
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.moveTo(ob.x, ob.y + ob.h);
  ctx.quadraticCurveTo(ob.x + ob.w / 2, ob.y - 26, ob.x + ob.w, ob.y + ob.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(ob.x + 14 + i * 22, ob.y + ob.h - 8);
    ctx.quadraticCurveTo(ob.x + 20 + i * 22, ob.y + 22, ob.x + 26 + i * 22, ob.y + ob.h - 8);
    ctx.stroke();
  }
}

export function drawObstacle(ctx, ob, time) {
  switch (ob.kind) {
    case KIND_FENCE:
      drawFence(ctx, ob);
      break;
    case KIND_HAYBALE:
      drawHaybale(ctx, ob);
      break;
    case KIND_BRANCH:
      drawBranch(ctx, ob);
      break;
    case KIND_PUMPKIN:
      drawPumpkin(ctx, ob);
      break;
    case KIND_KNIFE:
      drawKnife(ctx, ob);
      break;
    case KIND_OVEN:
      drawOven(ctx, ob);
      break;
    case KIND_GRAVY:
      drawGravy(ctx, ob);
      break;
    case KIND_CORN:
      drawCorn(ctx, ob);
      break;
    case KIND_DRUMSTICK:
      drawDrumstick(ctx, ob);
      break;
    case KIND_HAYSTACK:
      drawHaystack(ctx, ob);
      break;
    default:
      break;
  }
}
