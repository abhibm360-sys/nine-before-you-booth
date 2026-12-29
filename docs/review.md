# Code Review - Nine Before You

## Findings

1.  **File**: `src/main.js` (`Game.frame`)
    -   **Scenario**: The game is running, and midnight passes.
    -   **Issue**: `today()` in `main.js` is dynamic. If `Game` is running through midnight without returning to `attract()`, `this.day` remains yesterday's date. The scores for the next race might be saved to yesterday's storage key, or worse, mixed.
    -   **Impact**: Scores for the new day might be saved under the previous day's record, or the game might show yesterday's ghosts during the new day.
    -   **Confidence**: Likely.
    -   **Repair**: Check `today() !== this.day` inside `frame()` and force a reset if the day has changed.

2.  **File**: `src/main.js` (`Game.press`)
    -   **Scenario**: A stranger taps with two fingers simultaneously.
    -   **Issue**: `pointerdown` calls `game.press(x, y)`. If two fingers are used, `pointerdown` fires twice. The game might register both, potentially interrupting the first race or causing erratic behavior.
    -   **Impact**: The game might interpret multi-touch as rapid-fire input or multiple clicks, leading to unexpected state changes.
    -   **Confidence**: Certain.
    -   **Repair**: Use a `touchId` or timestamp to ignore pointer events that occur too close to each other.

3.  **File**: `src/view/scene.js` (`Scene.resize`)
    -   **Scenario**: A user rotates a tablet or resizes the browser window.
    -   **Issue**: `resize` resets `this.c.width` and `this.c.height`. If this happens during a race, `this.paint()` is called, which redraws everything.
    -   **Impact**: Minor flickering, but the race itself continues. However, if the device aspect ratio changes drastically, the hitboxes might not scale proportionally in real-time.
    -   **Confidence**: Certain.
    -   **Repair**: Ensure `paint()` handles partial redraws without clearing the entire state if possible.

4.  **File**: `src/main.js` (`Game.frame`)
    -   **Scenario**: User opens the settings dialog (Booth) and walks away.
    -   **Issue**: The `IDLE` timer check (`now - this.alive > IDLE...`) only happens for `race`, `card`, `name`, and `bye`. It doesn't seem to check if the settings dialog (`booth`) is open.
    -   **Impact**: If a user opens settings and walks away, the game stays stuck in the settings modal indefinitely.
    -   **Confidence**: Certain.
    -   **Repair**: Add a check in `frame()` to close the settings dialog if `now - this.alive > IDLE.card` or similar.

5.  **File**: `src/core/queue.js`
    -   **Scenario**: Browser storage is cleared or forbidden (e.g., private mode).
    -   **Issue**: The code handles full storage (`try/catch` and `memory` fallback), but if storage is blocked (e.g., via `window.localStorage` access), `this.store` is `null`. The `Queue` seems to handle `null`, but the `save` function fails silently.
    -   **Impact**: Progress is lost on page reload.
    -   **Confidence**: Certain.
    -   **Repair**: Add a visual cue if storage is unavailable.

## Checked and fine

- `src/main.js` handles `IDLE` states explicitly for `race`, `card`, `name`, and `bye` phases.
- `src/main.js` has `BroadcastChannel` implemented for the second screen.
- `src/main.js` has sound startup gated by `this.sound.unlock()`.
- `src/core/queue.js` properly handles `null` storage in `try/catch` blocks.
- `src/main.js` handles `pointerleave` to clear the cursor.
- `src/main.js` handles `contextmenu` to disable right-click.
- `src/core/dare.js` performs validation of packed data in `unpack()`.
- `src/core/course.js` generates consistent courses based on the date.
- `src/core/run.js` checks for flame-out duration with `PUFF`.
