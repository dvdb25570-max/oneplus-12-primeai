import { PHONE_DIMENSIONS } from './specs';

export type Vec3Tuple = [number, number, number];

export interface CameraKeyframe {
  p: number;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  phoneRot: Vec3Tuple;
  phonePos: Vec3Tuple;
}

// World position of the periscope lens center when phone is at origin (no rotation, back facing +Z)
const PERISCOPE_WORLD_X = PHONE_DIMENSIONS.islandCenterX + PHONE_DIMENSIONS.periscopeLocalX;
const PERISCOPE_WORLD_Y = PHONE_DIMENSIONS.islandCenterY + PHONE_DIMENSIONS.periscopeLocalY;
const BACK_SURFACE_Z = PHONE_DIMENSIONS.depth * 0.5 + PHONE_DIMENSIONS.islandDepth;

/**
 * Single source of truth for scroll camera keyframes (desktop landscape).
 * Phone back faces +Z at rot (0, 0, 0). Front display faces -Z (so rot Y = Math.PI shows front).
 */
export const DESKTOP_KEYFRAMES: CameraKeyframe[] = [
  // 0% — Hero: right side of composition, dramatic 3/4 view, showing back glass, frame thickness & camera island
  {
    p: 0.0,
    position: [4.6, -1.6, 27.6],
    target: [-3.1, -0.1, 0.0],
    fov: 35,
    phoneRot: [-0.22, -0.44, 0.12],
    phonePos: [0.0, 0.05, 0.0]
  },
  // 12% — Glide slowly along back panel, slightly lowering; ONEPLUS passes behind & fades
  {
    p: 0.12,
    position: [7.8, 1.2, 16.5],
    target: [-1.4, 1.4, 0.0],
    fov: 34,
    phoneRot: [-0.14, -0.68, 0.08],
    phonePos: [0.0, 0.15, 0.0]
  },
  // 20% — Side rail close-up: Alert Slider, chamfers, antenna lines
  {
    p: 0.2,
    position: [-10.8, 3.8, 5.2],
    target: [-3.2, 3.5, 0.0],
    fov: 32,
    phoneRot: [0.05, 0.18, 0.02],
    phonePos: [0.0, 0.0, 0.0]
  },
  // 27% — Back material transition: Flowy Emerald vs Silky Black shimmer
  {
    p: 0.27,
    position: [2.8, 4.4, 14.2],
    target: [-0.4, 2.2, 0.2],
    fov: 33,
    phoneRot: [-0.08, -0.18, 0.0],
    phonePos: [0.0, 0.0, 0.0]
  },
  // 35% — Perpendicular approach over full circular camera module
  {
    p: 0.35,
    position: [PHONE_DIMENSIONS.islandCenterX + 0.15, PHONE_DIMENSIONS.islandCenterY + 0.1, 10.2],
    target: [PHONE_DIMENSIONS.islandCenterX, PHONE_DIMENSIONS.islandCenterY, BACK_SURFACE_Z],
    fov: 34,
    phoneRot: [0, 0, 0],
    phonePos: [0, 0, 0]
  },
  // 43% — Centered directly on the periscope tele lens circle
  {
    p: 0.43,
    position: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, 4.1],
    target: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, BACK_SURFACE_Z],
    fov: 32,
    phoneRot: [0, 0, 0],
    phonePos: [0, 0, 0]
  },
  // 50% — Inside the optical portal transition (macro blend at peak)
  {
    p: 0.5,
    position: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, 1.85],
    target: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, -0.4],
    fov: 30,
    phoneRot: [0, 0, 0],
    phonePos: [0, 0, 0]
  },
  // 57% — Emerged into internal architecture (Snapdragon 8 Gen 3 & upper board)
  {
    p: 0.57,
    position: [0.6, 3.2, 13.8],
    target: [0.0, 2.0, 0.0],
    fov: 36,
    phoneRot: [0.06, -0.06, 0.0],
    phonePos: [0, 0, 0]
  },
  // 65% — Glide across Dual Cryo-velocity VC and dual-cell battery
  {
    p: 0.65,
    position: [-2.4, -2.6, 15.6],
    target: [0.0, -0.6, 0.0],
    fov: 36,
    phoneRot: [-0.08, 0.14, 0.0],
    phonePos: [0, 0, 0]
  },
  // 72% — Transition out to side macro exploded view
  {
    p: 0.72,
    position: [19.8, 2.6, 14.2],
    target: [0.0, 0.2, 0.0],
    fov: 34,
    phoneRot: [-0.08, 0.0, 0.0],
    phonePos: [0, 0, 0]
  },
  // 79% — Full exploded 6-layer profile
  {
    p: 0.79,
    position: [22.4, 3.2, 15.4],
    target: [0.0, 0.0, 0.0],
    fov: 34,
    phoneRot: [-0.1, 0.08, 0.0],
    phonePos: [0, 0, 0]
  },
  // 87% — Reassembled, light sweeps across circular camera ring
  {
    p: 0.87,
    position: [5.4, 1.8, 20.6],
    target: [0.0, 0.0, 0.0],
    fov: 34,
    phoneRot: [-0.12, -0.24, 0.06],
    phonePos: [0, 0, 0]
  },
  // 100% — Turned to front screen, framed for seamless transition into bright editorial explorer
  {
    p: 1.0,
    position: [0.0, 0.0, 25.0],
    target: [0.0, 0.0, 0.0],
    fov: 34,
    phoneRot: [-0.04, Math.PI - 0.28, 0.0],
    phonePos: [0.0, 0.0, 0.0]
  }
];

