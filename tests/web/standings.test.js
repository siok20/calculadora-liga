import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStats } from '../../web/standings.js';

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
