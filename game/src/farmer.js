// Jed the farmer: he chases Tom from the left, closes in whenever Tom
// stumbles, and stops to search — hat off, scratching his head — when Tom
// hides in a haystack. If the gap closes to nothing, Tom is caught.

import { FARMER, FIELD, PLAYER } from './config.js';

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    state: 'chase', // 'chase' | 'search' | 'taunt'
    searchTimer: 0,
    runPhase: 0,
    shoutTimer: 0,
  };
}

/** The farmer's screen x, from the gap behind Tom. */
export function farmerX(farmer) {
  return PLAYER.x - farmer.gap - 70;
}

export function updateFarmer(farmer, dt, turkeyStumbling, turkeyHidden, speed) {
  farmer.runPhase += dt * 11;
  farmer.shoutTimer = Math.max(0, farmer.shoutTimer - dt);

  if (farmer.state === 'search') {
    farmer.searchTimer -= dt;
    if (farmer.searchTimer <= 0) {
      farmer.state = 'chase';
      farmer.gap = FARMER.searchResetGap;
      farmer.shoutTimer = 1.2;
    }
    return;
  }

  if (turkeyHidden) {
    farmer.state = 'search';
    farmer.searchTimer = FARMER.searchSeconds;
    return;
  }

  // Tom running clean pulls away slowly; stumbling lets Jed close in fast.
  if (turkeyStumbling) farmer.gap -= FARMER.chaseRate * dt;
  else farmer.gap += FARMER.fallBehindRate * dt;
  farmer.gap = Math.min(FARMER.maxGap, Math.max(0, farmer.gap));

  // Every so often Jed yells after Tom.
  if (farmer.shoutTimer <= 0 && farmer.gap < 130) farmer.shoutTimer = 2.2;
}

/** Jed: straw hat, red face, blue overalls, pitchfork over one shoulder. */
export function drawFarmer(ctx, farmer, time) {
  const x = farmerX(farmer);
  if (x < -120) return; // Too far behind to see.
  const groundY = FIELD.groundY;
  const legSwing = farmer.state === 'search' ? 0 : Math.sin(farmer.runPhase) * 12;
  const bob = farmer.state === 'search' ? 0 : Math.abs(Math.sin(farmer.runPhase)) * -3;

  ctx.save();
  ctx.translate(x + 35, groundY);
  ctx.scale(1, 1);

  // Legs: dark trousers pumping.
  ctx.strokeStyle = '#2c3e55';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -52 + bob);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -52 + bob);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Overalls and shirt.
  ctx.fillStyle = '#33507e';
  ctx.fillRect(-20, -108 + bob, 40, 58);
  ctx.fillStyle = '#4a7ec2';
  ctx.fillRect(-22, -122 + bob, 44, 22);
  // Overall straps.
  ctx.fillStyle = '#33507e';
  ctx.fillRect(-16, -122 + bob, 7, 20);
  ctx.fillRect(9, -122 + bob, 7, 20);

  // Arms: one pumping, one holding the pitchfork.
  ctx.strokeStyle = '#4a7ec2';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-20, -116 + bob);
  ctx.lineTo(-30, -92 + bob - legSwing * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -116 + bob);
  ctx.lineTo(30, -96 + bob);
  ctx.stroke();

  // Pitchfork over the shoulder.
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, -96 + bob);
  ctx.lineTo(52, -168 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 6, -168 + bob);
    ctx.lineTo(56 + i * 7, -186 + bob);
    ctx.stroke();
  }

  // Head: red-cheeked, moustached, furious.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(2, -138 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8a7a';
  ctx.beginPath();
  ctx.arc(-6, -132 + bob, 5, 0, Math.PI * 2);
  ctx.arc(10, -132 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  // Moustache and angry brows.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(-8, -128 + bob, 20, 4);
  ctx.fillRect(-10, -148 + bob, 10, 3);
  ctx.fillRect(4, -148 + bob, 10, 3);
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(-4, -140 + bob, 2.2, 0, Math.PI * 2);
  ctx.arc(8, -140 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Straw hat.
  ctx.fillStyle = '#6b4a26';
  ctx.beginPath();
  ctx.ellipse(2, -152 + bob, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, -170 + bob, 28, 20);

  // Searching: a big "?" floats over his head; chasing close: a shout.
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  if (farmer.state === 'search') {
    const question = Math.sin(time * 6) > 0 ? '?' : '??';
    ctx.fillText(question, 10, -196 + bob);
  } else if (farmer.shoutTimer > 1.4) {
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('HEY! GET BACK HERE!', 30, -196 + bob);
  }

  ctx.restore();
}
