// UI: fixture por fecha y tablas. Los partidos jugados se muestran; los no jugados tienen inputs.
import { buildTables, withPredictions } from './standings.js';
import { loadPredictions, savePredictions } from './store.js';
import { loadFixture } from './sheet.js';
import { agreement, averageTable, consensus, positionDiff } from './compare.js';

// ponytail: la temporada 2026 está completa; se borran los marcadores desde esta fecha del
// Clausura para tener algo que pronosticar hasta que exista la Sheet de 2027.
const DEMO_DESDE = { torneo: 'clausura', fecha: 15 };
// La temporada va en la clave para que los pronósticos de un año no se mezclen con los del siguiente.
const STORAGE_KEY = 'pronosticos-2026';
// URL gviz de la Sheet (…/gviz/tq?tqx=out:json). Vacía: se usan los datos de data/matches-2026.json.
const SHEET_URL = '';

const $ = (id) => document.getElementById(id);
const matchId = (m) => `${m.torneo}-${m.fecha}-${m.home}-${m.away}`;
const played = (m) => Number.isInteger(m.hg) && Number.isInteger(m.ag);

function el(tag, props = {}, children = []) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}

function goalInput(m, side) {
  const input = el('input', {
    type: 'number', min: 0, max: 20, inputMode: 'numeric',
    ariaLabel: `Goles de ${side === 'hg' ? m.home : m.away}`,
  });
  Object.assign(input.dataset, { id: matchId(m), side });
  input.value = predictions[matchId(m)]?.[side] ?? '';
  return input;
}

function renderFecha(matches) {
  const torneo = $('torneo').value;
  const fecha = Number($('fecha').value);
  $('fixture').replaceChildren(
    ...matches
      .filter((m) => m.torneo === torneo && m.fecha === fecha)
      .map((m) => el('div', { className: 'partido' }, [
        el('div', { className: 'match' }, [
          el('span', { className: 'team home', textContent: m.home }),
          ...(played(m)
            ? [el('span', { className: 'score', textContent: `${m.hg} - ${m.ag}` })]
            : [goalInput(m, 'hg'), goalInput(m, 'ag')]),
          el('span', { className: 'team', textContent: m.away }),
        ]),
        ...consensusLine(consensusById[matchId(m)]),
      ])),
  );
}

// Solo enteros de 0 a 20; cualquier otra cosa cuenta como vacío.
const goals = (value) => (/^\d+$/.test(value) && Number(value) <= 20 ? Number(value) : null);

const COLUMNS = ['pos', 'team', 'pj', 'g', 'e', 'p', 'gf', 'gc', 'dg', 'pts'];
const HEADERS = ['#', 'Equipo', 'PJ', 'G', 'E', 'P', 'GF', 'GC', 'DG', 'Pts'];

function consensusLine(c) {
  if (!c?.n) return [];
  const pct = (v) => `${Math.round(v)}%`;
  return [el('div', { className: 'consenso', textContent: `Ejemplo: L ${pct(c.L)} · E ${pct(c.E)} · V ${pct(c.V)} (${c.n})` })];
}

const tableFor = (preds) => buildTables({ ...fixture, matches: withPredictions(matches, preds, matchId) })[tab];
const fmt = (v) => (Number.isInteger(v) ? v : v.toFixed(1));

function renderCompare() {
  if (!demo) return;
  const rival = $('rival').value;
  const set = demo.sets.find((s) => s.name === rival);
  const mine = tableFor(predictions);
  const theirs = set ? tableFor(set.predictions) : averageTable(demo.sets.map((s) => tableFor(s.predictions)));
  if (set) {
    const a = agreement(matches, predictions, set.predictions, matchId);
    $('coincidencia').textContent = a.comparables
      ? `Coincides con ${rival} en ${Math.round(a.pct)}% de los resultados (${a.coincidencias} de ${a.comparables} partidos que pronosticaron los dos).`
      : `Todavía no hay partidos que hayan pronosticado los dos.`;
  } else {
    $('coincidencia').textContent = `Tabla promedio de los ${demo.sets.length} sets de ejemplo.`;
  }
  const pts = Object.fromEntries(theirs.map((r) => [r.team, r.pts]));
  const arrow = (d) => (d > 0 ? `▲${d}` : d < 0 ? `▼${-d}` : '=');
  $('tabla-comparar').replaceChildren(
    el('thead', {}, [el('tr', {}, ['Equipo', 'Tú', rival, 'Dif', `Pts ${rival}`].map((h) => el('th', { textContent: h })))]),
    el('tbody', {}, positionDiff(mine, theirs).map((r) => el('tr', {}, [r.team, r.a, r.b, arrow(r.diff), fmt(pts[r.team])].map((v) => el('td', { textContent: v }))))),
  );
}

function renderTable() {
  const rows = tableFor(predictions);
  $('tabla').replaceChildren(
    el('thead', {}, [el('tr', {}, HEADERS.map((h) => el('th', { textContent: h })))]),
    el('tbody', {}, rows.map((r) => el('tr', {}, COLUMNS.map((c) => el('td', { textContent: r[c] }))))),
  );
  for (const b of document.querySelectorAll('#tabs button')) b.ariaPressed = String(b.dataset.tab === tab);
  renderCompare();
}

function fillFechas(matches) {
  const torneo = $('torneo').value;
  const fechas = [...new Set(matches.filter((m) => m.torneo === torneo).map((m) => m.fecha))].sort((a, b) => a - b);
  $('fecha').replaceChildren(...fechas.map((f) => el('option', { value: f, textContent: f })));
}

const { fixture, error } = await loadFixture({ sheetUrl: SHEET_URL, localUrl: 'data/matches-2026.json' });
if (error) {
  console.error(error);
  $('aviso').textContent = 'No se pudo leer la Sheet; se muestran los resultados guardados en la página.';
  $('aviso').hidden = false;
}
const matches = fixture.matches.map((m) =>
  m.torneo === DEMO_DESDE.torneo && m.fecha >= DEMO_DESDE.fecha ? { ...m, hg: null, ag: null } : m);

// Pronósticos inventados para mostrar la comparación y el consenso; la UI los rotula como ejemplo.
const demo = await fetch('data/demo/predictions.json').then((r) => r.json()).catch(() => null);
const consensusById = Object.fromEntries(
  demo ? consensus(matches, demo.sets.map((s) => s.predictions), matchId).map((c) => [c.id, c]) : [],
);
if (demo) {
  $('rival').replaceChildren(...[...demo.sets.map((s) => s.name), 'Consenso'].map((n) => el('option', { value: n, textContent: n })));
  $('comparar').hidden = false;
  $('rival').addEventListener('change', renderCompare);
}

const predictions = loadPredictions(localStorage, STORAGE_KEY);
let tab = 'acumulado';

// Arranca en la primera fecha con partidos sin jugar.
const next = matches.find((m) => !played(m)) ?? matches.at(-1);
$('torneo').value = next.torneo;
fillFechas(matches);
$('fecha').value = next.fecha;
renderFecha(matches);
renderTable();

$('fixture').addEventListener('input', (e) => {
  const { id, side } = e.target.dataset;
  (predictions[id] ??= { hg: null, ag: null })[side] = goals(e.target.value);
  savePredictions(localStorage, STORAGE_KEY, predictions);
  renderTable();
});
$('tabs').addEventListener('click', (e) => {
  if (!e.target.dataset.tab) return;
  tab = e.target.dataset.tab;
  renderTable();
});
$('torneo').addEventListener('change', () => { fillFechas(matches); renderFecha(matches); });
$('fecha').addEventListener('change', () => renderFecha(matches));
