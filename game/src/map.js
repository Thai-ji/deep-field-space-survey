// The chart: seven sites and the lanes between them. A lane's number is the fuel a jump burns;
// distance in light years is half of it. The Relay is the one site with no name on the chart.
export const START = 'kepler';

// `salvage` is the fuel a first scan there pays back. It grows with distance from Kepler, so a
// deeper run pays for its own way home: 4 on the near moons, 6-7 on the outer sites, 9 on the
// Relay. The numbers are what make the route a choice and not a checklist.
export const NODES = [
  { id: 'kepler', name: 'KEPLER', x: 104, y: 250, kind: 'HOME PORT', finds: 'DOCK CLEARANCE', salvage: 0 },
  { id: 'vesta', name: 'VESTA', x: 214, y: 146, kind: 'ICE MOON', finds: 'ICE CORES', salvage: 4 },
  { id: 'orpheus', name: 'ORPHEUS', x: 212, y: 356, kind: 'DERELICT', finds: 'HULL PLATE 7', salvage: 4 },
  { id: 'halo', name: 'HALO', x: 330, y: 250, kind: 'DUST VEIL', finds: 'DUST GRAIN', salvage: 6 },
  { id: 'nadir', name: 'NADIR', x: 432, y: 118, kind: 'FROZEN SEA', finds: 'BRINE WELL', salvage: 12 },
  { id: 'talos', name: 'TALOS', x: 444, y: 372, kind: 'RUIN', finds: 'GATE STONE', salvage: 6 },
  { id: 'relay', name: 'THE RELAY', x: 566, y: 246, kind: 'RELAY', finds: 'RELAY CORE', salvage: 9 },
];

export const EDGES = [
  ['kepler', 'vesta', 8],
  ['kepler', 'orpheus', 8],
  ['vesta', 'halo', 9],
  ['orpheus', 'halo', 9],
  ['halo', 'nadir', 12],
  ['halo', 'talos', 10],
  ['nadir', 'talos', 8],
  ['nadir', 'relay', 12],
  ['talos', 'relay', 10],
];

const BY_ID = new Map(NODES.map((n) => [n.id, n]));

export function byId(id) {
  return BY_ID.get(id);
}

/** Every lane out of `id`: [{ node, cost }]. */
export function neighbors(id) {
  const out = [];
  for (const [a, b, cost] of EDGES) {
    if (a === id) out.push({ node: BY_ID.get(b), cost });
    else if (b === id) out.push({ node: BY_ID.get(a), cost });
  }
  return out;
}

/** The fuel a jump between two sites burns, or null when no lane joins them. */
export function costBetween(a, b) {
  for (const [x, y, cost] of EDGES) {
    if ((x === a && y === b) || (x === b && y === a)) return cost;
  }
  return null;
}

/**
 * Cheapest fuel from `id` back to Kepler over the lane graph. This is a real
 * constraint, not a decoration: the run only ends when the ship docks again.
 */
export function homeCost(id) {
  if (id === 'kepler') return 0;
  const best = new Map(NODES.map((n) => [n.id, Infinity]));
  best.set(id, 0);
  const open = [id];
  while (open.length) {
    let at = open[0];
    for (const c of open) if (best.get(c) < best.get(at)) at = c;
    open.splice(open.indexOf(at), 1);
    const here = best.get(at);
    for (const { node, cost } of neighbors(at)) {
      const next = here + cost;
      if (next < best.get(node.id)) {
        best.set(node.id, next);
        if (!open.includes(node.id)) open.push(node.id);
      }
    }
  }
  return best.get('kepler');
}

/** Fuel burned as light years, one decimal: 8 fuel is 4.0 ly. */
export function lightYears(cost) {
  return (cost / 2).toFixed(1);
}
