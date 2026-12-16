import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyAdjustments, buildTables, computeStats, rankTable, withPredictions, withZones } from '../../web/standings.js';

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

test('un equipo sin partidos jugados aparece con 0', () => {
  const s = computeStats([{ home: 'A', away: 'B', hg: null, ag: null }]);
  assert.deepEqual(s.B, { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0 });
});

test('acumulado = Apertura + Clausura, equipo por equipo', () => {
  const t = buildTables({
    matches: [
      { torneo: 'apertura', home: 'A', away: 'B', hg: 2, ag: 1 },
      { torneo: 'clausura', home: 'B', away: 'A', hg: 0, ag: 0 },
      { torneo: 'clausura', home: 'A', away: 'B', hg: 0, ag: 3 },
    ],
  });
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.team, r]));
  const [ap, cl, ac] = [by(t.apertura), by(t.clausura), by(t.acumulado)];
  for (const team of ['A', 'B']) {
    for (const k of ['pj', 'g', 'e', 'p', 'gf', 'gc', 'dg', 'pts']) {
      assert.equal(ac[team][k], ap[team][k] + cl[team][k], `${team}.${k}`);
    }
  }
});

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

test('referencia: los resultados 2026 reproducen las tablas finales oficiales', () => {
  const tables = buildTables(readJson('../../web/data/matches-2026.json'));
  const expected = readJson('./expected-2026.json');
  for (const torneo of ['apertura', 'clausura', 'acumulado']) {
    const got = tables[torneo].map(({ dg, ...r }) => r);
    assert.deepEqual(got, expected[torneo], torneo);
  }
});

test('zonas por rango de posición', () => {
  const rows = [1, 2, 3, 4, 5].map((pos) => ({ pos, team: `T${pos}` }));
  const zones = [
    { zone: 'libertadores', from: 1, to: 1 },
    { zone: 'sudamericana', from: 2, to: 3 },
    { zone: 'descenso', from: 5, to: 5 },
  ];
  assert.deepEqual(withZones(rows, zones).map((r) => r.zone), ['libertadores', 'sudamericana', 'sudamericana', null, 'descenso']);
});

test('los pronósticos solo se aplican a partidos sin jugar', () => {
  const ms = [
    { id: 'jugado', hg: 1, ag: 0 },
    { id: 'pendiente', hg: null, ag: null },
    { id: 'sin-pronostico', hg: null, ag: null },
  ];
  const preds = { jugado: { hg: 0, ag: 5 }, pendiente: { hg: 2, ag: 2 } };
  assert.deepEqual(withPredictions(ms, preds, (m) => m.id), [
    { id: 'jugado', hg: 1, ag: 0 },
    { id: 'pendiente', hg: 2, ag: 2 },
    { id: 'sin-pronostico', hg: null, ag: null },
  ]);
});
