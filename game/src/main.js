// CHAINSMITH — bootstrap: input, the forge clock, screenshot staging and
// the in-page self-test. The rules live in engine.js; the screen in render.js.
import { ChainForge, SEED_WORDS, isLoopWord, ROUND_SECONDS } from './engine.js';
import { buildDictionary } from './engine.js';
import { buildLetterPad, renderAll, feedback, showStart, showEnd } from './render.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 0);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

const DICT = buildDictionary();
let best = Number(localStorage.getItem('chainsmith-best') || 0);
let game = null;
let timerId = null;
let frozen = false; // screenshot staging freezes the clock

function pickSeed() {
  if (seedParam > 0) return SEED_WORDS[(seedParam - 1) % SEED_WORDS.length];
  return SEED_WORDS[Math.floor(Math.random() * SEED_WORDS.length)];
}

function newRound() {
  game = new ChainForge(pickSeed(), DICT);
  $('word-input').value = '';
  feedback('', '');
  renderAll(game, best);
}

function startClock() {
  stopClock();
  timerId = setInterval(() => {
    if (frozen || !game || game.status !== 'playing') return;
    game.tick(0.1);
    renderAll(game, best);
    if (game.status === 'over') endRound();
  }, 100);
}

function stopClock() {
  if (timerId !== null) clearInterval(timerId);
  timerId = null;
}

function endRound() {
  stopClock();
  if (game.score > best) {
    best = game.score;
    localStorage.setItem('chainsmith-best', String(best));
  }
  renderAll(game, best);
  showEnd(game, best);
}

function describeFailure(reason, word) {
  switch (reason) {
    case 'too-short': return `"${word.toUpperCase()}" is too short — at least 3 letters. −3s.`;
    case 'not-a-word': return `"${word.toUpperCase()}" is not in the forge book. −3s.`;
    case 'wrong-letter': return `"${word.toUpperCase()}" must start with ${game.requiredLetter().toUpperCase()}. −3s.`;
    case 'already-used': return `"${word.toUpperCase()}" was already forged. −3s.`;
    default: return 'That word does not forge. −3s.';
  }
}

function forgeWord(raw) {
  if (!game || game.status !== 'playing') return;
  const word = String(raw || '').trim().toLowerCase();
  if (!word) return;
  const res = game.submit(word);
  $('word-input').value = '';
  if (!res.ok) {
    feedback(describeFailure(res.reason, word), 'bad');
    $('word-input').classList.add('bad');
    setTimeout(() => $('word-input').classList.remove('bad'), 350);
  } else {
    const bits = [`${word.toUpperCase()} forged! +${res.points} pts`];
    if (res.events.includes('loop')) bits.push('🔁 LOOP! +50, +5s');
    if (res.events.includes('daredevil')) bits.push('😈 DAREDEVIL! +25 — next link is WILD');
    if (res.events.includes('commission')) bits.push('⭐ COMMISSION SOLVED! +100, +5s');
    if (game.commission && !res.events.includes('commission')) {
      bits.push(`Commission open: ${game.commission.clue}`);
    }
    feedback(bits.join(' · '), res.events.length ? 'bonus' : 'good');
    if (game.status === 'over') endRound();
  }
  renderAll(game, best);
  $('word-input').focus();
}

function useHint() {
  if (!game || game.status !== 'playing') return;
  const word = game.hint();
  if (!word) {
    feedback('No hint left for this link — try any word!', 'bad');
    return;
  }
  game.score = Math.max(0, game.score - 15);
  const letter = game.requiredLetter();
  feedback(
    letter
      ? `Hint (−15 pts): try ${word.toUpperCase()} — it starts with ${letter.toUpperCase()}.`
      : `Hint (−15 pts): any word works — try ${word.toUpperCase()}.`,
    'good',
  );
  renderAll(game, best);
  $('word-input').focus();
}

// ---- wiring ----
buildLetterPad((letter) => {
  const input = $('word-input');
  input.value = (input.value + letter).toUpperCase().slice(0, 24);
  input.focus();
});
$('word-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') forgeWord(e.target.value);
});
$('forge-btn').addEventListener('click', () => forgeWord($('word-input').value));
$('hint-btn').addEventListener('click', useHint);
$('start-btn').addEventListener('click', () => {
  $('screen-start').classList.add('hidden');
  newRound();
  startClock();
  $('word-input').focus();
});
$('again-btn').addEventListener('click', () => {
  $('screen-end').classList.add('hidden');
  newRound();
  startClock();
  $('word-input').focus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    if (!$('screen-end').classList.contains('hidden')) $('again-btn').click();
  }
});

