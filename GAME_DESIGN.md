# SNAPPIO — Game Design

## Core loop

1. Home is play-first: one large primary **Play** button continues at your first
   unfinished level, with a small preview of that next tray's items in the hero card (70% of the screen remains visible around the tray's edges; the HUD
   is minimal). Secondary modes (Daily Tidy, Weekly Challenge, Zen Endless) live as
   compact tile row in one card; progress/stars sit in the hero, Today's goals in a quiet
   collapsible card (collapsed by default), and Levels/Album/Achievements in a small bottom nav row.
2. A messy tabletop appears. Empty target pads sit in a tidy grid on the far side; the
   real objects are scattered in front. Slot silhouettes stay hidden at rest on every
   level and mode so players find the matching slot themselves.
3. Touch an object — it lifts slightly, grows, casts a smaller shadow and reveals the
   silhouette of its own unplaced slot (selection feedback + bubble sound + light
   haptic).
4. Drag it with your finger. When it is close to **its own** target, that pad lights up.
5. Release:
   - **Correct target within tolerance** → the object hops and snaps into the exact
     target pose with a bounce, sparkle burst, ring ping, the room's surface snap +
     correct SFX (wood / ceramic / fabric / airy) and matching haptic.
     Progress updates, hint clears.
   - **Other item's target** → gentle return + wobble, soft "boop" sound, target flashes
     red, counted as a mistake (moves +1).
   - **Empty table area** → quiet return, moves +1, counted as a mistake (wrong-drop
     sound + haptic).
6. Each level has a countdown by default (HUD beside the progress bar): 90 s on Level 1,
   −1 s per level, floored at 35 s from Level 56. It turns coral in the final 10 s. Running out of time
   fails the attempt: the **Time's Up** modal shows organized count with Try Again / Home.
   Pausing (button, back or backgrounding) freezes the countdown. **Relaxed Mode**
   (Settings → Play, off by default) disables the countdown and Time's Up modal; the HUD
   swaps the timer for a calm "N to go" pill. Scoring, hints, mistakes and stars do not
   depend on time, so they behave exactly the same in both modes. The first Time's Up
   while the timer is on also offers a one-tap "Try Relaxed Mode" nudge (EN + VI) that
   enables Relaxed Mode, persists the choice and retries the level without a countdown.
   The nudge is shown at most once (`relaxedNudgeSeen`, persisted); Try Again / Home
   dismiss it and keep the timed default.
7. When the last object snaps, the completion modal shows stars (popping in one by one
   with chimes), score, moves, time and hints. Choose **Next Level**, **Replay** or
   **Home**.
8. Pause any time (button or Android back): Resume / Restart / Home. Backgrounding the
   app auto-pauses, stops rendering and pauses music, and freezes the countdown.
9. Home → **Tidy Album** opens the 23-room stamp collection (see below).
10. Home → **Zen Endless** starts a no-timer run of procedurally generated trays
    (see below); leaving the run discards the current run but keeps the personal
    best and never touches story progress.

### Gentle Snap (accessibility assist)

Settings → Play has an opt-in **Gentle Snap** toggle (off by default, persisted as
`gentleSnap`; pending saves migrate with it off). While on, story play in Normal or
Relaxed mode widens the effective drop tolerance by ×1.25, rounded to 2 decimals and
capped at 0.78 (`effectiveTolerance`/`withToleranceForRun` in `src/game/tolerance.ts`).
The effective tolerance is shared by engine drop validation and `FlatBoard` proximity
feedback, and snap accuracy is computed against it. Scoring, stars, hints, countdown and
level curves are unchanged. Challenge mode, Daily Tidy, Weekly Challenge and Zen Endless
ignore the assist entirely; turning it off restores the exact existing tolerances.

### Seasonal Christmas visuals

From Dec 1 to Jan 6 (local device time) Home and menu screens show a lightweight
festive layer: original illustrated background motifs (Christmas tree, Santa,
snowflakes, ornaments), gentle falling snow, snow caps and red Santa hats on
primary/round buttons and a localized "Merry Christmas!" greeting on Home.
Outside the window nothing extra renders. Reduce Motion stops the falling snow
while static accents stay; gameplay, scoring, progression and settings are
untouched (no persisted toggle).

## Controls

