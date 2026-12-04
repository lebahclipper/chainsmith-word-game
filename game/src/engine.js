// CHAINSMITH — the forge engine: pure word-chain logic, no DOM.
// A round is a timed word chain. The anvil holds a word; the player forges
// the next word, which must start with the anvil word's last letter. The
// twist is in the links themselves:
//   LOOP word — starts and ends with the same letter (RADAR, LEVEL):
//     +50 points and +5 seconds, the forge flashes.
//   DAREDEVIL finish — a word ending in J, Q, X or Z: +25 points, and the
//     next link becomes WILD, because almost no word starts with those.
//   WILD link — when the required letter is J, Q, X or Z, any word counts.
//   STREAK — consecutive valid words multiply the points (x1.5 at 3, x2 at 6).
//   MASTER COMMISSION — every 5 forged words the forge posts a clue: answer
//     it (the chain rule is waived) for +100 points and +5 seconds.
// A valid word also adds +2 seconds to the forge clock (capped at 90); a
// wrong word costs 3 seconds and breaks the streak.

import { WORDS, COMMISSIONS } from './words.js';

export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;
export const RARE_END = new Set(['j', 'q', 'x', 'z']);
export const SEED_WORDS = ['forge', 'ember', 'anvil', 'spark', 'flame', 'hammer', 'steel', 'iron'];

/** All words, lower-cased, as one lookup set. */
export function buildDictionary() {
  const set = new Set();
  for (const list of Object.values(WORDS)) for (const w of list) set.add(w);
  return set;
}

/** A word is a loop word when it starts and ends with the same letter. */
export function isLoopWord(word) {
  return word.length >= MIN_WORD && word[0] === word[word.length - 1];
}

/** A word is a daredevil finish when it ends in a rare letter. */
export function isDaredevil(word) {
  return RARE_END.has(word[word.length - 1]);
}

export class ChainForge {
  constructor(seedWord, dictionary = buildDictionary()) {
    this.dict = dictionary;
    this.seed = seedWord;
    this.reset();
  }

  reset() {
    this.current = this.seed; // the word on the anvil
    this.used = new Set([this.seed]);
    this.chain = [this.seed];
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.timeLeft = ROUND_SECONDS;
    this.forged = 0; // valid words forged this round
    this.loops = 0;
    this.daredevils = 0;
    this.commissionsDone = 0;
    this.commissionsOffered = 0;
    this.commission = null; // { word, clue } while one is posted
    this.longest = this.seed;
    this.bestLoop = '';
    this.status = 'playing'; // 'playing' | 'over'
    this.wild = false; // true when the required letter is rare
    this.molten = 0; // seconds of double points left (unused: streak covers it)
    this.lastEvents = [];
    this._updateWild();
  }

  /** The letter the next word must start with (null on a wild link). */
  requiredLetter() {
    if (this.wild) return null;
    return this.current[this.current.length - 1];
  }

  _updateWild() {
    const last = this.current[this.current.length - 1];
    this.wild = RARE_END.has(last);
  }

  _streakMultiplier() {
    if (this.streak >= 6) return 2;
    if (this.streak >= 3) return 1.5;
    return 1;
  }

  /** Offer the next commission (called after every 5th forged word). */
  _offerCommission() {
    const idx = this.commissionsOffered % COMMISSIONS.length;
    this.commission = COMMISSIONS[idx];
    this.commissionsOffered += 1;
  }

  /** Check a word against the chain rules without changing state. */
  validate(raw) {
    const word = String(raw || '').trim().toLowerCase();
    if (word.length < MIN_WORD) return { ok: false, reason: 'too-short', word };
    if (!this.dict.has(word)) return { ok: false, reason: 'not-a-word', word };
    if (this.used.has(word)) return { ok: false, reason: 'already-used', word };
    if (!this.wild && word[0] !== this.requiredLetter()) {
      return { ok: false, reason: 'wrong-letter', word };
    }
    return { ok: true, word };
  }

  /** Forge a word. Returns { ok, reason?, points, events[] }. */
  submit(raw) {
    if (this.status !== 'playing') return { ok: false, reason: 'not-playing' };
    const word = String(raw || '').trim().toLowerCase();
    this.lastEvents = [];

    // A commission answer waives the chain rule (but must be a real word).
    const isCommission = this.commission !== null && word === this.commission.word;
    if (!isCommission) {
      const v = this.validate(word);
      if (!v.ok) {
        this.streak = 0;
        this.timeLeft = Math.max(0, this.timeLeft - 3);
        if (this.timeLeft <= 0) this.status = 'over';
        return { ok: false, reason: v.reason, word };
      }
    } else if (this.used.has(word) || !this.dict.has(word)) {
      return { ok: false, reason: 'not-a-word', word };
    }

    const loop = isLoopWord(word);
    const daredevil = isDaredevil(word);
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    let points = Math.round(word.length * 10 * this._streakMultiplier());
    const events = [];
    if (loop) {
      points += 50;
      this.loops += 1;
      this.timeLeft = Math.min(ROUND_SECONDS, this.timeLeft + 5);
      events.push('loop');
      if (word.length >= this.bestLoop.length) this.bestLoop = word;
    }
    if (daredevil) {
      points += 25;
      this.daredevils += 1;
      events.push('daredevil');
    }
    if (isCommission) {
      points += 100;
      this.commissionsDone += 1;
      this.timeLeft = Math.min(ROUND_SECONDS, this.timeLeft + 5);
      events.push('commission');
      this.commission = null;
    }
    this.score += points;
    this.timeLeft = Math.min(ROUND_SECONDS, this.timeLeft + 2);
    this.used.add(word);
    this.chain.push(word);
    this.current = word;
    this.forged += 1;
    if (word.length > this.longest.length) this.longest = word;
    this._updateWild();
    this.lastEvents = events;
    if (this.forged % 5 === 0 && this.commission === null) this._offerCommission();
    return { ok: true, word, points, events, loop, daredevil, isCommission };
  }

  /** Suggest one unused valid word for the current link (or null). */
  hint() {
    const letter = this.requiredLetter();
    const pool = letter ? (WORDS[letter] ?? []) : [...this.dict];
    for (const w of pool) if (!this.used.has(w)) return w;
    return null;
  }

  /** Advance the forge clock by dt seconds. */
  tick(dt) {
    if (this.status !== 'playing') return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) this.status = 'over';
  }

  /** The last few forged words, oldest first, for the chain strip. */
  tail(n = 8) {
    return this.chain.slice(-n);
  }
}
