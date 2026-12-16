// UI: fixture por fecha y tablas. Los partidos jugados se muestran; los no jugados tienen inputs.
import { buildTables, withPredictions } from './standings.js';
import { loadPredictions, savePredictions } from './store.js';
import { loadFixture } from './sheet.js';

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
      .map((m) => el('div', { className: 'match' }, [
        el('span', { className: 'team home', textContent: m.home }),
        ...(played(m)
          ? [el('span', { className: 'score', textContent: `${m.hg} - ${m.ag}` })]
          : [goalInput(m, 'hg'), goalInput(m, 'ag')]),
        el('span', { className: 'team', textContent: m.away }),
      ])),
  );
}

// Solo enteros de 0 a 20; cualquier otra cosa cuenta como vacío.
const goals = (value) => (/^\d+$/.test(value) && Number(value) <= 20 ? Number(value) : null);

const COLUMNS = ['pos', 'team', 'pj', 'g', 'e', 'p', 'gf', 'gc', 'dg', 'pts'];
const HEADERS = ['#', 'Equipo', 'PJ', 'G', 'E', 'P', 'GF', 'GC', 'DG', 'Pts'];

function renderTable() {
  const rows = buildTables({ ...fixture, matches: withPredictions(matches, predictions, matchId) })[tab];
  $('tabla').replaceChildren(
    el('thead', {}, [el('tr', {}, HEADERS.map((h) => el('th', { textContent: h })))]),
    el('tbody', {}, rows.map((r) => el('tr', {}, COLUMNS.map((c) => el('td', { textContent: r[c] }))))),
  );
  for (const b of document.querySelectorAll('#tabs button')) b.ariaPressed = String(b.dataset.tab === tab);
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