/**
 * Mobile (390px) keyframes — phone centered slightly above middle, never clipping camera ring or edges.
 */
export const MOBILE_KEYFRAMES: CameraKeyframe[] = [
  {
    p: 0.0,
    position: [2.6, -1.0, 32.0],
    target: [0.0, -2.0, 0.0],
    fov: 38,
    phoneRot: [-0.22, -0.34, 0.08],
    phonePos: [0.0, 1.0, 0.0]
  },
  {
    p: 0.12,
    position: [6.4, 0.8, 25.5],
    target: [0.0, 0.4, 0.0],
    fov: 37,
    phoneRot: [-0.12, -0.58, 0.04],
    phonePos: [0.0, 0.4, 0.0]
  },
  {
    p: 0.2,
    position: [-12.5, 3.6, 8.2],
    target: [-2.8, 3.4, 0.0],
    fov: 35,
    phoneRot: [0.04, 0.16, 0.0],
    phonePos: [0.0, 0.0, 0.0]
  },
  {
    p: 0.27,
    position: [2.2, 3.8, 22.0],
    target: [0.0, 1.6, 0.0],
    fov: 36,
    phoneRot: [-0.08, -0.16, 0.0],
    phonePos: [0.0, 0.0, 0.0]
  },
  {
    p: 0.35,
    position: [PHONE_DIMENSIONS.islandCenterX, PHONE_DIMENSIONS.islandCenterY, 13.6],
    target: [PHONE_DIMENSIONS.islandCenterX, PHONE_DIMENSIONS.islandCenterY, BACK_SURFACE_Z],
    fov: 36,
    phoneRot: [0, 0, 0],
    phonePos: [0, 0, 0]
  },
  {
    p: 0.43,
    position: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, 5.2],
    target: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, BACK_SURFACE_Z],
    fov: 34,
    phoneRot: [0, 0, 0],
    phonePos: [0, 0, 0]
  },
  {
    p: 0.5,
    position: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, 2.2],
    target: [PERISCOPE_WORLD_X, PERISCOPE_WORLD_Y, -0.4],
    fov: 32,
    phoneRot: [0, 0, 0],
    phonePos: [0, 0, 0]
  },
  {
    p: 0.57,
    position: [0.4, 3.0, 21.8],
    target: [0.0, 1.8, 0.0],
    fov: 39,
    phoneRot: [0.04, -0.05, 0.0],
    phonePos: [0, 0, 0]
  },
  {
    p: 0.65,
    position: [-1.8, -2.4, 24.4],
    target: [0.0, -0.6, 0.0],
    fov: 39,
    phoneRot: [-0.06, 0.1, 0.0],
    phonePos: [0, 0, 0]
  },
  {
    p: 0.72,
    position: [26.0, 2.8, 22.0],
    target: [0.0, 0.2, 0.0],
    fov: 38,
    phoneRot: [-0.06, 0.0, 0.0],
    phonePos: [0, 0, 0]
  },
  {
    p: 0.79,
    position: [29.0, 3.4, 23.0],
    target: [0.0, 0.0, 0.0],
    fov: 38,
    phoneRot: [-0.08, 0.06, 0.0],
    phonePos: [0, 0, 0]
  },
  {
    p: 0.87,
    position: [4.2, 1.4, 30.0],
    target: [0.0, 0.0, 0.0],
    fov: 37,
    phoneRot: [-0.1, -0.2, 0.04],
    phonePos: [0, 0, 0]
  },
  {
    p: 1.0,
    position: [0.0, 0.0, 33.5],
    target: [0.0, 0.0, 0.0],
    fov: 37,
    phoneRot: [-0.04, Math.PI - 0.24, 0.0],
    phonePos: [0.0, 0.0, 0.0]
  }
];

