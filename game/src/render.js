// Everything the player sees: the farm, barn and kitchen scenery scrolling
// past, Tom, Jed, the obstacles, the HUD, and the title, pause and end
// screens. The world is drawn from state alone, so a screenshot is just
// one draw call over a staged world.

import { FIELD, FONT, FONT_DISPLAY, FREEDOM_METRES, LIVES, PALETTE, RUN } from './config.js';
import { drawFarmer, farmerX } from './farmer.js';
import { drawObstacle, drawHaystack, KIND_HAYSTACK } from './obstacles.js';
import { drawTurkey } from './turkey.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(-ox / scale, -oy / scale, canvas.width / scale, canvas.height / scale);
  }

  function drawSky(state, time) {
    const stage = state.stage;
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Low autumn sun.
    ctx.fillStyle = 'rgba(255, 236, 170, 0.9)';
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 236, 170, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 110, 78, 0, Math.PI * 2);
    ctx.fill();

    // Drifting clouds, kept below the HUD.
    ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 + 90 - time * 12) % 1400 + 1400) % 1400 - 60;
      const cy = 190 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    const stage = state.stage;
    const offset = (state.distance * 10 * 0.25) % 1280;
    ctx.fillStyle = stage.hills;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = -1280; x <= 1280; x += 160) {
      ctx.quadraticCurveTo(x + 80 - offset, FIELD.groundY - 130, x + 160 - offset, FIELD.groundY);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    // Mid-ground silhouettes: trees in the farmyard, barn beams, kitchen roofs.
    const offset2 = (state.distance * 10 * 0.55) % 640;
    ctx.fillStyle = 'rgba(60, 50, 30, 0.35)';
    for (let i = 0; i < 4; i += 1) {
      const tx = ((i * 640 + 200 - offset2) % 1280 + 1280) % 1280 - 40;
      if (state.stageIndex === 2) {
        ctx.fillRect(tx, FIELD.groundY - 150, 90, 150);
        ctx.beginPath();
        ctx.moveTo(tx - 10, FIELD.groundY - 150);
        ctx.lineTo(tx + 45, FIELD.groundY - 190);
        ctx.lineTo(tx + 100, FIELD.groundY - 150);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(tx + 30, FIELD.groundY - 190);
        ctx.lineTo(tx + 60, FIELD.groundY - 120);
        ctx.lineTo(tx, FIELD.groundY - 120);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(tx + 26, FIELD.groundY - 122, 8, 30);
      }
    }
  }

  function drawGround(state) {
    const stage = state.stage;
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.groundDark;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // Scuffed dirt and grass tufts scrolling past.
    const offset = (state.distance * 10) % 90;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let i = 0; i < 16; i += 1) {
      const x = ((i * 90 - offset) % 1280 + 1280) % 1280;
      ctx.fillRect(x, FIELD.groundY + 26 + (i % 3) * 22, 26, 4);
    }
    ctx.strokeStyle = 'rgba(90, 140, 60, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const x = ((i * 113 - offset) % 1280 + 1280) % 1280;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 2);
      ctx.lineTo(x + 4, FIELD.groundY - 8);
      ctx.moveTo(x + 6, FIELD.groundY + 2);
      ctx.lineTo(x + 10, FIELD.groundY - 7);
      ctx.stroke();
    }
  }

  function drawHaystacksBehind(state) {
    // Haystacks first: Tom hides *inside* one, so he is drawn after it.
    for (const ob of state.obstacles) {
      if (ob.kind === KIND_HAYSTACK) drawHaystack(ctx, ob);
    }
  }

  function drawWorld(state, time) {
    drawSky(state, time);
    drawHills(state);
    drawGround(state);
    drawHaystacksBehind(state);
    for (const ob of state.obstacles) {
      if (ob.kind !== KIND_HAYSTACK) drawObstacle(ctx, ob, time);
    }
    drawFarmer(ctx, state.farmer, time);
    if (!state.turkey.hiding) drawTurkey(ctx, state.turkey, time);
    // Particles.
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Floating score texts.
    ctx.textAlign = 'center';
    ctx.font = `bold 22px ${FONT}`;
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();
  }

  function drawHud(state, best) {
    // Score, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('SCORE', 24, 30);
    ctx.font = `bold 34px ${FONT_DISPLAY}`;
    ctx.fillText(String(state.score).padStart(6, '0'), 24, 64);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${best}`, 24, 88);

    // Distance to freedom, top centre: a road with Tom and Jed on it.
    const barX = 430;
    const barY = 34;
    const barW = 420;
    ctx.fillStyle = 'rgba(46, 26, 8, 0.55)';
    ctx.beginPath();
    ctx.roundRect(barX - 10, barY - 14, barW + 20, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 14, 7);
    ctx.fill();
    const progress = Math.min(1, state.distance / FREEDOM_METRES);
    ctx.fillStyle = '#7be382';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(14, barW * progress), 14, 7);
    ctx.fill();
    // Tom marker (brown dot) and Jed marker (blue dot) on the road.
    ctx.fillStyle = '#8a5230';
    ctx.beginPath();
    ctx.arc(barX + barW * progress, barY + 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33507e';
    const farmerProgress = Math.max(0, progress - (state.farmer.gap / 10 / FREEDOM_METRES) * 4);
    ctx.beginPath();
    ctx.arc(barX + barW * Math.max(0, farmerProgress), barY + 7, 8, 0, Math.PI * 2);
    ctx.fill();
    // A little pine for the forest at the end of the road.
    ctx.fillStyle = '#2f6b34';
    ctx.beginPath();
    ctx.moveTo(barX + barW + 16, barY - 12);
    ctx.lineTo(barX + barW + 26, barY + 8);
    ctx.lineTo(barX + barW + 6, barY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`${Math.max(0, Math.ceil(FREEDOM_METRES - state.distance))}m TO FREEDOM`, barX + barW / 2, barY + 42);

    // Hearts and dash, top right.
    const heartAt = (hx, filled) => {
      ctx.fillStyle = filled ? '#ff5340' : 'rgba(255, 246, 224, 0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, 52);
      ctx.bezierCurveTo(hx - 12, 40, hx - 22, 48, hx - 11, 60);
      ctx.bezierCurveTo(hx - 6, 65, hx, 68, hx, 68);
      ctx.bezierCurveTo(hx, 68, hx + 6, 65, hx + 11, 60);
      ctx.bezierCurveTo(hx + 22, 48, hx + 12, 40, hx, 52);
      ctx.fill();
    };
    for (let i = 0; i < LIVES; i += 1) heartAt(1196 - i * 34, i < state.lives);
    const dashW = 150;
    const dashReady = state.turkey.dashCooldown <= 0;
    ctx.fillStyle = 'rgba(46, 26, 8, 0.55)';
    ctx.beginPath();
    ctx.roundRect(1256 - dashW, 70, dashW, 12, 6);
    ctx.fill();
    ctx.fillStyle = dashReady ? '#ffd94c' : '#8a6a30';
    const dashFill = dashReady ? 1 : 1 - state.turkey.dashCooldown / RUN.dashCooldown;
    ctx.beginPath();
    ctx.roundRect(1256 - dashW, 70, Math.max(6, dashW * dashFill), 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'right';
    const dashLabel = dashReady ? 'DASH READY — SHIFT' : 'DASH…';
    const labelWidth = ctx.measureText(dashLabel).width;
    ctx.fillStyle = 'rgba(46, 26, 8, 0.55)';
    ctx.beginPath();
    ctx.roundRect(1256 - labelWidth - 10, 88, labelWidth + 20, 18, 9);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(dashLabel, 1256, 100);

    // Stage name, under the distance bar.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(state.stage.name, 640, 112);

    // Farmer closing in: a flashing warning.
    if (state.farmer.gap < 110 && !state.over && state.farmer.state === 'chase') {
      const flash = Math.sin(state.time * 10) > 0;
      ctx.fillStyle = flash ? '#ff5340' : '#c22e1e';
      ctx.font = `bold 24px ${FONT_DISPLAY}`;
      ctx.fillText("JED IS RIGHT BEHIND YOU - DASH!", 640, 158);
    }

    // Controls hint, bottom left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 246, 224, 0.75)';
    ctx.font = `13px ${FONT}`;
    ctx.fillText('SPACE jump  ·  ↓ slide / hide in hay  ·  SHIFT dash  ·  P pause  ·  M mute', 24, 700);

    // Stage banner.
    if (state.bannerTimer > 0 && state.banner) {
      const alpha = Math.min(1, state.bannerTimer);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(46, 26, 8, 0.6)';
      ctx.fillRect(0, 300, FIELD.width, 84);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 52px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.banner, 640, 358);
      ctx.globalAlpha = 1;
    }
  }

  function centredText(lines, y, cx = 640) {
    ctx.textAlign = 'center';
    let cursor = y;
    for (const line of lines) {
      ctx.font = line.font;
      ctx.fillStyle = line.colour;
      ctx.fillText(line.text, cx, cursor);
      cursor += line.gap;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30, 16, 4, 0.28)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(380, 96, 600, 500);
    centredText(
      [
        { text: "TOM'S GREAT ESCAPE", font: `bold 56px ${FONT_DISPLAY}`, colour: '#ffd94c', gap: 66 },
        { text: 'A Thanksgiving Breakout', font: `italic bold 24px ${FONT}`, colour: PALETTE.text, gap: 44 },
        { text: 'Thanksgiving is coming. Jed has the oven hot', font: `19px ${FONT}`, colour: PALETTE.text, gap: 28 },
        { text: 'and the carving knife sharp. Run, Tom, run —', font: `19px ${FONT}`, colour: PALETTE.text, gap: 28 },
        { text: '1000 metres through farm, barn and kitchen to the forest!', font: `19px ${FONT}`, colour: PALETTE.text, gap: 48 },
        { text: 'SPACE / CLICK — jump      ↓ — slide & hide in hay', font: `bold 18px ${FONT}`, colour: '#ffd98a', gap: 30 },
        { text: 'SHIFT — dash      H — hide      P — pause      M — mute', font: `bold 18px ${FONT}`, colour: '#ffd98a', gap: 30 },
        { text: 'Dodge fences, pumpkins, knives and ovens.', font: `17px ${FONT}`, colour: PALETTE.muted, gap: 26 },
        { text: 'Grab corn, grab drumsticks, and never let Jed catch you.', font: `17px ${FONT}`, colour: PALETTE.muted, gap: 52 },
      ],
      168,
      680,
    );
    const pulse = 0.8 + Math.sin(state.time * 4) * 0.2;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#7be382';
    ctx.font = `bold 26px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', 680, 540);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(best > 0 ? `Best score: ${best}` : 'No best score yet — make Tom a legend.', 680, 574);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30, 16, 4, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 280, 400, 150);
    centredText(
      [
        { text: 'PAUSED', font: `bold 44px ${FONT_DISPLAY}`, colour: PALETTE.text, gap: 56 },
        { text: 'Press P or click to keep running.', font: `18px ${FONT}`, colour: PALETTE.muted, gap: 30 },
      ],
      336,
    );
  }

  function drawOver(state, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(20, 60, 25, 0.5)' : 'rgba(60, 10, 4, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 150, 600, 420);
    if (escaped) {
      centredText(
        [
          { text: 'ESCAPED!', font: `bold 58px ${FONT_DISPLAY}`, colour: '#7be382', gap: 68 },
          { text: 'Tom made it to the forest — free at last!', font: `22px ${FONT}`, colour: PALETTE.text, gap: 34 },
          { text: 'Jed is still back at the farm, scratching his head.', font: `18px ${FONT}`, colour: PALETTE.muted, gap: 30 },
          { text: 'Happy Thanksgiving, Tom.', font: `italic 18px ${FONT}`, colour: PALETTE.muted, gap: 56 },
          { text: `SCORE  ${state.score}    ·    DISTANCE  ${Math.floor(state.distance)}m`, font: `bold 22px ${FONT}`, colour: '#ffd94c', gap: 36 },
          { text: `BEST  ${best}`, font: `18px ${FONT}`, colour: PALETTE.text, gap: 56 },
        ],
        226,
      );
    } else {
      centredText(
        [
          { text: 'CAUGHT!', font: `bold 58px ${FONT_DISPLAY}`, colour: '#ff5340', gap: 68 },
          { text: 'Jed got you. Thanksgiving dinner is served…', font: `22px ${FONT}`, colour: PALETTE.text, gap: 34 },
          { text: '…unless Tom runs again. He always does.', font: `18px ${FONT}`, colour: PALETTE.muted, gap: 56 },
          { text: `SCORE  ${state.score}    ·    DISTANCE  ${Math.floor(state.distance)}m`, font: `bold 22px ${FONT}`, colour: '#ffd94c', gap: 36 },
          { text: `BEST  ${best}`, font: `18px ${FONT}`, colour: PALETTE.text, gap: 56 },
        ],
        226,
      );
    }
    const pulse = 0.8 + Math.sin(state.time * 4) * 0.2;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#7be382';
    ctx.font = `bold 24px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', 640, 528);
    ctx.globalAlpha = 1;
  }

  return {
    draw(state, screen, best) {
      const time = state.time;
      fit();
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      if (screen === SCREEN_ESCAPED) {
        // The forest: a calm green backdrop behind the win panel.
        const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
        gradient.addColorStop(0, '#2f6b34');
        gradient.addColorStop(1, '#173d1e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.fillStyle = '#1e4d24';
        for (let i = 0; i < 9; i += 1) {
          const tx = i * 160 + 40;
          ctx.beginPath();
          ctx.moveTo(tx, 620);
          ctx.lineTo(tx + 50, 380);
          ctx.lineTo(tx + 100, 620);
          ctx.closePath();
          ctx.fill();
        }
        drawOver(state, best, true);
        return;
      }
      drawWorld(state, time);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
      } else if (screen === SCREEN_PAUSED) {
        drawHud(state, best);
        drawPaused();
      } else if (screen === SCREEN_OVER) {
        drawHud(state, best);
        drawOver(state, best, false);
      } else {
        drawHud(state, best);
      }
      // A sliver of the farmer at the screen edge warns the player early.
      if (screen === SCREEN_PLAY && farmerX(state.farmer) < 0 && state.farmer.gap < 200) {
        ctx.fillStyle = '#ff5340';
        ctx.font = `bold 18px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText('◀ JED IS COMING', 16, 330);
      }
    },
  };
}
