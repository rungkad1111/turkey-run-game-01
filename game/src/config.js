// Tom's Great Escape — every tuning number, colour and stage in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How far Tom must run to reach the forest and freedom, in metres. */
export const FREEDOM_METRES = 1000;
/** Pixels of world scroll per metre of distance. */
export const PX_PER_METRE = 10;

export const PLAYER = {
  /** Tom's fixed spot on screen; the world scrolls past him. */
  x: 300,
  width: 64,
  height: 78,
  slideHeight: 40,
  jumpVelocity: -950,
  gravity: 2300,
  /** Seconds of mercy after a hit, during which nothing can hurt Tom. */
  invulnerable: 1.6,
};

export const FARMER = {
  /** Gap in pixels behind Tom at the start of a run. */
  startGap: 280,
  /** The widest the gap ever gets: the farmer never falls that far behind. */
  maxGap: 430,
  /** How fast the farmer closes in while Tom stumbles (px per second). */
  chaseRate: 55,
  /** How fast the farmer falls behind while Tom runs clean (px per second). */
  fallBehindRate: 14,
  /** Gap lost on a hit, and gap won by a dash or a drumstick. */
  hitPenalty: 95,
  dashBonus: 70,
  drumstickBonus: 45,
  cornBonus: 6,
  /** Seconds the farmer spends searching a haystack Tom hides in. */
  searchSeconds: 2.6,
  /** Gap the farmer is left at after giving up a search. */
  searchResetGap: 220,
};

export const LIVES = 3;

export const RUN = {
  startSpeed: 250,
  maxSpeed: 470,
  /** Extra px/s of scroll speed every 100 metres. */
  speedPer100m: 9,
  dashMultiplier: 1.65,
  dashSeconds: 0.55,
  dashCooldown: 2.4,
  /** Points per metre run. */
  pointsPerMetre: 1,
};

export const CORN = { points: 10, size: 26 };
export const DRUMSTICK = { points: 25, size: 30 };

/** Seconds of play between obstacle spawns, shrinking as the run goes on. */
export const SPAWN = {
  /** Minimum scroll distance between two hazards, so a jump can clear both. */
  gapPx: 380,
  minInterval: 0.62,
  maxInterval: 1.15,
  /** How much the interval shrinks by the forest (0.12 = 12% tighter). */
  difficulty: 0.12,
  cornInterval: 1.5,
  drumstickEveryMetres: 260,
};

/** The three stages of the escape, each with its own hazards and palette. */
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    skyTop: '#f7b733',
    skyBottom: '#fbe3a7',
    hills: '#8fae5d',
    ground: '#a9803e',
    groundDark: '#8a6a30',
    accent: '#c96a1e',
    hazards: ['fence', 'haybale', 'pumpkin'],
  },
  {
    name: 'THE BARN',
    from: 350,
    skyTop: '#e8873a',
    skyBottom: '#f6cf8e',
    hills: '#7d8f4e',
    ground: '#7a5a34',
    groundDark: '#63482a',
    accent: '#a34d12',
    hazards: ['fence', 'branch', 'haybale', 'knife', 'haystack'],
  },
  {
    name: 'THE KITCHEN',
    from: 700,
    skyTop: '#d95f43',
    skyBottom: '#f2b28c',
    hills: '#6e6a55',
    ground: '#8d6b4f',
    groundDark: '#75573e',
    accent: '#b03024',
    hazards: ['oven', 'knife', 'gravy', 'branch', 'pumpkin'],
  },
];

export const PALETTE = {
  panel: 'rgba(46, 26, 8, 0.82)',
  panelEdge: '#ffd98a',
  text: '#fff6e0',
  muted: '#e8c98f',
  danger: '#ff5340',
  good: '#7be382',
  turkeyBody: '#8a5230',
  turkeyDark: '#5f3820',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a1e', '#8a5a2b'],
  turkeyHead: '#e8e2d4',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#4a7ec2',
  farmerOveralls: '#33507e',
  farmerSkin: '#e8b98a',
  farmerHat: '#6b4a26',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#4a2f1a',
  ovenBody: '#3c3c46',
  ovenFire: ['#ffdd55', '#ff9a2a', '#ff5340'],
  corn: '#f2c94c',
  cornHusk: '#5da24a',
  drumstick: '#c98a4b',
  gravy: '#7a4a1e',
  hay: '#e8c95a',
  hayDark: '#c9a83c',
  pumpkin: '#e87a1e',
  pumpkinDark: '#b85c10',
  fence: '#7a5230',
  branch: '#4a6b2f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'toms-great-escape.best';