- One-finger drag; multi-touch cancels the drag safely.
- All interactive HUD targets are ≥ 46 dp; bottom Hint button 52 dp tall.
- Countdown per level (see core loop); pause/background freezes it; Relaxed Mode
  removes it entirely.

## Levels & themes

69 data-driven levels: 23 themes × 3 levels. Levels 1–30 use 5, 6–7 or 8 required
objects at default tolerance 0.62 with no spares; levels 31–69 use 6, 7 or 8
required objects, a tighter drop tolerance curve (0.56 at Level 31, −0.05 every 5
levels, floored at 0.32 from Level 56) and spare tray items: +1 on 31–48, +2 on
49–60 and +3 on 61–69 (the five hidden-twist levels stay 1:1 in v1). Total tray items
never exceed 11. The countdown is 90 s − 1 s per level, floored at 35 s from
Level 56, so late rooms combine tighter snaps with less time.

| Levels | Required items | Spares | Drop tolerance | Countdown |
| --- | --- | --- | --- | --- |
| 1 | 5 | 0 | 0.62 | 90 s |
| 30 | 8 | 0 | 0.62 | 61 s |
| 31–35 | 6–7 (34: 6) | 1 (34: 0 hidden) | 0.56 | 60–56 s |
| 36–48 | 6–8 | 1 | 0.51 → 0.41 | 55–43 s |
| 49–55 | 6–8 | 2 (50: 0 hidden) | 0.41 → 0.36 | 42–36 s |
| 56–60 | 6–8 | 2 (59: 0 hidden) | 0.32 floor | 35 s floor |
| 61–69 | 6–8 | 3 (68: 0 hidden) | 0.32 floor | 35 s floor |

### Limited-tray twist (opt-in modes)

`LevelTwist` also supports `{ kind: 'limited', capacity }` (pure
`limitedCapacity`/`activeLimitedSlots` in `session.ts`). Only the current batch of
`capacity` target slots is open (open slots are ordered by slot index); clearing the
whole batch opens the next batch. Dropping into a locked slot — even on the item's own
target — is rejected gently as a mistake like existing twist rules, hints only point at
items in the current open batch, and scoring/stars/completion stay unchanged. `FlatBoard`
shows open slots normally and locked slots dimmed/dashed with a small lock while the tip
card reads "Clear the open slots to unlock the next batch — N at a time" (EN + VI).

Limited trays are opt-in only: Challenge mode adds capacity 2–3 on every 4th late level
without an existing twist (`challengeLimitedCapacity`: ids ≥ 31 and `id % 4 === 2`, skip
levels that already have `order`/`reverse`/`hidden`), Daily Tidy adds capacity 2 from
difficulty tier 3 (hard variant/high streak), and Zen Endless adds capacity 2 from tray 6
onward. Normal/Relaxed story levels are unchanged, and layouts remain deterministic.

### Snap and drag feedback (juice)

`src/game/feedback.ts` defines pure proximity and scaling helpers used by `FlatBoard`:
while dragging, `dragProximity` mirrors the engine rule (own target within tolerance =
own, nearby other target = wrong), showing a soft accent ring on the item for its own
slot, a coral danger ring near a wrong slot, and one light haptic when entering a zone
(no audio calls outside `audioManager`, no React state per drag frame — Animated values
only). Rejected drops spring back with a short wobble while the next drag stays
immediately usable. Snapped items use a two-stage pop scaled slightly by accuracy
(`snapPopScale`) and a sparkle burst scaled by accuracy (`snapBurstScale`); Reduce Motion
uses the static scale/burst fallback. Engine tolerance, mistakes, scoring, stars and hint
rules are unchanged.

### Speed medals

Optional cosmetic medals derived purely from run time and the level's countdown
(`speedMedal` in `src/game/medals.ts`): **Gold** ≤ 50% of the limit, **Silver** ≤ 75%,
**Bronze** ≤ 100% (inclusive; untimed levels, including Zen Endless, award none).
Medals never change star calculation, scoring or Normal progress semantics. The
completion modal shows the medal earned on that run (using the Challenge/Daily limit
when active), and Levels cards show the medal derived from the saved Normal best time,
so old saves load unchanged with no new persisted fields and medals persist via the
existing `bestTimeMs` record.

### Achievements & play stats

