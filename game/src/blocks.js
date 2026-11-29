// Every texture in the game is painted here, pixel by pixel, into one 4x4 canvas atlas:
// no image files, no Minecraft art, just dusk-coloured grass, stone, bark, leaves,
// lantern glass and glowing sunstone. The same atlas supplies an emissive map for the
// blocks that glow and the swatches shown in the hotbar.

import { AIR, DEEP, DIRT, EMBER, GRASS, LANTERN, LEAVES, PLANKS, STONE, SUNSTONE, WOOD } from './config.js';

const TILE = 32;
const COLS = 4;
export const ATLAS_SIZE = TILE * COLS;

const TILE_OF = {
  [GRASS]: { top: 0, side: 1, bottom: 2 },
  [DIRT]: { top: 2, side: 2, bottom: 2 },
  [STONE]: { top: 3, side: 3, bottom: 3 },
  [WOOD]: { top: 5, side: 4, bottom: 5 },
  [LEAVES]: { top: 6, side: 6, bottom: 6 },
  [SUNSTONE]: { top: 7, side: 7, bottom: 7 },
  [LANTERN]: { top: 8, side: 8, bottom: 8 },
  [PLANKS]: { top: 9, side: 9, bottom: 9 },
  [EMBER]: { top: 10, side: 10, bottom: 10 },
  [DEEP]: { top: 11, side: 11, bottom: 11 },
};

const COLOR = {
  [GRASS]: '#5f9b4f',
  [DIRT]: '#7a5637',
  [STONE]: '#71758a',
  [WOOD]: '#8a5c37',
  [LEAVES]: '#3f7a51',
  [SUNSTONE]: '#ffb34d',
  [LANTERN]: '#ffc978',
  [PLANKS]: '#a3764a',
  [EMBER]: '#ff7a2e',
  [DEEP]: '#4a4560',
};

export const BLOCK_NAMES = {
  [DIRT]: 'Dirt',
  [STONE]: 'Stone',
  [WOOD]: 'Wood',
  [LEAVES]: 'Leaves',
  [SUNSTONE]: 'Sunstone',
};

