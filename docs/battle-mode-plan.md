# Battle mode plan: farm-animal survivor gameplay between math rounds

Planning only. This document is the design for adding a Vampire Survivors-style farm battle in the middle of a Slice Squadron math run. Implementation is a later run.

**Branch:** `battle-mode`  
**Repo:** [allxsmith/ollie-math-games](https://github.com/allxsmith/ollie-math-games)  
**Live game:** https://allxsmith.github.io/ollie-math-games/

## Goal

Ollie starts a normal math match. Partway through, the game announces **“Switching to battle mode!”** and switches into a farmyard survivor round: Ollie steers a farm animal that auto-attacks while cartoon farm predators close in. After a short round the game announces **“Switching back to math mode”** and the same math run continues from the next unanswered question.

Tone stays kid-friendly and cartoony. Predators puff into feathers, dust, or stars. No vampires, no gore, no blood.

The math lesson stays the point of the game. Battle mode is a palate cleanser so the run feels less “only math,” then hands the same 10-question run back intact.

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
5. Player taps a lane or uses arrows / A-D / 1–4 / Space. Ship lerps to the lane and fires. Hit, wrong hit, or timeout resolves the question. Wrong or slow never ends the run: the correct asteroid glows, then an explain card (`state === 'explain'`). First Cadet run of a planet also shows up to 3 coach tips after correct answers.
6. 10 questions. 8 clears (1 star), 9 is 2 stars, 10 is 3 stars. Fail is a retry card, not a game over. Clearing Ace masters the planet.
7. End card adds run score + star bonus into saved XP, updates stars, daily streak, ranks.

Pause: Pause button, Escape, or P, and also `visibilitychange` when the tab hides. Pause currently only works when `state === 'play'`.

### State management

- Screen state is a single string: `map | play | explain | end | lesson | pause`.
- Live run is `G`. Leaving to the map sets `G = null` and **drops the in-progress run**. That is existing behavior; battle mode should keep it.
- Persistent save key `slice-squadron-v1` in `localStorage`: `stars`, `seen`, `muted`, `xp`, `days`, `day`, `best`. `load()` fills missing fields, so new save fields can be added safely.
- Audio starts on first pointer. Mute is saved. Music is an original Web Audio chiptune (no samples). SFX names today: `laser`, `boom`, `good`, `bad`, `win`, `tick`.

### Rendering and assets

- Fullscreen 2D canvas, `requestAnimationFrame`, `dt` capped at 0.05s.
- Space background is a cached offscreen canvas. Stars, particles, popups, bullets, and a vector-drawn ship are all procedural.
- Answers on asteroids are canvas pies, bars, and stacked fractions.
- UI chrome (map, HUD, modals) is HTML/CSS on top of the canvas. Fonts: Baloo 2 and Nunito from Google Fonts.
- No image sprites, no audio files, no emoji art yet. `prefers-reduced-motion` disables CSS animations; canvas motion still runs.

### Input today

- Canvas `pointerdown` picks a lane from `clientX`.
- Keyboard is gated on `state === 'play'`.
- Touch action is disabled on the canvas so taps do not scroll.

Battle mode needs free 2D movement, so it cannot reuse lane tapping. Math mode should keep the current lane controls unchanged.

## Design principles

1. **Math progress is sacred.** A battle never changes answered questions, stars, or the 8-of-10 rule.
2. **Wrong answers still never end the game.** A lost battle also does not fail the math run.
3. **Stay lightweight.** Canvas shapes, optional emoji glyphs, Web Audio. No sprite sheets required for v1.
4. **Fit the current loop.** New `state` values, a battle object `B` beside `G`, same modal/HUD/pause/mute patterns.
5. **One battle per run, mid-run.** Enough action to break up the math, short enough that a 9–10 year old still finishes the questions.
6. **Kid difficulty.** Slow predators, generous hearts, short rounds, readable tells.

## Trigger rules

### When battle starts

Default rule (recommended):

- After question **5 of 10** is fully finished (result recorded, and any explain/coach card dismissed).
- Only **once per run**.
- Only if the run is still in progress (`G.qi === 5` and `G.qi < 10`).
- Never during the lesson, map, pause, or end card.
- Never in the middle of a falling-asteroid question.

Sequence:

1. Question 5 resolves as today.
2. If an explain card is due, show it first. Battle waits until the player taps Got it.
3. Freeze math: hide asteroid prompt, stop math `tick`, keep `G` in memory.
4. Show announcement modal: **“Switching to battle mode!”** plus one line of farm flavor (“The hens need a hero!”). Button: **Let’s go!**
5. Optional 2-second farmyard intro with the chosen animal, then `state = 'battle'`.

Do **not** start battle after question 10. The run should end on the normal results card.

### When battle ends

A battle ends when any of these happens:

| End | Condition | Then |
| --- | --- | --- |
| Time up | Round timer hits 0 (survive) | Victory sting, then return announcement |
| Hearts empty | Animal HP reaches 0 | Soft “tuckered out” card, then return announcement |
| Player skips | Pause → “Back to math” (see open questions) | Return announcement, no battle bonus |

Return sequence:

1. `state = 'battleOutro'`.
2. Modal: **“Switching back to math mode”** and “Question 6 of 10 is next.” Button: **Keep flying**.
3. Restore space background, math HUD, math BPM, lane input.
4. Call the existing `nextQuestion()` path so question 6 starts with a fresh timer. Asteroid clocks must **not** include battle time.

### What is preserved

Keep the live `G` object untouched during battle:

- `w`, `l`, `k`, `qi`, `res`, `score`, `streak`, `best`, `coach`
- Planet and difficulty
- Remaining questions (6–10)

Battle has its own object `B` (hearts, timer, XP, upgrades, entities). Battle score does not rewrite `G.res`.

If the player chooses **Back to map** from pause, drop both `G` and `B`, same as today’s abandoned run.

Reload mid-run already loses the run (nothing writes in-progress `G` to `localStorage`). Battle does not need mid-run persistence in v1.

### Cadet / Pilot / Ace

Battle still appears on all three runs so the surprise stays part of the loop. Difficulty scales (below). First-ever Cadet on Slice Station still gets the battle, but with the gentlest spawn table, so the new mode shows up early.

## Core survivor loop

Arena: the same fullscreen canvas, redrawn as a farmyard (grass, fence posts, barn silhouette, hay bales as simple shapes). Camera stays fixed; the animal moves in screen space. Predators spawn just off-screen and walk toward the animal.

Round length (recommended):

| Run | Battle length | Hearts | Notes |
| --- | --- | --- | --- |
| Cadet | 40 seconds | 5 | Slow spawns, big pickup radius |
| Pilot | 50 seconds | 4 | Adds one new predator type |
| Ace | 60 seconds | 4 | Faster spawns, still readable |

A 9–10 year old should be able to finish Cadet by moving and letting auto-attack work.

### Movement

**Keyboard:** Arrow keys or WASD. Diagonal movement allowed. Speed is constant; no dash required in v1.

**Touch:** Drag anywhere on the canvas to steer. The animal walks toward the finger (or a floating stick under the finger). Releasing stops movement. This matches “touch the canvas” without needing a precision virtual stick, and it works on a phone held by a kid.

**Pause:** Existing Pause button, Escape, P, and tab-hide. Battle pause card: **Keep defending** / **Back to map**. Math pause copy stays as it is.

Math lane taps must be ignored while `state` is a battle state. Battle drag must be ignored while `state === 'play'`.

### Auto-attack

The animal attacks on its own. No fire button.

- Every animal has a **signature attack** on a cooldown (peck, mud splat, wool puff, and so on).
- Aim: nearest predator in range. If none, hold fire.
- Projectiles or short melee arcs are canvas shapes, using the existing `parts` / `popup` helpers.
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

Battle XP is separate from math XP until the round ends.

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
2. Card: **“Tuckered out!”** “You kept the predators busy. Back to the math stars.”
3. Then the usual **“Switching back to math mode”** card.
4. Math resumes at the next question with `G` unchanged.
5. A lost battle still grants a small participation barn bonus (below), smaller than a survive bonus.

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

Select screen: before the first battle of a session, or from the map as **Pick animal**. Locked animals show a lock and the unlock hint. Choice saved as `S.animal`.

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

Math mastery stays 8 of 10. Battle never adds or removes a correct answer.

Recommended rewards:

1. **Barn bonus XP** added on the run-end card, on top of math score:
   - Survive: 150 Cadet / 200 Pilot / 250 Ace, plus 10 per battle level reached.
   - Tuckered out: 50 flat.
2. **Farm stars** (cosmetic tally on the map): +1 for surviving a battle. Does not unlock planets.
3. **Animal unlocks** as in the roster, so math mastery and battles both feed the farm.
4. Optional **next-question cheer**: if the player survived, the first math question after battle shows a small “Barn hero!” popup. No extra hint on Ace (Ace stays hint-free). Cadet/Pilot can keep their normal hint rules.

Do **not** let a strong battle skip math questions or convert a 7/10 into a pass. That would weaken the lesson plan.

Battle XP should count toward the existing rank ladder (Space Cadet → Galaxy Legend) so ranks still feel like one game. Show it as part of “XP earned” on the end card, labeled so it is clear it came from the barn.

## Art and audio

Keep the current “draw everything” approach.

**Art**

- Farm background: cached offscreen canvas like `makeBg()`, swapped in during battle and swapped back after.
- Animals and predators: 20–40 line canvas doodles, or emoji (`🐔`, `🦊`, `🦝`) drawn with `fillText` for the first playable milestone, then replaced with doodles if emoji look uneven across devices.
- Seeds: small yellow ovals. Hearts: existing gold/pink palette.
- Hit feedback: existing `explode` / `popup`, using feathers and dust colors (`#fff6d8`, `#c4a574`) instead of space explosion colors.
- Palette shift: battle UI can keep Baloo 2 / Nunito and the yellow buttons, with a grass/barn accent so the mode change is obvious.

**Audio**

- Reuse `osc` / `noise` / `sfx`.
- New SFX: `peck`, `hurt`, `seed`, `level`, `howdy` (battle start), `barn` (battle end).
- Battle music: a second short chiptune pattern, barnyard bounce, slightly faster than map BPM. Restore the math `A.bpm` on return.
- Mute button stays global.

**Weight**

No new network assets in v1 beyond the fonts already loaded. Pages workflow stays a file copy.

## File and module structure

v1 can stay in `index.html` if the battle code is clearly sectioned. The file is already a single IIFE-style block. Recommended sections to add, in order:

1. Battle constants and roster tables  
2. `B` state, spawn, update, collide  
3. Farm `makeFarmBg()` and battle draw  
4. Battle HUD / announcement modals  
5. Input branch for battle vs math  
6. Save fields: `animal`, `unlockedAnimals`, `farmStars`

If `index.html` grows past roughly 1,200–1,400 lines, split without adding a bundler:

```
index.html          shell, math game, mode switch
battle.js           survivor loop, roster, farm draw
```

Then update `.github/workflows/pages.yml` to copy `battle.js` into `_site`. Until that split, Pages needs no workflow change.

Suggested new `state` values:

| State | Meaning |
| --- | --- |
| `battleIntro` | Announcement / short farm intro |
| `battle` | Arena running |
| `battlePick` | Level-up card, arena frozen |
| `battlePause` | Pause card |
| `battleOutro` | Return announcement |

`pause()` and `visibilitychange` must treat `battle` like `play`. `update` / `draw` call battle tick/draw when `B` is active. Math `tick` runs only in `play`.

Debug hook for later implementation (not for production kids): `?battle=1` starts a sandbox battle from the map so the arena can be tested without playing five questions. Guard it so a normal visit never sees it.

## Transitions and announcement screens

Use the existing `modal()` card, same rise animation, same focus-on-button behavior.

**Into battle**

- Kick: `Slice Squadron · Cadet` (planet and run, as today)
- Title: **Switching to battle mode!**
- Body: “Foxes are in the henhouse! Steer your chicken and hold them off.”
- Button: **Let’s go!**

**Out of battle (survived)**

- Title: **Switching back to math mode**
- Body: “The farm is safe. Question 6 of 10 is next.”
- Small stats: time survived, predators bopped, barn bonus.
- Button: **Keep flying**

**Out of battle (tuckered out)**

- Title first card: **Tuckered out!**
- Then the same switching-back card, so the mode change is always explicit.

Do not auto-dismiss these cards. A kid should tap to continue. Timers in the arena stay frozen while a card is up.

During the 0.4s after question 5, do not spawn the next asteroids under the modal.

## HUD during battle

Replace the math prompt and question dots with:

- Pause, mute (same buttons)
- Hearts
- Round timer
- Battle XP bar and level
- Animal name
- Predators bopped (optional)

Question dots can stay visible but dimmed, so Ollie sees the math run is waiting at 5/10.

## Testing approach

There is no automated test suite. Implementation should be checked in the browser, desktop and a narrow mobile viewport.

**Math preservation**

- [ ] Play questions 1–5, enter battle, return, and confirm question 6 is next, with `res` still length 5.
- [ ] Score, streak, and coach-tip count survive the battle.
- [ ] Explain card after a wrong question 5 appears **before** the battle announcement.
- [ ] Question 10 never triggers battle; the run-end card still appears.
- [ ] 8/10 still clears; battle bonus does not change stars.
- [ ] Back to map from battle pause drops the run, same as math pause.

**Battle loop**

- [ ] Keyboard WASD and arrows move in 8 directions.
- [ ] Touch drag moves the animal; release stops.
- [ ] Auto-attack hits the nearest predator with no fire key.
- [ ] Contact costs one heart, then i-frames.
- [ ] Seeds level the animal and the 3-card pick pauses the arena.
- [ ] Timer end returns to math.
- [ ] HP 0 shows Tuckered out, then math continues.
- [ ] Spawn cap holds; the tab stays responsive with a full Cadet swarm.

**Modes and chrome**

- [ ] Lane tap / 1–4 / Space still work in math and do nothing harmful in battle.
- [ ] Pause, Escape, P, and tab-hide freeze battle.
- [ ] Mute works in both modes.
- [ ] Reduced-motion: fewer particles, game still playable.
- [ ] Map, lessons, reset progress, and ranks still work.
- [ ] Save/load: mute, stars, chosen animal persist after refresh.
- [ ] After return, space background and math music resume.

**Kid pass**

- [ ] A Cadet battle is winnable by moving without using upgrades well.
- [ ] Announcement text is readable on a phone.
- [ ] No gore, no fail of the math run.

Manual checklist is the gate. A later `?battle=1` sandbox speeds repeat tests.

## Phased milestones

### Milestone 0 — Plan (this run)

- [x] Study match flow, state, rendering, audio, save, deploy
- [x] Write this plan on branch `battle-mode`
- [ ] Owner answers the open questions below

### Milestone 1 — Mode switch, math frozen

- [ ] After question 5, show “Switching to battle mode!”
- [ ] `G` stays in memory; question 6 does not start yet
- [ ] Placeholder farm screen (animal can move)
- [ ] “Switching back to math mode” resumes `nextQuestion()`
- [ ] Pause and tab-hide work on the placeholder
- [ ] Math lane controls unchanged outside battle

### Milestone 2 — Survivor core

- [ ] Farm background, chicken doodle or emoji, hearts, timer
- [ ] Keyboard and touch movement
- [ ] Auto-attack nearest predator
- [ ] Fox spawns, chase, contact damage, i-frames, puff on defeat
- [ ] Round ends on timer

### Milestone 3 — Waves, XP, upgrades

- [ ] Cadet spawn table and predator cap
- [ ] Seeds, XP bar, level-up with 3 cards
- [ ] Four to six upgrades from the pool
- [ ] Tuckered-out path returns to math with no run fail

### Milestone 4 — Rosters, rewards, difficulty

- [ ] Duck / Pig / Sheep (and later unlocks if approved)
- [ ] Predator roster and Pilot/Ace scaling
- [ ] Barn bonus XP on the run-end card
- [ ] Animal pick + save fields
- [ ] Battle chiptune and new SFX

### Milestone 5 — Polish and Pages

- [ ] Announcement copy, dimmed question dots, barn-hero popup
- [ ] Reduced-motion pass, phone layout pass
- [ ] README controls updated
- [ ] If split, `pages.yml` copies `battle.js`
- [ ] Full browser checklist on desktop and mobile
- [ ] Merge to `main` only when the owner wants it live

## Recommended defaults (until the owner decides)

| Topic | Default |
| --- | --- |
| Trigger | Once per run, after question 5 is fully done |
| Length | 40s / 50s / 60s by Cadet / Pilot / Ace |
| Lose | Tuckered out, math continues, small XP |
| Starter animal | Chicken |
| v1 roster | Chicken, Duck, Pig, Sheep |
| Art | Canvas doodles, emoji acceptable for milestone 2 |
| Math stars | Unchanged by battle |
| Skip battle | Not in v1; pause can still quit to map |
| File layout | Stay in `index.html` until it gets unwieldy |

## Open questions for the owner

1. **Trigger:** Is after question 5 of every run the right beat, or should battle wait until a planet is mastered, or only appear on Pilot/Ace?
2. **Length:** Are 40–60 seconds right for Ollie, or should the first battles be shorter (~30s)?
3. **Losing:** Confirm that a tuckered-out animal should still return to math with no retry. Or should Cadet offer one retry of the battle only?
4. **Skip:** Should there be a “Skip battle” button on the announcement card for days when Ollie only wants math?
5. **Roster:** Selectable from the start, or unlock animals as planets are mastered? Any favorite animals to include or leave out?
6. **Predators:** Are foxes, coyotes, wolves, hawks, weasels, raccoons, and snakes all OK, or should wolves/snakes wait because they feel scarier?
7. **Rewards:** Should barn XP affect ranks, or stay cosmetic (farm stars and animal unlocks only)?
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
- Publishing this branch; Pages still deploys `main` only
