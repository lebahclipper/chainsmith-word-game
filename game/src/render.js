// CHAINSMITH — DOM rendering: every visible number, word and banner the
// player sees, driven from the ChainForge engine state. No game logic here.
import { ROUND_SECONDS } from './engine.js';

const $ = (id) => document.getElementById(id);

const PAD_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** Build the on-screen letter pad; onKey(letter) fires for each tap. */
export function buildLetterPad(onKey) {
  const pad = $('letter-pad');
  pad.innerHTML = '';
  for (const row of PAD_ROWS) {
    const div = document.createElement('div');
    div.className = 'pad-row';
    for (const ch of row) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pad-key';
      b.textContent = ch;
      b.dataset.letter = ch.toLowerCase();
      b.addEventListener('click', () => onKey(ch.toLowerCase()));
      div.appendChild(b);
    }
    pad.appendChild(div);
  }
}

/** Highlight the required letter on the pad (wild links highlight none). */
export function markRequiredLetter(letter) {
  for (const b of document.querySelectorAll('.pad-key')) {
    b.classList.toggle('required', letter !== null && b.dataset.letter === letter);
  }
}

export function renderAll(game, best) {
  $('score').textContent = String(game.score);
  $('best').textContent = String(best);
  $('forged-count').textContent = String(game.forged);
  $('streak').textContent = String(game.streak);
  $('multiplier').textContent =
    game.streak >= 6 ? '×2 points!' : game.streak >= 3 ? '×1.5 points!' : '';

  const pct = Math.max(0, Math.min(100, (game.timeLeft / ROUND_SECONDS) * 100));
  const fill = $('timer-fill');
  fill.style.width = `${pct}%`;
  fill.classList.toggle('low', game.timeLeft <= 15);
  $('timer-text').textContent = `${Math.ceil(game.timeLeft)}s`;

  $('anvil-word').textContent = game.current.toUpperCase();
  const badge = $('required-badge');
  const letter = game.requiredLetter();
  if (letter === null) {
    badge.textContent = 'WILD LETTER — any word counts!';
    badge.classList.add('wild');
  } else {
    badge.innerHTML = `Next word must start with <b>${letter.toUpperCase()}</b>`;
    badge.classList.remove('wild');
  }
  markRequiredLetter(letter);

  const comm = $('commission');
  if (game.commission) {
    comm.classList.remove('hidden');
    $('commission-clue').textContent = `“${game.commission.clue}”`;
  } else {
    comm.classList.add('hidden');
  }

  const strip = $('chain-strip');
  strip.innerHTML = '';
  const tail = game.tail(8);
  tail.forEach((w, i) => {
    if (i > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      strip.appendChild(arrow);
    }
    const chip = document.createElement('span');
    chip.className = 'chain-word';
    chip.textContent = w.toUpperCase();
    if (w.length >= 3 && w[0] === w[w.length - 1]) chip.classList.add('loop');
    if (i === tail.length - 1) chip.classList.add('current');
    strip.appendChild(chip);
  });
  if (game.chain.length > 8) {
    const more = document.createElement('span');
    more.className = 'chain-word';
    more.textContent = `+${game.chain.length - 8} more`;
    strip.appendChild(more);
  }
}

/** Show a one-line verdict under the input. kind: good | bad | bonus | ''. */
export function feedback(text, kind = '') {
  const el = $('feedback');
  el.textContent = text;
  el.className = `feedback ${kind}`;
}

export function showStart() {
  $('screen-start').classList.remove('hidden');
  $('screen-end').classList.add('hidden');
}

export function showEnd(game, best) {
  $('screen-end').classList.remove('hidden');
  $('screen-start').classList.add('hidden');
  $('end-score').textContent = String(game.score);
  const rows = [
    ['Words forged', game.forged],
    ['Longest word', game.longest.toUpperCase()],
    ['Best loop word', game.bestLoop ? game.bestLoop.toUpperCase() : '—'],
    ['Best streak', game.bestStreak],
    ['Loop words', game.loops],
    ['Daredevil finishes', game.daredevils],
    ['Commissions solved', `${game.commissionsDone}/${game.commissionsOffered}`],
    ['Best score', best],
  ];
  $('end-stats').innerHTML = rows
    .map(([k, v]) => `<div>${k}<b>${v}</b></div>`)
    .join('');
  $('end-chain').textContent =
    'Chain: ' + game.chain.map((w) => w.toUpperCase()).join(' → ');
}
