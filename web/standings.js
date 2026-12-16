// Motor de la tabla: funciones puras, sin DOM.

const played = (m) => Number.isInteger(m.hg) && Number.isInteger(m.ag);

// matches: [{home, away, hg, ag}] → {equipo: {pj, g, e, p, gf, gc, dg, pts}}
// Los partidos sin marcador (hg/ag no enteros) no suman, pero sus equipos aparecen con 0.
export function computeStats(matches) {
  const stats = {};
  const row = (team) => (stats[team] ??= { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0 });
  for (const m of matches) {
    row(m.home);
    row(m.away);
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

// stats de computeStats → [{pos, team, ...stats}] ordenado por Pts → DG → GF.
// ponytail: criterios provisionales; ajustar cuando salgan las bases 2027.
// Si empatan en todo, desempata el nombre para que el orden sea estable.
export function rankTable(stats) {
  return Object.entries(stats)
    .map(([team, r]) => ({ team, ...r }))
    .sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.team.localeCompare(b.team))
    .map((r, i) => ({ pos: i + 1, ...r }));
}

// Suma o resta puntos: adjustments = [{team, torneo, puntos}]; solo aplica los de `torneo`.
// Devuelve stats nuevos. Un equipo que no está en la tabla es un error en los datos.
export function applyAdjustments(stats, adjustments, torneo) {
  const out = structuredClone(stats);
  for (const a of adjustments) {
    if (a.torneo !== torneo) continue;
    if (!out[a.team]) throw new Error(`Sanción para un equipo que no está en la tabla: ${a.team}`);
    out[a.team].pts += a.puntos;
  }
  return out;
}

// fixture = {matches: [{torneo, ...}], adjustments} → {apertura, clausura, acumulado}, ya ordenadas.
// El acumulado son todos los partidos, o sea Apertura + Clausura.
export function buildTables({ matches, adjustments = [] }) {
  const sets = {
    apertura: matches.filter((m) => m.torneo === 'apertura'),
    clausura: matches.filter((m) => m.torneo === 'clausura'),
    acumulado: matches,
  };
  return Object.fromEntries(
    Object.entries(sets).map(([torneo, ms]) => [torneo, rankTable(applyAdjustments(computeStats(ms), adjustments, torneo))]),
  );
}

// Marca cada fila con su zona según la posición. zones = [{zone, from, to}], configurable por temporada.
// ponytail: solo rangos de posición; los cupos por ganar Apertura/Clausura no están modelados.
export function withZones(rows, zones) {
  return rows.map((r) => ({ ...r, zone: zones.find((z) => r.pos >= z.from && r.pos <= z.to)?.zone ?? null }));
}

// Pone los pronósticos ({matchId: {hg, ag}}) en los partidos sin jugar. Los jugados no se tocan.
export function withPredictions(matches, predictions, idOf) {
  return matches.map((m) => (played(m) ? m : { ...m, ...predictions[idOf(m)] }));
}