Home → **Achievements & Stats** opens a read-only screen derived from local progress.
Ten achievements: First Tidy (complete any level), Getting Tidy / Halfway Home / Almost
Spotless (10 / 30 / 60 levels), Three-Star Sparkle (3 stars on any level), Showroom
Ready (all 3 levels in a room at 3 stars), Pure Instinct (all 3 levels in a room cleared
without hints), Full Album (all 23 room stamps), Busy Hands (100 snapped items counting
replays) and New Record (beat a previous best time). Summary stats show levels done,
total stars, perfect rooms, stamps, snapped items, hints, mistakes and best-time beats.
Additive progress fields (`stats` counters, per-level `noHintClear`, optional
`achievementDates` timestamps) are decoded defensively; legacy saves load unchanged with
zeroed counters and no invented dates. Newly unlocked achievements appear in a compact
non-blocking banner on the completion modal, never interrupt gameplay, and Reset
Progress clears all achievement/stats state. No analytics or remote calls.

### Challenge mode

Settings → Play has an opt-in **Challenge mode** toggle (off by default, persisted as
`challengeMode` with the settings codec; v1–v3 saves migrate with it off). While on:
snap tolerance is tighter (×0.7 of the level's normal tolerance, rounded to 2 decimals,
floored at 0.2), the countdown is shorter (×0.75 rounded to whole seconds, floored at
30 s; untimed Endless stays untimed), and hints are capped at 2 per level. Late
levels 31+ also add one extra spare tray item on top of story data
(`challengeExtraDistractorCount`, deterministic by level id/theme, hidden levels
exempt, total tray capped at 11), so Challenge has more look-alike choices to
filter without changing required items, scoring or stars. Attempting a
third hint shows a clear EN/VI message and does not count a hint or change the session.
Challenge mode and Relaxed Mode are mutually exclusive: turning Challenge on forces
Relaxed off, Relaxed is disabled in Settings while Challenge is on, and loading a save
claiming both keeps Challenge and clears Relaxed. Normal mode modifiers are identity
(same tolerance, countdown and unlimited hints), so the 69-level Normal progression is
unchanged. Challenge completions are recorded in the additive `challengeLevels` map of
progress (separate from Normal `levels`), sanitized defensively by the codec, and
cleared by Reset Progress; they never alter Normal stars, best scores or unlocks. Home
and Tidy Album show a separate Challenge summary when records exist, and the completion
modal shows a Challenge badge/note.

### Daily Tidy

- Home's secondary modes card has a compact **Daily Tidy** row with today's state
  (Play daily / Done today · Replay today), current theme, active streak and Hard toggle. Tapping opens `/game/daily`, a deterministic
  date-seeded level generated from the local `YYYY-MM-DD` date: 7 unique items from one
  of the 23 themes, tolerance 0.52, 75 s countdown (Relaxed Mode still removes it).
- Daily levels use reserved ids `10000 + dayNumber`; they never unlock or modify the
  69-level story progress. Completing the same day is idempotent (replay keeps state);
  consecutive local days increment the streak, a missed day resets it to 1 on the next
  completion, and `bestStreak` / `totalCompleted` are tracked.
- Daily state is persisted separately (`snappio:daily:v1`, versioned defensive codec in
  `src/game/daily.ts`): `lastCompletedDate`, `streak`, `bestStreak`, `totalCompleted`.
  Corrupt/version-mismatched data falls back to the empty state. **Reset Progress** also
  clears the Daily Tidy streak/completion along with story progress; audio/settings are
  kept.
- **Daily difficulty** is deterministic from the date key plus optional streak/hard
  toggle (`dailyDifficultyFor`): Mon–Thu tier 0, Friday +1, weekend +2; every 3 streak
  days adds +1 (max +2); the Home **Hard variant** toggle adds +1; total capped at
  tier 4. Per tier: 8 items from tier 2 (7 below), tolerance `0.52 − 0.02 × tier`
  (floor 0.44), countdown `75 s − 3 s × tier` (floor 63 s), and spares capped at 2
  (`dailyDistractorCount`: 0 on tiers 0–1, 1 on tier 2, 2 on tiers 3–4; total tray
  ≤ 10). Generating the same date with the same options is identical, and no extra
  saved schema is added.

### Zen Endless

