# chainsmith-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lebahclipper/chainsmith-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lebahclipper/chainsmith-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**CHAINSMITH** — a complete word game that runs offline in a desktop browser
from its own files. Forge words into a chain: every word you play must start
with the last letter of the word on the anvil, against a 90-second forge clock.

## The twist

The chain is the game — and every link has a trick worth hunting for:

- **LOOP word** — a word that starts *and* ends with the same letter, like
  RADAR or LEVEL: **+50 pts, +5s**.
- **DAREDEVIL finish** — end a word in J, Q, X or Z for **+25 pts**, and the
  next link turns **WILD**: any word counts, because almost no word starts
  with those letters.
- **MASTER COMMISSION** — every 5 forged words the forge posts a clue
  ("A quiet hall where books live on shelves"). Answer it — the chain rule
  is waived — for **+100 pts, +5s**.
- **STREAK** — consecutive valid words multiply points: ×1.5 from 3 in a
  row, ×2 from 6. A wrong word breaks the streak and costs 3 seconds.
- Every valid word adds **+2s** to the clock. When it hits zero, the round ends.

## How it plays

- **Type** a word and press **Enter**, or tap the letters on the pad and hit
  FORGE. **HINT** shows one valid word for the current link (−15 pts).
- The forge book holds 2,100+ common words, so the chain can run long — but
  every word can be used only once per round.
- **R** restarts after a round. Best score is kept on the machine.

## Play it

No build step, no network. Serve `game/` with any static server and open it:

```bash
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Screenshot staging (deterministic states used for the entry's screenshots):

```bash
# open http://localhost:8080/?shot=start&seed=1   — title + how-to-play
# open http://localhost:8080/?shot=play&seed=1    — a round in progress
# open http://localhost:8080/?shot=loop&seed=1    — a LOOP! bonus moment
# open http://localhost:8080/?shot=end&seed=1     — the end-of-round screen
# open http://localhost:8080/?selftest=1           — in-page engine self-test
```

## Hand it in

Requires Node.js 22.18 or later.

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and
writes `dossier.json` with the vendored make.fun library.

Entered on [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — competition `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`.
