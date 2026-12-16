// Lectura de la Google Sheet: texto gviz → lista de partidos. Función pura, sin red.
// Columnas esperadas (por etiqueta): torneo, fecha, local, visita, gl, gv.

const COLS = ['torneo', 'fecha', 'local', 'visita', 'gl', 'gv'];

export function parseGviz(text) {
  const m = /setResponse\(([\s\S]*)\);?\s*$/.exec(text);
  if (!m) throw new Error('Respuesta de la Sheet con formato inválido');
  let res;
  try {
    res = JSON.parse(m[1]);
  } catch {
    throw new Error('Respuesta de la Sheet con formato inválido');
  }
  if (res.status !== 'ok') {
    const e = res.errors?.[0];
    throw new Error(`La Sheet respondió con error: ${e?.detailed_message ?? e?.message ?? res.status}`);
  }
  const idx = Object.fromEntries(COLS.map((c) => [c, res.table.cols.findIndex((col) => col.label === c)]));
  const missing = COLS.filter((c) => idx[c] < 0);
  if (missing.length) throw new Error(`Faltan columnas en la Sheet: ${missing.join(', ')}`);

  const matches = [];
  for (const row of res.table.rows) {
    const v = (c) => row.c[idx[c]]?.v ?? null;
    if (!v('local') || !v('visita')) continue; // fila vacía
    matches.push({ torneo: v('torneo'), fecha: v('fecha'), home: v('local'), away: v('visita'), hg: v('gl'), ag: v('gv') });
  }
  return matches;
}

// Carga el fixture. El archivo local siempre se lee (trae las sanciones y es el respaldo);
// si hay sheetUrl, los partidos salen de la Sheet. Si la Sheet falla, quedan los locales.
// → {fixture, source: 'sheet' | 'local', error}
export async function loadFixture({ sheetUrl, localUrl, fetch = globalThis.fetch }) {
  const fixture = await (await fetch(localUrl)).json();
  if (!sheetUrl) return { fixture, source: 'local', error: null };
  try {
    const res = await fetch(sheetUrl);
    if (!res.ok) throw new Error(`La Sheet respondió ${res.status}`);
    return { fixture: { ...fixture, matches: parseGviz(await res.text()) }, source: 'sheet', error: null };
  } catch (error) {
    return { fixture, source: 'local', error };
  }
}