- Home's modes card has a compact **Zen Endless** tile showing your best score or "No runs
  yet"; tapping it opens `/game/endless`.
  Each run gets a random seed held in memory; pure `generateEndlessTray(seed, tray)`
  in `src/game/endless.ts` builds deterministic trays from the existing 23 themes,
  item pool and layout generator. Tray size ramps 5 → 6 → 7 → 8 items and stays at 8;
  tolerance tightens 0.62 → 0.60 → … by 0.02 per tray and floors at 0.42 from tray 10
  (`trayTolerance`), while the run stays intentionally untimed (no timer tier);
  tray ids use the reserved `20000+` range. Spares start at tray 3: 0 on trays
  0–2, 1 on trays 3–5 and 2 from tray 6 (`endlessDistractorCount`, cap 2, total
  tray ≤ 10), deterministic per seed/tray.
- No countdown and no Time's Up: the HUD always shows the calm "N to go" pill, and
  hints, mistakes, scoring, audio/haptics and Reduce Motion behave exactly like
  normal levels. The HUD title shows `Zen Endless · Tray N`.
- Completing a tray shows a calm run summary ("Tray N Complete · theme · Run: X trays ·
  Y pts") with **Next Tray** / Replay / Home, plus a "New personal best!" cue only when
  the saved best is beaten. The current run tracks `tray`, `traysCleared`,
  `totalScore` and `totalStars` in memory; **Next Tray** advances the same run. Pause /
  Restart act on the current tray; backgrounding auto-pauses; Home or leaving the screen
  discards the current run.
- The additive optional `endlessBest` field in `ProgressData` stores the best
  `traysCleared`, `totalScore` and `totalStars` defensively (missing/corrupt data loads
  as no best, legacy saves load unchanged, backup export/import round-trips it, Reset
  Progress clears it). Endless never writes story progress or Daily Tidy state; no other
  storage schema changes.

### Today's goals

Home shows a quiet **Today's goals** card (collapsed to a one-line header with the done count
until tapped) with 3 small daily goals selected deterministically
from a 5-goal pool by the local date (`dailyGoalsForDate` in `src/game/daily-goals.ts`):
complete today's Daily Tidy, earn 3 stars today, finish 2 levels today, snap 20 items
today or earn a new room stamp today (rotation slides by date; same date ⇒ same goals,
stable as progress changes during the day). Additive counters in the optional
`progress.dailyGoals` field (`dateKey` + `daily/stars/levels/snaps/stamps`, decoded
defensively by the codec; legacy saves load unchanged) are updated on Normal
completions (replays count for stars/snaps; stamp counter uses the album stamp delta),
Daily Tidy completion and Home sync. Counters reset automatically when the local
`dateKey` changes at midnight; Home shows each goal's progress (e.g. 1/3), a completion
checkmark, the done-count pill and an all-done state with EN + VI strings and accessible
labels. Reset Progress clears the daily goal state. No energy, currency, backend,
notifications or analytics; scoring/stars/Daily streak rules are unchanged.

### Weekly Challenge

Home shows a compact **Weekly Challenge** tile keyed by the local week (Monday date key,
`weekKeyForDateKey` in `src/game/weekly.ts`). It offers 3 deterministic trays generated
from the existing 23 themes and item pool with escalating rules: 6 → 7 → 8
required items plus 1 → 2 → 3 spares (`WEEKLY_DISTRACTOR_COUNTS`, total tray
7/9/11), tolerance 0.56 → 0.52 → 0.48, countdown 80 s → 72 s → 64 s; same week
⇒ same trays, Monday local ⇒ fresh set. Tray ids use the reserved `30000+` range. Playing goes through
`/game/weekly?tray=0..2` (no story unlock check, no Normal progress writes); completing a
tray is idempotent and stored in the optional additive `progress.weekly` field
(`weekKey`, `completed`, `badges`, decoded defensively by the codec; old saves load
unchanged). Completing all 3 trays awards that week's badge, kept in a bounded badge
history; Home's tile shows progress 0/3–3/3 (green once the badge is earned) and tapping it
opens the next tray, and the completion modal links to the next tray or shows the badge note.
Reset Progress clears
the weekly state. No backend, notifications, energy or Normal progression changes.

### Room chapters & Tidy Album