/** A tiny deterministic generator so a texture is identical on every run. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function px(g, x, y, color) {
  g.fillStyle = color;
  g.fillRect(x, y, 1, 1);
}

function speckle(g, ox, oy, base, colors, count, rand, size = TILE) {
  g.fillStyle = base;
  g.fillRect(ox, oy, size, size);
  for (let i = 0; i < count; i++) {
    const x = ox + Math.floor(rand() * size);
    const y = oy + Math.floor(rand() * size);
    const w = rand() > 0.82 ? 2 : 1;
    px(g, x, y, colors[Math.floor(rand() * colors.length)]);
    if (w > 1 && x + 1 < ox + size) px(g, x + 1, y, colors[Math.floor(rand() * colors.length)]);
  }
}

function drawGrassTop(g, ox, oy, r) {
  speckle(g, ox, oy, '#3f6b3b', ['#4f8346', '#356033', '#5b944d', '#2d5530', '#6a9d54'], 210, r);
  for (let i = 0; i < 16; i++) {
    const x = ox + Math.floor(r() * TILE);
    const y = oy + Math.floor(r() * TILE);
    px(g, x, y, '#7aa85c');
  }
  for (let i = 0; i < 7; i++) {
    const x = ox + 2 + Math.floor(r() * (TILE - 4));
    const y = oy + 2 + Math.floor(r() * (TILE - 6));
    px(g, x, y, '#8fbe6c');
    px(g, x, y + 1, '#547f43');
  }
}

function drawGrassSide(g, ox, oy, r) {
  speckle(g, ox, oy, '#5c4129', ['#6b4c31', '#4a3421', '#7d5a3a', '#3e2b1b'], 180, r);
  const lip = 7 + Math.floor(r() * 4);
  for (let x = 0; x < TILE; x++) {
    const depth = lip + Math.floor(r() * 4);
    for (let y = 0; y < depth; y++) {
      px(g, ox + x, oy + y, y < 2 ? '#4c7a3d' : (r() > 0.5 ? '#3f6b3b' : '#386034'));
    }
    if (r() > 0.72) px(g, ox + x, oy + depth + 1, '#4f7f40');
  }
  for (let i = 0; i < 7; i++) {
    const x = ox + Math.floor(r() * TILE);
    const y = oy + 12 + Math.floor(r() * 18);
    px(g, x, y, '#3a2a1b');
  }
}

function drawDirt(g, ox, oy, r) {
  speckle(g, ox, oy, '#6b4a2d', ['#7e5836', '#573a23', '#8a6440', '#4a3020'], 240, r);
  for (let i = 0; i < 10; i++) px(g, ox + Math.floor(r() * TILE), oy + Math.floor(r() * TILE), '#9a7550');
}

function drawStone(g, ox, oy, r) {
  speckle(g, ox, oy, '#5d6176', ['#6c7088', '#4e5165', '#787c92', '#45485b'], 230, r);
  for (let i = 0; i < 5; i++) {
    let x = ox + Math.floor(r() * TILE);
    let y = oy + Math.floor(r() * TILE);
    for (let j = 0; j < 5; j++) {
      px(g, Math.min(ox + TILE - 1, x), Math.min(oy + TILE - 1, y), '#3c3f50');
      x += r() > 0.5 ? 1 : 0;
      y += 1;
    }
  }
}

function drawWoodSide(g, ox, oy, r) {
  speckle(g, ox, oy, '#6f4a2c', ['#835a35', '#5c3d25', '#8f653d', '#4d321e'], 90, r);
  for (let x = 1; x < TILE; x += 4 + Math.floor(r() * 3)) {
    for (let y = 0; y < TILE; y++) px(g, ox + x, oy + y, r() > 0.25 ? '#4d321e' : '#96693e');
  }
  for (let i = 0; i < 3; i++) {
    const x = ox + 4 + Math.floor(r() * 24);
    const y = oy + 4 + Math.floor(r() * 24);
    g.fillStyle = '#3d2717';
    g.fillRect(x, y, 2, 3);
  }
}

function drawWoodTop(g, ox, oy, r) {
  speckle(g, ox, oy, '#9a6c42', ['#8a5f39', '#aa7a4c', '#7a5232'], 70, r);
  g.strokeStyle = '#5e3e25';
  g.lineWidth = 1.2;
  for (let rad = 4; rad < 16; rad += 4) {
    g.beginPath();
    g.arc(ox + 16, oy + 16, rad + r() * 1.5, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = '#4f331e';
  g.fillRect(ox + 15, oy + 15, 2, 2);
}

function drawLeaves(g, ox, oy, r) {
  speckle(g, ox, oy, '#2b5036', ['#376346', '#24442e', '#437a52', '#1c3827', '#4f8a5a'], 260, r);
  for (let i = 0; i < 14; i++) {
    const x = ox + Math.floor(r() * (TILE - 3));
    const y = oy + Math.floor(r() * (TILE - 3));
    px(g, x, y, '#162d1f');
    px(g, x + 1, y, '#162d1f');
    px(g, x, y + 1, '#162d1f');
  }
  for (let i = 0; i < 10; i++) px(g, ox + Math.floor(r() * TILE), oy + Math.floor(r() * TILE), '#6a9d62');
}

function crystal(g, x, y, s, bright) {
  g.fillStyle = bright ? '#fff1b0' : '#ffb54d';
  g.beginPath();
  g.moveTo(x, y - s);
  g.lineTo(x + s * 0.55, y);
  g.lineTo(x, y + s);
  g.lineTo(x - s * 0.55, y);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffd27a';
  g.fillRect(x - 1, y - s + 2, 2, s * 2 - 4);
}

function drawSunstone(g, ox, oy, r) {
  speckle(g, ox, oy, '#333044', ['#3e3a54', '#282537', '#4a4560'], 200, r);
  g.fillStyle = 'rgba(255, 142, 52, .28)';
  g.beginPath();
  g.arc(ox + 16, oy + 16, 12, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 5; i++) {
    const x = ox + 6 + Math.floor(r() * 20);
    const y = oy + 7 + Math.floor(r() * 19);
    crystal(g, x, y, 3 + Math.floor(r() * 4), r() > 0.5);
  }
  g.strokeStyle = '#ffb45c';
  g.lineWidth = 1;
  g.strokeRect(ox + 3.5, oy + 3.5, TILE - 7, TILE - 7);
}

function drawLantern(g, ox, oy) {
  g.fillStyle = '#2f2626';
  g.fillRect(ox, oy, TILE, TILE);
  g.fillStyle = '#46322c';
  g.fillRect(ox + 4, oy + 4, TILE - 8, TILE - 8);
  g.fillStyle = '#ffb45e';
  g.fillRect(ox + 6, oy + 6, TILE - 12, TILE - 12);
  g.fillStyle = '#ffe2a4';
  g.fillRect(ox + 9, oy + 9, TILE - 18, TILE - 18);
  g.fillStyle = '#ff8f3c';
  g.fillRect(ox + 12, oy + 12, 8, 8);
  g.fillStyle = '#2a2020';
  g.fillRect(ox + 13, oy, 6, 5);
  g.fillRect(ox + 14, oy + TILE - 4, 4, 4);
}

function drawPlanks(g, ox, oy, r) {
  speckle(g, ox, oy, '#7c5634', ['#8d6440', '#6b4829', '#9b7149'], 90, r);
  for (let y = 3; y < TILE; y += 7) {
    g.fillStyle = '#4d321e';
    g.fillRect(ox, oy + y, TILE, 1);
    g.fillStyle = '#a57a4e';
    g.fillRect(ox, oy + y + 1, TILE, 1);
  }
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#3d2717';
    g.fillRect(ox + 4 + Math.floor(r() * 24), oy + 6 + Math.floor(r() * 22), 2, 1);
  }
}

function drawEmber(g, ox, oy, r) {
  g.fillStyle = '#341a12';
  g.fillRect(ox, oy, TILE, TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const d = Math.hypot(x - 16, y - 18) / 20;
      if (r() > d * 0.85 + 0.12) {
        px(g, ox + x, oy + y, r() > 0.6 ? '#ff8a32' : (r() > 0.4 ? '#ffd06a' : '#c64a1b'));
      }
    }
  }
  g.fillStyle = '#ffe8a6';
  g.fillRect(ox + 13, oy + 14, 6, 6);
}

function drawDeep(g, ox, oy, r) {
  speckle(g, ox, oy, '#3b3850', ['#46425e', '#2f2c42', '#54506c'], 220, r);
  for (let i = 0; i < 4; i++) {
    let x = ox + Math.floor(r() * TILE);
    let y = oy + Math.floor(r() * TILE);
    for (let j = 0; j < 7; j++) {
      px(g, Math.min(ox + TILE - 1, x), Math.min(oy + TILE - 1, y), '#242136');
      x += r() > 0.6 ? 1 : -1;
      y += 1;
    }
  }
}

const PAINTERS = {
  0: drawGrassTop,
  1: drawGrassSide,
  2: drawDirt,
  3: drawStone,
  4: drawWoodSide,
  5: drawWoodTop,
  6: drawLeaves,
  7: drawSunstone,
  8: drawLantern,
  9: drawPlanks,
  10: drawEmber,
  11: drawDeep,
};

let cached = null;

/** The texture atlas, its emissive companion, and a swatch for each hotbar block. */
export function blockAssets() {
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const emissive = document.createElement('canvas');
  emissive.width = ATLAS_SIZE;
  emissive.height = ATLAS_SIZE;
  const e = emissive.getContext('2d');
  e.fillStyle = '#000';
  e.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  for (let i = 0; i < 12; i++) {
    const ox = (i % COLS) * TILE;
    const oy = Math.floor(i / COLS) * TILE;
    PAINTERS[i](g, ox, oy, rng(1000 + i * 97));
  }

  // The emissive map: only sunstone crystals, lantern panes and embers glow.
  const glow = (i, draw) => {
    const ox = (i % COLS) * TILE;
    const oy = Math.floor(i / COLS) * TILE;
    e.save();
    e.beginPath();
    e.rect(ox, oy, TILE, TILE);
    e.clip();
    draw(ox, oy);
    e.restore();
  };
  glow(7, (ox, oy) => {
    e.fillStyle = '#ff9a3c';
    e.beginPath();
    e.arc(ox + 16, oy + 16, 12, 0, Math.PI * 2);
    e.fill();
    for (let i = 0; i < 6; i++) {
      e.fillStyle = '#ffe2a0';
      e.fillRect(ox + 8 + ((i * 7) % 18), oy + 8 + ((i * 11) % 18), 3, 3);
    }
  });
  glow(8, (ox, oy) => {
    e.fillStyle = '#ffb45e';
    e.fillRect(ox + 6, oy + 6, TILE - 12, TILE - 12);
    e.fillStyle = '#fff0c0';
    e.fillRect(ox + 10, oy + 10, TILE - 20, TILE - 20);
  });
  glow(10, (ox, oy) => {
    e.fillStyle = '#ff7a2e';
    e.fillRect(ox, oy, TILE, TILE);
    e.fillStyle = '#ffe0a0';
    e.fillRect(ox + 10, oy + 10, 12, 12);
  });

  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestMipmapNearestFilter;
  map.generateMipmaps = true;
  map.encoding = THREE.sRGBEncoding;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.magFilter = THREE.NearestFilter;
  emissiveMap.minFilter = THREE.NearestMipmapNearestFilter;
  emissiveMap.generateMipmaps = true;
  emissiveMap.encoding = THREE.sRGBEncoding;

  const swatches = {};
  for (const id of [DIRT, STONE, WOOD, LEAVES, SUNSTONE]) {
    const tile = TILE_OF[id].side;
    const c = document.createElement('canvas');
    c.width = TILE;
    c.height = TILE;
    const s = c.getContext('2d');
    s.imageSmoothingEnabled = false;
    s.drawImage(canvas, (tile % COLS) * TILE, Math.floor(tile / COLS) * TILE, TILE, TILE, 0, 0, TILE, TILE);
    swatches[id] = c.toDataURL('image/png');
  }

  cached = { map, emissiveMap, swatches, canvas };
  return cached;
}

export function faceTile(id, face) {
  const t = TILE_OF[id] ?? TILE_OF[STONE];
  return face === 'top' ? t.top : face === 'bottom' ? t.bottom : t.side;
}

/** The atlas UV rectangle of one tile, inset slightly to stop bleeding. */
export function tileUV(index) {
  const inset = 0.5 / ATLAS_SIZE;
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const u0 = col / COLS + inset;
  const u1 = (col + 1) / COLS - inset;
  const v1 = 1 - row / COLS - inset;
  const v0 = 1 - (row + 1) / COLS + inset;
  return [u0, v0, u1, v1];
}

export function blockColor(id) {
  return COLOR[id] ?? COLOR[STONE];
}

export function blockHex(id) {
  return parseInt((COLOR[id] ?? COLOR[STONE]).slice(1), 16);
}

export function blockLabel(id) {
  return BLOCK_NAMES[id] ?? 'Block';
}

export function isAir(id) {
  return id === AIR;
}
