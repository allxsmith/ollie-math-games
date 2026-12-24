# Battle mode: Chickens vs Witches

What the battle is, the rules it keeps with the fractions, and where to change things. This replaces the first plan, which described the farm-animal battle that was here before.

## The idea

Fractions are the way in, and the battle is the prize. Answer five questions, run wild for a minute or so with a chicken who throws eggs at witches, then land back on the exact question you left. Everything earned in a battle is still there next time, so the best reason to do five more fractions is the next five levels.

The characters and the jokes come from [Ollie's First Game](https://github.com/Sbfoster01/ollies-first-game): the Egg Blaster rooster, the Tater Hen, the Splash Duck and friends against witches, spiders, zombies and hockey zombies. They were sculpted again from scratch, and none of that game's files are used. The genre is the "survivor" kind: you only steer, and the weapons fire by themselves. Names, art, music and code here are original.

## Rules between fractions and battles

| Rule | Value | Where |
| --- | --- | --- |
| When a battle comes | When question 6 loads, and again from the results screen | `midBattle`, `endBattle` in `index.html` |
| How long it lasts | 50 seconds, plus 10 for each right answer in the last five | `BASE`, `PER` |
| Five out of five | A golden egg drops in the battle | same |
| "Save it for later" | The time is banked, up to 150 seconds | same |
| Losing | Costs no math progress. The night steps back 60 seconds and the next battle is gentler | `endBout` in `battle/game.js` |
| Winning | The night goes on from where it stopped | same |
| No 3D on the device | The fractions work as usual, without battles | `midBattle` |
| An error in a battle | The battle closes and the question comes back | `index.html` |

The math question is frozen before the battle and put back after it: the numbers, the asteroids, the clock, the score, the streak and the music. `index.html?resumeTest=1` checks each of those and prints `RESUME PASS`.

## Just battle

The big button on the map plays the battle with no fractions and no clock (`justBattle` in `index.html`, `endless` in `battle/game.js`).

- It ends at a knockout. The card shows how long you lasted, how many baddies you poofed, your level, and your record, with Play again and Back to the map.
- It saves every few seconds and when paused, so a run can be put down and picked up later with the same health.
- It keeps its own save (`solo`) and record (`soloBest`). The night and the banked time from fractions are never touched, and neither are XP, stars or the streak.
- Heroes still unlock with stars from the fractions.
- After 8 minutes the baddies climb faster than in a fractions battle, so every run has an ending.

## The battle

**Steering.** Drag anywhere, or WASD or the arrow keys. A second finger, the Dash button or Space dashes, which uses stamina. P or Esc pauses.

**Heroes.** Nine, opened by the stars from the fraction runs (0, 0, 0, 3, 6, 10, 15, 21 and 28). Each starts with a different weapon and has one small perk.

**Weapons.** Up to five at once, six levels each. A weapon at its top level, plus the power-up it goes with, turns into its super version from a golden egg.

| Weapon | What it does | Goes with | Super version |
| --- | --- | --- | --- |
| Egg Blaster | Fires eggs at the nearest baddie | Extra Eggs | Golden Goose Gun |
| Worm Whip | Whips side to side | Corn on the Cob | Mega Worm |
| Spud Chucker | Lobs potatoes that go boom | Big-ifier | Loaded Baked Potato |
| Chick Parade | Karate chicks circle around you | Turbo Sneakers | Chick-nado |
| Splash Puddle | Puddles that soak and slow | Juice Box | Duck Pond Flood |
| Triple Feather | A fan of feathers | Alarm Clock | Feather Storm |
| Slap Shot | A puck that bounces between baddies | Hot Sauce | Hat Trick |
| Rainbow Ray | A rainbow through everybody | Lucky Clover | Double Rainbow |
| Cock-a-doodle-BOOM | A crow that pushes baddies back | Trash Can Lid | Rooster Rock Concert |
| Stomp-a-saurus | A dino foot drops from the sky | Tater Magnet | Dino Dance |
| Chomp Buddy | A dino buddy who chomps | Band-Aids | T-Wrecks |

**Power-ups.** Up to five: health, armor, speed, stamina, damage, faster firing, bigger attacks, extra shots, pick-up range, luck and slow healing.

**Pie slices.** Healing comes as pie. A quarter pie gives back a quarter of your health, and the screen says so.

**Baddies.** They get tougher, faster and more numerous with every minute of the night. Giant spiders, mega zombies, bat swarms, rings and broom fly-bys come at set times (`EVENTS`). The Grand Witch comes at 8 minutes and then every 6, stronger each time. Baddies poof into smoke and stars, with no blood.

**The map.** It never ends. Each 16-unit square is worked out from its position when you get near it, so a place looks the same when you come back and nothing is stored. Six areas: Sunny Coop, Pumpkin Patch, Web Woods, Spooky Graveyard, Zombie Hockey Rink and Witchy Wetlands. The light goes from day to sunset to moonlight as the night goes on.

## Kindness settings

- Hits hurt about half as much at the start and reach full strength at 3½ minutes.
- Every battle has one second wind: the first time health runs out, the hero gets half of it back and the crowd is pushed away.
- After a knockout, baddies have 14% less health and hit 16% softer in the next battle, up to four steps. Each win takes one step back.

`tough()` in `battle/game.js` holds the curve. `want` in the same file sets how big the crowd gets.

## Files

| File | What's in it |
| --- | --- |
| `battle/gl.js` | The WebGL renderer: instanced models, one shadow map, cartoon outlines, sprites |
| `battle/models.js` | Every character, weapon and prop, sculpted in code |
| `battle/world.js` | The endless map, the six areas, the light |
| `battle/game.js` | Heroes, weapons, baddies, waves, saving |
| `battle/ui.js` | Bars, menus, cards, touch and keys |
| `battle/sound.js` | The battle tune and effects |

The battle is saved in the browser under `slice-squadron-night-v1`, apart from the math progress.

## Smoothness

The battle watches its own frame time and steps down when a device can't keep up: there are four levels, and each one down draws fewer pixels and fewer baddies (260, 210, 160, then 110 at most). The lower levels also drop the crowd's outlines, and only a device under 25 frames a second loses the shadows. One hiccup changes nothing, and the picture climbs back up when frames stay quick. The bars and buttons are a separate layer that is drawn less often and less sharply during play, with outlined words drawn once and stamped.

## What was tested, and what wasn't

Tested by a script that plays the real page with simulated input and a software 3D renderer:

- Whole runs: fractions, battle, the same question, results, second battle, map.
- Win, knockout, quit, and a device with no 3D.
- About 2,500 units walked in each direction, with no missing ground and the same places on return.
- Seven battles in a row for each hero with a clumsy player that reacts late and wanders. The first two battles were nearly always won, and later ones were lost about one time in four.
- Just battle: start, save, leave, come back, knockout, play again, and the fractions night left alone. A clumsy player mostly lasted 2 to 5 minutes, and the best run lasted 14.
- Tablet, phone upright and phone sideways layouts, by screenshot.

Also opened in Chrome on a Mac, where the battle runs on a real graphics chip. Not tested: a real tablet or phone, and how the sound actually sounds.

## Trying a battle quickly

Add `#battle` to the address, or hold "Grown-ups: hold to test a battle" at the bottom of the map. Every hero is open and nothing is saved.
