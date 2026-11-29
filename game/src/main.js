// Boot and orchestration. One world, one renderer, one run: title screen, play, win and
// fall states; fixed-step simulation; mining, placing, pickups and the crumbling rim; and
// the staged ?shot=cover|play|drift|win scenes that produce window.__shotReady.

import { blockColor } from './blocks.js';
import { CRUMBLE, PLANKS, SEED_DEFAULT } from './config.js';
import { createAudio } from './audio.js';
import { createCrumble } from './crumble.js';
import { createEffects } from './effects.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createPlayer } from './player.js';
import { createRenderer } from './render.js';
import { createSunstones } from './sunstones.js';
import { createWorld } from './world.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : SEED_DEFAULT;

const canvas = document.getElementById('scene');
const world = createWorld(seed);
const player = createPlayer(world);
const sunstones = createSunstones(world);
const crumble = createCrumble(world, seed);
const renderer = createRenderer(canvas, world);
const effects = createEffects(renderer.scene);
const hud = createHud();
const audio = createAudio();

let mode = 'title';
let time = 0;
let last = performance.now();
let accumulator = 0;
let lastEmptyToast = -10;
let shotMode = false;
let loopStarted = false;

window.__shotReady = false;

function hudData() {
  const s = crumble.state;
  return {
    crystals: sunstones.count,
    score: player.score,
    time,
    selected: player.run.selected,
    inventory: player.inventory,
    warning: {
      active: s.active,
      timeToFall: s.timeToFall,
      nextIn: s.nextIn,
      wave: s.wave,
    },
  };
}

function refreshEffects() {
  effects.syncCrystals(sunstones.sites);
  effects.camp(world.camp);
}

function resetRun() {
  world.generate();
  sunstones.reset();
  player.reset();
  crumble.reset();
  effects.clear();
  renderer.rebuildAll();
  renderer.syncLights();
  refreshEffects();
  time = 0;
  accumulator = 0;
}

function takeSite(site) {
  if (!site) return;
  player.run.score += 100;
  effects.crystalBurst(site);
  audio.pickup();
  hud.toast(`SUNSTONE ${sunstones.count} / 12`, 1700);
  if (sunstones.won) finish(true);
}

function finish(won) {
  if (mode === 'won' || mode === 'lost') return;
  mode = won ? 'won' : 'lost';
  crumble.stop();
  input.exitLock();
  hud.setMode(mode);
  hud.endStats(hudData());
  hud.update(hudData());
  if (won) audio.win();
  else audio.fall();
}

function startRun() {
  audio.unlock();
  resetRun();
  mode = 'play';
  hud.setMode('play');
  hud.update(hudData());
  input.requestLock();
  hud.toast('TWELVE SUNSTONES. ONE CRUMBLING EDGE.', 2400);
}

function restart() {
  if (shotMode) return;
  startRun();
}

const input = createInput(canvas, { onRestart: restart });

crumble.onCrack(({ wave }) => {
  audio.crack();
  hud.toast(`WAVE ${wave} — THE RIM IS CRACKING`, 1900);
});
crumble.onFall(({ x, y, z, id }) => {
  effects.debris(x, y, z, blockColor(id));
});

function step(dt) {
  const controls = input.snapshot();
  const ev = player.update(dt, controls);
  if (ev?.fell) {
    finish(false);
    return;
  }
  if (ev?.mined) {
    const hit = ev.mined;
    effects.burst(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, blockColor(hit.id), 11, 3.6);
    audio.mine();
    const site = sunstones.collectBlock(hit.x, hit.y, hit.z);
    if (site) takeSite(site);
  }
  if (ev?.placed) {
    if (ev.placed.empty) {
      if (time - lastEmptyToast > 1.2) {
        lastEmptyToast = time;
        hud.toast('NO BLOCKS LEFT — MINE SOME', 1000);
      }
    } else {
      effects.burst(ev.placed.x + 0.5, ev.placed.y + 0.2, ev.placed.z + 0.5, blockColor(ev.placed.id), 5, 1.6);
      audio.place();
      renderer.punch();
    }
  }

  time += dt;
  crumble.update(dt, sunstones.count);

  const near = sunstones.collectNear(player.body);
  if (near) takeSite(near);
  if (mode !== 'play') return;
}

function renderFrame(dt) {
  if (mode === 'title') {
    renderer.titleCamera(performance.now() / 1000);
  } else if (renderer.firstPerson) {
    renderer.follow(player, dt);
  }
  const hit = mode === 'play' ? player.aim() : null;
  renderer.aimAt(hit);
  renderer.placeAvatar(player, mode === 'play' && !renderer.firstPerson);
  const decay = crumble.state;
  effects.syncCracks(decay.cracking, decay.active ? decay.t / CRUMBLE.crackTime : 0, performance.now() / 1000);
  effects.updateCrystals(performance.now() / 1000, sunstones.sites);
  effects.update(performance.now() / 1000, dt);
  renderer.updateLights(performance.now() / 1000);
  renderer.render();
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  if (mode === 'play') {
    if (input.locked) {
      accumulator += dt;
      let guard = 0;
      while (accumulator >= STEP && guard < 5) {
        step(STEP);
        accumulator -= STEP;
        guard += 1;
        if (mode !== 'play') break;
      }
    } else {
      accumulator = 0;
    }
  }

  renderer.rebuildDirty();
  if (mode === 'play' && input.locked) hud.update(hudData());
  renderFrame(dt);
}

