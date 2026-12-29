| `npm run build`# Nine Before You
| `npm run build`
| `npm run build`A booth game for a queue. Light 27 lanterns as fast as you can while the ghosts of the last nine players race you, live. When you finish, you become a ghost, and the next nine people have to beat you.
| `npm run build`
| `npm run build`A run takes between 10 and 28 seconds. There is no menu and no tutorial: the first lantern is the start button.
| `npm run build`
| `npm run build`## Why ghosts
| `npm run build`
| `npm run build`At a booth most people spend their time waiting. Here the queue is the opponent: whoever has just played watches their own ghost run against a stranger, and whoever comes next already knows whom they want to beat.
| `npm run build`
| `npm run build`## What the crowd sees
| `npm run build`
| `npm run build`- **The sky fills up.** Every player leaves 27 lanterns in the sky, for the whole day. The first ones hang close by; later in the day they become a river of lights. The counter under the best times says how many there are.
| `npm run build`- **Your lantern goes up.** After the run a big lantern with your three letters rises over the booth.
| `npm run build`- **Overtaking shows.** A ghost you pass spins, shrinks and falls back with a sad face. One that passes you says so.
| `npm run build`- **The flame shows your form.** Quick lanterns in a row turn it from orange to gold, blue and violet, and the music gets fuller. A miss cools it. It never changes the time.
| `npm run build`- **Photo finish.** Before the numbers comes one line: your place, and the gap to the nearest ghost in hundredths.
| `npm run build`
| `npm run build`## What it trains
| `npm run build`
| `npm run build`Every course has three verses of nine lanterns, one for each part of aiming:
| `npm run build`
| `npm run build`| Verse | Lanterns | Skill |
| `npm run build`|---|---|---|
| `npm run build`| 1 | far apart and big | Flick |
| `npm run build`| 2 | close together and small | Precision |
| `npm run build`| 3 | drifting | Tracking |
| `npm run build`
| `npm run build`A miss puts the flame out for 0.3 seconds, so clicking wildly never pays. After the run the card shows the time, the place among ten, a score for each skill, and one tip taken from the player's own mouse path.
| `npm run build`
| `npm run build`Each day has its own course. The generator only accepts courses of the same measured difficulty (Fitts' law, 67 bits within 0.6), so Tuesday's record is as good as Monday's.
| `npm run build`
| `npm run build`## Run a booth
| `npm run build`
| `npm run build`You need one laptop with a mouse. A second monitor is optional, and so is the network: after the build the whole game is one HTML file that opens from disk.
| `npm run build`
| `npm run build`1. `npm install`, then `npm run build`.
| `npm run build`2. Open `dist/one/index.html` in Chrome or Edge.
| `npm run build`3. Hold **Booth** in the corner for a second (a click does nothing, so that players stay out). There you set the runs for each player, the sound and full screen, and open the board on a second screen.
| `npm run build`4. Drag the board window to the second monitor. It shows the race as it happens and the ten best of the day.
| `npm run build`
| `npm run build`Between players nothing has to be done. If somebody walks away, the game resets itself: after 7 seconds in the middle of a run, and after 6 to 25 seconds on the cards.
| `npm run build`
| `npm run build`At the end of the day, **Save today's scores as a file** writes a CSV. **Clear ghosts and scores** starts fresh. Three initials are all the game ever asks for, and they stay in that browser.
| `npm run build`
| `npm run build`On a quiet morning nine house ghosts fill the queue, from about 10 to 27 seconds. Real players replace them one by one.
| `npm run build`
| `npm run build`## Code
| `npm run build`
| `npm run build`No engine and no runtime dependency: canvas, Web Audio and plain JavaScript modules. The font and the bundler are the only packages.
| `npm run build`
| `npm run build````
| `npm run build`src/core/   the game without a screen: course, run, ghosts, queue, flow, skill scores
| `npm run build`src/view/   drawing and sound
| `npm run build`src/main.js the booth loop
| `npm run build`test/       tests for src/core
| `npm run build`tools/      build, a real-mouse round, the booth test, the loudness check
| `npm run build````
| `npm run build`
| `npm run build``src/core` never touches the page, so a run can be replayed exactly in a test. A ghost is a mouse path at 40 samples a second plus the moment each lantern was lit.
| `npm run build`
| `npm run build`| Command | What it does |
| `npm run build`|---|---|
| `npm run build`| `npm test` | checks, among other things, a course for every day of a year, exact ghost replays and full or broken storage |
| `npm run build`| `npm run build` | writes `dist/web` and the single file `dist/one/index.html` |
| `npm run build`| `node tools/play.mjs` | plays a full round in a browser with a real mouse |
| `npm run build`| `node tools/lock.mjs` | tries the lock on the booth settings with a real mouse and keyboard |
| `node tools/sky.mjs` | pictures of the sky after 40 and 250 players |
| `npm run build`| `node tools/soak.mjs 300` | sends 300 players through the booth, some of whom walk off mid-run |
| `npm run build`
| `npm run build`The last booth test: 300 players, about three hours of booth time, 18 of them gone in the middle of a run, no errors, memory level at 2.7 MB.
| `npm run build`
| `npm run build`For testing, `?day=2027-01-12` opens the course of another day and `?board=1` opens the second screen.
| `npm run build`
| `npm run build`## How it was made

The log of the work with Junie, the JetBrains coding agent, is in [docs/how-it-was-made.md](docs/how-it-was-made.md), mistakes included.

## Licence
| `npm run build`
| `npm run build`MIT, see [LICENSE](LICENSE). The typeface is Baloo 2, under the SIL Open Font License.
