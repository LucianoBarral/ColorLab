/**
 * Álgebra linear em ℝ³ — o núcleo matemático do ColorLab.
 *
 * Convenções:
 *  - Vec3 é um vetor COLUNA [x, y, z]ᵀ.
 *  - Mat3 é armazenada por LINHAS: m[i][j] = linha i, coluna j.
 *  - Nenhuma função faz clipping ou arredondamento: isso é responsabilidade
 *    explícita do pipeline (ver transformations/pipeline.ts), porque essas
 *    operações NÃO são lineares.
 */
export type Vec3 = readonly [number, number, number];
export type Mat3 = readonly [Vec3, Vec3, Vec3];

export const IDENTITY: Mat3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export const ZERO_VEC: Vec3 = [0, 0, 0];

/** A·v (produto matriz × vetor). */
export function mulMV(a: Mat3, v: Vec3): Vec3 {
  return [
    a[0][0] * v[0] + a[0][1] * v[1] + a[0][2] * v[2],
    a[1][0] * v[0] + a[1][1] * v[1] + a[1][2] * v[2],
    a[2][0] * v[0] + a[2][1] * v[1] + a[2][2] * v[2],
  ];
}

/** A·B. Aplicar A·B a v equivale a aplicar B primeiro e depois A. */
export function mulMM(a: Mat3, b: Mat3): Mat3 {
  const row = (i: number): Vec3 => [
    a[i][0] * b[0][0] + a[i][1] * b[1][0] + a[i][2] * b[2][0],
    a[i][0] * b[0][1] + a[i][1] * b[1][1] + a[i][2] * b[2][1],
    a[i][0] * b[0][2] + a[i][1] * b[1][2] + a[i][2] * b[2][2],
  ];
  return [row(0), row(1), row(2)];
}

/**
 * Composição de transformações na ORDEM DE APLICAÇÃO.
 * compose([A1, A2, A3]) = A3·A2·A1  (A1 é aplicada primeiro).
 */
export function compose(inOrder: readonly Mat3[]): Mat3 {
  return inOrder.reduce<Mat3>((acc, m) => mulMM(m, acc), IDENTITY);
}

export const addV = (u: Vec3, v: Vec3): Vec3 => [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
export const subV = (u: Vec3, v: Vec3): Vec3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
export const scaleV = (k: number, v: Vec3): Vec3 => [k * v[0], k * v[1], k * v[2]];
export const dot = (u: Vec3, v: Vec3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
export const cross = (u: Vec3, v: Vec3): Vec3 => [
  u[1] * v[2] - u[2] * v[1],
  u[2] * v[0] - u[0] * v[2],
  u[0] * v[1] - u[1] * v[0],
];

const mapM = (a: Mat3, f: (x: number, i: number, j: number) => number): Mat3 =>
  a.map((r, i) => r.map((x, j) => f(x, i, j))) as unknown as Mat3;

export const addM = (a: Mat3, b: Mat3): Mat3 => mapM(a, (x, i, j) => x + b[i][j]);
export const scaleM = (k: number, a: Mat3): Mat3 => mapM(a, (x) => k * x);
export const transpose = (a: Mat3): Mat3 => mapM(a, (_x, i, j) => a[j][i]);

/** (1−t)·A + t·B. Combinação de matrizes: o resultado continua linear. */
export const lerpM = (a: Mat3, b: Mat3, t: number): Mat3 =>
  mapM(a, (x, i, j) => (1 - t) * x + t * b[i][j]);

export function det(a: Mat3): number {
  return (
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
  );
}

/** Inversa pela adjunta. Retorna null se a matriz for (numericamente) singular. */
export function inverse(a: Mat3, eps = 1e-12): Mat3 | null {
  const d = det(a);
  if (Math.abs(d) < eps) return null;
  const c = (i: number, j: number) => {
    const r = [0, 1, 2].filter((k) => k !== i);
    const s = [0, 1, 2].filter((k) => k !== j);
    const minor = a[r[0]][s[0]] * a[r[1]][s[1]] - a[r[0]][s[1]] * a[r[1]][s[0]];
    return ((i + j) % 2 === 0 ? 1 : -1) * minor;
  };
  // inversa = adj(A)/det = transposta dos cofatores / det
  return mapM(IDENTITY, (_x, i, j) => c(j, i) / d);
}

/** Posto (rank) por eliminação gaussiana com tolerância relativa. */
export function rank(a: Mat3, eps = 1e-9): number {
  const m = a.map((r) => [...r]);
  const scale = Math.max(1, ...m.flat().map(Math.abs));
  let r = 0;
  for (let col = 0; col < 3 && r < 3; col++) {
    let piv = r;
    for (let i = r + 1; i < 3; i++) if (Math.abs(m[i][col]) > Math.abs(m[piv][col])) piv = i;
    if (Math.abs(m[piv][col]) <= eps * scale) continue;
    [m[r], m[piv]] = [m[piv], m[r]];
    for (let i = r + 1; i < 3; i++) {
      const f = m[i][col] / m[r][col];
      for (let j = col; j < 3; j++) m[i][j] -= f * m[r][j];
    }
    r++;
  }
  return r;
}

/** Igualdade com tolerância relativa: |a−b| ≤ tol·max(1,|a|). */
export const approxEq = (a: number, b: number, tol = 1e-9) =>
  Math.abs(a - b) <= tol * Math.max(1, Math.abs(a));
export const approxEqV = (u: Vec3, v: Vec3, tol = 1e-9) =>
  u.every((x, i) => approxEq(x, v[i], tol));
export const maxAbsDiff = (u: Vec3, v: Vec3) => Math.max(...u.map((x, i) => Math.abs(x - v[i])));
