import type { CVDMode, Mode } from './types';

export type Mat4 = readonly [
  readonly [number, number, number, number, number],
  readonly [number, number, number, number, number],
  readonly [number, number, number, number, number],
  readonly [number, number, number, number, number],
];

const IDENTITY: Mat4 = [
  [1, 0, 0, 0, 0],
  [0, 1, 0, 0, 0],
  [0, 0, 1, 0, 0],
  [0, 0, 0, 1, 0],
] as const;

const LUMA_709: Mat4 = [
  [0.2126, 0.7152, 0.0722, 0, 0],
  [0.2126, 0.7152, 0.0722, 0, 0],
  [0.2126, 0.7152, 0.0722, 0, 0],
  [0, 0, 0, 1, 0],
] as const;

const PROTAN_SIM: Mat4 = [
  [0.567, 0.433, 0, 0, 0],
  [0.558, 0.442, 0, 0, 0],
  [0, 0.242, 0.758, 0, 0],
  [0, 0, 0, 1, 0],
] as const;

const DEUTER_SIM: Mat4 = [
  [0.625, 0.375, 0, 0, 0],
  [0.7, 0.3, 0, 0, 0],
  [0, 0.3, 0.7, 0, 0],
  [0, 0, 0, 1, 0],
] as const;

const TRITAN_SIM: Mat4 = [
  [0.95, 0.05, 0, 0, 0],
  [0, 0.433, 0.567, 0, 0],
  [0, 0.475, 0.525, 0, 0],
  [0, 0, 0, 1, 0],
] as const;

const SIM_MATRICES: Record<CVDMode, Mat4> = {
  protanopia: PROTAN_SIM,
  deuteranopia: DEUTER_SIM,
  tritanopia: TRITAN_SIM,
};

function invert(m: Mat4): Mat4 {
  const out: number[][] = [
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 1, 0],
  ];
  for (let r = 0; r < 3; r++) {
    out[r][0] = m[0][r];
    out[r][1] = m[1][r];
    out[r][2] = m[2][r];
    out[r][3] = 0;
  }
  return out as unknown as Mat4;
}

const CORRECTION_MATRICES: Record<CVDMode, Mat4> = {
  protanopia: invert(PROTAN_SIM),
  deuteranopia: invert(DEUTER_SIM),
  tritanopia: invert(TRITAN_SIM),
};

export function simulationMatrix(mode: CVDMode): Mat4 {
  return SIM_MATRICES[mode];
}

export function correctionMatrixFor(mode: CVDMode): Mat4 {
  return CORRECTION_MATRICES[mode];
}

export function blendMatrices(a: Mat4, b: Mat4, t: number): Mat4 {
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  const tt = clamp(t);
  const out: number[][] = [
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 1, 0],
  ];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      out[r][c] = a[r][c] * (1 - tt) + b[r][c] * tt;
    }
  }
  return out as unknown as Mat4;
}

export function effectiveMatrix(mode: Mode, strength: number): Mat4 | null {
  if (mode === 'off') return null;
  if (mode === 'monochromacy') return LUMA_709;
  const corr = correctionMatrixFor(mode);
  return blendMatrices(IDENTITY, corr, strength / 100);
}

export function toFeColorMatrix(m: Mat4): string {
  return m.map((row) => row.map((v) => v.toFixed(4)).join(' ')).join(' ');
}
