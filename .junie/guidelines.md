# Nine Before You: rules for the code

A booth game for a queue of strangers. Read `README.md` first.

- `src/core` is the game without a screen. It never touches the page, the clock or random numbers of its own: time and seeds come in as arguments, so a run can be replayed exactly in a test.
- `src/view` draws and plays sound from a state it is given. It never decides anything about the game.
- `src/main.js` is the booth loop. A player may walk away at any moment, so every phase must end by itself.
- No runtime dependencies, no network, no account. After the build the game is one HTML file that opens from disk.
- Storage may be full, missing or broken. The game goes on in memory.
- Names are typed by strangers and shown on a big screen: they go through `clean()` and into the page as text, never as HTML.
- Comments say why, in plain words. No em dashes.
- Every change in `src/core` needs a test in `test/game.test.js`. `npm test` must pass, and `npm run build` must work.
- Keep a change small. Do not reformat files you do not need to touch.
