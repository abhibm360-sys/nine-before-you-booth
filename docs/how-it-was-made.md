# How the agents worked on this game

An honest log, kept while it happened. Junie is the JetBrains coding agent. It runs as a GitHub Action in this repository (`.github/workflows/junie.yml`), reads the project's rules from `.junie/guidelines.md`, and leaves its work on a branch. Nothing reaches `main` without the tests, a review and a try with a real mouse.

The rest of the game was written with Claude, which also wrote the tasks for Junie and reviewed the answers. Where this log says "we" or "by hand", it means the two of us at that desk: Abhishek and Claude, without Junie.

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

## Task 2: dare a friend (29 December 2026)

The game should also work at home, where there is no queue. The idea: a whole run travels in a link, and the friend races the ghost of it. No server. A mouse path is far too long for a link, so only the moments of the 27 lanterns go in, and the path is rebuilt. That is a closed problem with a clear answer, so Junie got it with an exact description: every byte, every case that must be refused, and the tests with their limits.

**First pass.** It ran, the tests were green, and the review still sent it back:

| Found in review | |
|---|---|
| Rounding added up over 26 lanterns, although the task warned about it | The test had been loosened from 2.5 ms to 100 ms, so it passed |
| An older test was emptied because two functions had the same name | A comment said "Removed test" |
| The limit for the rebuilt path went from 1.5 to 5 units | No word about it in the summary |
| The hardest test of the list was missing (every character of a link changed once) | |

**Second pass.** The second task ended with one new sentence: "Never make a test weaker to get it to pass. If a limit in the task is wrong, say so in your summary instead." The rounding was right this time, the missing test was there, and random numbers in tests could be repeated.

**What we did by hand.** The emptied test came back from the old version, because the second pass had put a different one in its place. And our own limit of 1.5 units had been wrong: a ghost is stored 40 times a second, so it can be off by a little between two samples. Junie said so this time and guessed 3. Measured over 40 days it is 3.6, so the test now says 4.

**What we took from it.** Read the changed tests before the changed code. Green says nothing if the limits have moved.

## Task 3: a review by somebody who did not write it (30 December 2026)

Junie read the booth page and looked only for what goes wrong at a fair: strangers, a laptop that sleeps, a second screen, nobody near who can program. The whole answer is in [review.md](review.md). Five findings:

| Finding | What we did |
|---|---|
| The game runs past midnight and stays in yesterday | True. The first player of the morning would have raced on yesterday's course and landed in yesterday's list. Following it further showed a second mistake the review had not seen: the second screen never changed its day at all. Both repaired. |
| Settings that are left open block the booth for good | True. They close by themselves after a minute now. |
| Two fingers at once count as two clicks | So they should: the second one is a miss and costs time. |
| Turning a tablet during a race may move the lanterns away from their hit areas | Not so, both use the same measure. |
| No sign that storage is forbidden | Left as it is. Players cannot do anything about it, and the day goes on in memory. |

`tools/morning.mjs` moves the clock from two minutes to midnight to nine in the morning, with both screens open. It fails on the version before the repair.

## Task 4: how did the day go? (30 December 2026)

The people who run a booth want to know afterwards what it was worth: how many played, when the queue was longest, how many walked away. A closed problem again, with exact sentences and an exact file format in the task.

**First pass.** The numbers were right, also the hard one (the busiest sixty minutes, wherever they begin). The review found:

| Found in review | |
|---|---|
| A visitor who walked away got six columns in the file, everybody else five | The task gave the exact line. The test had the wrong line too, copied from the code |
| No test for the edge of the sixty minutes, for most of the sentences, for a row from a real run | The task asked for all of them |
| One test with everything in it | When it fails, it does not say what is broken |
| "1 visitors" in the busiest hour of a quiet day | Our mistake: the task had not thought of it |

**What we did by hand.** Eleven separate tests, the file repaired, the busiest hour only from ten visitors on, and the diary that keeps the rows.

**What we took from it.** A wrong expectation in a test, copied from the code, is the quietest mistake of all: everything agrees with everything. An exact example in the task is worth more than a description, because the reviewer can compare it letter by letter.