// ------------------------------------------------------------------ screenshot scenes

function crackColumn(x, z, layers = 2) {
  const y = world.topSolid(x, z);
  if (y < 1) return [];
  const cells = [];
  for (let i = 0; i < layers; i++) {
    if (world.get(x, y - i, z) !== 0) cells.push({ x, y: y - i, z });
  }
  return cells;
}

function placeBridge(xs, zs, y = 22, id = PLANKS) {
  for (const x of xs) {
    for (const z of zs) {
      if (world.get(x, y, z) === 0) world.set(x, y, z, id);
    }
  }
}

function collectSites(n) {
  for (let i = 0; i < n && i < sunstones.sites.length; i++) {
    const s = sunstones.sites[i];
    sunstones.collectBlock(s.oreX, s.oreY, s.oreZ);
  }
}

function stageShot(name) {
  shotMode = true;
  resetRun();
  document.body.classList.add('shot');
  mode = 'play';

  if (name === 'cover') {
    collectSites(3);
    placeBridge([69, 70, 71, 72, 73], [44, 45], 22);
    const cells = [
      ...crackColumn(22, 48), ...crackColumn(20, 40), ...crackColumn(44, 70),
      ...crackColumn(54, 67), ...crackColumn(68, 44), ...crackColumn(62, 30),
      ...crackColumn(30, 65), ...crackColumn(46, 27), ...crackColumn(38, 69),
      ...crackColumn(50, 69), ...crackColumn(26, 58), ...crackColumn(64, 38),
    ];
    crumble.showCracks(cells, 0.72);
    player.setPosition(44.5, 25.2, 58.2);
    player.setLook(0.35, -0.12);
    player.run.score = 340;
    time = 42;
    renderer.setCinematic({ x: 55, y: 33, z: 92 }, { x: 55, y: 18, z: 48 }, 58);
    renderer.placeAvatar(player, false);
  } else if (name === 'play') {
    collectSites(4);
    const px = 44;
    const pz = 31;
    const py = world.topSolid(px, pz) + 1.02;
    player.setPosition(px + 0.5, py, pz + 0.5);
    player.setLook(0, -0.14);
    player.run.selected = 2;
    player.run.score = 480;
    time = 51;
    for (const [x, y, z] of [[44, 21, 29], [44, 20, 29], [43, 21, 30], [45, 21, 30]]) world.set(x, y, z, 0);
    placeBridge([44, 45], [27, 26, 25, 24], 21);
    const cells = [
      ...crackColumn(43, 28, 3), ...crackColumn(46, 28, 3), ...crackColumn(45, 27, 2),
    ];
    crumble.showCracks(cells, 0.75);
    renderer.rebuildDirty();
    renderer.setCinematic({ x: 47, y: 25.5, z: 37 }, { x: 44, y: 23, z: 26 }, 58);
    renderer.highlight({ x: 44, y: 21, z: 27 });
    renderer.placeAvatar(player, true);
  } else if (name === 'drift') {
    collectSites(7);
    placeBridge([69, 70, 71, 72, 73], [44, 45], 22);
    player.setPosition(73.5, 23.02, 44.5);
    player.setLook(-Math.PI / 2, -0.1);
    player.run.selected = 2;
    player.run.score = 860;
    time = 96;
    crumble.reset();
    crumble.state.nextIn = 6.2;
    renderer.setCinematic({ x: 69, y: 27, z: 54 }, { x: 79, y: 20.5, z: 43.5 }, 54);
    renderer.placeAvatar(player, true);
  } else if (name === 'win') {
    collectSites(12);
    crumble.stop();
    player.setPosition(44.5, 25.2, 58.2);
    player.setLook(0.35, -0.12);
    player.run.score = 1520;
    time = 166;
    mode = 'won';
    renderer.setCinematic({ x: 50, y: 34, z: 98 }, { x: 58, y: 17, z: 48 }, 54);
    renderer.placeAvatar(player, false);
    hud.setMode('won');
    hud.endStats(hudData());
  }

  effects.syncCrystals(sunstones.sites);
  effects.syncCracks(crumble.state.cracking, crumble.state.active ? 0.8 : 0, 0);
  renderer.rebuildDirty();
  hud.setMode(name === 'win' ? 'won' : 'play');
  if (name === 'win') hud.endStats(hudData());
  hud.update(hudData());
  renderShot();
}

function renderShot() {
  // Paint synchronously: a hidden preview tab pauses requestAnimationFrame, and a
  // screenshot still needs a finished frame.
  for (let i = 0; i < 3; i++) {
    effects.updateCrystals(performance.now() / 1000, sunstones.sites);
    renderer.render();
  }
  hud.update(hudData());
  window.__shotReady = true;
  requestAnimationFrame(() => renderer.render());
}

// ------------------------------------------------------------------ boot

hud.onStart(startRun);
hud.onAgain(startRun);
window.addEventListener('resize', () => renderer.resize());

resetRun();
if (shot) {
  stageShot(shot);
} else {
  hud.setMode('title');
  hud.update(hudData());
  if (!loopStarted) {
    loopStarted = true;
    requestAnimationFrame(loop);
  }
}
