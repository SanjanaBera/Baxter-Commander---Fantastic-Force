Build a web app called "Baxter Building: Fantastic Force", a superhero mission and
resource management hub for the Fantastic Four. Recreate the design and behaviour
described below exactly. Do not add extra pages, widgets, or decoration.

STACK
- React + Vite (JavaScript is fine). No UI library, no Tailwind, plain CSS in one file.
- Load fonts from Google Fonts: "Doto" (dot-matrix, weights 400 and 800) and "DM Sans"
  (400/500/600). Fallbacks: 'Courier New', monospace and system-ui, sans-serif.
- No images and no external assets. Everything is CSS and inline SVG.
- Persist all state to localStorage under the key "ff1" (wrap every read and write in
  try/catch).

DESIGN PRINCIPLES
- Light, calm, minimal, Nothing-phone-inspired. Lots of whitespace, hairline borders,
  no heavy shadows, no dark mode (color-scheme: light).
- The base UI is neutral. Colour appears ONLY through the heroes' elements.
- Dot-matrix font (Doto) for the logo, numbers, section headings and small labels.
  DM Sans for everything else. Sentence case, no all-caps labels.

COLOUR TOKENS
--bg #F2F4F3, --card #FAFBFA, --ink #1B1D1C, --mute #838985, --line #DADFDC
--fire #FF5A2E, --water #1FA3B5, --air #7C80E6, --earth #9A7A55
Status text: Available #23794a, On Mission #D9461F, Resting var(--mute)
Warning box: background #FFF0EA, text #B53A17, radius 12px

ELEMENT MAPPING (ability = element)
- Mr. Fantastic: Science = Air, colour --air
- Invisible Woman: Defence = Water, colour --water
- Human Torch: Fire power = Fire, colour --fire
- The Thing: Raw strength = Earth, colour --earth

LAYOUT
- Centered container, max-width 1040px, padding 20px. Header: logo "BAXTER BUILDING"
  (Doto 800, 22px) with "Fantastic Force" below it (Doto 400, 13px, muted).
  Nav pills on the right: Hub, Missions, Timeline, [New mission] (filled dark),
  Calm mode (toggle), Reset demo. Pills: 1px --line border, --card background,
  radius 99px, 14px/500. Active pill: --ink background with --bg text.
- Page glow: a fixed full-screen radial-gradient(70% 45% at 50% 100%) at the bottom.
  It is transparent by default. When a hero is selected on the Hub, it turns into that
  hero's element colour at about 25% opacity (use color-mix), with a .7s transition.
- Responsive: the board and the two-column panels collapse to one column below 800px.

VIEW 1: HUB
1. Four hero buttons in a centered flex-wrap row (gap 26px, width 150px each).
   Each has: an orb, the hero name (600), the element name (Doto 13px muted), the ability
   name (Doto 13px muted), and a status pill (12px, 1px border, radius 99px).
