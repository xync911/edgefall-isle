// Keyboard and pointer-lock mouse input. WASD moves, space jumps, shift sprints,
// left click mines, right click places, 1-5 or the wheel chooses a block, R restarts.
// Clicking the canvas locks the pointer so the mouse looks around.

export function createInput(canvas, { onRestart } = {}) {
  const keys = new Set();
  let lookX = 0;
  let lookY = 0;
  let mine = false;
  let minePressed = false;
  let placePressed = false;
  let slot = -1;
  let currentSlot = 0;
  let locked = false;

  function requestLock() {
    if (document.pointerLockElement !== canvas) {
      const p = canvas.requestPointerLock?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }

  function exitLock() {
    if (document.pointerLockElement) document.exitPointerLock?.();
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) {
      keys.add(e.code);
      return;
    }
    keys.add(e.code);
    if (e.code === 'KeyR') {
      e.preventDefault();
      onRestart?.();
    }
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= 5) {
        currentSlot = n - 1;
        slot = currentSlot;
      }
    }
    if (e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('click', () => {
    if (!locked) requestLock();
  });

  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    if (!locked) {
      mine = false;
      minePressed = false;
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!locked) return;
    lookX += e.movementX || 0;
    lookY += e.movementY || 0;
  });

  document.addEventListener('mousedown', (e) => {
    if (!locked) return;
    if (e.button === 0) {
      mine = true;
      minePressed = true;
    } else if (e.button === 2) {
      placePressed = true;
    }
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) mine = false;
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) => {
    if (!locked) return;
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    currentSlot = (currentSlot + dir + 5) % 5;
    slot = currentSlot;
  }, { passive: false });

  function snapshot() {
    const snap = {
      forward: keys.has('KeyW') || keys.has('ArrowUp'),
      back: keys.has('KeyS') || keys.has('ArrowDown'),
      left: keys.has('KeyA') || keys.has('ArrowLeft'),
      right: keys.has('KeyD') || keys.has('ArrowRight'),
      jump: keys.has('Space'),
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      mine,
      minePressed,
      place: placePressed,
      slot,
      lookX,
      lookY,
    };
    lookX = 0;
    lookY = 0;
    minePressed = false;
    placePressed = false;
    slot = -1;
    return snap;
  }

  return {
    snapshot, requestLock, exitLock,
    get locked() { return locked; },
    clearKeys() { keys.clear(); },
  };
}
