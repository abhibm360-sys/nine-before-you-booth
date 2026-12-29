# How the agents worked on this game

An honest log, kept while it happened. Junie is the JetBrains coding agent. It runs as a GitHub Action in this repository (`.github/workflows/junie.yml`), reads the project's rules from `.junie/guidelines.md`, and leaves its work on a branch. Nothing reaches `main` without the tests, a review and a try with a real mouse.

## Getting Junie to run (29 December 2026)

Five attempts before the first result:

1. The free JetBrains key was refused: "No active JetBrains AI subscription was found for this account".
2. and 3. The free model Junie Lite was refused as well. The documentation says why: key authentication does not include Junie Lite.
4. With our own Google key the login worked, but Google's model answered "high demand".
5. The sister model `gemini-3.1-flash-lite` did the work in under two minutes.

## Task 1: keep strangers out of the booth settings

One click on "Booth" was enough to wipe the scores of the day. The settings should open only after holding the button for 1.2 seconds.

**First pass.** Junie split the work well: the timing went into its own small module without the page (`src/core/hold.js`), with a test. The review found what the tests did not:

| Found in review | Why the tests missed it |
|---|---|
| `position:relative` later in the same rule moved the button out of its corner | Nothing tests the layout |
| The keyboard was forgotten, although the task asked for it | The test only covered the timing |
| Pointer capture kept the hold alive when the finger slid off the button | Only a real pointer shows it |
| The label was written on every frame | It works, it is only wasteful |

**Second pass.** The four points went back as a list, plus two more tests to write. Junie fixed them in one go. One item of the list was left out, the long-press menu on touch screens. That line was added by hand.

**What stayed.** `tools/lock.mjs` now tries the lock with a real mouse and a real keyboard: a click, a hold, sliding off, holding Enter, tapping Space.

**What we took from it.** Tests for the logic were not enough for a button. A task that lists the ways it can go wrong gets a better first pass.
