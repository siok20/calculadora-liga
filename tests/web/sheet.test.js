import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseGviz } from '../../web/sheet.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const gviz = (body) => `/*O_o*/\ngoogle.visualization.Query.setResponse(${JSON.stringify(body)});`;
const cols = ['torneo', 'fecha', 'local', 'visita', 'gl', 'gv'].map((label) => ({ label }));

// gviz-2026.txt imita el formato de gviz (números como float, wrapper /*O_o*/) con los datos
// de 2026. Reemplazarlo por una respuesta capturada de la Sheet real cuando exista.
test('la respuesta de 2026 da los mismos 306 partidos que matches-2026.json', () => {
  const expected = JSON.parse(read('../../web/data/matches-2026.json')).matches;
  assert.deepEqual(parseGviz(read('./fixtures/gviz-2026.txt')), expected);
});

test('filas vacías se saltan y marcadores vacíos quedan en null', () => {
  const rows = [
    { c: [{ v: 'clausura' }, { v: 1 }, { v: 'A' }, { v: 'B' }, null, { v: null }] },
    { c: [null, null, null, null, null, null] },
    { c: [] },
  ];
  assert.deepEqual(parseGviz(gviz({ status: 'ok', table: { cols, rows } })), [
    { torneo: 'clausura', fecha: 1, home: 'A', away: 'B', hg: null, ag: null },
  ]);
});

test('formato inválido da un error claro', () => {
  assert.throws(() => parseGviz('<html>Sign in</html>'), /formato inválido/);
  assert.throws(() => parseGviz('google.visualization.Query.setResponse({roto);'), /formato inválido/);
});

test('status error de la Sheet da un error claro', () => {
  const body = { status: 'error', errors: [{ reason: 'access_denied', detailed_message: 'Sin permiso' }] };
  assert.throws(() => parseGviz(gviz(body)), /Sin permiso/);
});

test('falta una columna da un error que la nombra', () => {
  const body = { status: 'ok', table: { cols: cols.filter((c) => c.label !== 'gv'), rows: [] } };
  assert.throws(() => parseGviz(gviz(body)), /gv/);
});
