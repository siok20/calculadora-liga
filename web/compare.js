// "Tú vs X" y consenso: funciones puras, sin DOM.
import { rankTable } from './standings.js';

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

// Consenso por partido sin jugar: % de L/E/V entre los sets que lo pronosticaron completo.
// → [{id, n, L, E, V}] (L/E/V en %, null si nadie lo pronosticó)
export function consensus(matches, sets, idOf) {
  return matches.filter((m) => !played(m)).map((m) => {
    const outs = sets.map((s) => outcome(s[idOf(m)])).filter(Boolean);
    const pct = (o) => (outs.length ? (100 * outs.filter((x) => x === o).length) / outs.length : null);
    return { id: idOf(m), n: outs.length, L: pct('L'), E: pct('E'), V: pct('V') };
  });
}

const FIELDS = ['pj', 'g', 'e', 'p', 'gf', 'gc', 'dg', 'pts'];

// Tabla promedio: cada campo es el promedio de ese equipo en las N tablas (una por set).
// Se ordena con los mismos criterios que una tabla normal.
export function averageTable(tables) {
  const sum = {};
  for (const table of tables) {
    for (const r of table) {
      const acc = (sum[r.team] ??= Object.fromEntries(FIELDS.map((f) => [f, 0])));
      for (const f of FIELDS) acc[f] += r[f];
    }
  }
  // Se divide al final: dos equipos con la misma suma quedan con el mismo promedio exacto.
  for (const acc of Object.values(sum)) for (const f of FIELDS) acc[f] /= tables.length;
  return rankTable(sum);
}
