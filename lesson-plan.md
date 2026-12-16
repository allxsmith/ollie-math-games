# Slice Squadron: fraction lesson plan

An original arcade space-shooter for Ollie (about 9 to 10). The game is `index.html` in this folder, served by GitHub Pages from this repo.

## How every planet works

1. **Demo first.** A 3 to 4 step animated lesson (pies and bars that fill slice by slice) introduces the idea.
2. **Cadet run** (3 asteroids, slowest, hint always on screen). The first 3 questions of the very first Cadet run also show a *Coach tip* after a correct answer, so the "why" sticks.
3. **Pilot run** (4 asteroids, faster). The hint only appears once the asteroids are about halfway down.
4. **Ace run** (4 asteroids, fastest, no hints).
5. Each run is 10 questions. **8 of 10 clears it** (9 = two stars, 10 = three stars). Fail and you simply retry, with an offer to rewatch the lesson.
6. Clearing Ace **masters the planet**, plays the next planet's lesson, then drops straight into its Cadet run.

Speed: asteroids fall in 12 s (Cadet), 9 s (Pilot), 6.5 s (Ace), shaving 0.2 s off each question in a run.
Music: original chiptune loop (Web Audio, no samples) at 124 / 136 / 150 BPM by run, +2 BPM each question, so the tempo climbs with the speed.

Wrong or too slow: the right asteroid glows green, then a card shows the answer with a picture and the reason. No game over.

## Gamification (the "gotta solve it" pull)

- Points per hit: 100 plus up to 100 for speed, times a combo multiplier (x2 at a 3 streak, x3 at 6).
- Live streak counter, combo pop-ups, explosions and sound effects.
- Level-complete screen: confetti, stars popping in, XP counting up, "Perfect run" badge.
- XP totals into ranks: Space Cadet, Pilot (2,000), Captain (6,000), Commander (15,000), Admiral (30,000), Galaxy Legend (60,000).
- Daily play streak (days in a row) and a star count out of 72 on the map.
- Progress saves in the browser on that device.

## The concept ladder

| # | Planet | Concept | Cadet | Pilot | Ace |
|---|---|---|---|---|---|
| 1 | Slice Station | What a fraction is (pies and sectioned bars) | Halves, thirds, quarters; match picture to fraction both ways | Up to sixths, pies and bars | Up to twelfths |
| 2 | Twin Moons | Equivalent fractions | Multiply by 2 or 3 | Multiply by up to 5 | Both directions (find the bigger or smaller twin) |
| 3 | Big Dipper | Comparing (biggest / smallest) | Same bottoms | Same bottoms or same tops | Everything different |
| 4 | Crunch Comet | Simplifying | Divide by 2 | Divide by up to 4 | Up to 6, with half-simplified traps |
| 5 | Matchbox Nebula | Add and subtract, same bottoms | Adding | Adding and subtracting | Bigger denominators |
| 6 | Mixmatch Rings | Add and subtract, different bottoms | One bottom is a multiple of the other | Common pairs like 1/3 + 1/4 | Any pair up to a common bottom of 24 |
| 7 | Times Tunnel | Multiplying fractions | Whole number times a fraction | Fraction times fraction | Mixed, answers in simplest form |
| 8 | Whole Lotta Planet | Mixed numbers and improper fractions | Improper to mixed | Both directions | Bigger numbers |

Wrong answers are built from the real mistakes kids make: counting unshaded parts, adding the bottoms, adding the same number to top and bottom, only simplifying the top, and so on.

## Ideas for later

- Number-line planet (placing fractions between 0 and 1).
- Fractions of a set ("1/3 of 12 aliens").
- Dividing fractions.
- Re-asking missed questions at the end of a run.
