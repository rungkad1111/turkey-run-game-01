// The screenshot scenes behind ?shot=title|farm|kitchen|escaped. Each one
// plays the real rules forward from a fresh world for a fixed stretch,
// steered by a simple autopilot (jump what can be jumped, slide under
// branches, hide when Jed is close, dash past falling knives), so every
// frame is what a short game really looks like and the same seed always
// gives the same frame.

import { FIELD, FREEDOM_METRES, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { JUMPABLE, KIND_BRANCH, KIND_GRAVY, KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN, PICKUP } from './obstacles.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
/** How far ahead, in pixels of world scroll, the pilot reacts. */
const LOOKAHEAD = 460;

/** The obstacles ahead of Tom that the pilot cares about, nearest first. */
function threatsAhead(world) {
  const list = [];
  for (const ob of world.obstacles) {
    if (PICKUP.has(ob.kind)) continue;
    if (ob.x + ob.w < PLAYER.x - 20) continue;
    if (ob.x > PLAYER.x + LOOKAHEAD) continue;
    list.push(ob);
  }
  list.sort((a, b) => a.x - b.x);
  return list;
}

/**
 * One step of input for the autopilot: jump what can be jumped, slide under
 * branches, duck into a haystack when Jed is breathing down Tom's neck,
 * and dash when a knife is about to land on Tom's head. Every threat
 * ahead is weighed — never just the nearest — so a knife never hides a
 * fence behind it.
 */
export function autopilotInput(world) {
  const turkey = world.turkey;
  const input = { jump: false, slide: false, dash: false };
  if (turkey.hiding) {
    // Stay hidden while Jed searches; run on once he gives up.
    input.slide = world.farmer.state === 'search';
    return input;
  }
  // Jump so an obstacle passes under Tom near the top of his jump arc:
  // the window scales with how fast the obstacle closes in (ovens are
  // wider, so jump sooner).
  const jumpAt = (kind) => world.speed * (kind === KIND_OVEN ? 0.22 : 0.32) + 10;
  const slideAt = world.speed * 0.45 + 30;

  for (const threat of threatsAhead(world)) {
    const gap = threat.x - PLAYER.x;
    if (threat.kind === KIND_KNIFE) {
      // Dash it past Tom: project where it will land and dash when the
      // landing is on Tom's head, while there is still time to clear it.
      // A warning knife falls from the top (about 0.66 s); a falling one
      // lands sooner, from wherever it has reached.
      let timeToLand;
      if (threat.state === 'warn') {
        timeToLand = threat.timer + 0.66;
      } else {
        const remaining = Math.max(0, FIELD.groundY - threat.h - threat.y);
        const disc = threat.vy * threat.vy + 2 * 2600 * remaining;
        timeToLand = (Math.sqrt(disc) - threat.vy) / 2600;
      }
      const landingX = threat.x - world.speed * timeToLand;
      if (Math.abs(landingX - (PLAYER.x + 30)) < 90 && turkey.dashCooldown <= 0) input.dash = true;
    } else if (threat.kind === KIND_HAYSTACK) {
      if (world.farmer.gap < 140 && turkey.onGround) input.slide = true;
    } else if (threat.kind === KIND_BRANCH) {
      if (gap < slideAt) input.slide = true;
    } else if (threat.kind === KIND_GRAVY) {
      if (gap < jumpAt(threat.kind) && turkey.onGround) input.jump = true;
    } else if (JUMPABLE.has(threat.kind)) {
      if (gap < jumpAt(threat.kind) && turkey.onGround) input.jump = true;
    }
  }
  return input;
}

/**
 * Play the world forward with the autopilot until `until` returns true or
 * the step budget runs out. Returns the event mask of the last step.
 */
function playForward(world, stepWorld, until, maxSeconds) {
  let events = 0;
  const maxSteps = Math.floor(maxSeconds / SAMPLE);
  for (let index = 0; index < maxSteps; index += 1) {
    events = stepWorld(world, SAMPLE, autopilotInput(world), false);
    if (until(world, events)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any other name stages the title.
 */
export function stageShot(name, world, stepWorld, resetWorld) {
  resetWorld(world);
  if (name !== 'farm' && name !== 'kitchen' && name !== 'escaped') {
    for (let index = 0; index < 5 / SAMPLE; index += 1) {
      stepWorld(world, SAMPLE, { jump: false, slide: false, dash: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'farm') {
    playForward(world, stepWorld, (w) => w.distance >= 150, 40);
    // Stage the chase at its tensest: Jed right behind Tom, so the frame
    // shows the farmer, the warning and the HUD together.
    if (!world.over) world.farmer.gap = 95;
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    playForward(world, stepWorld, (w) => w.distance >= 740, 180);
    if (!world.over) {
      // Keep playing until an oven is on screen: the kitchen shot should
      // show the oven Tom has to jump.
      playForward(
        world,
        stepWorld,
        (w) => w.obstacles.some((ob) => ob.kind === KIND_OVEN && ob.x > 450 && ob.x < 1150),
        25,
      );
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // Escaped: the whole run, farm to forest.
  playForward(world, stepWorld, (w, events) => (events & EVENT_OVER) !== 0, 400);
  const escaped = world.over === 'escaped';
  return { screen: escaped ? SCREEN_ESCAPED : SCREEN_OVER, best: world.state.score };
}
