# Deep Field

[![make.fun space exploration](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Thai-ji/deep-field-space-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Thai-ji/deep-field-space-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A small space-survey game for the browser, made for the *Make the best space exploration game*
competition. One run takes about a minute: fly between seven charted sites, scan three of them,
and get your ship back to Kepler before the fuel runs out.

## Play

Open `game/index.html` from any static file server (no build step, no network calls):

```
python -m http.server 8000 --directory game
# then open http://127.0.0.1:8000/
```

Click a star that has a lane to your ship to fly there. A first scan pays salvage fuel — the
further the site, the bigger the find. Three scans plus a return to Kepler completes the survey.
Running dry with no affordable lane ends the run. `R` starts a new run, `Space` or `Esc` closes a
scan card.

The frame is a fixed 960×480 logical canvas, scaled to fit the window.

## Build the submission

`main.ts` copies `game/` and `screenshots/` into the output directory and writes `dossier.json`
(handed to the judges instead of the game running):

```
MAKEFUN_OUTPUT_DIR=/tmp/deep-field-out node main.ts
```

Node 22.18 or newer, no dependencies. `shots.json` lists the three screenshots and the `?shot=`
state each one is taken in (`cover`, `scan`, `end`).

## Layout

```
main.ts                    entry point: copies the game, writes dossier.json
vendor/makefun-game.ts     competition harness, unmodified
game/index.html            the page
game/src/theme.js          palette, type scale, the 960x480 frame
game/src/map.js            the seven sites, the lanes and their fuel costs
game/src/world.js          rules: fuel, salvage, scans, win and strand
game/src/render.js         every pixel of the chart, the panel and the scan card
game/src/shots.js          the three states the screenshots are taken in
game/src/main.js           boot, click/keyboard input, the frame loop
screenshots/               1-cover.jpg, 2-scan.jpg, 3-end.jpg
shots.json                 screenshot list for the capture tool
```