- **Levels screen**: a single virtualized list groups the 69 levels into the 23 theme
  chapters (3 cards per room, existing two-line card style). Each chapter header shows
  the room name, tagline, completion (0–3), star total (0–9) and a complete checkmark.
  Sequential unlocking, continue highlight, locked taps and Reset Progress are unchanged.
- **Tidy Album** (Home → Tidy Album): read-only view derived from saved progress with no
  extra storage or schema change. Lists all 23 rooms with blurb, levels done, stars and
  a distinct stamp when all 3 levels are completed with at least 1 star each; in-progress
  and locked rooms are dimmed, and the empty state explains how to earn the first stamp.
  Reset Progress clears stamps automatically. Stamps are static (no motion, safe for
  Reduce Motion and large font scales).

### Cosmetic unlocks (tray palettes & album stickers)

Settings → Appearance offers tray palettes (Classic, Fresh Mint, Warm Sunset, Soft
Lavender) and album stickers (Star, Blossom, Crown). Unlocks are derived automatically
from saved progress — no currency, purchases or backend: Fresh Mint needs 12 total stars,
Warm Sunset 36 stars, Soft Lavender 3 room stamps, Blossom 1 room stamp and Crown 8 room
stamps. Locked items show their requirement and stay disabled; unlocked choices persist
in progress (`selectedPalette`, `selectedSticker`, optional additive fields decoded
defensively from old saves) and Reset Progress re-locks them back to Classic + Star.
The chosen palette recolors the organizer tray frame/insert on the board; the chosen
sticker appears on the Tidy Album header and stamped room seals.

### Order-twist levels

Seven levels across different rooms carry `twist: { kind: 'order' }` in `levels.ts`:
Level 16 (Travel Packing), 26 (Toy Room), 37 (Café Counter), 46 (Science Lab),
55 (Winter Cabin), 61 (Cozy Library) and 67 (Pantry Shelf).
Slots show numbered badges 1→N; items must be snapped in slot order. Dropping an item
out of order (even on its own slot) is rejected as a mistake, hints always point at the
next required item ("Next up: … goes in slot N"), and scoring, stars, tolerance and
completion are unchanged. The other 62 levels keep free-order drag & snap.

### Reverse-order levels

Four levels carry `twist: { kind: 'reverse' }`: Level 8 (Lunch Prep), 21 (Flow State),
42 (Encore!) and 65 (Seed & Saw). Same rules and numbered slot badges as order-twist
levels, but items must snap from the highest-numbered slot down (N → 1). Out-of-order
drops are rejected as mistakes, hints always point at the next required slot in that
sequence, and scoring/stars/tolerance/completion are unchanged.

### Slot silhouettes & hidden-twist levels

Slot ghost silhouettes stay hidden at rest on every level and mode (story, Daily
Tidy, Weekly Challenge, Zen Endless, Challenge): picking up/selecting an item reveals
only that item's own unplaced slot silhouette (`shouldRevealSlotGhost` in
`src/game/feedback.ts`), and a hint reveals/glows the hinted slot for its usual
duration. Filled slots never show a ghost.

Five levels still carry `twist: { kind: 'hidden' }`: Level 14 (Vanity Glow), 34 (Fresh
Canvas), 50 (Trail Mix), 59 (High Score) and 68 (Spice & Sip). Their twist data is kept
for save/layout compatibility and their spare-free rollout/challenge exemption (see
below); their silhouette behaviour now matches every other level. Drop validation,
tolerance, hints, scoring, stars and completion are identical to normal levels, and
invalid drops are rejected gently as mistakes like everywhere else.

### Spare tray items (distractors)

`LevelDef` accepts an optional `distractors?: LevelItemDef[]` list: spare tray items that
fit no cutout. `generateLevelLayout` keeps targets 1:1 with required `items` and emits one
scatter pose per tray object (`items + levelDistractors(level)`); spare object ids continue
after the required range (`obj-<items.length>…`) and have no target id. Levels without
distractors keep their existing layouts byte-for-byte.

Engine rules (`session.ts`): dropping a spare onto any slot is rejected gently as a mistake
(wrong-drop sound/haptic, moves +1, mistakes +1) and the tip card shows "That item is a
spare — it fits no cutout"; dropping it elsewhere on the table is ignored without a move
or mistake. Hints only ever point at required unplaced items, even when a spare is
selected. Completion, stars, score, tolerance and `perfect` use required items only, so
leftover spares never block completion or alter saved records. Hidden-twist levels do
not combine with distractors in v1 (`levelDistractors` returns none); order, reverse and
limited twists do combine, and spares never advance order or open limited batches.

