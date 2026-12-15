# SNAPPIO — Game Design

## Core loop

1. Home screen → **Play** continues at your first unfinished level (70% of the screen
   remains visible around the tray's edges; the HUD is minimal).
2. A messy tabletop appears. Target pads with ghost silhouettes sit in a tidy grid on
   the far side; the real objects are scattered in front.
3. Touch an object — it lifts slightly, grows and casts a smaller shadow (selection
   feedback + bubble sound + light haptic).
4. Drag it with your finger. When it is close to **its own** target, that pad lights up.
5. Release:
   - **Correct target within tolerance** → the object hops and snaps into the exact
     target pose with a bounce, sparkle burst, ring ping, chime + snap SFX and haptic.
     Progress updates, hint clears.
   - **Other item's target** → gentle return + wobble, soft "boop" sound, target flashes
     red, counted as a mistake (moves +1).
   - **Empty table area** → quiet return, moves +1, no mistake penalty.
6. Each level has a countdown (HUD beside the progress bar): 90 s on Level 1, −1 s per
   level, floored at 45 s. It turns coral in the final 10 s. Running out of time fails
   the attempt: the **Time's Up** modal shows organized count with Try Again / Home.
   Pausing (button, back or backgrounding) freezes the countdown.
7. When the last object snaps, the completion modal shows stars (popping in one by one
   with chimes), score, moves, time and hints. Choose **Next Level**, **Replay** or
   **Home**.
8. Pause any time (button or Android back): Resume / Restart / Home. Backgrounding the
   app auto-pauses, stops rendering and pauses music, and freezes the countdown.

## Controls

- One-finger drag; multi-touch cancels the drag safely.
- All interactive HUD targets are ≥ 46 dp; bottom Hint button 52 dp tall.
- Countdown per level (see core loop); pause/background freezes it.

## Levels & themes

30 data-driven levels: 10 themes × 3 levels. Difficulty ramps 5 → 6–7 → 8 objects.

| # | Theme | Levels | Palette / identity | Items (Kenney Generic Items art) |
| --- | --- | --- | --- | --- |
| 1–3 | Study Desk | Desk Rescue, Lamp & Leaves, Study Showdown | warm amber & blue | books, mug, laptop, mouse, keyboard, desk lamp, plant, radio |
| 4–6 | Bedroom | Sweet Dreams, Cozy Corner, Bedroom Bliss | lavender & rose | teddy bear, cushions, pillows, bedside lamp, books, radio, laptop, plant |
| 7–9 | Kitchen | Counter Clear-Up, Lunch Prep, Kitchen Conqueror | mint & cream | mug, plate, bowl, apple, banana, sandwich, juice carton, soda bottle |
| 10–12 | Bathroom | Fresh Start, Sparkle Shelf, Spa Day | aqua & sky | mirror, candle, plants, rinse cup, lotion bottle, lantern, speaker |
| 13–15 | Dresser Top | Glam Tidy, Vanity Glow, Dresser Dream | pink & peach | vanity mirror, sun hat, sunglasses, gift box, jewelry box, tea cup, candle, succulent |
| 16–18 | Travel Packing | Pack Light, Carry-On Check, Globe Trotter | sky blue & sand | camera, cap, sunglasses, water bottle, travel bottle, snack carton, guide book, soda |
| 19–21 | Workspace | Clear Desk, Focus Mode, Flow State | cool slate & green | laptop, mug, mouse, keyboard, desk lamp, books, radio, succulent |
| 22–24 | Living Room | Cozy Tidy, Shelf Life, Living Harmony | sage & terracotta | teddy bear, cushions, pillows, candle, books, plant, table lamp |
| 25–27 | Toy Room | Toy Toss, Playtime Pickup, Toy Box Hero | candy yellow & blue | cube pets: panda, bunny, cat, penguin, chick, fox, koala, piggy |
| 28–30 | Picnic Setup | Picnic Prep, Basket Case, Sunny Feast | grass green & checkered cloth | picnic basket, apple, sandwich, soda, sun hat, sunglasses, cookie, donut |

Each level item references a flat art id from `assets/items` (Kenney CC0)
(`assets/models/snappio_models.bin`, 48 single-mesh models with baked vertex colours).
Theme id `beauty` is presented as **Dresser Top** (vanity/accessory props from the
available pack); the other nine themes keep their names.

### Layout algorithm

- Table world bounds: x ∈ [−1.8, 1.8], z ∈ [−3.6, 3.2].
- Targets: 2-column grid (x = ±0.74, Δz = 0.92, start z = −2.95); odd last item centered.
- Scatter: rejection-sampled in x ∈ [−1.38, 1.38], z ∈ [0.75, 2.78] (or 0.30 when 3 target
  rows), min spacing 0.68–0.74, from a seeded PRNG (`level.id`). Deterministic across
  devices; guaranteed non-overlapping by a grid fallback.

## Scoring & stars

| Component | Value |
| --- | --- |
| Each organized object | +100 |
| Snap accuracy bonus | +0…60 (avg `1 − dist/tolerance`) |
| Each hint used | −25 |
| Each mistake (wrong target drop) | −10 |
| Minimum score | 50 per object |

Stars: ★★★ = 0 hints and 0 mistakes · ★★ = ≤1 hint and ≤2 mistakes · ★ = completed.
Time is a pass/fail deadline rather than a star component. Only the best stars, score,
fewest moves and fastest time per level are kept; `timesPlayed` increments on every
completion (a timed-out attempt saves nothing).

## Hints

Pressing **Hint** picks the last-selected unplaced object (or the first unplaced object),
increments `hintsUsed`, plays a sparkle chime and highlights the matching target for 4
seconds: the target's ring, glow disc and ghost pulse bright gold, expanding ping rings
repeat every ~0.9 s, and the bottom tip card shows e.g. "Look for the cutout for
the mug". Hints never move or auto-complete objects.

## Progression & persistence

- Level 1 unlocked by default; completing level N unlocks N+1. Saved progress with gaps
  is sanitized on load.
- Saved: per-level completed, stars, best score, best moves, best time, times played;
  total stars shown on Home, Levels and Settings.
- Settings: music on/off + volume, SFX on/off + volume, haptics on/off. Reset Progress
  requires confirmation and keeps settings.
- Everything works offline; no backend, ads, purchases or analytics exist in the MVP.
  Future monetization hooks (e.g. rewarded hint ads) can attach at the Hint button and
  level-pack boundary without touching the engine.