// ---- screenshot staging: ?shot=start|play|loop|end&seed=1 ----
function stageShot(name) {
  frozen = true;
  newRound();
  $('screen-start').classList.add('hidden');
  $('screen-end').classList.add('hidden');
  const chain = ['eagle', 'echo', 'ocean', 'nest', 'tiger'];
  if (name === 'start') {
    frozen = false;
    showStart();
    return;
  }
  for (const w of chain) game.submit(w);
  game.timeLeft = 62;
  renderAll(game, best);
  if (name === 'loop') {
    const res = game.submit('radar');
    feedback('RADAR forged! 🔁 LOOP! +50, +5s', 'bonus');
    game.timeLeft = 67;
    renderAll(game, best);
    return;
  }
  if (name === 'end') {
    for (const w of ['rainbow', 'window', 'wolf', 'flame', 'ember', 'rocket', 'table', 'east', 'tree', 'eagle']) {
      if (game.status === 'playing') game.submit(w);
    }
    game.timeLeft = 0;
    game.status = 'over';
    if (game.score > best) best = game.score;
    renderAll(game, best);
    showEnd(game, best);
    return;
  }
  // 'play'
  feedback('TIGER forged! · Commission open: “A quiet hall where books live on shelves”', 'good');
}

// ---- in-page self-test: ?selftest=1 runs the engine's assertions ----
function runSelfTest() {
  const lines = [];
  let passed = 0;
  const check = (name, cond, detail = '') => {
    lines.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
    if (cond) passed += 1;
  };
  const dict = DICT;
  const g = new ChainForge('forge', dict);
  check('seed word is FORGE, required letter is E', g.current === 'forge' && g.requiredLetter() === 'e');
  const r1 = g.submit('eagle');
  check('EAGLE forges after FORGE', r1.ok === true, `+${r1.points} pts`);
  check('EAGLE is a loop word (+50, +5s)', r1.events.includes('loop') && r1.points >= 100);
  const r2 = g.submit('tiger');
  check('TIGER rejected: must start with E', r2.ok === false && r2.reason === 'wrong-letter');
  const r3 = g.submit('zzzqq');
  check('ZZZQQ rejected: not in the forge book', r3.ok === false && r3.reason === 'not-a-word');
  const r4 = g.submit('eagle');
  check('EAGLE rejected twice: already used', r4.ok === false && r4.reason === 'already-used');
  const r5 = g.submit('echo');
  check('ECHO forges after EAGLE', r5.ok === true);
  const g2 = new ChainForge('wolf', dict);
  const r6 = g2.submit('fox');
  check('FOX is a daredevil finish (+25)', r6.ok === true && r6.events.includes('daredevil'));
  check('after FOX the link is WILD', g2.requiredLetter() === null);
  const r7 = g2.submit('apple');
  check('APPLE forges on a wild link', r7.ok === true);
  const g3 = new ChainForge('forge', dict);
  g3.submit('eagle');
  g3.submit('ember');
  g3.submit('radar');
  check('streak multiplier applies at 3 in a row', g3.streak === 3);
  g3._offerCommission();
  const cw = g3.commission.word;
  const before = g3.score;
  const r8 = g3.submit(cw);
  check('commission word forges with +100', r8.ok === true && r8.isCommission === true && r8.points >= 100, `word=${cw.toUpperCase()}`);
  const g4 = new ChainForge('forge', dict);
  const hint = g4.hint();
  check('hint returns a valid E word', typeof hint === 'string' && hint[0] === 'e' && dict.has(hint), `hint=${String(hint).toUpperCase()}`);
  check('isLoopWord: LEVEL yes, EAGLE yes, TIGER no', isLoopWord('level') && isLoopWord('eagle') && !isLoopWord('tiger'));
  check('every seed word is in the forge book', SEED_WORDS.every((w) => dict.has(w)), SEED_WORDS.join(', '));
  const total = lines.length;
  const title = `SELFTEST ${passed}/${total} ${passed === total ? 'PASS' : 'FAIL'}`;
  document.title = title;
  const el = $('selftest');
  el.classList.remove('hidden');
  el.innerHTML = `<h2>${title}</h2>` + lines.map((l) =>
    `<div class="${l.startsWith('PASS') ? 'pass' : 'fail'}">${l}</div>`).join('');
  $('screen-start').classList.add('hidden');
}

// ---- boot ----
if (selftest) {
  runSelfTest();
} else if (shot) {
  stageShot(shot);
} else {
  newRound();
  showStart();
}