`FlatBoard` renders every tray object as its own draggable item on the existing
Animated/PanResponder path (no per-frame React re-renders) and labels each item for screen
readers (spares announce "Spare item … — it fits no cutout"). The HUD count pill keeps
required progress (`3/6`) and adds `Extras: N`; on plain distractor levels the tip card
reads "Some items are spares — only snap the ones that match a cutout", twist levels with
spares add the short cue "Extras fit no cutout", hints on plain distractor levels read
"Only the {item} fits this spot" and rejecting a spare shows "That item is a spare — it
fits no cutout" (EN + VI). Reduce Motion, touch targets and the plain Views + Images board
budget are unchanged; no new art, dependency or save schema.

Story rollout (`levels.ts` data): Levels 1–30 are 1:1. Levels 31–48 carry 1 spare,
49–60 carry 2 and 61–69 carry 3, with the total tray capped at 11 items (the 4×3 scatter
grid supports 12). Hidden-twist levels (14, 34, 50, 59, 68) do not combine with
distractors in v1 and stay 1:1. Order, reverse, duplicate/lookalike and limited-twist
levels keep their spares; spares never advance order or open batches. Every spare uses
existing art with a model and label distinct from that level's required items.

Opt-in modes derive spares deterministically from existing seed/date/tray/tier state via
pure `pickSpares` in `src/game/levels/spares.ts` (same inputs ⇒ identical tray):

- **Daily Tidy**: tiers 0–1 (calm weekdays/Friday) have no spares; weekend/harder tier 2
  adds 1 spare; tiers 3–4 add 2 (cap 2, total tray ≤ 10; tier 3+ still adds the capacity-2
  limited twist).
- **Zen Endless**: trays 0–2 have no spares; trays 3–5 add 1 spare; tray 6+ adds 2
  (cap 2, total tray ≤ 10; limited twist also starts at tray 6).
- **Weekly Challenge**: trays 0/1/2 add 1/2/3 spares (total tray 7/9/11).
- **Challenge mode**: late levels 31+ add one extra spare on top of story data,
  deterministic by level id/theme, while total tray ≤ 11; hidden levels stay spare-free.
  E.g. Level 31 has 2 spares in Challenge (6+2), Level 61 has 4 (6+3+1=10) and an 8-slot
  Level 63 at 11 items keeps its 3 spares. The added limited-tray twist still applies on
  every 4th late level without a twist.

Scoring, stars, speed medals, tolerance, countdown and progress/storage stay unchanged
in every mode because spares are never required items; existing Normal/Relaxed and
Challenge completions load without format changes. Spare-item HUD/tip copy is shared
across all modes in EN + VI (`Extras: N`, spare tip/short cue, hint and reject messages).

### Lookalike & duplicate-item levels

Five 8-item late levels add near-zero-cost recognition difficulty with the same art keys,
layout generator and engine rules: Level 33 (Master Mechanic), 39 (Barista Boss), 48
(Eureka!), 57 (Snowed In) and 63 (Library Night). Each has a duplicate-item pair (two
slots sharing one art model with numbered labels: Wrench 1/2, Glass 1/2, Flask 1/2, Mug 1/2,
Notepad 1/2) plus lookalike pairs already in the tray (Paintbrush/Flat Brush, Glass/Wine
Glass, Reagent A/B, Book/Open Book, Pen/Pencil). Labels are translated EN + VI and hints
name the numbered item so the player can tell the two slots apart; each duplicate still
has its own object id, target slot and drag gesture. Scoring, tolerance, twists and all
other 64 levels are unchanged.

