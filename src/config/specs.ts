export type ColorId = 'emerald' | 'black' | 'white';

export interface ColorVariant {
  id: ColorId;
  name: string;
  labelRu: string;
  regionalNote?: string;
  swatchHex: string;
  swatchHighlight: string;
  frameColor: number;
  islandColor: number;
  rimAccent: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

export const COLOR_VARIANTS: Record<ColorId, ColorVariant> = {
  emerald: {
    id: 'emerald',
    name: 'Flowy Emerald',
    labelRu: 'Изумрудный',
    swatchHex: '#184437',
    swatchHighlight: '#3e8c72',
    frameColor: 0x3b4d46,
    islandColor: 0x16382d,
    rimAccent: 0x5ba88e,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18
  },
  black: {
    id: 'black',
    name: 'Silky Black',
    labelRu: 'Чёрный шёлк',
    swatchHex: '#17191c',
    swatchHighlight: '#3f444c',
    frameColor: 0x2c3036,
    islandColor: 0x16181b,
    rimAccent: 0x626973,
    roughness: 0.44,
    metalness: 0.08,
    clearcoat: 0.42,
    clearcoatRoughness: 0.38
  },
  white: {
    id: 'white',
    name: 'Glacial White',
    labelRu: 'Ледниковый белый',
    regionalNote: 'Отдельные рынки · на странице KG указаны Flowy Emerald и Silky Black',
    swatchHex: '#e2e6ea',
    swatchHighlight: '#ffffff',
    frameColor: 0xc2c8ce,
    islandColor: 0xd5dbe0,
    rimAccent: 0xdbe2e8,
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22
  }
};

export const COLOR_ORDER: ColorId[] = ['emerald', 'black', 'white'];

export const PHONE_DIMENSIONS = {
  // Real dimensions in millimeters: 164.3 × 75.8 × 9.15 mm
  // Scene scale: 1 Three.js unit = 10 mm
  heightMm: 164.3,
  widthMm: 75.8,
  thicknessMm: 9.15,
  weightG: 220,
  width: 7.58,
  height: 16.43,
  depth: 0.915,
  cornerRadius: 0.82,
  islandRadius: 2.38,
  islandCenterX: -1.42,
  islandCenterY: 4.92,
  islandDepth: 0.38,
  // Periscope lens local offset relative to island center (bottom-left of quad array)
  periscopeLocalX: -0.92,
  periscopeLocalY: -0.84,
  periscopeRadius: 0.66
} as const;

export interface LensSpec {
  id: 'main' | 'periscope' | 'ultrawide';
  titleRu: string;
  sensor: string;
  focalMm: number;
  zoomLabel: string;
  aperture: string;
  resolution: string;
  details: string;
  note?: string;
}

export const CAMERA_LENSES: LensSpec[] = [
  {
    id: 'main',
    titleRu: 'Основная камера',
    sensor: 'Sony LYT-808',
    focalMm: 23,
    zoomLabel: '1×',
    aperture: 'f/1.6',
    resolution: '50 МП',
    details: 'OIS, эквивалент 23 мм, 7-элементный объектив с просветлением'
  },
  {
    id: 'periscope',
    titleRu: 'Перископический телеобъектив',
    sensor: 'OmniVision OV64B',
    focalMm: 70,
    zoomLabel: '3×',
    aperture: 'f/2.6',
    resolution: '64 МП',
    details: '3× оптический зум, OIS, сложенный оптический путь (призма)',
    note: '6× — in-sensor zoom; значения выше 6× — цифровое увеличение.'
  },
  {
    id: 'ultrawide',
    titleRu: 'Ультраширокоугольная камера',
    sensor: 'Sony IMX581',
    focalMm: 14,
    zoomLabel: '0.6×',
    aperture: 'f/2.2',
    resolution: '48 МП',
    details: 'Угол обзора 114°, автофокус и макросъёмка с 3,5 см'
  }
];

export type ZoneId = 'all' | 'cameras' | 'performance' | 'cooling' | 'battery' | 'display';

export interface ZoneInfo {
  id: ZoneId;
  label: string;
  headline: string;
  spec: string;
  description: string;
}

export const EXPLORER_ZONES: ZoneInfo[] = [
  {
    id: 'cameras',
    label: 'Камеры',
    headline: 'Тройная система Hasselblad',
    spec: '50 МП LYT-808 · 64 МП OV64B · 48 МП IMX581',
    description:
      'Разные диаметры и конструкции объективов: крупная основная матрица, сложенный перископ с призмой и ультраширокий модуль с автофокусом. Фронтальная камера — 32 МП Sony IMX615 по центру экрана.'
  },
  {
    id: 'performance',
    label: 'Производительность',
    headline: 'Snapdragon 8 Gen 3',
    spec: 'Adreno 750 · 12/16 ГБ LPDDR5X · 256/512 ГБ UFS 4.0',
    description:
      'Компоновка на многослойной материнской плате. Соседние экраны и шлейфы показаны как схематичная реконструкция по открытым разборам устройства.'
  },
  {
    id: 'cooling',
    label: 'Охлаждение',
    headline: 'Dual Cryo-velocity VC',
    spec: '9140 мм² · двухслойная испарительная камера',
    description:
      'Две испарительные камеры разной площади для распределения тепла от процессора. Без механического вентилятора и открытых трубок с жидкостью.'
  },
  {
    id: 'battery',
    label: 'Батарея',
    headline: '5400 мА·ч · два элемента',
    spec: '100W SUPERVOOC · 50W AIRVOOC (версия KZ/KG)',
    description:
      'Двухэлементная аккумуляторная сборка, катушка беспроводной зарядки и NFC-антенна. На отдельных рынках мощность проводной зарядки может отличаться.'
  },
  {
    id: 'display',
    label: 'Дисплей',
    headline: '6,82″ LTPO 120Hz ProXDR',
    spec: '3168 × 1440 · ~510 ppi · 1–120 Гц · 10 бит',
    description:
      'Изогнутая OLED-матрица под стеклом Corning Gorilla Glass Victus 2 с центральным отверстием под фронтальную камеру. Степень защиты корпуса — IP65.'
  }
];

export const KEY_SPEC_LINES = [
  { main: '6,82″ / QHD+ LTPO 120 Гц', sub: '3168 × 1440 · ProXDR · Victus 2' },
  { main: 'Snapdragon 8 Gen 3 / LPDDR5X', sub: '12/16 ГБ · 256/512 ГБ UFS 4.0' },
  { main: '5400 мА·ч / 100W SUPERVOOC*', sub: '50W AIRVOOC · версия региона KG/KZ' }
];