/**
 * Z-offsets (in scene units, where back faces +Z and front display faces -Z)
 * for each of the 6 assembly groups during exploded view (72–87%) and cutaway mode.
 */
export const LAYER_EXPLODE_Z = {
  backGlass: 6.4,
  frame: 2.2,
  cameraAndMobo: 0.2,
  cooling: -1.9,
  batteryAndSub: -4.2,
  display: -6.8
} as const;

export const EXPLODED_LAYERS_META = [
  { id: 'backGlass', index: '01', name: 'Заднее стекло и кольцо камер' },
  { id: 'frame', index: '02', name: 'Алюминиевая рамка и Alert Slider' },
  { id: 'cameraAndMobo', index: '03', name: 'Модуль камер и материнская плата' },
  { id: 'cooling', index: '04', name: 'Dual Cryo-velocity VC (9140 мм²)' },
  { id: 'batteryAndSub', index: '05', name: 'Двухэлементная батарея 5400 мА·ч' },
  { id: 'display', index: '06', name: '6,82″ LTPO ProXDR и Victus 2' }
] as const;

/**
 * Smooth interpolation utilities
 */
export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function sampleCameraKeyframes(p: number, isMobile: boolean): CameraKeyframe {
  const frames = isMobile ? MOBILE_KEYFRAMES : DESKTOP_KEYFRAMES;
  const clamped = clamp01(p);

  let i = 0;
  while (i < frames.length - 2 && clamped > frames[i + 1].p) {
    i++;
  }
  const k0 = frames[i];
  const k1 = frames[i + 1];
  const span = Math.max(0.0001, k1.p - k0.p);
  const rawT = clamp01((clamped - k0.p) / span);
  const t = rawT * rawT * (3 - 2 * rawT);

  return {
    p: clamped,
    position: [
      lerp(k0.position[0], k1.position[0], t),
      lerp(k0.position[1], k1.position[1], t),
      lerp(k0.position[2], k1.position[2], t)
    ],
    target: [
      lerp(k0.target[0], k1.target[0], t),
      lerp(k0.target[1], k1.target[1], t),
      lerp(k0.target[2], k1.target[2], t)
    ],
    fov: lerp(k0.fov, k1.fov, t),
    phoneRot: [
      lerp(k0.phoneRot[0], k1.phoneRot[0], t),
      lerp(k0.phoneRot[1], k1.phoneRot[1], t),
      lerp(k0.phoneRot[2], k1.phoneRot[2], t)
    ],
    phonePos: [
      lerp(k0.phonePos[0], k1.phonePos[0], t),
      lerp(k0.phonePos[1], k1.phonePos[1], t),
      lerp(k0.phonePos[2], k1.phonePos[2], t)
    ]
  };
}
