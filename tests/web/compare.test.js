import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agreement, outcome, positionDiff } from '../../web/compare.js';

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
