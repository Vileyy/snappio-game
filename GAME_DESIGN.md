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
     target pose with a bounce, sparkle burst, ring ping, the room's surface snap +
     correct SFX (wood / ceramic / fabric / airy) and matching haptic.
     Progress updates, hint clears.
   - **Other item's target** → gentle return + wobble, soft "boop" sound, target flashes
     red, counted as a mistake (moves +1).
   - **Empty table area** → quiet return, moves +1, no mistake penalty.
6. Each level has a countdown by default (HUD beside the progress bar): 90 s on Level 1,
   −1 s per level, floored at 45 s. It turns coral in the final 10 s. Running out of time
   fails the attempt: the **Time's Up** modal shows organized count with Try Again / Home.
   Pausing (button, back or backgrounding) freezes the countdown. **Relaxed Mode**
   (Settings → Play, off by default) disables the countdown and Time's Up modal; the HUD
   swaps the timer for a calm "N to go" pill. Scoring, hints, mistakes and stars do not
   depend on time, so they behave exactly the same in both modes.
7. When the last object snaps, the completion modal shows stars (popping in one by one
   with chimes), score, moves, time and hints. Choose **Next Level**, **Replay** or
   **Home**.
8. Pause any time (button or Android back): Resume / Restart / Home. Backgrounding the
   app auto-pauses, stops rendering and pauses music, and freezes the countdown.
9. Home → **Tidy Album** opens the 20-room stamp collection (see below).

## Controls

- One-finger drag; multi-touch cancels the drag safely.
- All interactive HUD targets are ≥ 46 dp; bottom Hint button 52 dp tall.
- Countdown per level (see core loop); pause/background freezes it; Relaxed Mode
  removes it entirely.

## Levels & themes

60 data-driven levels: 20 themes × 3 levels. Levels 1–30 ramp 5 → 6–7 → 8 objects at
default tolerance; levels 31–60 use 6 → 7 → 8 objects with progressively tighter drop
tolerance (0.56 → 0.41, default 0.62).

### Room chapters & Tidy Album

- **Levels screen**: a single virtualized list groups the 60 levels into the 20 theme
  chapters (3 cards per room, existing two-line card style). Each chapter header shows
  the room name, tagline, completion (0–3), star total (0–9) and a complete checkmark.
  Sequential unlocking, continue highlight, locked taps and Reset Progress are unchanged.
- **Tidy Album** (Home → Tidy Album): read-only view derived from saved progress with no
  extra storage or schema change. Lists all 20 rooms with blurb, levels done, stars and
  a distinct stamp when all 3 levels are completed with at least 1 star each; in-progress
  and locked rooms are dimmed, and the empty state explains how to earn the first stamp.
  Reset Progress clears stamps automatically. Stamps are static (no motion, safe for
  Reduce Motion and large font scales).

### Order-twist levels

Four levels across different rooms carry `twist: { kind: 'order' }` in `levels.ts`:
Level 16 (Travel Packing), 26 (Toy Room), 37 (Café Counter) and 46 (Science Lab).
Slots show numbered badges 1→N; items must be snapped in slot order. Dropping an item
out of order (even on its own slot) is rejected as a mistake, hints always point at the
next required item ("Next up: … goes in slot N"), and scoring, stars, tolerance and
completion are unchanged. The other 56 levels keep free-order drag & snap.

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
| 31–33 | Garage Bench | Garage Glow, Bolt & Bright, Master Mechanic | steel blue & safety orange | hammer, wrench, pliers, saw, drill, paintbrush, brush, clipboard |
| 34–36 | Art Studio | Fresh Canvas, Palette Party, Gallery Night | lilac & paint-splash violet | palette, paintbrush, flat brush, pencil, pen, notepad, camera, clipboard |
| 37–39 | Café Counter | Morning Brew, Latte Lane, Barista Boss | cream & roasted brown | mug, glass, wine glass, coffee pot, teapot, fork, knife, blender |
| 40–42 | Music Room | Sound Check, Vinyl Vibes, Encore! | indigo & neon pink | headphones, walkman, disc, microphone, phone, gamepad, keyboard, laptop |
| 43–45 | Weekend Market | Stall Setup, Market Rush, Saturday Haul | fresh green & sunny yellow | shopping bag, tote, wallet, cash, key, bottle, cutting board, blender |
| 46–48 | Science Lab | Lab Prep, Formula Fun, Eureka! | cyan & lab teal | microscope, flask, syringe, reagents, sample tray, first-aid kit, clipboard |
| 49–51 | Camping Trip | Camp Setup, Trail Mix, Wilderness Win | pine green & canvas tan | water bottle, mug, pot, pan, cutting board, tote, teapot, flask |
| 52–54 | Beach Vacation | Shoreline Shuffle, Boardwalk Bags, Sunset Pack-Up | sky blue & sand | camera, passport, wallet, tote, handbag, bottle, glass, headphones |
| 55–57 | Winter Cabin | Fireside Tidy, Cocoa Corner, Snowed In | frost blue & mahogany | mug, book, open book, teapot, clock, headphones, gamepad, disc |
| 58–60 | Game Night | Player Ready, High Score, Final Boss Tidy | violet & arcade magenta | gamepad, disc, walkman, headphones, phone, microphone, camera, laptop |

Each level item references a flat art id from `assets/items` (Kenney CC0)
(`assets/models/snappio_models.bin`, 48 single-mesh models with baked vertex colours).
Theme id `beauty` is presented as **Dresser Top** (vanity/accessory props from the
available pack); the other nine themes keep their names.

### Layout algorithm

- Table world bounds: x ∈ [−1.8, 1.8], z ∈ [−3.6, 3.2].
- Targets: 2-column grid (x = ±0.74, Δz = 0.92, start z = −2.95); odd last item centered.
- Scatter: deterministic 3-column jittered grid in front of the target grid, seeded by
  `level.id`, with short rows centered so items stay apart on every screen size.
  Deterministic across devices.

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
repeat every ~0.9 s, and the bottom tip card shows e.g. "Look for the glowing cutout for
the mug". On order-twist levels the hint ignores the selected object and always points
at the next required slot (with the slot number in the tip). Hints never move or
auto-complete objects.

## Progression & persistence

- Level 1 unlocked by default; completing level N unlocks N+1. Saved progress with gaps
  is sanitized on load.
- Saved: per-level completed, stars, best score, best moves, best time, times played;
  total stars shown on Home, Levels and Settings.
- Settings: music on/off + volume, SFX on/off + volume, haptics on/off, Relaxed Mode
  (v2 payload; v1 saves migrate with `relaxedMode: false`). Reset Progress requires
  confirmation and keeps settings.
- Per-theme sound/haptics come from `src/game/levels/themeAudio.ts` (4 surface profiles:
  wood, ceramic, fabric, airy; see `AUDIO_GUIDE.md`). Chapters and Tidy Album are pure
  derivations of progress — no new saved fields.
- Everything works offline; no backend, ads, purchases or analytics exist in the MVP.
  Future monetization hooks (e.g. rewarded hint ads) can attach at the Hint button and
  level-pack boundary without touching the engine.
