import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  addV, compose, det, IDENTITY, inverse, mulMM, mulMV, rank, scaleV, approxEqV, type Mat3, type Vec3,
} from '../../src/core/linear-algebra/mat3';

const num = fc.double({ min: -300, max: 300, noNaN: true, noDefaultInfinity: true });
const vec = fc.tuple(num, num, num) as fc.Arbitrary<Vec3>;
const mnum = fc.double({ min: -5, max: 5, noNaN: true, noDefaultInfinity: true });
const mat = fc.tuple(fc.tuple(mnum, mnum, mnum), fc.tuple(mnum, mnum, mnum), fc.tuple(mnum, mnum, mnum)) as fc.Arbitrary<Mat3>;
const TOL = 1e-9;

describe('produto matriz × vetor', () => {
  it('T1 — exemplo do enunciado: diag(1, 0.5, 1)·[200,100,50] = [200,50,50]', () => {
    expect(mulMV([[1, 0, 0], [0, 0.5, 0], [0, 0, 1]], [200, 100, 50])).toEqual([200, 50, 50]);
  });
});

describe('propriedades das transformações lineares (fast-check, antes de clipping)', () => {
  it('aditividade: A(u+v) = Au + Av', () => {
    fc.assert(fc.property(mat, vec, vec, (A, u, v) => approxEqV(mulMV(A, addV(u, v)), addV(mulMV(A, u), mulMV(A, v)), TOL)));
  });
  it('homogeneidade: A(kv) = k·Av', () => {
    fc.assert(fc.property(mat, vec, mnum, (A, v, k) => approxEqV(mulMV(A, scaleV(k, v)), scaleV(k, mulMV(A, v)), TOL)));
  });
  it('composição: (BA)v = B(Av)', () => {
    fc.assert(fc.property(mat, mat, vec, (A, B, v) => approxEqV(mulMV(mulMM(B, A), v), mulMV(B, mulMV(A, v)), TOL)));
  });
  it('T12/T13 — valores fixos de aditividade e homogeneidade', () => {
    const A: Mat3 = [[1, 0, 0], [0, 0.5, 0], [0, 0, 1]];
    const u: Vec3 = [100, 50, 25];
    const v: Vec3 = [200, 100, 50];
    expect(mulMV(A, addV(u, v))).toEqual([300, 75, 75]);
    expect(addV(mulMV(A, u), mulMV(A, v))).toEqual([300, 75, 75]);
    expect(mulMV(A, scaleV(1.5, v))).toEqual([300, 75, 75]);
    expect(scaleV(1.5, mulMV(A, v))).toEqual([300, 75, 75]);
  });
});

describe('composição e ordem', () => {
  const R: Mat3 = [[1, 0, 0], [0, 0, 0], [0, 0, 0]];
  const P: Mat3 = [[0, 1, 0], [1, 0, 0], [0, 0, 1]];
  it('T10 — PR ≠ RP (a ordem importa)', () => {
    expect(mulMM(P, R)).toEqual([[0, 0, 0], [1, 0, 0], [0, 0, 0]]);
    expect(mulMM(R, P)).toEqual([[0, 1, 0], [0, 0, 0], [0, 0, 0]]);
    expect(mulMV(mulMM(P, R), [200, 100, 50])).toEqual([0, 200, 0]);
    expect(mulMV(mulMM(R, P), [200, 100, 50])).toEqual([100, 0, 0]);
  });
  it('compose([A1, A2]) = A2·A1 (A1 aplicada primeiro)', () => {
    expect(compose([R, P])).toEqual(mulMM(P, R));
  });
  it('T15 — projeção é idempotente: R·R = R', () => {
    expect(mulMM(R, R)).toEqual(R);
  });
});

describe('determinante, inversa e posto', () => {
  it('det(I) = 1 e inversa de I é I', () => {
    expect(det(IDENTITY)).toBe(1);
    // a adjunta produz −0 em algumas entradas; −0 === 0 numericamente
    inverse(IDENTITY)!.flat().forEach((x, i) => expect(x === IDENTITY.flat()[i]).toBe(true));
  });
  it('A·A⁻¹ = I para matrizes inversíveis', () => {
    // diagonal dominante (|a_ii| > soma dos outros da linha) ⇒ sempre inversível
    const dominant = mat.map((m) => m.map((r, i) => r.map((x, j) => (i === j ? x + 16 * Math.sign(x || 1) : x))) as unknown as Mat3);
    fc.assert(fc.property(dominant, (A) => {
      const P = mulMM(A, inverse(A)!);
      return P.every((r, i) => approxEqV(r, IDENTITY[i], 1e-6));
    }));
  });
  it('matriz singular não tem inversa; posto correto', () => {
    const G: Mat3 = [[0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722]];
    expect(inverse(G)).toBeNull();
    expect(rank(G)).toBe(1);
    expect(rank(IDENTITY)).toBe(3);
    expect(rank([[1, 0, 0], [0, 1, 0], [1, 1, 0]])).toBe(2);
  });
});
