// Tom the turkey: his run cycle, jump, slide, dash and hide, and the way he
// looks — a plump brown bird with a fanned tail, drawn entirely in code.

import { FIELD, PLAYER, RUN } from './config.js';

export function createTurkey() {
  return {
    y: FIELD.groundY - PLAYER.height,
    vy: 0,
    onGround: true,
    sliding: false,
    hiding: false,
    dashing: 0,
    dashCooldown: 0,
    invulnerable: 0,
    stumble: 0,
    runPhase: 0,
    squash: 0,
  };
}

/** The box Tom collides with: shorter while sliding, nothing while hidden. */
export function turkeyBox(turkey) {
  if (turkey.hiding) return null;
  const height = turkey.sliding ? PLAYER.slideHeight : PLAYER.height;
  return {
    x: PLAYER.x + 6,
    y: turkey.y + (PLAYER.height - height),
    w: PLAYER.width - 12,
    h: height,
  };
}

export function updateTurkey(turkey, input, dt) {
  const { jump, slide, dash } = input;
  const happened = { dashed: false, jumped: false, landed: false };
  turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
  turkey.dashing = Math.max(0, turkey.dashing - dt);
  turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
  turkey.stumble = Math.max(0, turkey.stumble - dt);
  turkey.squash = Math.max(0, turkey.squash - dt * 3);

  if (turkey.hiding) {
    // Hidden in the hay: Tom stays put until the player moves again.
    if (jump || slide === false) turkey.hiding = false;
    return happened;
  }

  if (dash && turkey.dashCooldown <= 0 && turkey.onGround) {
    turkey.dashing = RUN.dashSeconds;
    turkey.dashCooldown = RUN.dashCooldown;
    happened.dashed = true;
  }

  if (jump && turkey.onGround) {
    turkey.vy = PLAYER.jumpVelocity;
    turkey.onGround = false;
    turkey.sliding = false;
    turkey.squash = 0.25;
    happened.jumped = true;
  }

  turkey.sliding = slide && turkey.onGround;

  if (!turkey.onGround) {
    turkey.vy += PLAYER.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - PLAYER.height) {
      turkey.y = FIELD.groundY - PLAYER.height;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.squash = 0.3;
      happened.landed = true;
    }
  }

  turkey.runPhase += dt * (turkey.dashing > 0 ? 26 : 15);
  return happened;
}

/** Tom mid-stride, tail fanned, beak forward, legs pumping. */
export function drawTurkey(ctx, turkey, time) {
  const x = PLAYER.x;
  const y = turkey.y;
  const squashY = 1 - turkey.squash * 0.35;
  const squashX = 1 + turkey.squash * 0.25;
  const blink = turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  if (blink) return; // Mercy flashing after a hit.

  ctx.save();
  ctx.translate(x + PLAYER.width / 2, y + PLAYER.height);
  ctx.scale(squashX, squashY);

  const legSwing = turkey.onGround ? Math.sin(turkey.runPhase) * 10 : 6;
  const bodyBob = turkey.onGround ? Math.abs(Math.sin(turkey.runPhase)) * -3 : 0;

  // Tail fan: five feathers behind the body.
  const tailColours = ['#a0522d', '#d2691e', '#e8a33c', '#c96a1e', '#8a5a2b'];
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(-26, -34 + bodyBob);
    ctx.rotate(angle);
    ctx.fillStyle = tailColours[i];
    ctx.beginPath();
    ctx.ellipse(-8, -22, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 140, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-8, -40, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: two orange sticks pumping.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();

  // Body: a plump brown ellipse.
  ctx.fillStyle = '#8a5230';
  ctx.beginPath();
  ctx.ellipse(0, -34 + bodyBob, 30, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a06840';
  ctx.beginPath();
  ctx.ellipse(2, -30 + bodyBob, 20, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing, tucked and flapping a little when airborne.
  const wingFlap = turkey.onGround ? 0 : Math.sin(time * 22) * 0.5;
  ctx.save();
  ctx.translate(-4, -36 + bodyBob);
  ctx.rotate(-0.5 + wingFlap);
  ctx.fillStyle = '#6b3f22';
  ctx.beginPath();
  ctx.ellipse(-8, 0, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head, stretched forward while dashing.
  const neckLean = turkey.dashing > 0 ? 10 : 4;
  ctx.strokeStyle = '#8a5230';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(18, -52 + bodyBob);
  ctx.lineTo(26 + neckLean, -66 + bodyBob);
  ctx.stroke();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.arc(28 + neckLean, -70 + bodyBob, 13, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(38 + neckLean, -72 + bodyBob);
  ctx.lineTo(52 + neckLean, -67 + bodyBob);
  ctx.lineTo(38 + neckLean, -63 + bodyBob);
  ctx.closePath();
  ctx.fill();
  // Wattle and eye.
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.ellipse(36 + neckLean, -60 + bodyBob, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(32 + neckLean, -73 + bodyBob, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