2. THE ORB (the signature element): a 128px circle, 1px --line border, --card background.
   Inside is a .core circle (inset 16px) with
   radial-gradient(circle at 36% 30%, #fff 0, <element colour> 82%) and a "pulse"
   animation (scale to .9 and opacity .8 at 50%). Pulse speed shows status:
   Available = 3.2s, On Mission = .9s, Resting = no animation and opacity .28.
   Hover or selected: scale 1.07, and the border takes the element colour when selected.
   Per-element effects:
   - Fire: the core has box-shadow 0 0 34px 6px (colour at 50%), plus 3 small 5px sparks
     rising 72px and fading (2.2s, staggered delays 0 / .7s / 1.3s, left 30% / 50% / 66%).
   - Water: a ::after ring (1.5px border, same size as the core) that scales to 1.55 and
     fades out, 2.8s ease-out, infinite.
   - Air: two 6px dots orbiting the orb on 7s (clockwise) and 11s (counter-clockwise,
     inset 12px) linear rotations.
   - Earth: the core uses repeating-conic-gradient(rgba(0,0,0,.07) 0 9deg, transparent
     0 21deg) layered over radial-gradient(circle at 36% 30%, #dcc7a8, #9A7A55 85%),
     with a slower 5.5s pulse. This gives a rough, stone-like look.
3. Under the orbs, three big counters: Pending, Ongoing, Completed. Numbers in Doto 800
   at clamp(46px, 9vw, 66px), label 13px muted.
4. Clicking a hero toggles a profile panel (card, radius 22px, 2 columns):
   - Left: hero name as an h3 and four ability rows (label / 6px progress bar in the
     element colour / number out of 100).
   - Right: "Workload" bar (done missions x 25%, max 100%, in the hero's colour). If
     missions done >= 3, show the warning box "Fatigue alert: this hero has done too many
     missions and should rest." Then a "Past missions" list (completed missions the hero
     was on, or "No completed missions yet."), and a small button:
     "Send to rest" when Available, or "Mark available" when Resting (this also reduces
     done by 2, min 0). Nothing for On Mission.

VIEW 2: MISSIONS BOARD
- Three columns with headings Pending, Ongoing, Completed. Empty column text:
  "Nothing here yet." in a dashed-border box.
- Mission card (radius 16px, --card, 1px --line): a 4px colour strip on top (a single
  element colour, or a linear-gradient across all required elements), the bold title,
  muted description, chips of "● Ability name" in each required element colour, a meta
  row (left: "High priority"; right: "Due 5 Dec"), the "Assigned: names" line, and one
  button: Pending shows "Find heroes" (filled), Ongoing shows "Mark complete".
- Overdue (not completed and due date < today): the due text becomes red (#D9461F) and
  reads "Overdue, was due 5 Dec".
- Drag and drop (HTML5, mouse only; buttons remain for touch). Cards are draggable and
  columns are drop zones, with a faint grey highlight while dragging over:
  * to Ongoing from Pending: open the Find heroes dialog
  * to Completed from Ongoing: complete the mission
  * to Completed from Pending: toast "Assign heroes before completing"
  * to Pending from Ongoing: unassign the heroes, set them Available, then toast
    "Back to pending, heroes are free"
  * a Completed mission cannot be moved: toast "Completed missions stay in history"

VIEW 3: TIMELINE
- Heading "Timeline, next 14 days". If any pending mission is due within 3 days, show the
  warning box "N pending mission(s) due within 3 days and still unassigned."
- A header row of 14 day numbers (today in bold dark). Then one row per hero, plus a row
  called "Unassigned". Each row has a 120px name column and a track (faint vertical
  gridlines every 1/14 of the width, radius 12px).
- Each mission is a bar (28px high, radius 8px, text in --ink) that starts at today and
  ends at its due date. The width is (index of due day + 1) / 14, clamped to the 14-day
  window. The background is the same element strip colour or gradient as the card.
  Overdue bars get a 2px red outline. Heroes show their ongoing missions, and the
  Unassigned row shows pending ones. Show a muted "Free" if a row is empty.
- Wrap the timeline in an overflow-x: auto container with min-width 640px.

DIALOGS (a single <dialog>, radius 22px, width min(520px, 92vw), --bg background)
1. New mission: Title (required), Description, Required abilities as 4 checkbox pills
   (Science, Defence, Fire power, Raw strength), a live "element mix" bar (equal
   segments in each selected colour) with text like "Fire 50%, Earth 50%", Priority
   select (High / Medium / Low, default Medium), Deadline date input (default: today + 7
   days). Buttons: Cancel and "Create mission". Validation: if the title is empty or no
   ability is chosen, show a toast "Add a title and at least one ability". On success,
   add the mission to Pending, switch to the Missions view and toast "Mission created".
2. Find heroes (match and assign): the mission title, its required-ability chips, then
   all four heroes sorted by score (unavailable last). Each row has a 50px SVG ring
   (progress = score, stroke in the hero's element colour, score number in Doto in the
   middle), the hero name, a "Best fit" pill on the top available hero, and a Doto 13px
   line: the status, or "<status>, unavailable", or "<status>, fatigue risk" (if done >=
   3). Unavailable rows are 50% opacity with a disabled Select button. Select toggles to
   "Selected". Allow several heroes. "Assign selected" is disabled until a hero is picked.
   On assign: re-check that each picked hero is still Available (prevent double-booking),
   set them to On Mission, set the mission to Ongoing, close the dialog and show the
   toast "<Names> alerted".

TOASTS: a dark pill (--ink background, --bg text) centered near the bottom, fading in
for about 2.6s, with role="status".

LOGIC
- Compatibility score for a hero on a mission, where the hero must be Available (else
  null): round( average(hero ability for each required element) - min(done * 5, 25) ),
  clamped to a minimum of 0.
- Completing a mission: each assigned hero's done count goes up by 1. The hero becomes
  Resting if done >= 3, otherwise Available.
- Dates: ISO strings (YYYY-MM-DD). Display with toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short' }). The "day(n)" helper means today + n days.

SEED DATA
Heroes (abilities are air / water / fire / earth, status, done):
- reed, Mr. Fantastic, el air, {95, 45, 20, 35}, Available, 1
- sue, Invisible Woman, el water, {60, 95, 15, 30}, Available, 1
- johnny, Human Torch, el fire, {35, 20, 95, 50}, On Mission, 3
- ben, The Thing, el earth, {30, 55, 10, 95}, On Mission, 1
Missions (title; description; required; priority; due; status; heroes):
1. Seal the Negative Zone rift; A portal under Midtown is widening. It needs sealing
   before dawn.; air, water; High; day(5); pending
2. Rescue crew from burning refinery; Fourteen workers are trapped on the east platform.;
   fire, water; High; day(2); pending
3. Clear the collapsed Holland Tunnel; Heavy debris is blocking both lanes with vehicles
   inside.; earth, air; Medium; day(8); pending
4. Stop the Doombot convoy; Three armoured trucks are heading north on the interstate.;
   earth, fire; High; day(1); ongoing; johnny and ben
5. Decode the Skrull signal; An unknown transmission was picked up over Baxter
   Building.; air; Low; day(-6); completed; reed
6. Shield the Chelsea evacuation; A pier fire forced a district evacuation.; water;
   Medium; day(-8); completed; sue

CALM MODE AND ACCESSIBILITY
- The "Calm mode" pill toggles a body class that disables ALL animations and
  transitions. Also respect prefers-reduced-motion.
- Visible keyboard focus (2px --ink outline, 2px offset). Heroes are real <button>
  elements with aria-labels. Escape closes the dialog.
- Escape any user-entered text before rendering it.
- Keep the page safe-area aware on phones (viewport-fit=cover, padding env()).

DONE WHEN
- All three views work, with state saved after a refresh and "Reset demo" restoring the
  seed data.
- Assigning, completing, resting and drag-and-drop all update hero status, the counters,
  the board and the timeline immediately.
- Each element's orb effect is clearly different, and the page glow changes with the
  selected hero.
- It still looks calm and minimal: no extra colours, no extra cards, no gradients
  outside the orbs, mission strips and glow.