import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAdjustments, computeStats, rankTable } from '../../web/standings.js';

test('victoria = 3, empate = 1, derrota = 0', () => {
  const s = computeStats([
    { home: 'A', away: 'B', hg: 2, ag: 0 },
    { home: 'A', away: 'C', hg: 1, ag: 1 },
  ]);
  assert.deepEqual(s.A, { pj: 2, g: 1, e: 1, p: 0, gf: 3, gc: 1, dg: 2, pts: 4 });
  assert.deepEqual(s.B, { pj: 1, g: 0, e: 0, p: 1, gf: 0, gc: 2, dg: -2, pts: 0 });
  assert.equal(s.C.pts, 1);
});

test('los partidos sin marcador no cuentan', () => {
  const s = computeStats([
    { home: 'A', away: 'B', hg: 1, ag: 0 },
    { home: 'A', away: 'B', hg: null, ag: null },
    { home: 'A', away: 'B', hg: 2, ag: undefined },
  ]);
  assert.equal(s.A.pj, 1);
  assert.equal(s.A.pts, 3);
});

const row = (pts, gf, gc) => ({ pj: 0, g: 0, e: 0, p: 0, gf, gc, dg: gf - gc, pts });
const order = (stats) => rankTable(stats).map((r) => r.team);

test('empate en puntos se resuelve por DG', () => {
  assert.deepEqual(order({ A: row(10, 5, 5), B: row(10, 6, 2), C: row(12, 1, 9) }), ['C', 'B', 'A']);
});

test('empate en puntos y DG se resuelve por GF', () => {
  assert.deepEqual(order({ A: row(10, 3, 1), B: row(10, 5, 3) }), ['B', 'A']);
});

test('rankTable numera las posiciones desde 1', () => {
  assert.deepEqual(rankTable({ A: row(3, 1, 0), B: row(0, 0, 1) }).map((r) => r.pos), [1, 2]);
});

test('una sanción de -5 baja al equipo en la tabla', () => {
  const stats = { A: row(10, 5, 2), B: row(8, 4, 4) };
  const adj = [{ team: 'A', torneo: 'acumulado', puntos: -5 }];
  assert.deepEqual(order(applyAdjustments(stats, adj, 'acumulado')), ['B', 'A']);
  assert.equal(stats.A.pts, 10, 'no modifica los stats originales');
});

test('una sanción de otro torneo no se aplica', () => {
  const adj = [{ team: 'A', torneo: 'acumulado', puntos: -5 }];
  assert.equal(applyAdjustments({ A: row(10, 5, 2) }, adj, 'apertura').A.pts, 10);
});

test('una sanción para un equipo inexistente da error', () => {
  const adj = [{ team: 'X', torneo: 'acumulado', puntos: -1 }];
  assert.throws(() => applyAdjustments({ A: row(10, 5, 2) }, adj, 'acumulado'), /X/);
});
