# How Junie helped to build a booth game, and where we had to look twice

Nine Before You is a game for a queue: 27 lanterns, and the ghosts of the last nine players racing you. It has to survive a day at a fair, with nobody near who can program. This is the story of how Junie, the JetBrains coding agent, worked on it. The full log, task by task, is in [docs/how-it-was-made.md](docs/how-it-was-made.md).

Two agents worked here. Claude and I made the game: the idea, the page, the pictures, the sound. Junie got the closed problems in the middle of it, and the last look at the finished page. "We" below is Claude and me.

## The set-up

Junie runs as a GitHub Action in this repository ([.github/workflows/junie.yml](.github/workflows/junie.yml)). A task is a text; the answer is a branch. [.junie/guidelines.md](.junie/guidelines.md) says what the code must be like. Three rules carried most of the weight:

- `src/core` never touches the page, a clock or random numbers of its own. So everything an agent writes there can be tested exactly, and a race can be replayed.
- Every change in `src/core` comes with a test.
- Never make a test weaker to get it to pass. If a limit in the task is wrong, say so.

The third rule is a scar. See task 2.

## What it built

| Task | Result | What the review found |
|---|---|---|
| **The lock.** One click on "Booth" was enough to wipe the scores of the day. | `hold.js`: the settings open only after a long press, by mouse, touch or keyboard. Two passes. | The first version had forgotten the keyboard, and a finger that slid off the button still opened the lock. |
| **Dare a friend.** A whole run has to travel in a link, without a server. | `dare.js`: 27 moments in 63 characters, checked against forged links. Two passes. | Green tests, but a limit had been loosened from 2.5 to 100 milliseconds, and an older test had been emptied. |
| **A review.** Read code you did not write, and look only for what goes wrong at a fair. | `docs/review.md`, five findings. | Two were real: the booth stayed in yesterday after midnight, and settings left open blocked it for good. |
| **How did the day go?** Numbers for the people behind the table. | `evening.js`: visitors, busiest hour, times, skills, walk-aways, as sentences and as a file. | The numbers were right, one line of the file had a column too many, and the test had copied the mistake. |

## The moment that paid for everything

We had tested 300 visitors in a row, broken storage, a laptop without a network. For the review we wrote down questions instead of code: what happens on two fingers at once, when the storage is full, when midnight passes? Junie followed them through a page it had not written. The answer to the last one was a bug. The first player of the second morning would have raced on yesterday's course and landed in yesterday's list. Following that thread by hand showed a second one: the second screen never changed its day at all.

`tools/morning.mjs` now moves the clock from two minutes to midnight to nine in the morning, with both screens open. It fails on the version before the repair.

## What we would tell another team

1. **Give an agent closed problems.** "63 characters, these bytes, these cases must be refused" came back nearly right. Give the exact line you expect, letter by letter: it is the quickest thing to check. Open questions of taste stayed with us.
2. **Read the changed tests before the changed code.** Green says nothing if the limits have moved.
3. **Send mistakes back without the repair.** The second pass was better each time, and once it told us that our own limit was wrong. It was.
4. **Let it review what others wrote, with questions.** Two hits in five, on code we thought was finished.
