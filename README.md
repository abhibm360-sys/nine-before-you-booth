# Nine Before You

A booth game for a queue. Light 27 lanterns as fast as you can while the ghosts of the last nine players race you, live. When you finish, you become a ghost, and the next nine people have to beat you.

A run takes between 10 and 28 seconds. There is no menu and no tutorial: the first lantern is the start button.

## Why ghosts

At a booth most people spend their time waiting. Here the queue is the opponent: whoever has just played watches their own ghost run against a stranger, and whoever comes next already knows whom they want to beat.

## What the crowd sees

- **The sky fills up.** Every player leaves 27 lanterns in the sky, for the whole day. The first ones hang close by; later in the day they become a river of lights. The counter under the best times says how many there are.
- **Your lantern goes up.** After the run a big lantern with your three letters rises over the booth.
- **Overtaking shows.** A ghost you pass spins, shrinks and falls back with a sad face. One that passes you says so.
- **The flame shows your form.** Quick lanterns in a row turn it from orange to gold, blue and violet, and the music gets fuller. A miss cools it. It never changes the time.
- **Photo finish.** Before the numbers comes one line: your place, and the gap to the nearest ghost in hundredths.

## What it trains

Every course has three verses of nine lanterns, one for each part of aiming:

| Verse | Lanterns | Skill |
|---|---|---|
| 1 | far apart and big | Flick |
| 2 | close together and small | Precision |
| 3 | drifting | Tracking |

A miss puts the flame out for 0.3 seconds, so clicking wildly never pays. After the run the card shows the time, the place among ten, a score for each skill, and one tip taken from the player's own mouse path.

Each day has its own course. The generator only accepts courses of the same measured difficulty (Fitts' law, 67 bits within 0.6), so Tuesday's record is as good as Monday's.

## Run a booth

You need one laptop with a mouse. A second monitor is optional, and so is the network: after the build the whole game is one HTML file that opens from disk.

1. `npm install`, then `npm run build`.
2. Open `dist/one/index.html` in Chrome or Edge.
3. Hold **Booth** in the corner for a second (a click does nothing, so that players stay out). There you set the runs for each player, the sound and full screen, and open the board on a second screen.
4. Drag the board window to the second monitor. It shows the race as it happens and the ten best of the day.

Between players nothing has to be done. If somebody walks away, the game resets itself: after 7 seconds in the middle of a run, and after 6 to 25 seconds on the cards.

The settings also tell how the day went: how many visitors played and when, the busiest hour, the fastest and the middle time, the average skills, how many walked away. **Save every visit as a file** writes one line per visit as a CSV, without names; **Save the ten fastest as a file** writes the list with the three letters. **Clear ghosts and scores** starts fresh. Three initials are all the game ever asks for, and they stay in that browser.

On a quiet morning nine house ghosts fill the queue, from about 10 to 27 seconds. Real players replace them one by one.

## At home

The same game has a second edition for the web, `dist/home/index.html`. There is no queue at home, so the queue is you: every run you finish becomes one of the next nine. **Dare a friend** copies a link that carries your whole run in 63 characters. Whoever opens it races your ghost on the course of that day. No server and no account are involved. On an upright phone the course lies on its side: across becomes down, the distances stay the same, so a ghost from a laptop can race a phone. **Options**, **Party** turns it back into the booth game for passing the mouse around.

## Code

No engine and no runtime dependency: canvas, Web Audio and plain JavaScript modules. The font and the bundler are the only packages.

```
src/core/   the game without a screen: course, run, ghosts, queue, flow, skill scores
src/view/   drawing and sound
src/main.js the booth loop
test/       tests for src/core
tools/      build, a real-mouse round, the booth test, the loudness check
```

`src/core` never touches the page, so a run can be replayed exactly in a test. A ghost is a mouse path at 40 samples a second plus the moment each lantern was lit.

| Command | What it does |
|---|---|
| `npm test` | checks, among other things, a course for every day of a year, exact ghost replays, full or broken storage and forged links |
| `npm run build` | writes `dist/web`, the single file for a booth `dist/one/index.html` and the one for the web `dist/home/index.html` |
| `node tools/trailer.mjs` | films the trailer frame by frame, with the game's own sound |
| `node tools/cover.mjs` | draws the cover pictures |
| `node tools/play.mjs` | plays a full round in a browser with a real mouse |
| `node tools/lock.mjs` | tries the lock on the booth settings with a real mouse and keyboard |
| `node tools/morning.mjs` | lets both screens run through midnight, and leaves the settings open |
| `node tools/sky.mjs` | pictures of the sky after 40 and 250 players |
| `node tools/soak.mjs 300` | sends 300 players through the booth, some of whom walk off mid-run |

The last booth test: 300 players, about three hours of booth time, 18 of them gone in the middle of a run, no errors, memory level at 2.7 MB.

For testing, `?day=2027-01-12` opens the course of another day and `?board=1` opens the second screen.

## How it was made

The log of the work with Junie, the JetBrains coding agent, is in [docs/how-it-was-made.md](docs/how-it-was-made.md), mistakes included.

## Licence

MIT, see [LICENSE](LICENSE). The typeface is Baloo 2, under the SIL Open Font License.
