// The world: Tom's run, the farmer's chase, spawning, collisions, stages,
// score and the win/lose events. Everything here is deterministic for a
// given seed and input sequence, so a screenshot stages the same every time.

import {
  CORN,
  DRUMSTICK,
  FARMER,
  FIELD,
  FREEDOM_METRES,
  LIVES,
  PLAYER,
  PX_PER_METRE,
  RUN,
  SPAWN,
  STAGES,
} from './config.js';
import { createRandom } from './random.js';
import { createTurkey, turkeyBox, updateTurkey } from './turkey.js';
import { createFarmer, updateFarmer } from './farmer.js';
import {
  KIND_CORN,
  KIND_DRUMSTICK,
  KIND_GRAVY,
  KIND_HAYSTACK,
  KIND_KNIFE,
  KIND_PUMPKIN,
  PICKUP,
  createObstacle,
  obstacleAlive,
  obstacleBox,
  updateObstacle,
} from './obstacles.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_SLIP = 32;
export const EVENT_HIDE = 64;
export const EVENT_DASH = 128;
export const EVENT_OVER = EVENT_CAUGHT | EVENT_ESCAPED;

function stageFor(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

function spawnInterval(distance, speed) {
  // Distance-based: hazards stay at least one jump apart whatever the
  // speed, and the gap tightens a little toward the forest.
  const base = Math.min(SPAWN.maxInterval, Math.max(SPAWN.minInterval, SPAWN.gapPx / speed));
  return base * (1 - SPAWN.difficulty * Math.min(1, distance / FREEDOM_METRES));
}

export function createWorld(seed) {
  const world = {
    seed,
    rng: createRandom(seed),
    turkey: createTurkey(),
    farmer: createFarmer(),
    obstacles: [],
    particles: [],
    floats: [],
    distance: 0,
    bonusScore: 0,
    lives: LIVES,
    speed: RUN.startSpeed,
    stageIndex: 0,
    spawnTimer: 1.0,
    cornTimer: 0.8,
    nextDrumstickAt: SPAWN.drumstickEveryMetres,
    banner: null,
    bannerTimer: 0,
    over: null,
    time: 0,
    state: null,
  };
  world.state = publicState(world);
  return world;
}

function publicState(world) {
  return {
    turkey: world.turkey,
    farmer: world.farmer,
    obstacles: world.obstacles,
    particles: world.particles,
    floats: world.floats,
    distance: world.distance,
    score: Math.floor(world.distance) * RUN.pointsPerMetre + world.bonusScore,
    lives: world.lives,
    speed: world.speed,
    stageIndex: world.stageIndex,
    stage: STAGES[world.stageIndex],
    banner: world.banner,
    bannerTimer: world.bannerTimer,
    over: world.over,
    time: world.time,
  };
}

export function resetWorld(world) {
  world.rng = createRandom(world.seed);
  world.turkey = createTurkey();
  world.farmer = createFarmer();
  world.obstacles = [];
  world.particles = [];
  world.floats = [];
  world.distance = 0;
  world.bonusScore = 0;
  world.lives = LIVES;
  world.speed = RUN.startSpeed;
  world.stageIndex = 0;
  world.spawnTimer = 1.0;
  world.cornTimer = 0.8;
  world.nextDrumstickAt = SPAWN.drumstickEveryMetres;
  world.banner = STAGES[0].name;
  world.bannerTimer = 2.2;
  world.over = null;
  world.time = 0;
  world.state = publicState(world);
}

function addParticles(world, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x,
      y,
      vx: world.rng.range(-120, 120),
      vy: world.rng.range(-220, -40),
      life: world.rng.range(0.3, 0.7),
      maxLife: 0.7,
      colour,
      size: world.rng.range(2, 5),
    });
  }
}

function addFloat(world, x, y, text, colour) {
  world.floats.push({ x, y, text, colour, life: 1.1 });
}

