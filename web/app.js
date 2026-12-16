// UI: fixture por fecha. Los partidos jugados se muestran; los no jugados tienen inputs.

// ponytail: la temporada 2026 está completa; se borran los marcadores desde esta fecha del
// Clausura para tener algo que pronosticar hasta que exista la Sheet de 2027.
const DEMO_DESDE = { torneo: 'clausura', fecha: 15 };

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

function fillFechas(matches) {
  const torneo = $('torneo').value;
  const fechas = [...new Set(matches.filter((m) => m.torneo === torneo).map((m) => m.fecha))].sort((a, b) => a - b);
  $('fecha').replaceChildren(...fechas.map((f) => el('option', { value: f, textContent: f })));
}

const fixture = await (await fetch('data/matches-2026.json')).json();
const matches = fixture.matches.map((m) =>
  m.torneo === DEMO_DESDE.torneo && m.fecha >= DEMO_DESDE.fecha ? { ...m, hg: null, ag: null } : m);

// Arranca en la primera fecha con partidos sin jugar.
const next = matches.find((m) => !played(m)) ?? matches.at(-1);
$('torneo').value = next.torneo;
fillFechas(matches);
$('fecha').value = next.fecha;
renderFecha(matches);

$('torneo').addEventListener('change', () => { fillFechas(matches); renderFecha(matches); });
$('fecha').addEventListener('change', () => renderFecha(matches));
