// The player: a small solid body that walks, jumps and steps up one block, looks with the
// mouse, aims with a voxel ray, mines the aimed block and places the chosen block against
// its face. It also owns the hotbar inventory and the score. Fall below the isle and you die.

import { AIR, DIRT, GRASS, HOTBAR, LANTERN, LEAVES, PLAYER, STONE, SUNSTONE, WOOD } from './config.js';

const MOUSE = 0.00225;

export function createPlayer(world) {
  const body = {
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    yaw: 0, pitch: 0,
    onGround: false,
    dead: false,
    walk: 0,
    airTime: 0,
    bob: 0,
  };
  const run = {
    score: 0,
    mined: 0,
    placed: 0,
    selected: 0,
    inventory: {},
    mineCooldown: 0,
    placeCooldown: 0,
  };
  let lastMine = false;
  let aimProvider = null;

  function reset() {
    const s = world.spawn;
    body.x = s.x;
    body.y = s.y;
    body.z = s.z;
    body.vx = 0;
    body.vy = 0;
    body.vz = 0;
    body.yaw = s.yaw;
    body.pitch = s.pitch;
    body.onGround = false;
    body.dead = false;
    body.walk = 0;
    body.airTime = 0;
    body.bob = 0;
    run.score = 0;
    run.mined = 0;
    run.placed = 0;
    run.selected = 0;
    run.mineCooldown = 0;
    run.placeCooldown = 0;
    run.inventory = { [DIRT]: 30, [STONE]: 30, [WOOD]: 30, [LEAVES]: 14, [SUNSTONE]: 5 };
    lastMine = false;
  }

  const half = PLAYER.width / 2;

  function collides(px, py, pz) {
    const x0 = Math.floor(px - half + 0.001);
    const x1 = Math.floor(px + half - 0.001);
    const y0 = Math.floor(py + 0.03);
    const y1 = Math.floor(py + PLAYER.height - 0.03);
    const z0 = Math.floor(pz - half + 0.001);
    const z1 = Math.floor(pz + half - 0.001);
    for (let y = y0; y <= y1; y++) {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) if (world.isSolid(x, y, z)) return true;
      }
    }
    return false;
  }

  function moveVertical(dy) {
    const steps = Math.max(1, Math.ceil(Math.abs(dy) / 0.16));
    const part = dy / steps;
    for (let i = 0; i < steps; i++) {
      body.y += part;
      if (collides(body.x, body.y, body.z)) {
        body.y -= part;
        if (part < 0) {
          body.onGround = true;
        }
        body.vy = 0;
        return;
      }
    }
  }

  function moveHorizontal(axis, amount, canStep) {
    if (amount === 0) return;
    const steps = Math.max(1, Math.ceil(Math.abs(amount) / 0.14));
    const part = amount / steps;
    for (let i = 0; i < steps; i++) {
      body[axis] += part;
      if (!collides(body.x, body.y, body.z)) continue;
      body[axis] -= part;
      // A one-block lip should not stop a walker: lift and retry while grounded.
      if (canStep && !collides(body.x, body.y + PLAYER.step, body.z)) {
        body.y += PLAYER.step;
        body[axis] += part;
        if (!collides(body.x, body.y, body.z)) return;
        body[axis] -= part;
        body.y -= PLAYER.step;
      }
      body[axis === 'x' ? 'vx' : 'vz'] = 0;
      return;
    }
  }

  function eye() {
    return { x: body.x, y: body.y + PLAYER.eye + body.bob, z: body.z };
  }

  function lookDir() {
    const cp = Math.cos(body.pitch);
    return {
      x: -Math.sin(body.yaw) * cp,
      y: Math.sin(body.pitch),
      z: -Math.cos(body.yaw) * cp,
    };
  }

  function aim() {
    if (aimProvider) {
      const ray = aimProvider();
      if (ray) return world.raycast(ray.origin, ray.dir, ray.reach ?? PLAYER.reach);
    }
    return world.raycast(eye(), lookDir(), PLAYER.reach);
  }

  function addInventory(id) {
    if (id === GRASS) id = DIRT;
    if (!(id in run.inventory)) run.inventory[id] = 0;
    run.inventory[id] += 1;
  }

  function overlapsPlayer(x, y, z) {
    return (
      x + 1 > body.x - half && x < body.x + half &&
      y + 1 > body.y && y < body.y + PLAYER.height &&
      z + 1 > body.z - half && z < body.z + half
    );
  }

  function mine() {
    if (run.mineCooldown > 0 || body.dead) return null;
    const hit = aim();
    if (!hit) return null;
    const id = world.get(hit.x, hit.y, hit.z);
    if (id === AIR) return null;
    world.set(hit.x, hit.y, hit.z, AIR);
    run.mineCooldown = 0.2;
    run.mined += 1;
    run.score += id === SUNSTONE ? 14 : 5;
    addInventory(id);
    return { ...hit, id };
  }

  function place() {
    if (run.placeCooldown > 0 || body.dead) return null;
    const id = HOTBAR[run.selected];
    if (!id) return null;
    if ((run.inventory[id] ?? 0) <= 0) return { empty: true, id };
    const hit = aim();
    if (!hit) return null;
    const x = hit.x + hit.nx;
    const y = hit.y + hit.ny;
    const z = hit.z + hit.nz;
    if (world.get(x, y, z) !== AIR) return null;
    if (overlapsPlayer(x, y, z)) return null;
    world.set(x, y, z, id);
    run.inventory[id] -= 1;
    run.placed += 1;
    run.score += 2;
    run.placeCooldown = 0.17;
    return { x, y, z, id };
  }

  function update(dt, input) {
    if (body.dead) return null;
    run.mineCooldown = Math.max(0, run.mineCooldown - dt);
    run.placeCooldown = Math.max(0, run.placeCooldown - dt);

    body.yaw -= input.lookX * MOUSE;
    body.pitch = Math.max(-1.45, Math.min(1.45, body.pitch - input.lookY * MOUSE));

    if (input.slot >= 0 && input.slot < HOTBAR.length) run.selected = input.slot;

    let f = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    let r = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (f !== 0 || r !== 0) {
      const len = Math.hypot(f, r);
      f /= len;
      r /= len;
    }
    const speed = input.sprint ? PLAYER.sprint : PLAYER.speed;
    const sin = Math.sin(body.yaw);
    const cos = Math.cos(body.yaw);
    const wantX = (-sin * f + cos * r) * speed;
    const wantZ = (-cos * f - sin * r) * speed;
    const accel = body.onGround ? 15 : 5;
    body.vx += (wantX - body.vx) * Math.min(1, accel * dt);
    body.vz += (wantZ - body.vz) * Math.min(1, accel * dt);

    if (body.onGround) body.airTime = 0;
    else body.airTime += dt;
    if (input.jump && (body.onGround || body.airTime < 0.11)) {
      body.vy = PLAYER.jump;
      body.onGround = false;
      body.airTime = 1;
    }

    body.vy = Math.max(-34, body.vy - PLAYER.gravity * dt);
    const grounded = body.onGround;
    body.onGround = false;
    moveHorizontal('x', body.vx * dt, grounded);
    moveHorizontal('z', body.vz * dt, grounded);
    moveVertical(body.vy * dt);
    if (body.onGround) body.vy = 0;

    const speedNow = Math.hypot(body.vx, body.vz);
    body.walk += speedNow * dt;
    body.bob = body.onGround ? Math.sin(body.walk * 2.5) * 0.028 : 0;

    if (body.y < 1.5) {
      body.dead = true;
      return { fell: true };
    }

    // Click mines one block; holding the button keeps biting at the rock.
    let mined = null;
    if (input.mine && run.mineCooldown <= 0) mined = mine();

    let placed = null;
    if (input.place) placed = place();
    return { mined, placed };
  }

  reset();

  return {
    body, run, reset, update, eye, lookDir, aim, mine, place,
    setAimProvider(fn) { aimProvider = fn; },
    get selectedId() { return HOTBAR[run.selected]; },
    get inventory() { return run.inventory; },
    setLook(yaw, pitch) { body.yaw = yaw; body.pitch = pitch; },
    setPosition(x, y, z) { body.x = x; body.y = y; body.z = z; body.vx = body.vy = body.vz = 0; },
    get dead() { return body.dead; },
    get score() { return run.score; },
  };
}
