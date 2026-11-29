// The twist: the isle's rim is always being eaten. Each wave picks exposed columns around
// the edge, marks their top blocks as cracking (the renderer draws the cracks), warns with
// a sound, then removes them. The next wave finds the new outermost blocks, so the island
// genuinely shrinks inward and the floor under the player can disappear.

import { CRUMBLE, MAIN, WORLD } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCrumble(world, seed = 7) {
  let rand = mulberry32(seed + 991);
  const state = {
    active: false,
    wave: 0,
    t: 0,
    nextIn: CRUMBLE.firstDelay,
    cracking: [],
    interval: CRUMBLE.baseInterval,
    timeToFall: 0,
  };
  let onCrack = null;
  let onFall = null;
  let pressure = 0;
  let stopped = false;

  function reset() {
    state.active = false;
    state.wave = 0;
    state.t = 0;
    state.nextIn = CRUMBLE.firstDelay;
    state.cracking = [];
    state.interval = CRUMBLE.baseInterval;
    state.timeToFall = 0;
    pressure = 0;
    stopped = false;
    rand = mulberry32(seed + 991);
  }

  /** The outermost standable column at a bearing, found by walking inward from the rim. */
  function rimColumn(angle) {
    const cx = MAIN.cx + 0.5;
    const cz = MAIN.cz + 0.5;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let r = MAIN.radius + 7; r >= 5; r -= 0.6) {
      const x = Math.floor(cx + ca * r);
      const z = Math.floor(cz + sa * r);
      if (x < 1 || z < 1 || x >= WORLD.w - 1 || z >= WORLD.d - 1) continue;
      const y = world.topSolid(x, z);
      if (y < 5) continue;
      const id = world.get(x, y, z);
      if (id === 0 || id === 7 || id === 4 || id === 5) continue; // not lanterns, trunks or canopy
      // A genuine rim column has air on at least one side within the top three blocks.
      let exposed = false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!world.isSolid(x + dx, y, z + dz)) exposed = true;
      }
      if (!exposed) continue;
      return { x, z, y };
    }
    return null;
  }

  function addColumn(col, cells, seen) {
    for (let dy = 0; dy < 3; dy++) {
      const y = col.y - dy;
      const id = world.get(col.x, y, col.z);
      if (id === 0) continue;
      const key = `${col.x},${y},${col.z}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cells.push({ x: col.x, y, z: col.z, id });
    }
  }

  function pickWave(count) {
    const cells = [];
    const seen = new Set();
    const base = rand() * Math.PI * 2;
    let found = 0;
    for (let i = 0; i < count * 4 && found < count; i++) {
      const angle = base + (i / (count * 4)) * Math.PI * 2 + (rand() - 0.5) * 0.28;
      const col = rimColumn(angle);
      if (!col) continue;
      if (cells.some((c) => Math.abs(c.x - col.x) + Math.abs(c.z - col.z) < 4)) continue;
      addColumn(col, cells, seen);
      found += 1;
    }
    return cells;
  }

  function startWave() {
    if (stopped) return;
    const cells = pickWave(CRUMBLE.columnsPerWave + Math.min(3, Math.floor(state.wave / 4)));
    state.wave += 1;
    state.cracking = cells;
    state.active = true;
    state.t = 0;
    state.timeToFall = CRUMBLE.crackTime;
    state.interval = Math.max(
      CRUMBLE.minInterval,
      CRUMBLE.baseInterval - pressure * 0.3 - state.wave * 0.05,
    );
    if (onCrack && cells.length) onCrack({ cells, wave: state.wave });
  }

  function collapse() {
    const falling = state.cracking.slice();
    for (const c of falling) {
      const id = world.get(c.x, c.y, c.z);
      if (id === 0) continue;
      world.set(c.x, c.y, c.z, 0);
      if (onFall) onFall({ ...c, id });
    }
    state.cracking = [];
    state.active = false;
    state.t = 0;
    state.nextIn = state.interval;
  }

  function update(dt, pressureNow = pressure) {
    if (stopped) return;
    pressure = pressureNow;
    if (state.active) {
      state.t += dt;
      state.timeToFall = Math.max(0, CRUMBLE.crackTime - state.t);
      if (state.t >= CRUMBLE.crackTime) collapse();
      return;
    }
    state.nextIn = Math.max(0, state.nextIn - dt);
    if (state.nextIn <= 0) startWave();
  }

  /** Show cracks on exact blocks (used to frame a screenshot). */
  function showCracks(cells, at = 0.9) {
    reset();
    state.cracking = cells.filter((c) => c && world.get(c.x, c.y, c.z) !== 0);
    state.active = true;
    state.t = at;
    state.timeToFall = Math.max(0, CRUMBLE.crackTime - at);
    state.wave = Math.max(1, state.wave);
  }

  /** Stage several waves of live cracks for a screenshot, without collapsing them. */
  function stage(waves = 3, at = 0.8) {
    reset();
    const all = [];
    for (let i = 0; i < waves; i++) {
      const cells = pickWave(CRUMBLE.columnsPerWave);
      all.push(...cells);
      state.wave += 1;
    }
    state.cracking = all;
    state.active = true;
    state.t = at;
    state.timeToFall = Math.max(0, CRUMBLE.crackTime - at);
    state.interval = CRUMBLE.baseInterval;
  }

  function stop() {
    stopped = true;
    state.cracking = [];
    state.active = false;
  }

  return {
    reset, update, stage, showCracks, stop,
    get state() { return state; },
    get nextIn() { return state.active ? 0 : state.nextIn; },
    get timeToFall() { return state.timeToFall; },
    onCrack(fn) { onCrack = fn; },
    onFall(fn) { onFall = fn; },
  };
}
