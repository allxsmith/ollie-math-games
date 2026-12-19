# Battle mode plan: farm-animal survivor gameplay between math rounds

Planning only. This document is the design for adding a Vampire Survivors-style farm battle in the middle of a Slice Squadron math run. Implementation is a later run.

**Branch:** `battle-mode`  
**Repo:** [allxsmith/ollie-math-games](https://github.com/allxsmith/ollie-math-games)  
**Live game:** https://allxsmith.github.io/ollie-math-games/

## Goal

Ollie starts a normal math match. Partway through, the game announces **“Switching to battle mode!”** and switches into a farmyard survivor round: Ollie steers a farm animal that auto-attacks while cartoon farm predators close in. After a short round the game announces **“Switching back to math mode”** and the math match continues **exactly** where it was paused.

Tone stays kid-friendly and cartoony. Predators puff into feathers, dust, or stars. No vampires, no gore, no blood.

The math lesson stays the point of the game. Battle mode is a pause in that match, not a new question and not a reset. Score, streak, the current question, the asteroid timer’s remaining time, any explain card, and the rest of the live math state all come back unchanged.

**Hard requirement:** mode switches resume the math game exactly. Nothing resets or advances. The asteroid timer is frozen during battle and restored with the same remaining time. It does not start fresh.

## What exists today

The whole game is one file, `index.html` (~670 lines). There is no bundler, package manager, or test runner. `README.md` describes play and deploy. `lesson-plan.md` is the fraction ladder and mastery rules.

### Structure

| Piece | Role |
| --- | --- |
| `index.html` `<style>` | Dark space UI, map, HUD, modal cards, fraction glyphs, reduced-motion CSS |
| `index.html` `<script>` | Helpers, fraction answer builder, 8 question generators, planet lessons, save/load, Web Audio, canvas world, game loop, screens, input |
| `lesson-plan.md` | Concept ladder, 8-of-10 mastery, Cadet/Pilot/Ace pacing |
| `.github/workflows/pages.yml` | On push to `main`, copies `index.html` and `lesson-plan.md` into the Pages artifact |

Deploy is GitHub Pages at https://allxsmith.github.io/ollie-math-games/. Pushing the `battle-mode` branch does **not** publish; only `main` does.

### How a math match works and is paced

1. Map (`state === 'map'`). Planets unlock in order. A planet opens after the previous planet’s Ace run has at least one star.
2. First visit plays a 3–4 step lesson modal (`state === 'lesson'`).
3. A run is `startLevel(w, l)`: `state = 'play'`, HUD on, map off. Run object `G` holds planet `w`, difficulty `l` (0 Cadet, 1 Pilot, 2 Ace), question index `qi`, results `res[]`, score, streak, rocks, coach tips.
4. Each question: generator returns `{answers, correct, prompt, hint, explain}`. Planet 1 Cadet uses 3 lanes; otherwise Cadet 3, Pilot/Ace 4. Asteroids fall in 12s / 9s / 6.5s, minus 0.2s per question, floor 4.5s. Music BPM is 124 / 136 / 150, +2 per question.
5. Player taps a lane or uses arrows / A-D / 1–4 / Space. Ship lerps to the lane and fires. There is no typed answer box. The in-progress “answer” is the selected lane, a queued shot (`G.fireQ`), and any bullet already in flight. Hit, wrong hit, or timeout resolves the question. Wrong or slow never ends the run: the correct asteroid glows, then an explain card (`state === 'explain'`). First Cadet run of a planet also shows up to 3 coach tips after correct answers.
6. 10 questions. 8 clears (1 star), 9 is 2 stars, 10 is 3 stars. Fail is a retry card, not a game over. Clearing Ace masters the planet.
7. End card adds run score + star bonus into saved XP, updates stars, daily streak, ranks.

Pause: Pause button, Escape, or P, and also `visibilitychange` when the tab hides. Pause currently only works when `state === 'play'`. Today’s pause stops `tick`, so `G.t` freezes, but the shared clock `now` keeps advancing. Battle freeze must be stricter than today’s pause. See **Exact resume**.

### State management

- Screen state is a single string: `map | play | explain | end | lesson | pause`.
- Live run is `G`. Leaving to the map sets `G = null` and **drops the in-progress run**. That is existing behavior; battle mode should keep it.
- Persistent save key `slice-squadron-v1` in `localStorage`: `stars`, `seen`, `muted`, `xp`, `days`, `day`, `best`. `load()` fills missing fields, so new save fields can be added safely. An in-progress run is **not** written to `localStorage`.
- Audio starts on first pointer. Mute is saved. Music is an original Web Audio chiptune (no samples), stepped by `setInterval(sched, 25)`. SFX names today: `laser`, `boom`, `good`, `bad`, `win`, `tick`.
- The only math `setInterval` is the XP count-up on the end card. Question delays use `G.nextAt` and `G.explainAt`, compared with the rAF clock `now`. There is no `setTimeout` in the math loop.
- One `requestAnimationFrame` loop drives `now`, `update`, and `draw`. `dt` is capped at 0.05s. Asteroid height is derived from `G.t / G.dur`, not from wall-clock time.

### Rendering and assets

- Fullscreen 2D canvas, `requestAnimationFrame`, `dt` capped at 0.05s.
- Space background is a cached offscreen canvas. Stars, particles, popups, bullets, and a vector-drawn ship are all procedural.
- Answers on asteroids are canvas pies, bars, and stacked fractions.
- UI chrome (map, HUD, modals) is HTML/CSS on top of the canvas. Fonts: Baloo 2 and Nunito from Google Fonts.
- No image sprites, no audio files, no emoji art yet. `prefers-reduced-motion` disables CSS animations; canvas motion still runs.
- `resize()` rebuilds the space background and, if `G` exists, rewrites `G.top` from the current HUD height. Asteroid lanes are recomputed from `W` and `H` every frame.

### Input today

- Canvas `pointerdown` picks a lane from `clientX`.
- Keyboard is gated on `state === 'play'`.
- Touch action is disabled on the canvas so taps do not scroll.

Battle mode needs free 2D movement, so it cannot reuse lane tapping. Math mode should keep the current lane controls unchanged. While math is frozen, those math handlers must ignore input.

## Design principles

1. **Exact resume.** Battle pauses math. Returning restores the same question, timer, score, streak, cards, animations, and audio. Nothing resets or advances.
2. **Math progress is sacred.** A battle never changes answered questions, stars, or the 8-of-10 rule.
3. **Wrong answers still never end the game.** A lost battle also does not fail the math run.
4. **Stay lightweight.** Canvas shapes, optional emoji glyphs, Web Audio. No sprite sheets required for v1.
5. **Fit the current loop.** New `state` values, a battle object `B` beside a frozen math snapshot, same modal/HUD/pause/mute patterns.
6. **One battle per run, mid-run.** Enough action to break up the math, short enough that a 9–10 year old still finishes the questions.
7. **Kid difficulty.** Slow predators, generous hearts, short rounds, readable tells.

## Trigger rules

### Decision: pause mid-question, do not wait for a clean boundary

Battle **may and should be able to pause mid-question**. It does not wait until the current question is finished, and it never calls `nextQuestion()` in order to manufacture a clean boundary.

Why:

- The hard requirement is to resume the **same** question, including a shot already aimed or fired, and the **same remaining** asteroid time. A clean-boundary-only rule cannot satisfy that if the interrupt lands while asteroids are falling.
- Slice Squadron has no typed partial answer, but a live question still has partial state: `G.lane`, `G.fireQ`, bullets, ship position, `G.t`, hint reveal, rock fade, and particles. Those are the states that must freeze.
- A clean boundary is still a legal freeze point when the trigger happens to land there: the short gap after a correct hit (`G.nextAt` set), or an explain/coach card already on screen. Those moments use the same snapshot and restore. They do not start the next question.
- The unsafe moment is mid-mutation, not mid-question. `hit()`, `record()`, `nextQuestion()`, and `endLevel()` change score, `qi`, and results in one synchronous turn. The trigger waits until the current animation frame finishes, then snapshots.

If battle waited until question 5 was fully over, resume would either advance to question 6 or restart a timer. Both break exact resume. So the interrupt happens **during** question 5 and returns to that same question 5 frame.

### When battle starts

Default rule:

- Once per run.
- Eligible while the 5th question is the live question: `G.qi === 4` (four results already recorded).
- If that question is still unresolved, freeze on the first finished frame where `state === 'play'` and `G.t >= 1.0`, so the player has seen the prompt. If the player answers before 1.0s, freeze the post-answer gap or the explain/coach card instead of advancing.
- If the explain or coach card for question 5 is already showing, freeze that card. Do not dismiss it to reach a cleaner state.
- Never during the lesson, map, end card, or question 10’s results.
- Never by calling `nextQuestion()`.

Sequence:

1. Finish the current animation frame so `hit` / `record` are not half-applied.
2. Snapshot and freeze math. See **Exact resume**.
3. Show announcement modal: **“Switching to battle mode!”** plus one line of farm flavor. Button: **Let’s go!** The math snapshot is already taken, so this modal does not become the restored math UI unless the frozen state was itself an explain card, which is restored after battle.
4. Optional short farmyard intro, then `state = 'battle'`.

Do **not** start battle after question 10. The run should end on the normal results card.

### When battle ends

A battle ends when any of these happens:

| End | Condition | Then |
| --- | --- | --- |
| Time up | Round timer hits 0 (survive) | Victory sting, then return announcement |
| Hearts empty | Animal HP reaches 0 | Soft “tuckered out” card, then return announcement |
| Player quits | Pause → Back to map | Run is dropped, same as quitting a math run today |

Return sequence:

1. `state = 'battleOutro'`.
2. Modal: **“Switching back to math mode”**. Body names the paused question, for example “Question 5 of 10 is waiting.” It does **not** say the next question is starting. Button: **Keep flying**.
3. Restore the math snapshot exactly: same question, same remaining timer, same score, streak, lane, bullets, particles, explain card if one was open, HUD, and math audio.
4. Unfreeze. The asteroid clock continues from the saved `G.t`. It does not reset, and battle time is not subtracted or added.

Barn bonus XP is **not** added to `G.score` on return. Adding it would change the restored score. Stash the bonus on `B` and show it as its own line on the run-end card.

### What is preserved

The frozen math snapshot includes the live question, not only the run totals. Details are in **Exact resume**.

Battle has its own object `B` (hearts, timer, XP, upgrades, entities). Battle hearts are not math lives. Slice Squadron math has no heart counter today. Battle must not invent one on `G`, and must not write battle hearts into the math snapshot.

If the player chooses **Back to map** from pause, drop both the frozen math snapshot and `B`, same as today’s abandoned run.

Reload mid-run already loses the run. Battle does not add mid-run persistence in v1. Exact resume is in-memory only.

### Cadet / Pilot / Ace

Battle still appears on all three runs. Difficulty scales (below). First-ever Cadet on Slice Station still gets the battle, with the gentlest spawn table. Exact resume applies on every difficulty.

## Exact resume

Battle is a pause of the math match. On return, the math game must be indistinguishable from the frame that was frozen, apart from wall-clock time spent in battle.

### What “exact” means

Restored and unchanged:

- Same question object `G.q`, same `qi`, same `res`
- Same question timer: `G.t` and `G.dur`, so remaining time `(G.dur - G.t)` is the same number of milliseconds
- Same score, streak, best streak, coach count
- Same in-progress answer state: `G.lane`, `G.fireQ`, bullets in flight, ship `x`
- Same asteroid state: each rock’s answer, lane, offset, alpha, fade, reveal, rotation, shape, craters
- Same hint visibility, including a Pilot hint that had already appeared
- Same post-hit delays: `resolved`, `why`, `nextAt`, `explainAt`, stored as remaining time against the frozen math clock
- Same explain or coach card, if that card was open, including its title, answer, explanation, and button
- Same particles, popups, and starfield positions
- Same math HUD: prompt, hint, dots, score, combo, level tag
- Same math music: BPM, sequencer step, mute
- Math `state` (`play` or `explain`)

Not part of the math snapshot, and not allowed to leak back into it:

- Battle hearts, battle timer, battle XP, predators, animal position
- Barn bonus, which waits until the run-end card
- Farm background and battle HUD

There are no math lives today. If a later change adds them, they join this snapshot and must deep-equal too.

### Clock model

The math loop uses two clocks:

- `G.t` grows only inside math `tick`. It drives asteroid fall and the speed bonus.
- `now` grows every animation frame by capped `dt`. `G.nextAt` and `G.explainAt` are absolute values of `now`.

Today’s pause stops `tick` but lets `now` keep growing. A battle that did the same would make a pending explain card or next-question delay fire immediately on return. That is not exact resume.

While math is frozen:

- Do not run math `tick`.
- Do not increment `G.t`.
- Do not increment the math clock `now`.
- Do not update math particles, popups, bullets, rock fades, or starfield.
- Do not let `sched()` advance the math sequencer.

Battle may use its own clock, `battleNow`, advanced by the same capped `dt`. Battle must not write `now`.

On the first frame after restore, set `last = performance.now()` **before** computing `dt`, so the gap spent in battle is not applied as one huge math step. `dt` is already capped at 0.05s, but `last` must still be reset or the first resumed frame can jump.

Remaining-time check used by tests:

```text
remainingMs = Math.round((G.dur - G.t) * 1000)
```

`remainingMs` taken immediately before freeze must equal `remainingMs` taken immediately after restore, before the next math `tick`.

Also store delay remainders, because those deadlines are on `now`:

```text
explainRemainMs = G.explainAt ? Math.round((G.explainAt - now) * 1000) : 0
nextRemainMs    = G.nextAt    ? Math.round((G.nextAt - now) * 1000)    : 0
```

After restore, those remainders must match. Freezing `now` is what keeps them valid. Do not rebase them onto a `now` that kept running.

### Snapshot

Take the snapshot only at a frame boundary, after `update` / `tick` for that frame has finished, and before the battle announcement mutates the modal.

`snapshotMath()` returns a JSON-safe deep clone. It must not include functions, DOM nodes, canvas objects, or the `AudioContext`.

Snapshot contents:

| Area | Fields |
| --- | --- |
| Screen | `state`, modal hidden flag, modal HTML if an explain/coach card is open, which control had focus |
| Run | Deep clone of `G`, including `q`, `rocks`, `t`, `dur`, `lane`, `fireQ`, `resolved`, `why`, `hintOn`, `nextAt`, `explainAt`, `score`, `streak`, `best`, `coach`, `res`, `qi`, `top` |
| Actors | `ship.x`, `bullets`, `parts`, `pops`, `stars` |
| Clocks | `now`, `remainingMs`, `explainRemainMs`, `nextRemainMs` |
| HUD | `#hud` hidden, prompt HTML, hint HTML, hint hidden, dots HTML, score text, combo text, combo hidden, combo hot class, level tag, pause button label |
| Audio | `A.bpm`, `A.step`, `A.on`, `S.muted`, master gain |
| Layout | `W`, `H`, `DPR` at freeze time, for the resize rule below |
| Save | Raw `localStorage` string for `slice-squadron-v1` |

Keep the live `G` object frozen in memory as well, and keep the clone as the restore source. Restore copies the clone back. Battle code must not be able to “mostly” preserve `G` by leaving the live object alone and then calling `nextQuestion()`.

`localStorage` is snapshotted so a test can prove battle did not rewrite stars, XP, best score, or the daily streak. The in-progress run is not in that save today, and exact resume must not start writing it unless a later change explicitly adds run persistence.

### Freeze

After the snapshot:

1. Set a `mathFrozen` flag. Math `tick`, math clock, and math input stay off until restore.
2. Hide or replace the math HUD with the battle HUD. Do not clear prompt HTML; restore will put the saved HUD back. If the frozen state was `explain`, the explain card is saved and then covered by the battle announcement. It is not dismissed.
3. Switch the canvas to the farm background. Do not call `nextQuestion()`, `startLevel()`, or `showMap()`.
4. Point music at the battle pattern, saving the math `A.bpm` and `A.step` in the snapshot. The existing `setInterval(sched, 25)` may keep running, but while `mathFrozen` it schedules battle steps only, or the math scheduler is gated so `A.step` for math does not move.
5. Math keyboard and lane pointer handlers return immediately while `mathFrozen` is set. Battle handlers own movement.
6. `pause()` during battle pauses **battle**, not math. Math stays frozen underneath.

The announcement cards are battle UI. They are not the math explain card. Time spent reading them does not advance `G.t` or `now`.

### Restore

When the player taps through **“Switching back to math mode”**:

1. Destroy battle entities. Leave `B.bonus` stored for the end card only.
2. Copy the snapshot back onto `state`, `G`, `ship`, `bullets`, `parts`, `pops`, `stars`, `now`, HUD fields, and modal.
3. If the snapshot `state` was `explain`, show the saved explain card again and rebind Got it to the same behavior: hide the card, set `state = 'play'`, set `G.nextAt = now + .25`. Because `now` was frozen, that delay is the normal post-card delay, not a skipped question.
4. If the snapshot `state` was `play`, leave the modal hidden and put the math HUD back exactly, including hint visibility and combo.
5. Restore space background, math BPM, and math sequencer step. Resume math scheduling from that step. Do not call `aStart()` in a way that zeros `A.step`.
6. Restore mute from the snapshot, unless the player changed mute during battle. Mute is a saved device setting. If it changed, keep the new mute and update the snapshot’s mute field so the deep-equal check treats mute as an allowed intentional change. BPM and sequencer step still restore.
7. Reapply layout: if `W`/`H` match the snapshot, asteroid pixel positions match too. If the window was resized during battle, run the normal resize reflow **after** restoring `G.t`, then keep `G.t` and `G.dur` unchanged. Timer exactness is about remaining time, not about pretending the window never changed.
8. Clear `mathFrozen`. Reset `last = performance.now()`. Math input works again.
9. Run the deep-equal and remaining-ms checks in debug/test mode before the next `tick`.

Do not call `nextQuestion()` on restore. Do not set `G.t = 0`. Do not rebuild rocks. Rebuilding rocks would reroll `off`, `shape`, and colors, which would change the question the player was looking at.

### requestAnimationFrame

There is one loop, started once at boot. Battle must not start a second `requestAnimationFrame` loop.

While `mathFrozen`:

- `frame` still runs.
- `dt` is still capped at 0.05s.
- `now` does not increase.
- `update` / `draw` run the battle path only.
- Math `tick` is skipped even if `G` is still non-null.

On restore, the same loop continues. No extra frame callback is queued.

### Timers, setTimeout, and setInterval

| Timer | Today | During battle | On restore |
| --- | --- | --- | --- |
| Question clock `G.t` | `tick` adds `dt` | Frozen | Same `G.t` |
| `now` | `frame` adds `dt` | Frozen | Same `now` |
| `G.explainAt` / `G.nextAt` | Compared with `now` | Frozen with `now` | Same remaining delay |
| Music `setInterval(sched, 25)` | Started once in `aStart` | Must not advance math `A.step` | Math step restored, scheduler continues |
| End-card XP `setInterval` | Only on `endLevel` | Battle never starts here | Not applicable |
| `setTimeout` | None in the math loop | Do not add math `setTimeout`s for battle delays | n/a |

Battle’s own round timer lives on `B` and is discarded or summarized after restore. It never writes `G.t`.

If implementation uses `setTimeout` for the battle announcement, those timeouts must be cleared on restore and must not call `nextQuestion()`.

### Audio

- Snapshot `A.bpm`, `A.step`, and mute.
- Battle music may change the sounding pattern and tempo.
- Restore math BPM and step so the fraction loop continues from the paused beat, not from step 0.
- `AudioContext.currentTime` cannot be frozen. On restore, set `A.nt = A.ctx.currentTime + 0.06` so the scheduler does not try to catch up through the whole battle and dump a burst of notes.
- In-flight math sound effects are short. They may finish during the announcement. Do not replay the shot or hit sound on restore.
- Mute button stays available. A mute change is the one allowed audio difference, and it must still `save()`.

### Input handlers

- One keyboard listener and one canvas pointer listener already exist. Do not add a second pair that both fire.
- Branch inside the existing handlers: if `mathFrozen`, math lane keys, Space, number keys, and lane taps do nothing.
- Battle movement uses the same canvas, with drag or keys, only while battle is active and not paused.
- Escape / P / Pause during battle opens the battle pause card. It must not resume math early and must not drop the snapshot unless the player chooses Back to map.
- After restore, the next tap or key uses math rules again, including the restored `G.lane`.

### localStorage

- Freezing and restoring math must not call `save()` for run progress. There is no run record to write.
- `save()` during battle is allowed only for settings the game already persists immediately: mute, and later the chosen animal if that pick happens on the map rather than mid-run.
- Do not call `load()` on restore. Reloading `S` is unnecessary and could clobber an in-memory change.
- Reset progress remains a map action. It is unreachable while a frozen run is on screen, same as during a normal run.
- After restore, `localStorage.getItem('slice-squadron-v1')` must equal the snapshotted string, except for an intentional mute or other already-saved setting change.

### Tab visibility during battle

Today, a hidden tab calls `pause()`, and `pause()` returns unless `state === 'play'`.

During battle:

- A hidden tab pauses the battle and shows the battle pause card, or at least freezes battle simulation.
- It does not restore math, does not unfreeze `G.t`, and does not clear the snapshot.
- Coming back to the tab stays in battle pause until the player continues. Math is still frozen.
- `now` and `G.t` stay at the snapshot values the whole time the tab is hidden.

### Resize during battle

Today `resize()` rebuilds the space background and writes `G.top` from `#hud`.

During battle the HUD is the battle HUD, so that write would corrupt the frozen math layout.

While `mathFrozen`:

- Resize the canvas and rebuild the **farm** background.
- Do not write `G.top`.
- Do not rebuild rocks.
- Record that a resize happened.

On restore:

- Show the math HUD first.
- Then set `G.top` from the math HUD, as `resize()` does today.
- Keep `G.t`, `G.dur`, `qi`, score, and rock identities unchanged.
- Lane `x` positions may reflow to the new width. That is existing resize behavior, not a timer reset.

### Acceptance criteria

All of these must pass before battle mode is considered to meet the hard requirement.

1. Immediately before freeze, capture `before = snapshotMath()`. Immediately after restore, before the next math `tick`, capture `after = snapshotMath()`. Deep-equal holds for every math field listed in the snapshot table.
2. `remainingMs` before freeze equals `remainingMs` after restore.
3. `explainRemainMs` and `nextRemainMs` are unchanged.
4. `G.qi`, `G.q`, `G.res`, `G.score`, and `G.streak` are unchanged. The question did not advance.
5. If a bullet was in flight, the same bullet is still in flight at the same `x`/`y`.
6. If the explain card was open, the same card is open again, and the next question has not started.
7. Asteroid identities match: same answers, same `off`, `shape`, `h`, and `rot`. Rocks were not regenerated.
8. Math BPM and sequencer step match the snapshot. Mute matches unless the player toggled it.
9. `localStorage` run-related fields are unchanged.
10. A resize or a hidden tab during battle does not change `remainingMs` or advance `qi`.
11. Barn bonus is absent from restored `G.score`.
12. No second rAF loop is running, and math `tick` does not run while frozen.

Deep-equal ignores battle-only objects and wall-clock `performance.now()`. It does not ignore `G.t`, `now`, rocks, bullets, HUD HTML, or modal HTML.

Allowed intentional differences, and only these:

- `S.muted` and the mute button label, if the player toggled sound during battle
- Layout pixels derived from a resize (`W`, `H`, lane `x`, `G.top`), while `G.t` and `remainingMs` stay equal

### Tests

There is no test runner today. Implementation should add a debug-only harness, gated so a normal visit never sees it, for example `?resumeTest=1`.

Harness checks:

- [ ] **Deep-equal, mid-question.** Start a run, wait until question 5 has `G.t` around halfway, select a lane, fire, snapshot, force the battle switch, end battle immediately through the restore path, snapshot again. `JSON.stringify` of the math snapshot matches, and `remainingMs` matches.
- [ ] **Timer unchanged after a long battle.** Repeat, but leave battle running at least 10 seconds. `remainingMs` still matches. Asteroids have not fallen farther.
- [ ] **In-flight shot.** Freeze with a bullet on screen. After restore the bullet is still present and the question is unresolved.
- [ ] **Explain card.** Answer question 5 wrong, wait until the explain card opens, then trigger battle. After restore the same explain card is visible and `qi` is still 5.
- [ ] **Coach card.** On a first Cadet run, freeze on a coach tip. The same tip returns.
- [ ] **Hint already shown.** On Pilot, wait until the late hint appears, freeze, restore. The hint is still visible and `G.hintOn` is true.
- [ ] **Pending delay.** Freeze during the post-hit gap while `G.nextAt` is set. After restore, the remaining delay matches and `nextQuestion()` has not run yet.
- [ ] **No fresh rocks.** Record rock `off` and `shape` before battle. After restore they are identical.
- [ ] **Score and streak.** Note score and streak before battle. After restore they match, even if the battle was won or lost.
- [ ] **Audio.** Note `A.bpm` and `A.step`. After restore they match, and the scheduler does not burst notes.
- [ ] **Mute during battle.** Toggle mute in battle. After restore, mute stays toggled and saved; BPM and step still match.
- [ ] **localStorage.** Compare the save string before battle and after restore. Stars, XP, best, and day streak are unchanged.
- [ ] **Hidden tab.** During battle, hide the tab, wait, show it. Math `remainingMs` is still the frozen value, and the snapshot is intact.
- [ ] **Resize.** During battle, change the viewport. After restore, `remainingMs` and `qi` match. Rocks were not rerolled.
- [ ] **Input isolation.** During battle, press Space, 1–4, and tap lanes. `G.lane`, bullets, and `fireQ` in the snapshot do not change.
- [ ] **Quit still quits.** Back to map from battle pause drops the run, same as today.
- [ ] **Question 10.** Finishing the run never opens battle, and the end card still appears.

Manual play also confirms the announcement text names the paused question, not the next one.

## Core survivor loop

Arena: the same fullscreen canvas, redrawn as a farmyard (grass, fence posts, barn silhouette, hay bales as simple shapes). Camera stays fixed; the animal moves in screen space. Predators spawn just off-screen and walk toward the animal.

Round length (recommended):

| Run | Battle length | Hearts | Notes |
| --- | --- | --- | --- |
| Cadet | 40 seconds | 5 | Slow spawns, big pickup radius |
| Pilot | 50 seconds | 4 | Adds one new predator type |
| Ace | 60 seconds | 4 | Faster spawns, still readable |

A 9–10 year old should be able to finish Cadet by moving and letting auto-attack work.

Battle hearts belong to the animal in battle. They are not the math score, and they are not restored into the math HUD.

### Movement

**Keyboard:** Arrow keys or WASD. Diagonal movement allowed. Speed is constant; no dash required in v1.

**Touch:** Drag anywhere on the canvas to steer. The animal walks toward the finger (or a floating stick under the finger). Releasing stops movement. This matches “touch the canvas” without needing a precision virtual stick, and it works on a phone held by a kid.

**Pause:** Existing Pause button, Escape, P, and tab-hide. Battle pause card: **Keep defending** / **Back to map**. Math pause copy stays as it is. Battle pause does not unfreeze math.

Math lane taps must be ignored while math is frozen. Battle drag must be ignored after math is restored.

### Auto-attack

The animal attacks on its own. No fire button.

- Every animal has a **signature attack** on a cooldown (peck, mud splat, wool puff, and so on).
- Aim: nearest predator in range. If none, hold fire.
- Projectiles or short melee arcs are canvas shapes. Battle particles must use a battle-only list, or the math `parts` / `pops` arrays must already be snapshotted and left untouched.
- Contact with a predator costs 1 heart, then ~1.0s of blink invulnerability so a swarm cannot drain hearts in one frame.
- Predators that reach 0 HP pop into a cartoon puff and drop a **seed** (XP pickup). Walking over seeds fills the battle XP bar.

### Enemy spawning and waves

Spawns come from the four edges, never on top of the animal (minimum ~120px).

Wave sketch for a 40s Cadet round:

| Time | What appears |
| --- | --- |
| 0–10s | 1 fox every ~2.2s |
| 10–22s | Foxes plus raccoons |
| 22–32s | Add a hawk that swoops in a straight line, with a shadow tell |
| 32–40s | A slightly thicker mix, still capped |

Hard caps so phones stay smooth: about 18 live predators on Cadet, 24 on Ace. If the cap is hit, delay the next spawn.

Predator roles (simple, readable):

| Predator | Behavior |
| --- | --- |
| Fox | Basic walker, medium speed |
| Raccoon | Slightly faster, zigzags a little |
| Weasel | Small, fast, low HP |
| Coyote | Medium HP, straight chase |
| Wolf | Slow, more HP, appears Pilot+ |
| Hawk | Flies in a line after a 0.6s ground shadow |
| Snake | Slow, sine-wave path |

No predator shoots in v1. Contact is the only threat, which keeps the round about moving.

### XP, level-up, power-ups

Battle XP is separate from math XP until the run-end card. It is not written into `G.score` on resume.

- Seed pickup fills a bar under the battle HUD.
- On level-up, pause the arena and show **3 upgrade cards**. Tap one. Cards are big, with an icon and a short kid sentence.
- Recommended upgrade pool (pick 3 at random, no duplicates of a maxed stat):

| Upgrade | Kid-facing text | Effect |
| --- | --- | --- |
| Faster pecks | Attacks come sooner | Cooldown −12% |
| Bigger splash | Hits a wider patch | Radius +15% |
| Extra heart | One more heart | +1 max HP, heal 1 |
| Quick feet | Run faster | Move speed +10% |
| Seed magnet | Seeds fly to you | Pickup radius +25% |
| Barnyard buddy | A chick orbits and pecks | Adds a weak orbiting helper |

Cap battle level at 4 so a short round still has 2–3 choices without stalling.

A rare **golden egg** pickup can grant one random upgrade immediately, with a popup. Keep it rare (0–1 per round).

### Difficulty suitable for a young kid

- Predators slower than the animal on Cadet.
- Hearts visible as big icons.
- First battle of a session can show a one-line tip: “Move with WASD or drag. Your animal attacks by itself!”
- No fail timer on upgrade cards.
- Ace is busier, not mean: more bodies, same contact rules.
- Reduced motion: fewer particles, no screen shake. Movement and attacks still work.

### If the animal loses

HP 0 is **not** a math fail and **not** a run fail.

1. Arena freezes. Animal sits down with stars around its head (cartoon, not injury).
2. Card: **“Tuckered out!”** “You kept the predators busy. The math question is still waiting.”
3. Then the usual **“Switching back to math mode”** card.
4. Math restores exactly, including the same remaining timer. A loss does not skip or restart the question.
5. A lost battle still grants a small participation barn bonus on the run-end card, smaller than a survive bonus. That bonus is not added to the live score on resume.

Optional later: one “second wind” per battle on Cadet only (barn dog barks, predators scatter, +2 hearts). Leave this out of v1 unless playtesting shows Cadet is too hard.

## Farm animal roster

Each animal is a canvas doodle (body ellipse, ears/beak, two-frame bob) plus an optional emoji fallback if drawing is skipped. Signature attacks keep them distinct without new systems.

| Animal | Unlock (recommended) | Feel | Auto-attack |
| --- | --- | --- | --- |
| Chicken | Starter | Fast, light | Peck: short-range jab at nearest predator |
| Duck | Survive 1 battle | Medium | Splash: small puddle that slows predators |
| Pig | Earn 1 star on Twin Moons, or survive 2 battles | Sturdy | Mud splat: slow lob, small splash |
| Sheep | Master Slice Station | Medium | Wool puff: short cone knockback |
| Goat | Master Twin Moons | Fast | Headbutt dash toward nearest predator every few seconds |
| Cow | Master Big Dipper | Slow, tanky | Stomp: ring around self |
| Horse | Master Crunch Comet | Fastest | Kick: rear arc behind/beside |
| Llama | Master the galaxy (all 8 Ace runs) | Medium | Spit: long thin shot |

Select screen: before the first battle of a session, or from the map as **Pick animal**. Locked animals show a lock and the unlock hint. Choice saved as `S.animal`. Picking an animal must not rewrite the frozen math snapshot.

If unlock rules feel like too much homework, ship Chicken, Duck, Pig, Sheep as the v1 roster and leave the rest as later unlocks.

## Predator roster

All cartoon, round shapes, big eyes, no teeth close-ups.

| Predator | First appears | HP feel |
| --- | --- | --- |
| Fox | Cadet, from the start | Low |
| Raccoon | Cadet, mid-round | Low |
| Weasel | Cadet, late | Very low, fast |
| Coyote | Pilot | Medium |
| Hawk | Cadet late / Pilot | Low, telegraphed |
| Snake | Pilot | Low, wiggly |
| Wolf | Ace | High, slow |

A wolf can be the “big one” at the end of an Ace battle, still puffing away when beaten. No boss health bar required in v1; a slightly larger sprite and a popup **“Big wolf!”** is enough.

## How battle ties back into math

Math mastery stays 8 of 10. Battle never adds or removes a correct answer, and it never changes the paused question.

Recommended rewards:

1. **Barn bonus XP** shown on the run-end card, separate from the restored math score:
   - Survive: 150 Cadet / 200 Pilot / 250 Ace, plus 10 per battle level reached.
   - Tuckered out: 50 flat.
2. **Farm stars** (cosmetic tally on the map): +1 for surviving a battle. Does not unlock planets. Written only after math has been restored, and not into `G`.
3. **Animal unlocks** as in the roster, so math mastery and battles both feed the farm.
4. **No “next question” cheer that changes the paused question.** A small “Barn hero!” popup may appear only after the restored question is later resolved, and only if it does not alter score, timer, or hints.

Do **not** let a strong battle skip math questions or convert a 7/10 into a pass. That would weaken the lesson plan.

Barn bonus may count toward the existing rank ladder on the end card, labeled as barn XP. It must not be merged into `G.score` at resume time, because exact resume requires the score to come back unchanged.

## Art and audio

Keep the current “draw everything” approach.

**Art**

- Farm background: cached offscreen canvas like `makeBg()`, swapped in during battle and swapped back after.
- Animals and predators: 20–40 line canvas doodles, or emoji (`🐔`, `🦊`, `🦝`) drawn with `fillText` for the first playable milestone, then replaced with doodles if emoji look uneven across devices.
- Seeds: small yellow ovals. Hearts: existing gold/pink palette.
- Hit feedback: battle-only particles, using feathers and dust colors (`#fff6d8`, `#c4a574`). Do not reuse the frozen math `parts` array unless it is restored from the snapshot afterward.
- Palette shift: battle UI can keep Baloo 2 / Nunito and the yellow buttons, with a grass/barn accent so the mode change is obvious.

**Audio**

- Reuse `osc` / `noise` / `sfx`.
- New SFX: `peck`, `hurt`, `seed`, `level`, `howdy` (battle start), `barn` (battle end).
- Battle music: a second short chiptune pattern. Restore the math `A.bpm` and `A.step` on return.
- Mute button stays global.

**Weight**

No new network assets in v1 beyond the fonts already loaded. Pages workflow stays a file copy.

## File and module structure

v1 can stay in `index.html` if the battle code is clearly sectioned. The file is already a single IIFE-style block. Recommended sections to add, in order:

1. Battle constants and roster tables  
2. `snapshotMath`, freeze, and restore  
3. `B` state, spawn, update, collide  
4. Farm `makeFarmBg()` and battle draw  
5. Battle HUD / announcement modals  
6. Input branch for battle vs frozen math  
7. Save fields: `animal`, `unlockedAnimals`, `farmStars`

If `index.html` grows past roughly 1,200–1,400 lines, split without adding a bundler:

```
index.html          shell, math game, mode switch, exact resume
battle.js           survivor loop, roster, farm draw
```

Then update `.github/workflows/pages.yml` to copy `battle.js` into `_site`. Until that split, Pages needs no workflow change.

Suggested new `state` values:

| State | Meaning |
| --- | --- |
| `battleIntro` | Announcement / short farm intro; math already frozen |
| `battle` | Arena running; math frozen |
| `battlePick` | Level-up card, arena frozen; math frozen |
| `battlePause` | Battle pause card; math frozen |
| `battleOutro` | Return announcement; math still frozen until restore |

`pause()` and `visibilitychange` must treat battle as its own pause, without unfreezing math. The single rAF loop calls battle tick/draw while `mathFrozen` is set. Math `tick` runs only when math is not frozen and `state === 'play'`.

Debug hooks for later implementation (not for production kids):

- `?battle=1` starts a sandbox battle from the map so the arena can be tested without a math run.
- `?resumeTest=1` runs the exact-resume harness against a live question.

Guard both so a normal visit never sees them.

## Transitions and announcement screens

Use the existing `modal()` card, same rise animation, same focus-on-button behavior.

Snapshot math **before** the intro modal replaces whatever was on screen.

**Into battle**

- Kick: `Slice Squadron · Cadet` (planet and run, as today)
- Title: **Switching to battle mode!**
- Body: “Foxes are in the henhouse! Your math question will wait right here.”
- Button: **Let’s go!**

**Out of battle (survived)**

- Title: **Switching back to math mode**
- Body: “The farm is safe. Question 5 of 10 is still waiting.”
- Small stats: time survived, predators bopped. Barn bonus can be mentioned as saved for the end of the run.
- Button: **Keep flying**

**Out of battle (tuckered out)**

- Title first card: **Tuckered out!**
- Then the same switching-back card, so the mode change is always explicit.

Do not auto-dismiss these cards. A kid should tap to continue. The math timer stays frozen while a card is up.

The return card must not say that the next question is starting, and restore must not spawn a fresh set of asteroids.

## HUD during battle

Replace the math prompt and question dots with a battle HUD:

- Pause, mute (same buttons)
- Hearts
- Round timer
- Battle XP bar and level
- Animal name
- Predators bopped (optional)

The math HUD is hidden, not discarded. Restore puts back the saved prompt, hint, dots, score, and combo. Dimmed question dots are optional during battle only; they are not the restored math HUD.

## Testing approach

There is no automated test suite. Implementation should be checked in the browser, desktop and a narrow mobile viewport. Exact-resume checks in **Exact resume** are required, not optional polish.

**Math preservation**

- [ ] Mid question 5, enter battle, return, and confirm it is still question 5 with the same `remainingMs`.
- [ ] Score, streak, lane, and coach-tip count survive the battle.
- [ ] An explain card that was open comes back; battle does not dismiss it for good.
- [ ] Question 10 never triggers battle; the run-end card still appears.
- [ ] 8/10 still clears; battle bonus does not change stars or the restored score.
- [ ] Back to map from battle pause drops the run, same as math pause.
- [ ] Deep-equal snapshot and remaining-ms checks pass.

**Battle loop**

- [ ] Keyboard WASD and arrows move in 8 directions.
- [ ] Touch drag moves the animal; release stops.
- [ ] Auto-attack hits the nearest predator with no fire key.
- [ ] Contact costs one heart, then i-frames.
- [ ] Seeds level the animal and the 3-card pick pauses the arena.
- [ ] Timer end returns to the frozen math question.
- [ ] HP 0 shows Tuckered out, then the same math question continues.
- [ ] Spawn cap holds; the tab stays responsive with a full Cadet swarm.

**Modes and chrome**

- [ ] Lane tap / 1–4 / Space still work in math and do nothing to the frozen snapshot during battle.
- [ ] Pause, Escape, P, and tab-hide freeze battle without unfreezing math.
- [ ] Mute works in both modes.
- [ ] Reduced-motion: fewer particles, game still playable.
- [ ] Map, lessons, reset progress, and ranks still work.
- [ ] Save/load: mute, stars, chosen animal persist after refresh.
- [ ] After return, space background, math music BPM, and sequencer step resume.
- [ ] Resize during battle does not reset the math timer.

**Kid pass**

- [ ] A Cadet battle is winnable by moving without using upgrades well.
- [ ] Announcement text is readable on a phone.
- [ ] No gore, no fail of the math run.
- [ ] After battle, the same asteroids are still on screen where they paused.

Manual checklist is the gate. The `?resumeTest=1` harness is what proves deep-equal and unchanged remaining time.

## Phased milestones

### Milestone 0 — Plan (this run)

- [x] Study match flow, state, rendering, audio, save, deploy
- [x] Write this plan on branch `battle-mode`
- [x] Revise the plan so mode switches resume math exactly
- [ ] Owner answers the open questions below

### Milestone 1 — Mode switch and exact resume

- [ ] During question 5, snapshot and freeze math, including `G.t` and `now`
- [ ] Show “Switching to battle mode!” without advancing the question
- [ ] Placeholder farm screen (animal can move)
- [ ] “Switching back to math mode” restores the snapshot
- [ ] Deep-equal and `remainingMs` checks pass, including an in-flight bullet and an open explain card
- [ ] Pause, tab-hide, and resize during battle leave the math timer frozen
- [ ] Math lane controls unchanged outside battle and inert while frozen

### Milestone 2 — Survivor core

- [ ] Farm background, chicken doodle or emoji, hearts, timer
- [ ] Keyboard and touch movement
- [ ] Auto-attack nearest predator
- [ ] Fox spawns, chase, contact damage, i-frames, puff on defeat
- [ ] Round ends on timer, then exact math restore

### Milestone 3 — Waves, XP, upgrades

- [ ] Cadet spawn table and predator cap
- [ ] Seeds, XP bar, level-up with 3 cards
- [ ] Four to six upgrades from the pool
- [ ] Tuckered-out path restores the same math question with no run fail

### Milestone 4 — Rosters, rewards, difficulty

- [ ] Duck / Pig / Sheep (and later unlocks if approved)
- [ ] Predator roster and Pilot/Ace scaling
- [ ] Barn bonus shown on the run-end card, not added to `G.score` on resume
- [ ] Animal pick + save fields
- [ ] Battle chiptune and new SFX, with math BPM and step restored

### Milestone 5 — Polish and Pages

- [ ] Announcement copy names the paused question
- [ ] Reduced-motion pass, phone layout pass
- [ ] README controls updated
- [ ] If split, `pages.yml` copies `battle.js`
- [ ] Full browser checklist on desktop and mobile, including exact-resume tests
- [ ] Merge to `main` only when the owner wants it live

## Recommended defaults (until the owner decides)

| Topic | Default |
| --- | --- |
| Trigger | Once per run, mid question 5, including mid-fall or an open explain card |
| Resume | Exact snapshot restore; same question and same remaining timer |
| Length | 40s / 50s / 60s by Cadet / Pilot / Ace |
| Lose | Tuckered out, same math question resumes, small end-card XP |
| Starter animal | Chicken |
| v1 roster | Chicken, Duck, Pig, Sheep |
| Art | Canvas doodles, emoji acceptable for milestone 2 |
| Math stars | Unchanged by battle |
| Skip battle | Not in v1; pause can still quit to map |
| File layout | Stay in `index.html` until it gets unwieldy |

## Open questions for the owner

Exact resume is decided: battle pauses math and restores it unchanged. These questions remain.

1. **Trigger moment:** Is mid question 5 the right beat, or should the pause happen at a different question, still with exact resume?
2. **Length:** Are 40–60 seconds right for Ollie, or should the first battles be shorter (~30s)?
3. **Losing:** Confirm that a tuckered-out animal should restore the same math question with no battle retry. Or should Cadet offer one retry of the battle only?
4. **Skip:** Should there be a “Skip battle” button on the announcement card for days when Ollie only wants math? Skipping would still restore the frozen question.
5. **Roster:** Selectable from the start, or unlock animals as planets are mastered? Any favorite animals to include or leave out?
6. **Predators:** Are foxes, coyotes, wolves, hawks, weasels, raccoons, and snakes all OK, or should wolves/snakes wait because they feel scarier?
7. **Rewards:** Should barn XP affect ranks on the end card, or stay cosmetic? It will not change the score restored after battle.
8. **Art:** Emoji animals for speed, or doodle sprites from the first playable build?
9. **Touch:** Drag-to-follow, or an on-screen stick?
10. **Parent control:** Should a map toggle turn battle mode off entirely?
11. **Name:** Keep “battle mode,” or use a farm name like “Barnyard Brawl” / “Henhouse Heroes”?
12. **Split files:** Keep one `index.html`, or allow `battle.js` once the mode lands?

## Out of scope for the first implementation

- Online scores, accounts, or a second HTML page
- Vampire, blood, or fail-the-run game over
- Changing the 8-of-10 mastery rule
- A build step or game engine
- Saving an in-progress run across reloads
- Publishing this branch; Pages still deploys `main` only