function spawnHazard(world) {
  const stage = STAGES[world.stageIndex];
  const kind = world.rng.pick(stage.hazards);
  // A fixed entry point: the spawn timer alone sets the spacing, so two
  // hazards can never bunch up closer than one jump apart.
  const x = FIELD.width + 20;
  if (kind === KIND_KNIFE) {
    // Knives fall where Tom is about to be: about one warn-and-fall ahead,
    // with a wide spread so most land beside him, not on him.
    const knife = createObstacle(KIND_KNIFE, PLAYER.x + world.speed * 1.05 + world.rng.range(-150, 150), world.rng);
    world.obstacles.push(knife);
    return;
  }
  if (kind === KIND_HAYSTACK) {
    // Only one haystack at a time: a hiding place is precious.
    if (world.obstacles.some((ob) => ob.kind === KIND_HAYSTACK)) return;
  }
  world.obstacles.push(createObstacle(kind, x, world.rng));
}

function spawnCornLine(world) {
  const count = world.rng.int(2, 4);
  const baseX = FIELD.width + world.rng.range(0, 80);
  const high = world.rng.chance(0.4);
  for (let i = 0; i < count; i += 1) {
    world.obstacles.push(
      createObstacle(KIND_CORN, baseX + i * 44, world.rng),
    );
    const corn = world.obstacles[world.obstacles.length - 1];
    if (high) corn.y = FIELD.groundY - 168;
  }
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Advance the world one fixed step. `input` is { jump, slide, dash } where
 * jump and dash are edges pressed this step and slide is held. In attract
 * mode the world scrolls on its own with no hazards and no collisions.
 * Returns a bitmask of events (EVENT_*).
 */
export function stepWorld(world, dt, input, attract = false) {
  let events = 0;
  world.time += dt;

  // Particles and floating texts always age.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floats) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;

  if (world.over) {
    world.state = publicState(world);
    return events;
  }

  const turkey = world.turkey;
  const farmer = world.farmer;

  if (attract) {
    world.speed = 130;
    // Jed stays in sight on the title screen, mid-chase.
    farmer.gap = 170;
    const turkeyEvents = updateTurkey(turkey, { jump: false, slide: false, dash: false }, dt);
    void turkeyEvents;
    for (const ob of world.obstacles) updateObstacle(ob, dt, world.speed);
    world.obstacles = world.obstacles.filter(obstacleAlive);
    world.distance += (world.speed * dt) / PX_PER_METRE;
    const stageIndex = stageFor(world.distance % FREEDOM_METRES);
    if (stageIndex !== world.stageIndex) world.stageIndex = stageIndex;
    world.state = publicState(world);
    return events;
  }

  // Hiding freezes the run: the world waits while Jed searches the hay.
  const hidden = turkey.hiding;
  if (!hidden) {
    world.speed = Math.min(
      RUN.maxSpeed,
      RUN.startSpeed + RUN.speedPer100m * (world.distance / 100),
    );
  }
  const scrollSpeed = hidden
    ? 0
    : world.speed
      * (turkey.dashing > 0 ? RUN.dashMultiplier : 1)
      * (turkey.stumble > 0 ? 0.55 : 1);

  const turkeyEvents = updateTurkey(turkey, input, dt);
  if (turkeyEvents.dashed) {
    farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.dashBonus);
    events |= EVENT_DASH;
    addParticles(world, PLAYER.x, FIELD.groundY - 10, '#ffd98a', 8);
  }

  // Spawning.
  if (!hidden) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnHazard(world);
      world.spawnTimer = spawnInterval(world.distance, world.speed) * world.rng.range(0.95, 1.15);
    }
    world.cornTimer -= dt;
    if (world.cornTimer <= 0) {
      spawnCornLine(world);
      world.cornTimer = SPAWN.cornInterval * world.rng.range(0.9, 1.4);
    }
    if (world.distance >= world.nextDrumstickAt) {
      world.obstacles.push(createObstacle(KIND_DRUMSTICK, FIELD.width + 60, world.rng));
      world.nextDrumstickAt += SPAWN.drumstickEveryMetres;
    }
    world.distance += (scrollSpeed * dt) / PX_PER_METRE;
  }

  // Hiding: hold Down inside a haystack and Tom ducks into the hay.
  if (!turkey.hiding && input.slide && turkey.onGround) {
    const haystack = world.obstacles.find(
      (ob) => ob.kind === KIND_HAYSTACK && PLAYER.x + PLAYER.width > ob.x + 10 && PLAYER.x < ob.x + ob.w - 10,
    );
    if (haystack) {
      turkey.hiding = true;
      events |= EVENT_HIDE;
      addParticles(world, haystack.x + haystack.w / 2, FIELD.groundY - 60, '#e8c95a', 10);
    }
  }

  // Move everything, then collide. (Pumpkins roll in place visually; they
  // travel at the scroll speed like everything else, so hazard spacing
  // stays exactly what the spawner set.)
  for (const ob of world.obstacles) updateObstacle(ob, dt, scrollSpeed);
  world.obstacles = world.obstacles.filter(obstacleAlive);

  const box = turkeyBox(turkey);
  if (box) {
    for (const ob of world.obstacles) {
      if (PICKUP.has(ob.kind)) {
        if (!ob.taken && boxesOverlap(box, { x: ob.x - 6, y: ob.y - 6, w: ob.w + 12, h: ob.h + 12 })) {
          ob.taken = true;
          if (ob.kind === KIND_CORN) {
            world.bonusScore += CORN.points;
            farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.cornBonus);
            addFloat(world, ob.x, ob.y - 10, `+${CORN.points}`, '#ffd94c');
            addParticles(world, ob.x, ob.y, '#f2c94c', 6);
          } else {
            world.bonusScore += DRUMSTICK.points;
            farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.drumstickBonus);
            turkey.dashCooldown = 0;
            addFloat(world, ob.x, ob.y - 10, `+${DRUMSTICK.points} DASH!`, '#7be382');
            addParticles(world, ob.x, ob.y, '#c98a4b', 10);
          }
          events |= EVENT_PICKUP;
        }
        continue;
      }
      if (ob.kind === KIND_GRAVY) {
        if (!ob.slipped && turkey.onGround && boxesOverlap(box, obstacleBox(ob))) {
          ob.slipped = true;
          turkey.stumble = 0.9;
          farmer.gap = Math.max(0, farmer.gap - 60);
          events |= EVENT_SLIP;
          addFloat(world, PLAYER.x + 30, FIELD.groundY - 100, 'SLIP!', '#ff9a2a');
        }
        continue;
      }
      const obBox = obstacleBox(ob);
      if (obBox && boxesOverlap(box, obBox)) {
        if (turkey.invulnerable <= 0) {
          world.lives -= 1;
          turkey.invulnerable = PLAYER.invulnerable;
          turkey.stumble = 0.7;
          farmer.gap = Math.max(0, farmer.gap - FARMER.hitPenalty);
          events |= EVENT_HIT;
          addParticles(world, PLAYER.x + 30, turkey.y + 30, '#e5534b', 14);
          addFloat(world, PLAYER.x + 30, FIELD.groundY - 110, 'OUCH!', '#ff5340');
          if (world.lives <= 0) {
            world.over = 'caught';
            events |= EVENT_CAUGHT;
          }
        }
        ob.hit = true;
      }
    }
  }

  // The farmer chases, searches, and — when the gap is gone — catches Tom.
  updateFarmer(farmer, dt, turkey.stumble > 0, turkey.hiding, world.speed);
  if (farmer.gap <= 0 && !world.over) {
    world.over = 'caught';
    events |= EVENT_CAUGHT;
  }

  // Freedom: 1000 metres to the forest.
  if (world.distance >= FREEDOM_METRES && !world.over) {
    world.over = 'escaped';
    events |= EVENT_ESCAPED;
    addParticles(world, PLAYER.x + 30, FIELD.groundY - 60, '#7be382', 24);
  }

  // Stage changes bring a banner.
  const stageIndex = stageFor(world.distance);
  if (stageIndex !== world.stageIndex) {
    world.stageIndex = stageIndex;
    world.banner = STAGES[stageIndex].name;
    world.bannerTimer = 2.4;
    events |= EVENT_STAGE;
  }

  world.state = publicState(world);
  return events;
}
