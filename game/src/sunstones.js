// The twelve sunstones: six buried in the main isle's rim and hollows, six across the
// gap on the Drift. Each sits above a glowing outcrop; touch its crystal or mine the
// outcrop to take it. Collecting all twelve is the only win.

import { SUNSTONE_TOTAL } from './config.js';

export function createSunstones(world) {
  let sites = [];
  let collected = 0;

  function reset() {
    sites = world.sunstoneSites.map((s, i) => ({
      id: i,
      x: s.x + 0.5,
      y: s.y,
      z: s.z + 0.5,
      oreX: s.oreX,
      oreY: s.oreY,
      oreZ: s.oreZ,
      drift: !s.mine,
      phase: i * 0.71 + 0.3,
      collected: false,
    }));
    collected = 0;
  }

  function take(site) {
    if (!site || site.collected) return false;
    site.collected = true;
    collected += 1;
    return true;
  }

  /** Take a crystal the player is standing in, if any. */
  function collectNear(pos) {
    const cx = pos.x;
    const cy = pos.y + 0.95;
    const cz = pos.z;
    let best = null;
    let bestD = 1.75;
    for (const s of sites) {
      if (s.collected) continue;
      const d = Math.hypot(s.x - cx, s.y - cy, s.z - cz);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    if (best && take(best)) return best;
    return null;
  }

  /** Mining the outcrop under a crystal also takes it. */
  function collectBlock(x, y, z) {
    for (const s of sites) {
      if (!s.collected && s.oreX === x && s.oreY === y && s.oreZ === z) {
        if (take(s)) return s;
      }
    }
    return null;
  }

  function collectAll() {
    for (const s of sites) take(s);
    return collected;
  }

  reset();

  return {
    reset,
    collectNear,
    collectBlock,
    collectAll,
    get sites() { return sites; },
    get count() { return collected; },
    get total() { return SUNSTONE_TOTAL; },
    get won() { return collected >= SUNSTONE_TOTAL; },
  };
}
