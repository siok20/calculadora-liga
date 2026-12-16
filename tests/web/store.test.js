import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPredictions, savePredictions } from '../../web/store.js';

const fakeStorage = (initial = {}) => {
  const data = { ...initial };
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, data };
};

test('guardar y restaurar los pronósticos', () => {
  const storage = fakeStorage();
  const preds = { 'clausura-15-A-B': { hg: 2, ag: 1 } };
  savePredictions(storage, 'k', preds);
  assert.deepEqual(loadPredictions(storage, 'k'), preds);
});

test('sin datos guardados arranca vacío', () => {
  assert.deepEqual(loadPredictions(fakeStorage(), 'k'), {});
});

test('datos rotos no rompen la página', () => {
  for (const bad of ['{roto', '[1,2]', '42', 'null']) {
    assert.deepEqual(loadPredictions(fakeStorage({ k: bad }), 'k'), {}, bad);
  }
});

test('un storage que falla no rompe la página', () => {
  const broken = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('lleno'); } };
  assert.deepEqual(loadPredictions(broken, 'k'), {});
  assert.doesNotThrow(() => savePredictions(broken, 'k', {}));
});
