# Ollie Math Games

Math games for Ollie.

## Slice Squadron

An original space-shooter for practising fractions. Each of the 8 planets teaches one idea with a short demo, then three runs (Cadet, Pilot, Ace) that get faster, with music that speeds up too. Get 8 out of 10 right to clear a run.

**Play it:** https://allxsmith.github.io/ollie-math-games/

| Planet | Idea |
| --- | --- |
| Slice Station | What a fraction is |
| Twin Moons | Equivalent fractions |
| Big Dipper | Comparing fractions |
| Crunch Comet | Simplifying |
| Matchbox Nebula | Adding and subtracting, same bottoms |
| Mixmatch Rings | Adding and subtracting, different bottoms |
| Times Tunnel | Multiplying |
| Whole Lotta Planet | Mixed numbers |

Controls: tap or click a lane, or use the arrow keys and Space (1 to 4 also pick a lane). Progress is saved in the browser.

### Battle breaks: Chickens vs Witches

Every five questions the run pauses for a battle. Pick a hero, run around an endless farm, and let the weapons fire by themselves while witches, zombies and spiders pile in. Then the same math question comes back exactly as it was.

![Egg Blaster in the pumpkin patch](docs/img/pumpkin-patch.jpg)

| | |
| --- | --- |
| ![Picking a hero](docs/img/heroes.jpg) | ![Level up cards](docs/img/level-up.jpg) |
| ![The Grand Witch on the hockey rink](docs/img/grand-witch.jpg) | ![The graveyard at night](docs/img/graveyard.jpg) |

- **Fractions earn the time.** 50 seconds, plus 10 for each right answer. Five out of five also drops a golden egg.
- **The night goes on.** Weapons, levels and the spot on the map are kept from one battle to the next, and so are the baddies' tougher waves.
- **Losing costs no math.** The same question, clock, score and streak come back either way. A knockout only turns the night back a minute and makes the next battle a little gentler.
- **Stars unlock heroes.** Three to start, nine in all.

**Just battle.** The big button on the map plays Chickens vs Witches by itself, with no fractions and no clock. It lasts until the hero is tuckered out, then shows how long you lasted next to your record. It has its own hero and save, so it never changes the night that fractions earn, and stars from the fractions still unlock the heroes.

Battle controls: drag anywhere to run and tap with a second finger to dash, or use WASD or the arrow keys and Space. P or Esc pauses.

**Grown-ups:** open the game with `#battle` on the end of the address to jump straight into a battle, or hold the button at the bottom of the map. Every hero is open there and nothing is saved.

How it works and what to tune: [docs/battle-mode-plan.md](docs/battle-mode-plan.md).

The full concept ladder and mastery rules are in [lesson-plan.md](lesson-plan.md).

## How it's built

No build step, no libraries and no sound files. The one image, `battle/banner.jpg`, is a picture of the game for the map button. `index.html` holds the fractions game and `battle/` holds the battle: plain scripts that sculpt the characters, draw them in 3D with WebGL and play the music. Pushing to `main` runs `.github/workflows/pages.yml`, which publishes the site to GitHub Pages.

Exact-resume check: open `index.html?resumeTest=1`. The page prints `RESUME PASS` when every part of the math question matches after a battle.

The characters come from [Ollie's First Game](https://github.com/Sbfoster01/ollies-first-game). They are sculpted again from scratch here, and none of its files are used.
