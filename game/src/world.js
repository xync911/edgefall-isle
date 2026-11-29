// Terrain generation and terrain queries for Edgefall Isle: a noise-edged floating island
// with a grass cap, dirt and stone underside, a lantern camp at spawn, trees, boulders,
// glowing sunstone outcrops and a second small drifting island across the gap.

import {
  AIR, DEEP, DIRT, DRIFT, EMBER, GRASS, LANTERN, LEAVES, MAIN, PLANKS, STONE,
  SUNSTONE, WOOD, WORLD,
} from './config.js';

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

function hash2(x, z, seed) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 144665);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function noise2(x, z, seed) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const tx = smooth(x - x0);
  const tz = smooth(z - z0);
  const a = hash2(x0, z0, seed);
  const b = hash2(x0 + 1, z0, seed);
  const c = hash2(x0, z0 + 1, seed);
  const d = hash2(x0 + 1, z0 + 1, seed);
  return lerp(lerp(a, b, tx), lerp(c, d, tx), tz);
}

function fbm(x, z, seed) {
  return noise2(x, z, seed) * 0.58 + noise2(x * 2.07, z * 2.07, seed + 19) * 0.29 + noise2(x * 4.3, z * 4.3, seed + 41) * 0.13;
}

export function createWorld(seed = 7) {
  const { w, h, d } = WORLD;
  const data = new Uint8Array(w * h * d);
  const dirty = new Set();
  const lights = [];
  const spawn = { x: MAIN.cx + 0.5, y: MAIN.surface + 2, z: MAIN.cz + 8.5, yaw: 0, pitch: -0.05 };
  const camp = { x: MAIN.cx, z: MAIN.cz + 4, y: MAIN.surface };
  let sunstoneSites = [];
  let rand = mulberry32(seed);
  let worldSeed = seed;

  const idx = (x, y, z) => (y * d + z) * w + x;
  const inside = (x, y, z) => x >= 0 && x < w && y >= 0 && y < h && z >= 0 && z < d;

  function get(x, y, z) {
    if (!inside(x, y, z)) return AIR;
    return data[idx(x, y, z)];
  }

  function set(x, y, z, id) {
    if (!inside(x, y, z)) return;
    data[idx(x, y, z)] = id;
    markDirty(x, z);
  }

  function setRaw(x, y, z, id) {
    if (!inside(x, y, z)) return;
    data[idx(x, y, z)] = id;
  }

  function markDirty(x, z) {
    dirty.add(`${Math.floor(x / WORLD.chunk)},${Math.floor(z / WORLD.chunk)}`);
  }

  function markAllDirty() {
    for (let cx = 0; cx < w / WORLD.chunk; cx++) {
      for (let cz = 0; cz < d / WORLD.chunk; cz++) dirty.add(`${cx},${cz}`);
    }
  }

  function takeDirty() {
    const out = [...dirty];
    dirty.clear();
    return out;
  }

  const solid = (id) => id !== AIR;
  const isSolid = (x, y, z) => solid(get(x, y, z));

  function topSolid(x, z) {
    for (let y = h - 1; y >= 0; y--) if (solid(get(x, y, z))) return y;
    return -1;
  }

  function islandHeight(spec, x, z, s) {
    const dx = x - spec.cx;
    const dz = z - spec.cz;
    const r = Math.hypot(dx, dz);
    const a = Math.atan2(dz, dx);
    const edge = spec.radius
      + Math.sin(a * 3 + 1.7) * 1.9
      + Math.cos(a * 5 - 0.4) * 1.25
      + Math.sin(a * 7 + 2.2) * 0.75;
    if (r > edge) return null;
    const surf = spec.surface + (fbm(x * 0.085, z * 0.085, s + 3) - 0.5) * 3.4
      + (fbm(x * 0.23, z * 0.23, s + 9) - 0.5) * 1.3;
    const t = Math.max(0, 1 - r / edge);
    const depth = 3.1 + Math.pow(t, 0.62) * 10.5 + fbm(x * 0.16, z * 0.16, s + 17) * 2.6;
    const bottom = Math.max(3, Math.round(surf - depth));
    return { edge, r, surf: Math.round(surf), bottom };
  }

  function carveIsland(spec, s, tint) {
    const x0 = Math.max(0, Math.floor(spec.cx - spec.radius - 4));
    const x1 = Math.min(w - 1, Math.ceil(spec.cx + spec.radius + 4));
    const z0 = Math.max(0, Math.floor(spec.cz - spec.radius - 4));
    const z1 = Math.min(d - 1, Math.ceil(spec.cz + spec.radius + 4));
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const col = islandHeight(spec, x, z, s);
        if (!col) continue;
        const { surf, bottom, r, edge } = col;
        for (let y = bottom; y <= surf; y++) {
          let id;
          if (y === surf) id = GRASS;
          else if (y > surf - 3) id = DIRT;
          else if (y < bottom + 2) id = DEEP;
          else id = STONE;
          setRaw(x, y, z, id);
        }
        // A few jagged stalactites make the underside read as a torn, floating rock.
        if (r > edge * 0.55 && r < edge * 0.92 && rand() > 0.72) {
          const spike = 1 + Math.floor(rand() * 3);
          for (let y = 1; y <= spike && bottom - y > 0; y++) setRaw(x, bottom - y, z, y === spike ? DEEP : STONE);
        }
        // A thin mossy shoulder on the rim catches the dusk light.
        if (r > edge * 0.9 && tint) setRaw(x, surf, z, GRASS);
      }
    }
  }

  function clearColumn(x, z, fromY, toY) {
    for (let y = fromY; y <= toY; y++) setRaw(x, Math.min(h - 1, y), z, AIR);
  }

  function buildCamp() {
    const bx = camp.x;
    const bz = camp.z;
    const base = topSolid(bx, bz);
    camp.y = base;
    // Level a generous plateau so the camp and spawn are safe ground.
    for (let x = bx - 6; x <= bx + 6; x++) {
      for (let z = bz - 5; z <= bz + 6; z++) {
        const top = topSolid(x, z);
        if (top < 0) continue;
        if (top > base) clearColumn(x, z, base + 1, top);
        for (let y = Math.max(0, base - 3); y <= base; y++) setRaw(x, y, z, y === base ? PLANKS : DIRT);
      }
    }
    // A low plank deck with a campfire ring at its heart.
    for (let x = bx - 3; x <= bx + 3; x++) {
      for (let z = bz - 3; z <= bz + 3; z++) {
        setRaw(x, base, z, PLANKS);
      }
    }
    for (const [dx, dz] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      setRaw(bx + dx, base + 1, bz + dz, STONE);
    }
    setRaw(bx, base + 1, bz, EMBER);
    setRaw(bx - 1, base + 1, bz - 2, WOOD);
    setRaw(bx + 2, base + 1, bz - 2, WOOD);
    setRaw(bx - 2, base + 1, bz + 2, WOOD);

    // A sleeping hut: two plank walls, four posts and a broad leaf roof.
    const hx = bx - 5;
    const hz = bz - 3;
    for (let x = hx; x <= hx + 3; x++) {
      for (let z = hz; z <= hz + 3; z++) {
        setRaw(x, base, z, PLANKS);
        const edge = x === hx || x === hx + 3 || z === hz || z === hz + 3;
        if (edge) {
          setRaw(x, base + 1, z, PLANKS);
          setRaw(x, base + 2, z, x === hx + 1 && z === hz + 3 ? AIR : PLANKS);
        }
      }
    }
    for (let x = hx - 1; x <= hx + 4; x++) {
      for (let z = hz - 1; z <= hz + 4; z++) setRaw(x, base + 3, z, LEAVES);
    }
    setRaw(hx + 2, base + 4, hz + 2, LEAVES);
    setRaw(hx + 2, base + 1, hz + 3, AIR);
    setRaw(hx + 2, base + 2, hz + 3, AIR);

    // Two lantern posts frame the fire and light the camp in warm amber.
    for (const [lx, lz] of [[bx + 4, bz - 3], [bx + 3, bz + 4]]) {
      const gy = topSolid(lx, lz);
      for (let i = 1; i <= 3; i++) setRaw(lx, gy + i, lz, WOOD);
      setRaw(lx, gy + 4, lz, LANTERN);
      lights.push({ x: lx + 0.5, y: gy + 4.5, z: lz + 0.5, color: 0xffb35e, intensity: 1.5, distance: 13, phase: lx * 0.7 });
    }
    lights.push({ x: bx + 0.5, y: base + 2.3, z: bz + 0.5, color: 0xff7a2e, intensity: 2.2, distance: 15, phase: 0 });

    // Spawn on the deck's south edge, facing the fire.
    spawn.x = bx + 0.5;
    spawn.y = base + 1.02;
    spawn.z = bz + 6.2;
    spawn.yaw = 0;
    spawn.pitch = -0.04;
  }

  function plantTree(x, z, size = 1) {
    const gy = topSolid(x, z);
    if (gy < 2) return;
    const ground = get(x, gy, z);
    if (ground !== GRASS && ground !== DIRT) return;
    const trunk = 4 + Math.floor(rand() * 3);
    const top = gy + trunk;
    for (let y = gy + 1; y <= top; y++) setRaw(x, y, z, WOOD);
    const radius = size > 1 ? 2.6 : 2.2;
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        for (let dy = -2; dy <= 2; dy++) {
          const dist = Math.hypot(dx, dz * 0.9, dy * 1.15);
          if (dist > radius || (dist > radius - 0.8 && rand() > 0.6)) continue;
          const tx = x + dx;
          const ty = top + dy;
          const tz = z + dz;
          if (ty > gy + 1 && get(tx, ty, tz) === AIR) setRaw(tx, ty, tz, LEAVES);
        }
      }
    }
    // A root flare of dirt to seat the trunk.
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) setRaw(x + dx, gy, z + dz, DIRT);
  }

  function boulder(x, z) {
    const gy = topSolid(x, z);
    if (gy < 3) return;
    const n = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < n; i++) {
      const ox = x + Math.floor(rand() * 3) - 1;
      const oz = z + Math.floor(rand() * 3) - 1;
      const oy = topSolid(ox, oz) + (rand() > 0.6 ? 1 : 0);
      if (oy > 0) setRaw(ox, Math.min(h - 1, oy + 1), oz, STONE);
    }
  }

  function siteOn(spec, angle, radius, used, mine) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const a = angle + (rand() - 0.5) * 0.4;
      const r = radius + (rand() - 0.5) * 2;
      const x = Math.round(spec.cx + Math.cos(a) * r);
      const z = Math.round(spec.cz + Math.sin(a) * r);
      const y = topSolid(x, z);
      if (y < 3) continue;
      const ground = get(x, y, z);
      if (ground !== GRASS && ground !== DIRT) continue;
      if (Math.hypot(x - camp.x, z - camp.z) < 7) continue;
      if (used.some((p) => Math.hypot(p.x - x, p.z - z) < 4)) continue;
      used.push({ x, z });
      setRaw(x, y, z, SUNSTONE);
      return { x, y: y + 1.2, z, oreX: x, oreY: y, oreZ: z, mine, drift: !mine };
    }
    return null;
  }

  function pickSunstones() {
    const sites = [];
    const used = [];
    const angles = [0.22, 1.18, 2.12, 3.02, 4.15, 5.35];
    const radii = [15.5, 18.5, 12.5, 17.5, 19.5, 10.5];
    for (let i = 0; i < 6; i++) {
      const s = siteOn(MAIN, angles[i], radii[i], used, true);
      if (s) sites.push(s);
    }
    const driftAngles = [0.1, 1.15, 2.1, 3.2, 4.25, 5.35];
    for (let i = 0; i < 6; i++) {
      const s = siteOn(DRIFT, driftAngles[i], 4.4 + (i % 2) * 1.4, used, false);
      if (s) sites.push(s);
    }
    return sites;
  }

  function generate() {
    data.fill(0);
    dirty.clear();
    lights.length = 0;
    rand = mulberry32(worldSeed);
    carveIsland(MAIN, worldSeed, true);
    carveIsland(DRIFT, worldSeed + 71, true);

    buildCamp();
    const trees = [[33, 38], [53, 58], [30, 55], [57, 36], [36, 65], [59, 49]];
    for (const [x, z] of trees) plantTree(x, z);
    plantTree(DRIFT.cx - 2, DRIFT.cz + 2, 0.8);
    plantTree(DRIFT.cx + 3, DRIFT.cz - 3, 0.8);
    for (const [x, z] of [[27, 44], [49, 66], [63, 34], [38, 30], [86, 45]]) boulder(x, z);

    sunstoneSites = pickSunstones();
    markAllDirty();
  }

  /** First solid voxel along a ray: what the crosshair is aimed at. */
  function raycast(origin, dir, maxDist) {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);
    const stepX = dir.x > 0 ? 1 : -1;
    const stepY = dir.y > 0 ? 1 : -1;
    const stepZ = dir.z > 0 ? 1 : -1;
    const tDeltaX = dir.x === 0 ? Infinity : Math.abs(1 / dir.x);
    const tDeltaY = dir.y === 0 ? Infinity : Math.abs(1 / dir.y);
    const tDeltaZ = dir.z === 0 ? Infinity : Math.abs(1 / dir.z);
    const bound = (o, s) => (s > 0 ? Math.floor(o) + 1 - o : o - Math.floor(o));
    let tMaxX = dir.x === 0 ? Infinity : bound(origin.x, stepX) * tDeltaX;
    let tMaxY = dir.y === 0 ? Infinity : bound(origin.y, stepY) * tDeltaY;
    let tMaxZ = dir.z === 0 ? Infinity : bound(origin.z, stepZ) * tDeltaZ;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let t = 0;
    for (let i = 0; i < 128 && t <= maxDist; i++) {
      if (isSolid(x, y, z)) return { x, y, z, nx, ny, nz, t };
      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        x += stepX;
        t = tMaxX;
        tMaxX += tDeltaX;
        nx = -stepX;
        ny = 0;
        nz = 0;
      } else if (tMaxY < tMaxZ) {
        y += stepY;
        t = tMaxY;
        tMaxY += tDeltaY;
        nx = 0;
        ny = -stepY;
        nz = 0;
      } else {
        z += stepZ;
        t = tMaxZ;
        tMaxZ += tDeltaZ;
        nx = 0;
        ny = 0;
        nz = -stepZ;
      }
    }
    return null;
  }

  generate();

  return {
    get, set, isSolid, topSolid, raycast, takeDirty, markAllDirty,
    get seed() { return worldSeed; },
    setSeed(s) { worldSeed = s; generate(); },
    generate,
    get sunstoneSites() { return sunstoneSites; },
    get spawn() { return spawn; },
    get camp() { return camp; },
    get lights() { return lights; },
    size: { w, h, d },
  };
}
