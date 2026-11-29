// The DOM HUD: the sunstone counter and twelve pips, score/time/wave, the rim warning,
// the five-slot block bar, pickups and the title, win and fall screens. Large type and
// high contrast so a screenshot still reads when it is shrunk to a thumbnail.

import { blockLabel, blockAssets } from './blocks.js';
import { HOTBAR, SUNSTONE_TOTAL } from './config.js';

function fmtTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createHud() {
  const el = {
    crystals: document.getElementById('crystalCount'),
    pips: document.getElementById('pips'),
    score: document.getElementById('score'),
    timer: document.getElementById('timer'),
    wave: document.getElementById('waveNo'),
    warning: document.getElementById('warning'),
    warnTitle: document.getElementById('warnTitle'),
    warnTime: document.getElementById('warnTime'),
    hotbar: document.getElementById('hotbar'),
    toast: document.getElementById('toast'),
    title: document.getElementById('title'),
    end: document.getElementById('end'),
    endKicker: document.getElementById('endKicker'),
    endTitle: document.getElementById('endTitle'),
    endSub: document.getElementById('endSub'),
    endCrystals: document.getElementById('endCrystals'),
    endScore: document.getElementById('endScore'),
    endTime: document.getElementById('endTime'),
    startBtn: document.getElementById('startBtn'),
    againBtn: document.getElementById('againBtn'),
  };
  const slots = [];
  const swatches = blockAssets().swatches;

  for (let i = 0; i < SUNSTONE_TOTAL; i++) {
    const pip = document.createElement('i');
    el.pips.appendChild(pip);
  }

  HOTBAR.forEach((id, i) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.innerHTML = `<span class="num">${i + 1}</span><img class="swatch" alt="" src="${swatches[id]}"><span class="label">${blockLabel(id)}</span><span class="amount">0</span>`;
    el.hotbar.appendChild(slot);
    slots.push(slot);
  });

  let toastTimer = 0;
  function toast(text, ms = 1800) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.toast.classList.remove('show'), ms);
  }

  function setMode(mode) {
    document.body.classList.remove('mode-title', 'mode-play', 'mode-won', 'mode-lost');
    document.body.classList.add(`mode-${mode}`);
    el.title.classList.toggle('hidden', mode !== 'title');
    el.end.classList.toggle('hidden', mode !== 'won' && mode !== 'lost');
    if (mode !== 'won' && mode !== 'lost') el.end.classList.add('hidden');
    if (mode === 'won') {
      el.end.classList.remove('hidden');
      el.endKicker.textContent = '12 / 12 SUNSTONES';
      el.endTitle.innerHTML = 'ISLE<br>SECURED';
      el.endSub.textContent = 'Every sunstone is in your hands. The edge can keep falling.';
    } else if (mode === 'lost') {
      el.end.classList.remove('hidden');
      el.endKicker.textContent = 'THE EDGE TOOK YOU';
      el.endTitle.innerHTML = 'LOST TO<br>THE DUSK';
      el.endSub.textContent = 'You fell through the crumbling rim. The isle keeps its sunstones.';
    }
  }

  function update(data) {
    el.crystals.innerHTML = `${data.crystals} <em>/ ${SUNSTONE_TOTAL}</em>`;
    for (let i = 0; i < SUNSTONE_TOTAL; i++) {
      el.pips.children[i].classList.toggle('on', i < data.crystals);
    }
    el.score.textContent = data.score.toLocaleString('en-US');
    el.timer.textContent = fmtTime(data.time);
    el.wave.textContent = String(Math.max(1, data.warning.wave || 1));
    const w = data.warning;
    if (w.active) {
      el.warning.className = 'warn' + (w.timeToFall <= 1.15 ? ' urgent' : '');
      el.warnTitle.textContent = 'RIM CRACKING';
      el.warnTime.textContent = `${Math.max(0, w.timeToFall).toFixed(1)}s`;
    } else {
      const urgent = w.nextIn <= 3;
      el.warning.className = 'calm' + (urgent ? ' warn' : '');
      el.warnTitle.textContent = 'NEXT WAVE';
      el.warnTime.textContent = `${Math.ceil(w.nextIn)}s`;
    }
    HOTBAR.forEach((id, i) => {
      const slot = slots[i];
      slot.classList.toggle('sel', i === data.selected);
      slot.querySelector('.amount').textContent = String(data.inventory[id] ?? 0);
    });
  }

  function endStats(data) {
    el.endCrystals.textContent = `${data.crystals} / ${SUNSTONE_TOTAL}`;
    el.endScore.textContent = data.score.toLocaleString('en-US');
    el.endTime.textContent = fmtTime(data.time);
  }

  function shotUI(name) {
    document.body.classList.add('shot');
    if (name === 'win') {
      setMode('won');
    } else {
      setMode('play');
    }
  }

  function onStart(fn) {
    el.startBtn.addEventListener('click', fn);
  }
  function onAgain(fn) {
    el.againBtn.addEventListener('click', fn);
  }

  return { update, setMode, endStats, toast, shotUI, onStart, onAgain, el };
}
