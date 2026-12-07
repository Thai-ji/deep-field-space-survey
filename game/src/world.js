// The rules, kept away from the drawing: fuel is the only currency, a jump burns the lane's cost,
// a first scan pays back that site's salvage (4 near home, up to 9 at the Relay), and the run ends
// when three sites are scanned and the ship is back at Kepler. Running dry strands the ship.
import { START, byId, neighbors, costBetween } from './map.js';

export const FUEL_MAX = 40;
export const QUOTA = 3;

export function createWorld() {
  const w = {
    at: START,
    fuel: FUEL_MAX,
    scanned: new Set([START]),
    log: [],
    scans: 0,
    phase: 'play',
    card: null,
    target: null,
    hover: null,
    dir: { x: 1, y: 0 },
    note: '',
    trail: [START],
  };
  return w;
}

export function reset(w) {
  w.at = START;
  w.fuel = FUEL_MAX;
  w.scanned = new Set([START]);
  w.log = [];
  w.scans = 0;
  w.phase = 'play';
  w.card = null;
  w.target = null;
  w.hover = null;
  w.dir = { x: 1, y: 0 };
  w.note = '';
  w.trail = [START];
  return w;
}

/** The cheapest lane out of the current site, or Infinity when it has none. */
export function cheapestLane(w) {
  const lanes = neighbors(w.at);
  if (lanes.length === 0) return Infinity;
  return Math.min(...lanes.map((l) => l.cost));
}

/** Why the ship cannot jump to `id`, or null when it can. */
export function refusal(w, id) {
  if (w.phase !== 'play') return 'RUN OVER';
  if (w.card) return 'CLOSE THE SCAN';
  if (id === w.at) return 'ALREADY HERE';
  const cost = costBetween(w.at, id);
  if (cost === null) return 'NO LANE';
  if (w.fuel < cost) return 'NOT ENOUGH FUEL';
  return null;
}

/**
 * Jump to `id`. Returns { ok, cost, found, phase } on a jump, or { ok: false, reason } when the
 * lane is missing, unaffordable, or the run is over. `found` is the site's scan card on a first
 * visit.
 */
export function travel(w, id) {
  const why = refusal(w, id);
  if (why) return { ok: false, reason: why };
  const from = byId(w.at);
  const to = byId(id);
  const cost = costBetween(w.at, id);
  w.dir = { x: to.x - from.x, y: to.y - from.y };
  w.at = id;
  w.trail.push(id);
  w.fuel -= cost;

  let found = null;
  if (!w.scanned.has(id)) {
    w.scanned.add(id);
    w.scans += 1;
    w.fuel = Math.min(FUEL_MAX, w.fuel + to.salvage);
    found = { id, name: to.name, kind: to.kind, finds: to.finds, salvage: to.salvage };
    w.log.unshift(found);
    w.log = w.log.slice(0, 4);
    w.card = found;
  }

  if (w.scans >= QUOTA && w.at === START) w.phase = 'won';
  else if (w.fuel < cheapestLane(w)) w.phase = 'lost';

  return { ok: true, cost, found, phase: w.phase };
}
