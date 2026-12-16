// Motor de la tabla: funciones puras, sin DOM.

const played = (m) => Number.isInteger(m.hg) && Number.isInteger(m.ag);

// matches: [{home, away, hg, ag}] → {equipo: {pj, g, e, p, gf, gc, dg, pts}}
// Los partidos sin marcador (hg/ag no enteros) no cuentan.
export function computeStats(matches) {
  const stats = {};
  const row = (team) => (stats[team] ??= { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0 });
  for (const m of matches) {
    if (!played(m)) continue;
    for (const [team, gf, gc] of [[m.home, m.hg, m.ag], [m.away, m.ag, m.hg]]) {
      const r = row(team);
      r.pj++;
      r.gf += gf;
      r.gc += gc;
      r.dg = r.gf - r.gc;
      if (gf > gc) { r.g++; r.pts += 3; }
      else if (gf === gc) { r.e++; r.pts += 1; }
      else r.p++;
    }
  }
  return stats;
}
