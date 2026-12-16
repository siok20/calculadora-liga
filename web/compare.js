// "Tú vs X" y consenso: funciones puras, sin DOM.

const played = (m) => Number.isInteger(m.hg) && Number.isInteger(m.ag);

// 'L' (gana el local), 'E' (empate), 'V' (gana la visita) o null si el marcador está incompleto.
export function outcome(p) {
  if (!p || !Number.isInteger(p.hg) || !Number.isInteger(p.ag)) return null;
  return p.hg > p.ag ? 'L' : p.hg === p.ag ? 'E' : 'V';
}

// Coincidencia en L/E/V entre dos sets de pronósticos ({matchId: {hg, ag}}), solo en partidos
// sin jugar. Un partido cuenta solo si los dos lo pronosticaron completo.
// → {coincidencias, comparables, pct} (pct es null si no hay partidos comparables)
export function agreement(matches, a, b, idOf) {
  let coincidencias = 0;
  let comparables = 0;
  for (const m of matches) {
    if (played(m)) continue;
    const [oa, ob] = [outcome(a[idOf(m)]), outcome(b[idOf(m)])];
    if (!oa || !ob) continue;
    comparables++;
    if (oa === ob) coincidencias++;
  }
  return { coincidencias, comparables, pct: comparables ? (100 * coincidencias) / comparables : null };
}

// Diferencia de posición por equipo entre dos tablas ya ordenadas (salida de rankTable).
// diff > 0: el equipo queda más arriba en la tabla B que en la A.
export function positionDiff(tableA, tableB) {
  const posB = Object.fromEntries(tableB.map((r) => [r.team, r.pos]));
  return tableA.map((r) => ({ team: r.team, a: r.pos, b: posB[r.team], diff: r.pos - posB[r.team] }));
}
