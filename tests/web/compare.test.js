import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agreement, averageTable, consensus, outcome, positionDiff } from '../../web/compare.js';
import { buildTables, withPredictions } from '../../web/standings.js';

const idOf = (m) => m.id;
const pending = ['p1', 'p2', 'p3'].map((id) => ({ id, hg: null, ag: null }));

test('outcome: L, E, V o null', () => {
  assert.equal(outcome({ hg: 2, ag: 1 }), 'L');
  assert.equal(outcome({ hg: 0, ag: 0 }), 'E');
  assert.equal(outcome({ hg: 0, ag: 3 }), 'V');
  assert.equal(outcome({ hg: 1, ag: null }), null);
  assert.equal(outcome(undefined), null);
});

test('dos sets iguales coinciden 100%', () => {
  const a = { p1: { hg: 1, ag: 0 }, p2: { hg: 2, ag: 2 }, p3: { hg: 0, ag: 1 } };
  assert.deepEqual(agreement(pending, a, a, idOf), { coincidencias: 3, comparables: 3, pct: 100 });
});

test('dos sets opuestos coinciden 0%', () => {
  const a = { p1: { hg: 1, ag: 0 }, p2: { hg: 3, ag: 0 } };
  const b = { p1: { hg: 0, ag: 1 }, p2: { hg: 1, ag: 2 } };
  assert.deepEqual(agreement(pending, a, b, idOf), { coincidencias: 0, comparables: 2, pct: 0 });
});

test('mismo resultado con distinto marcador es coincidencia', () => {
  const a = { p1: { hg: 2, ag: 1 } };
  const b = { p1: { hg: 1, ag: 0 } };
  assert.equal(agreement(pending, a, b, idOf).pct, 100);
});

test('un pronóstico vacío no cuenta como coincidencia', () => {
  const a = { p1: { hg: 1, ag: 0 }, p2: { hg: 1, ag: 0 }, p3: { hg: 1, ag: null } };
  const b = { p1: { hg: 1, ag: 0 }, p3: { hg: 1, ag: 0 } };
  assert.deepEqual(agreement(pending, a, b, idOf), { coincidencias: 1, comparables: 1, pct: 100 });
  assert.equal(agreement(pending, {}, {}, idOf).pct, null);
});

test('los partidos ya jugados no se comparan', () => {
  const ms = [{ id: 'j', hg: 1, ag: 0 }];
  const a = { j: { hg: 1, ag: 0 } };
  assert.equal(agreement(ms, a, a, idOf).comparables, 0);
});

test('diferencia de posiciones entre dos tablas', () => {
  const ta = [{ pos: 1, team: 'A' }, { pos: 2, team: 'B' }, { pos: 3, team: 'C' }];
  const tb = [{ pos: 1, team: 'C' }, { pos: 2, team: 'A' }, { pos: 3, team: 'B' }];
  assert.deepEqual(positionDiff(ta, tb), [
    { team: 'A', a: 1, b: 2, diff: -1 },
    { team: 'B', a: 2, b: 3, diff: -1 },
    { team: 'C', a: 3, b: 1, diff: 2 },
  ]);
});

// 3 sets armados a mano sobre 2 partidos pendientes entre A, B y C.
const ms2 = [
  { id: 'AB', torneo: 'apertura', home: 'A', away: 'B', hg: null, ag: null },
  { id: 'BC', torneo: 'apertura', home: 'B', away: 'C', hg: null, ag: null },
];
const sets = [
  { AB: { hg: 2, ag: 0 }, BC: { hg: 1, ag: 1 } },
  { AB: { hg: 1, ag: 0 }, BC: { hg: 0, ag: 2 } },
  { AB: { hg: 0, ag: 1 } }, // BC sin pronóstico
];

test('consenso: % L/E/V por partido coincide con la cuenta manual', () => {
  assert.deepEqual(consensus(ms2, sets, idOf), [
    { id: 'AB', n: 3, L: 200 / 3, E: 0, V: 100 / 3 },
    { id: 'BC', n: 2, L: 0, E: 50, V: 50 },
  ]);
  assert.deepEqual(consensus(ms2, [], idOf)[0], { id: 'AB', n: 0, L: null, E: null, V: null });
});

test('tabla promedio coincide con la cuenta manual', () => {
  const tables = sets.map((s) => buildTables({ matches: withPredictions(ms2, s, idOf) }).apertura);
  const t = averageTable(tables);
  // Puntos por set: A = 3, 3, 0 → 2 · B = 1, 0, 3 → 4/3 · C = 1, 3, 0 → 4/3
  // DG por set: B = -2, -3, +1 → -4/3 · C = 0, +2, 0 → 2/3. Empatan en puntos y C va primero por DG.
  assert.deepEqual(t.map((r) => r.team), ['A', 'C', 'B']);
  assert.equal(t[0].pts, 2);
  assert.ok(Math.abs(t[1].pts - 4 / 3) < 1e-9 && Math.abs(t[2].pts - 4 / 3) < 1e-9);
  assert.ok(Math.abs(t[1].dg - 2 / 3) < 1e-9 && Math.abs(t[2].dg + 4 / 3) < 1e-9);
});
