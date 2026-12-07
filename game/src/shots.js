// The three states the screenshots stage, behind ?shot=cover|scan|end. Each is a state the real
// rules can reach, set here so the frame is the same every run.
import { reset } from './world.js';

const VESTA_FIND = { id: 'vesta', name: 'VESTA', kind: 'ICE MOON', finds: 'ICE CORES', salvage: 4 };
const ORPHEUS_FIND = { id: 'orpheus', name: 'ORPHEUS', kind: 'DERELICT', finds: 'HULL PLATE 7', salvage: 4 };
const HALO_FIND = { id: 'halo', name: 'HALO', kind: 'DUST VEIL', finds: 'DUST GRAIN', salvage: 6 };

/** Set the world to the named scene; unknown names fall back to a fresh run. */
export function stage(w, name) {
  reset(w);
  if (name === 'cover') {
    // One site already scanned, the next hop named with its distance and fuel cost.
    w.at = 'vesta';
    w.scanned = new Set(['kepler', 'vesta']);
    w.scans = 1;
    w.fuel = 36;
    w.log = [VESTA_FIND];
    w.target = 'halo';
    w.dir = { x: 1, y: -1 };
    w.trail = ['kepler', 'vesta'];
  } else if (name === 'scan') {
    // The scan card, open on the second find: the before/after frame.
    w.at = 'orpheus';
    w.scanned = new Set(['kepler', 'vesta', 'halo', 'orpheus']);
    w.scans = 2;
    w.fuel = 28;
    w.log = [ORPHEUS_FIND, HALO_FIND];
    w.card = ORPHEUS_FIND;
    w.target = 'kepler';
    w.dir = { x: -1, y: 1 };
    w.trail = ['kepler', 'vesta', 'halo', 'orpheus'];
  } else if (name === 'end') {
    // Three sites surveyed and the ship back at Kepler.
    w.at = 'kepler';
    w.scanned = new Set(['kepler', 'vesta', 'halo', 'orpheus']);
    w.scans = 3;
    w.fuel = 20;
    w.log = [ORPHEUS_FIND, HALO_FIND, VESTA_FIND];
    w.phase = 'won';
    w.dir = { x: -1, y: 0 };
    w.trail = ['kepler', 'vesta', 'halo', 'orpheus', 'kepler'];
  }
  return w;
}
