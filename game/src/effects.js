// Everything that moves on top of the blocks: the hot cracks racing across rim blocks,
// the twelve floating sunstone crystals with their halos and light beams, mining chips,
// falling debris and the campfire's glow. Materials are shared and small.

import { blockColor, blockHex } from './blocks.js';

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(48, 48, 2, 48, 48, 46);
  grad.addColorStop(0, 'rgba(255,246,205,1)');
  grad.addColorStop(0.22, 'rgba(255,196,105,0.92)');
  grad.addColorStop(0.55, 'rgba(255,132,50,0.34)');
  grad.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

function crackTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.lineCap = 'round';
  const paths = [
    [[4, 8], [18, 18], [24, 31], [38, 36], [41, 52]],
    [[60, 6], [49, 20], [46, 30], [55, 42]],
    [[30, 60], [28, 46], [17, 38], [8, 42]],
    [[12, 20], [21, 27], [22, 38]],
  ];
  for (const p of paths) {
    g.strokeStyle = 'rgba(255, 120, 40, .5)';
    g.lineWidth = 6;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.strokeStyle = '#ffd9a0';
    g.lineWidth = 2.2;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.strokeStyle = '#fff6dc';
    g.lineWidth = 0.9;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

export function createEffects(scene) {
  const glow = glowTexture();
  const crackMap = crackTexture();
  const crackMaterial = new THREE.MeshBasicMaterial({
    map: crackMap,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const crackGeometry = new THREE.BoxGeometry(1.015, 1.015, 1.015);
  const crackGlowMat = new THREE.SpriteMaterial({
    map: glow, color: 0xff7f36, transparent: true, opacity: 0.4,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const cracks = new Map();
  const crystalGroup = new THREE.Group();
  scene.add(crystalGroup);
  const particles = [];
  const particleGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
  const debrisGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34);
  const mats = new Map();
  let crystals = [];
  let campGlow = null;
  let campLight = null;

  function mat(color) {
    if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color }));
    return mats.get(color);
  }

  function syncCracks(cells, progress, time) {
    const wanted = new Set();
    for (const c of cells) wanted.add(`${c.x},${c.y},${c.z}`);
    for (const [key, item] of cracks) {
      if (!wanted.has(key)) {
        scene.remove(item.mesh);
        scene.remove(item.glow);
        cracks.delete(key);
      }
    }
    for (const c of cells) {
      const key = `${c.x},${c.y},${c.z}`;
      let item = cracks.get(key);
      if (!item) {
        const mesh = new THREE.Mesh(crackGeometry, crackMaterial);
        mesh.renderOrder = 3;
        scene.add(mesh);
        const glowSprite = new THREE.Sprite(crackGlowMat);
        glowSprite.scale.set(3.3, 3.3, 1);
        glowSprite.renderOrder = 2;
        scene.add(glowSprite);
        item = { mesh, glow: glowSprite };
        cracks.set(key, item);
      }
      item.mesh.position.set(c.x + 0.5, c.y + 0.5, c.z + 0.5);
      item.glow.position.set(c.x + 0.5, c.y + 0.5, c.z + 0.5);
      const pulse = 1 + Math.sin(time * 14 + c.x * 2.1 + c.z) * 0.012;
      item.mesh.scale.setScalar(pulse);
      item.glow.scale.setScalar(3.15 + Math.sin(time * 9 + c.x) * 0.24);
    }
    crackMaterial.opacity = 0.55 + progress * 0.45 + Math.sin(time * 16) * 0.08;
    crackGlowMat.opacity = 0.34 + progress * 0.34;
  }

  function clearCracks() {
    for (const [, item] of cracks) {
      scene.remove(item.mesh);
      scene.remove(item.glow);
    }
    cracks.clear();
  }

  function makeCrystal(site) {
    const group = new THREE.Group();
    group.position.set(site.x, site.y, site.z);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd27a }),
    );
    gem.scale.set(0.9, 1.5, 0.9);
    group.add(gem);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    core.scale.set(0.8, 1.3, 0.8);
    group.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow,
      color: 0xffa94f,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo.scale.set(4.4, 4.4, 1);
    group.add(halo);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.26, 4.6, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffa63c,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    beam.position.y = -2.2;
    group.add(beam);
    crystalGroup.add(group);
    return { group, gem, core, halo, beam, site };
  }

  function syncCrystals(sites) {
    for (const c of crystals) crystalGroup.remove(c.group);
    crystals = sites.map(makeCrystal);
    updateCrystals(0, sites);
  }

  function updateCrystals(time, sites) {
    for (let i = 0; i < crystals.length; i++) {
      const c = crystals[i];
      const site = sites[i] ?? c.site;
      const on = site && !site.collected;
      c.group.visible = !!on;
      if (!on) continue;
      c.group.position.y = site.y + Math.sin(time * 1.7 + site.phase) * 0.12;
      c.group.rotation.y = time * 1.05 + site.phase;
      const pulse = 1 + Math.sin(time * 2.6 + site.phase) * 0.09;
      c.halo.scale.set(4.4 * pulse, 4.4 * pulse, 1);
      c.beam.material.opacity = 0.3 + Math.sin(time * 2.1 + site.phase) * 0.07;
    }
  }

  function pushParticle(mesh, vx, vy, vz, life, gravity = 17) {
    if (particles.length > 220) {
      const old = particles.shift();
      scene.remove(old.mesh);
    }
    mesh.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
    particles.push({
      mesh, vx, vy, vz, life, max: life, gravity,
      rx: (Math.random() - 0.5) * 9,
      rz: (Math.random() - 0.5) * 9,
    });
    scene.add(mesh);
  }

  function burst(x, y, z, color, count = 9, spread = 3.2) {
    const base = blockHex(color);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(particleGeo, mat(base));
      mesh.position.set(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.7, z + (Math.random() - 0.5) * 0.7);
      pushParticle(mesh, (Math.random() - 0.5) * spread, Math.random() * spread + 1.4, (Math.random() - 0.5) * spread, 0.45 + Math.random() * 0.5, 16);
    }
  }

  function debris(x, y, z, color) {
    const mesh = new THREE.Mesh(debrisGeo, mat(blockHex(color)));
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    pushParticle(mesh, (Math.random() - 0.5) * 5.5, 1.5 + Math.random() * 4, (Math.random() - 0.5) * 5.5, 1.8 + Math.random() * 0.9, 20);
  }

  function crystalBurst(site) {
    for (let i = 0; i < 22; i++) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.07 + Math.random() * 0.08, 0),
        new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffc061 : 0xfff2c0 }),
      );
      mesh.position.set(site.x, site.y, site.z);
      pushParticle(mesh, (Math.random() - 0.5) * 7, Math.random() * 6 + 1.5, (Math.random() - 0.5) * 7, 0.8 + Math.random() * 0.8, 5);
    }
  }

  function camp(campPos) {
    campGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow,
      color: 0xff8a3c,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    campGlow.position.set(campPos.x + 0.5, campPos.y + 2.1, campPos.z + 0.5);
    campGlow.scale.set(6.4, 6.4, 1);
    scene.add(campGlow);
    campLight = new THREE.PointLight(0xff7a2e, 2.4, 16, 1.8);
    campLight.position.copy(campGlow.position);
    scene.add(campLight);
  }

  function update(time, dt) {
    if (campGlow) {
      const flicker = 1 + Math.sin(time * 11.3) * 0.06 + Math.sin(time * 23.7) * 0.04;
      campGlow.scale.set(6.4 * flicker, 6.4 * flicker, 1);
      campGlow.material.opacity = 0.7 + Math.sin(time * 9.1) * 0.12;
      if (campLight) campLight.intensity = 2.2 + Math.sin(time * 13.7) * 0.35;
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rx * dt;
      p.mesh.rotation.z += p.rz * dt;
      const k = Math.min(1, p.life / (p.max * 0.5));
      p.mesh.scale.setScalar(k);
    }
  }

  function clear() {
    clearCracks();
    for (const p of particles) scene.remove(p.mesh);
    particles.length = 0;
    for (const c of crystals) crystalGroup.remove(c.group);
    crystals = [];
    if (campGlow) { scene.remove(campGlow); campGlow = null; }
    if (campLight) { scene.remove(campLight); campLight = null; }
  }

  return {
    syncCracks, clearCracks, syncCrystals, updateCrystals, burst, debris,
    crystalBurst, camp, update, clear,
    get crystals() { return crystals; },
  };
}
