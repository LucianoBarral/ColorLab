/**
 * CIELAB e ΔE*ab (CIE 1976).
 * Matriz sRGB linear → XYZ (D65) na forma racional da W3C CSS Color 4 §19.
 * Lab relativo ao branco D65 (decisão documentada em docs/02 §9.1).
 */
import { mulMV, type Mat3, type Vec3 } from '../linear-algebra/mat3';

export const LINEAR_SRGB_TO_XYZ: Mat3 = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
export const D65: Vec3 = [0.3127 / 0.329, 1.0, (1.0 - 0.3127 - 0.329) / 0.329];
const EPS = 216 / 24389;
const KAPPA = 24389 / 27;

export function xyzToLab(xyz: Vec3, white: Vec3 = D65): Vec3 {
  const f = xyz.map((v, i) => {
    const x = v / white[i];
    return x > EPS ? Math.cbrt(x) : (KAPPA * x + 16) / 116;
  });
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
}

export const linearRgbToLab = (lin: Vec3): Vec3 => xyzToLab(mulMV(LINEAR_SRGB_TO_XYZ, lin));

/** ΔE*ab = ‖Lab₁ − Lab₂‖ (norma euclidiana). */
export const deltaE76 = (a: Vec3, b: Vec3): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
