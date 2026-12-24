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

During question 5, the run announces **Switching to battle mode!** and pauses that math question. A chicken fights kid-friendly Halloween witches and spooky creatures with visible weapons that level up. Steer with WASD, the arrow keys, or a finger drag. After the battle, **Switching back to math mode** restores the same question, timer, score, and streak. A lost battle never costs math progress.


The `battle/` folder from `main` is kept in this branch. This branch still plays the 2D pixel-art battle from `battle2d.js`.

The full concept ladder and mastery rules are in [lesson-plan.md](lesson-plan.md).

## How it's built

The math game lives in `index.html`. Battle mode draws 2D pixel sprites from `battle_sprites.js` and `battle2d.js` on the same canvas. There is no build step. Pushing to `main` runs `.github/workflows/pages.yml`, which publishes the site to GitHub Pages.

Exact-resume check: open `index.html?resumeTest=1`. The page prints `RESUME PASS` when the math snapshot matches after a battle pause.
