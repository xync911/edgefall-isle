// The three.js side of Edgefall Isle: a deep indigo dusk sky with stars and a low moon,
// warm sunset and camp light, one merged mesh per 16x16 chunk built from the voxel data,
// a block-highlight box, a held block, and the cameras for play, title and screenshots.

import { blockAssets, faceTile, tileUV, blockHex } from './blocks.js';
import { MAIN, PLAYER, WORLD } from './config.js';

const FACES = [
  { dir: [-1, 0, 0], corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]], shade: 0.68, face: 'side' },
  { dir: [1, 0, 0], corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]], shade: 0.78, face: 'side' },
  { dir: [0, -1, 0], corners: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]], shade: 0.42, face: 'bottom' },
  { dir: [0, 1, 0], corners: [[0, 1, 0], [1, 1, 0], [0, 1, 1], [1, 1, 1]], shade: 1.0, face: 'top' },
  { dir: [0, 0, -1], corners: [[1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0]], shade: 0.72, face: 'side' },
  { dir: [0, 0, 1], corners: [[0, 1, 1], [1, 1, 1], [0, 0, 1], [1, 0, 1]], shade: 0.84, face: 'side' },
];

function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

function skyTexture() {
  return canvasTexture(32, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#04051a');
    grad.addColorStop(0.26, '#0d0f2e');
    grad.addColorStop(0.48, '#241c46');
    grad.addColorStop(0.64, '#4b2a52');
    grad.addColorStop(0.76, '#8e4555');
    grad.addColorStop(0.84, '#d17a4b');
    grad.addColorStop(0.9, '#6c3344');
    grad.addColorStop(1.0, '#120c22');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

function moonTexture() {
  return canvasTexture(160, 160, (g, w, h) => {
    const glow = g.createRadialGradient(80, 80, 22, 80, 80, 78);
    glow.addColorStop(0, 'rgba(255,246,220,.9)');
    glow.addColorStop(0.35, 'rgba(255,226,178,.32)');
    glow.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fdf1d5';
    g.beginPath();
    g.arc(80, 80, 28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(206,184,158,.5)';
    g.beginPath();
    g.arc(69, 70, 6, 0, Math.PI * 2);
    g.arc(91, 89, 4.5, 0, Math.PI * 2);
    g.arc(86, 66, 3.5, 0, Math.PI * 2);
    g.fill();
  });
}

export function createRenderer(canvas, world) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setClearColor(0x090820, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1b1738, 78, 215);

  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 500);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  // ---- sky, stars, moon, horizon ----
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(310, 40, 24),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  scene.add(sky);

  const starPos = [];
  for (let i = 0; i < 620; i++) {
    const a = Math.random() * Math.PI * 2;
    const y = Math.pow(Math.random(), 0.7) * 0.95 + 0.04;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const rad = 270;
    starPos.push(Math.cos(a) * r * rad, y * rad, Math.sin(a) * r * rad);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xcdd6ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false, depthWrite: false,
  }));
  scene.add(stars);

  const moon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: moonTexture(), transparent: true, depthWrite: false, fog: false,
  }));
  moon.position.set(150, 118, -160);
  moon.scale.set(62, 62, 1);
  scene.add(moon);

  const horizon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: canvasTexture(128, 128, (g) => {
      const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, 'rgba(255,176,96,.85)');
      grad.addColorStop(0.45, 'rgba(235,115,70,.28)');
      grad.addColorStop(1, 'rgba(120,50,90,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    }),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  horizon.position.set(120, 11, -55);
  horizon.scale.set(210, 132, 1);
  horizon.material.opacity = 0.58;
  scene.add(horizon);

  // ---- dusk lighting ----
  scene.add(new THREE.HemisphereLight(0x7372c4, 0x1b1030, 0.95));
  const sun = new THREE.DirectionalLight(0xffb27a, 1.2);
  sun.position.set(-62, 58, 26);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x6a74d6, 0.35);
  fill.position.set(50, 30, -70);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0x3a3460, 0.28));

  const lampLights = [];
  function syncLights() {
    for (const l of lampLights) scene.remove(l.light);
    lampLights.length = 0;
    for (const spec of world.lights) {
      const light = new THREE.PointLight(spec.color, spec.intensity, spec.distance, 1.8);
      light.position.set(spec.x, spec.y, spec.z);
      scene.add(light);
      lampLights.push({ light, base: spec.intensity, phase: spec.phase });
    }
  }

  // ---- block meshing ----
  const assets = blockAssets();
  const chunkMaterial = new THREE.MeshLambertMaterial({
    map: assets.map,
    emissiveMap: assets.emissiveMap,
    emissive: 0xffffff,
    emissiveIntensity: 0.9,
    vertexColors: true,
  });
  const chunks = new Map();
  const CH = WORLD.chunk;

  function buildGeometry(cx, cz) {
    const pos = [];
    const nor = [];
    const uv = [];
    const col = [];
    const index = [];
    const x0 = cx * CH;
    const z0 = cz * CH;
    for (let x = x0; x < Math.min(x0 + CH, WORLD.w); x++) {
      for (let z = z0; z < Math.min(z0 + CH, WORLD.d); z++) {
        for (let y = 0; y < WORLD.h; y++) {
          const id = world.get(x, y, z);
          if (id === 0) continue;
          const tint = id === 5 ? 0.86 : id === 10 ? 0.92 : 1;
          for (const f of FACES) {
            const nx = x + f.dir[0];
            const ny = y + f.dir[1];
            const nz = z + f.dir[2];
            if (world.isSolid(nx, ny, nz)) continue;
            const base = pos.length / 3;
            const [u0, v0, u1, v1] = tileUV(faceTile(id, f.face));
            const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
            for (let i = 0; i < 4; i++) {
              const c = f.corners[i];
              pos.push(x + c[0], y + c[1], z + c[2]);
              nor.push(f.dir[0], f.dir[1], f.dir[2]);
              uv.push(uvs[i][0], uvs[i][1]);
              const s = f.shade * tint;
              col.push(s, s, s);
            }
            // Wind each quad outward, whichever way its corners were listed.
            const a = new THREE.Vector3(...f.corners[0]);
            const b = new THREE.Vector3(...f.corners[1]);
            const c = new THREE.Vector3(...f.corners[2]);
            const cross = b.sub(a).cross(c.sub(a));
            const outward = cross.dot(new THREE.Vector3(...f.dir)) > 0;
            if (outward) index.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
            else index.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
          }
        }
      }
    }
    if (index.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(index);
    geo.computeBoundingSphere();
    return geo;
  }

  function buildChunk(cx, cz) {
    const key = `${cx},${cz}`;
    const old = chunks.get(key);
    if (old) {
      scene.remove(old);
      old.geometry.dispose();
      chunks.delete(key);
    }
    const geo = buildGeometry(cx, cz);
    if (!geo) return;
    const mesh = new THREE.Mesh(geo, chunkMaterial);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    chunks.set(key, mesh);
  }

  function rebuildAll() {
    for (const [, mesh] of chunks) {
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    chunks.clear();
    for (let cx = 0; cx < WORLD.w / CH; cx++) {
      for (let cz = 0; cz < WORLD.d / CH; cz++) buildChunk(cx, cz);
    }
    world.takeDirty();
  }

  function rebuildDirty() {
    for (const key of world.takeDirty()) {
      const [cx, cz] = key.split(',').map(Number);
      buildChunk(cx, cz);
    }
  }

  // ---- aim highlight and held block ----
  const aimBox = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
    new THREE.LineBasicMaterial({ color: 0xffe1a6, transparent: true, opacity: 0.95 }),
  );
  aimBox.visible = false;
  aimBox.renderOrder = 4;
  scene.add(aimBox);

  const heldMats = new Map();
  function heldMaterial(id) {
    if (!heldMats.has(id)) {
      const [u0, v0, u1, v1] = tileUV(faceTile(id, 'side'));
      const tex = assets.map.clone();
      tex.needsUpdate = true;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(u1 - u0, v1 - v0);
      tex.offset.set(u0, v0);
      heldMats.set(id, new THREE.MeshLambertMaterial({
        map: tex,
        color: 0xffffff,
        emissive: id === 6 ? 0x6a3410 : 0x000000,
      }));
    }
    return heldMats.get(id);
  }
  const held = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), heldMaterial(2));
  held.position.set(0.34, -0.31, -0.58);
  held.rotation.set(0.35, 0.7, 0.12);
  camera.add(held);

  // A small voxel explorer for the over-the-shoulder shots.
  const avatar = new THREE.Group();
  const avatarMat = (color) => new THREE.MeshLambertMaterial({ color });
  const part = (w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), avatarMat(color));
    m.position.set(x, y, z);
    avatar.add(m);
    return m;
  };
  part(0.58, 0.72, 0.36, 0x3b4677, 0, 0.95, 0);
  part(0.44, 0.44, 0.42, 0xd8a46b, 0, 1.57, 0);
  part(0.46, 0.12, 0.44, 0xffa84f, 0, 1.3, 0);
  part(0.16, 0.55, 0.2, 0x2b2540, -0.16, 0.32, 0);
  part(0.16, 0.55, 0.2, 0x2b2540, 0.16, 0.32, 0);
  part(0.16, 0.5, 0.22, 0x3b4677, -0.38, 0.98, 0);
  part(0.16, 0.5, 0.22, 0x3b4677, 0.38, 0.98, 0);
  part(0.38, 0.46, 0.22, 0x6a4a2e, 0, 1.02, 0.3);
  part(0.3, 0.08, 0.05, 0xffca72, 0, 1.61, -0.23);
  const handBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), heldMaterial(4));
  handBlock.position.set(0.45, 0.98, -0.2);
  handBlock.rotation.set(0.3, 0.6, 0);
  avatar.add(handBlock);
  avatar.visible = false;
  scene.add(avatar);

  function placeAvatar(player, visible) {
    avatar.visible = visible;
    if (!visible) return;
    avatar.position.set(player.body.x, player.body.y, player.body.z);
    avatar.rotation.y = player.body.yaw;
  }

  const CAM_DIST = 5.2;
  const CAM_SHOULDER = -0.5;
  const CAM_LIFT = 1.05;
  let chaseReady = false;

  function follow(player, dt) {
    const eye = player.eye();
    const dir = player.lookDir();
    const rightX = Math.cos(player.body.yaw);
    const rightZ = -Math.sin(player.body.yaw);
    const desired = new THREE.Vector3(
      eye.x - dir.x * CAM_DIST + rightX * CAM_SHOULDER,
      Math.max(player.body.y + 0.9, eye.y - dir.y * CAM_DIST + CAM_LIFT),
      eye.z - dir.z * CAM_DIST + rightZ * CAM_SHOULDER,
    );

    // Keep the chase camera out of trunks, leaves and the rim.
    let spot = desired;
    for (let i = 1; i <= 10; i++) {
      const p = new THREE.Vector3(eye.x, eye.y, eye.z).lerp(desired, i / 10);
      if (world.isSolid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) {
        spot = new THREE.Vector3(eye.x, eye.y, eye.z).lerp(desired, Math.max(0.32, (i - 1) / 10));
        break;
      }
    }

    if (!chaseReady) camera.position.copy(spot);
    else camera.position.lerp(spot, 1 - Math.exp(-12 * dt));
    chaseReady = true;
    camera.lookAt(camera.position.x + dir.x, camera.position.y + dir.y, camera.position.z + dir.z);
    if (camera.fov !== 68) {
      camera.fov = 68;
      camera.updateProjectionMatrix();
    }
    held.visible = false;
  }

  function aimRay() {
    camera.updateMatrixWorld();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    return {
      origin: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      dir: { x: dir.x, y: dir.y, z: dir.z },
      reach: PLAYER.reach + CAM_DIST,
    };
  }

  function setCinematic(pos, target, fov = 48) {
    camera.position.set(pos.x, pos.y, pos.z);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(target.x, target.y, target.z);
    held.visible = false;
    aimBox.visible = false;
    chaseReady = false;
  }

  function titleCamera(time) {
    setCinematic(
      { x: 2 + Math.sin(time * 0.07) * 3.5, y: 40 + Math.sin(time * 0.11) * 1.2, z: 100 },
      { x: 28, y: 17.5, z: 47 },
      50,
    );
  }

  function aimAt(hit) {
    if (!hit) {
      aimBox.visible = false;
      return;
    }
    aimBox.visible = true;
    aimBox.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
  }

  function highlight(pos) {
    if (!pos) return;
    aimBox.visible = true;
    aimBox.position.set(pos.x + 0.5, pos.y + 0.5, pos.z + 0.5);
  }

  function updateLights(time) {
    for (const l of lampLights) {
      l.light.intensity = l.base * (0.94 + Math.sin(time * 9 + l.phase) * 0.06);
    }
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  function render() {
    renderer.render(scene, camera);
  }

  rebuildAll();
  syncLights();

  return {
    renderer, scene, camera,
    rebuildAll, rebuildDirty, syncLights,
    follow, setCinematic, titleCamera, aimAt, aimRay, highlight, placeAvatar,
    updateLights, resize, render,
  };
}