| # | Theme | Levels | Identity | Items (shared across the room's 3 levels) |
| --- | --- | --- | --- | --- |
| 1–3 | Study Desk | Desk Rescue, Notes & Nibbles, Study Showdown | Tidy up before class | Pencil, Notepad, Book, Laptop, Mug, Pen, Open Book, Keyboard, Paintbrush, Monitor |
| 4–6 | Bedroom | Sweet Dreams, Cozy Corner, Bedroom Bliss | A calm corner for sweet dreams | Alarm Clock, Book, Mug, Headphones, Phone, Laptop, Gamepad, Music Disc |
| 7–9 | Kitchen | Counter Clear-Up, Lunch Prep, Kitchen Conqueror | Fresh and ready for lunch | Mug, Glass, Fork, Knife, Bottle, Cutting Board, Blender, Wine Glass, Pot, Pan, Teapot |
| 10–12 | Bathroom | Fresh Start, Sparkle Shelf, Spa Day | Spa-fresh and sparkling | Lotion, Tonic, Bandage, Pills, Syringe, First-Aid Kit, Flask, Microscope |
| 13–15 | Dresser Top | Glam Tidy, Vanity Glow, Dresser Dream | Vanity treats, neatly placed | Palette, Brush, Handbag, Wallet, Key, Flat Brush, Cash, Passport |
| 16–18 | Travel Packing | Pack Light, Carry-On Check, Globe Trotter | Pack smart, travel light | Passport, Camera, Key, Wallet, Tote Bag, Handbag, Duffel Bag, Cash |
| 19–21 | Workspace | Clear Desk, Focus Mode, Flow State | Clear desk, clear mind | Laptop, Monitor, Keyboard, Phone, Headphones, Microphone, Music Disc, Gamepad |
| 22–24 | Living Room | Cozy Tidy, Shelf Life, Living Harmony | Cozy evenings, neat shelves | Mug, Book, Headphones, Music Disc, Walkman, Teapot, Clock, Phone |
| 25–27 | Toy Room | Toy Toss, Playtime Pickup, Toy Box Hero | Playtime, then tidy time | Gamepad, Walkman, Headphones, Music Disc, Phone, Microphone, Camera, Clock |
| 28–30 | Picnic Setup | Picnic Prep, Basket Case, Sunny Feast | Sunshine, snacks and smiles | Tote Bag, Bottle, Glass, Fork, Knife, Cutting Board, Wine Glass, Teapot |
| 31–33 | Garage Bench | Garage Glow, Bolt & Bright, Master Mechanic | Tools back in their slots | Hammer, Wrench, Wrench 1, Wrench 2, Pliers, Saw, Drill, Clipboard, Paintbrush, Flat Brush, Spare Key |
| 34–36 | Art Studio | Fresh Canvas, Palette Party, Gallery Night | Paint splashes, tidy trays | Palette, Paintbrush, Flat Brush, Pencil, Notepad, Clipboard, Pen, Camera |
| 37–39 | Café Counter | Morning Brew, Latte Lane, Barista Boss | Coffee, cake and calm | Mug, Glass, Glass 1, Glass 2, Coffee Pot, Teapot, Fork, Knife, Wine Glass |
| 40–42 | Music Room | Sound Check, Vinyl Vibes, Encore! | Turn it up, tidy it down | Headphones, Walkman, Music Disc, Microphone, Phone, Gamepad, Keyboard, Laptop |
| 43–45 | Weekend Market | Stall Setup, Market Rush, Saturday Haul | Fresh finds, neatly packed | Shopping Bag, Tote Bag, Wallet, Cash, Key, Bottle, Cutting Board, Blender |
| 46–48 | Science Lab | Lab Prep, Formula Fun, Eureka! | A tidy lab is a happy lab | Microscope, Flask, Flask 1, Flask 2, Syringe, Reagent A, Reagent B, Clipboard, Sample Tray |
| 49–51 | Camping Trip | Camp Setup, Trail Mix, Wilderness Win | Pack the van, chase the pines | Water Bottle, Camp Mug, Pot, Pan, Cutting Board, Tote Bag, Teapot, Flask |
| 52–54 | Beach Vacation | Shoreline Shuffle, Boardwalk Bags, Sunset Pack-Up | Sun, sand and tidy bags | Camera, Passport, Wallet, Tote Bag, Bottle, Glass, Handbag, Headphones |
| 55–57 | Winter Cabin | Fireside Tidy, Cocoa Corner, Snowed In | Firelight and tidy shelves | Mug, Mug 1, Mug 2, Book, Open Book, Teapot, Clock, Headphones, Gamepad |
| 58–60 | Game Night | Player Ready, High Score, Final Boss Tidy | Power up, tidy up | Gamepad, Music Disc, Walkman, Headphones, Phone, Microphone, Camera, Laptop |
| 61–63 | Cozy Library | Shelf Rescue, Quiet Chapters, Library Night | Book nook, neatly shelved | Open Book, Book, Notepad, Notepad 1, Notepad 2, Clipboard, Pen, Pencil, Teapot |
| 64–66 | Garden Shed | Potting Bench, Seed & Saw, Garden Glory | Green thumbs, tidy tools | Pot, Flask, Cutting Board, Saw, Pliers, Flat Brush, Tote Bag, Bottle |
| 67–69 | Pantry Shelf | Pantry Prep, Spice & Sip, Pantry Perfection | Warm jars, tidy shelves | Pan, Pot, Cutting Board, Teapot, Mug, Glass, Fork, Knife |

Each level item references a flat art key from `assets/items` (Kenney "Generic Items",
CC0; `model` in `LevelDef` is the historical field name for that art key). Themes are
palette/tray definitions in `src/game/levels/themes.ts`; theme id `beauty` is presented
as **Dresser Top** (vanity/accessory props from the available pack).
### Layout algorithm

- Table world bounds: x ∈ [−1.8, 1.8], z ∈ [−3.6, 3.2] (render box x ∈ [−1.9, 1.9],
  z ∈ [−3.75, 3.3], inset by safe-area HUD).
- Targets: 2-column grid (x = ±0.74, Δz = 0.92, start z = −2.95); odd last item centered.
- Scatter: deterministic 3-column jittered grid in front of the target grid, seeded by
  `level.id` (`mulberry32`), x ∈ [−1.1, 1.1] (jitter ±0.06), z centered in
  [0.5, 2.86] for ≤6 items or [1.1, 2.86] for 7–8 items (jitter ±0.02), with short rows
  centered so items stay apart on every screen size. Deterministic across devices. Above
  8 tray items (spares) the grid switches to 4 columns × 3 rows, x ∈ [−1.5, 1.5], z ∈
  [1.05, 2.86] (jitter ±0.04 / ±0.015), supporting up to 12 tray objects; story and
  mode content cap at 11 items while keeping the same clearance rules.

## Scoring & stars

| Component | Value |
| --- | --- |
| Each organized object | +100 |
| Snap accuracy bonus | +0…60 (avg `1 − dist/tolerance`) |
| Each hint used | −25 |
| Each mistake (wrong target or empty-table drop) | −10 |
| Minimum score | 50 per object |

Stars: ★★★ = 0 hints and 0 mistakes · ★★ = 0 hints with ≤1 mistake, or ≤1 hint with
0 mistakes · ★ = completed otherwise. The completion modal always shows a calm one-line
next-star goal (keep-perfect on ★★★, skip hints or avoid mistakes on ★★, avoid both on ★),
derived from the same thresholds. Time is a pass/fail deadline rather than a star
component. Only the best stars, score, fewest moves and fastest time per level are kept;
`timesPlayed` increments on every completion (a timed-out attempt saves nothing).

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
- Settings: music on/off + volume, SFX on/off + volume, haptics on/off, Relaxed Mode,
  Challenge mode, Gentle Snap, Relaxed nudge seen flag, language (`system` / `en` / `vi`).
  `gentleSnap` is additive and defaults off for legacy saves. v1 saves
  migrate with `relaxedMode: false`, language `system` and the nudge unshown; v2 saves
  gain `relaxedNudgeSeen: false`. Reset Progress requires confirmation and keeps
  settings.
- Per-theme sound/haptics come from `src/game/levels/themeAudio.ts` (4 surface profiles:
  wood, ceramic, fabric, airy; see `AUDIO_GUIDE.md`). Chapters and Tidy Album are pure
  derivations of progress — no new saved fields.
- Backup: Settings → Backup exports a versioned `snappio-backup` JSON snapshot (progress +
  settings + app version/date) via the system share sheet; Import validates it through the
  pure codec, shows a summary, and replaces both stores only after confirmation. All
  offline — no network, accounts or new native modules.
- Everything works offline; no backend, ads, purchases or analytics exist in the MVP.
  Future monetization hooks (e.g. rewarded hint ads) can attach at the Hint button and
  level-pack boundary without touching the engine.
