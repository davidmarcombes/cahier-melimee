# Exercises

## Where Does Content Go?

Content contributors should only work in `src/fr/` — no templates, no `.njk` files.

| Folder | Purpose | Content pattern |
|--------|---------|-----------------|
| `src/fr/exercices/` | Static exercises | Many hand-written `.md` files per series |
| `src/fr/applications/` | Generated exercises | `.md` files with `generator:` + `repeat:` |
| `src/fr/defis/` | Timed challenges | Generated, uses `timed-player` layout |

**Rule**: if an exercise uses `generator:`, it belongs in `applications/`. If it's hand-written, it belongs in `exercices/`.

Infrastructure templates (pagination, CSV export) live in `src/_pages/`, not alongside content.

## Unified Player System

All exercises (static and generated) use a single engine: `seriesPlayer` in `app.js`.

Each series lives in a nested folder under `src/fr/exercices/{level}/maths/{topic}/{leaf}/` or `src/fr/applications/{level}/maths/{topic}/{leaf}/`:
- `index.yaml` — series metadata (`id`, `title`, `difficulty`). Level/topic/subtopic are derived from the directory path.
- `01-name.md`, `02-name.md`, ... — individual exercises with `type` in front-matter

The `id` field in `index.yaml` is used as the URL slug: `/fr/exercices/{id}/` or `/fr/applications/{id}/`. Series missing an `id` will not generate a page — the build warns at the end. Run `npm run generate:ids` to assign IDs.

Layout: `series-player.njk` (in `src/_layouts/`) with per-type partials in `src/_includes/types/`. Pagination template: `src/_pages/series-pages.njk`.

### Static exercises
Defined entirely in front-matter (answer, operation, type-specific fields).

### Generated exercises (applications)
Use `generator` + `repeat` + optional `params` in front-matter. At build time, `seriesPayload` emits a lightweight placeholder with `_gen` metadata. At runtime, `regenerateAll()` expands placeholders and generates fresh numbers on each page load.

Generators live in `src/assets/js/generators/`, one module per topic (`numeration`, `nombres`, `calcul`, `operations`, `fractions-decimaux`, `mesures`, `logique`) plus `_core.js` for shared helpers (`rand`, `shuffle`, `tableHtml`…). Each module is dual-export: it registers into `window.AppGenerators` in the browser and is `module.exports` under Node. `generators/index.js` is the Node entry (validator, tests, build): all generators merged, plus `moduleOf` (generator → module).

### Script loading in series-player.njk

- **`svg.js`** is loaded when ANY exercise in the series has a `generator:` OR `svg:` field.
- **`generators/_core.js` + the modules holding the series generators** are loaded only when an exercise has a `generator:` field (`generatorScripts` filter in `.eleventy.js`; an unknown generator fails the build). A typical page loads `_core.js` + one module (~6 KB gzip instead of 28 KB for all generators).
- **`svg.js`** also holds `base10Render` (base-10 blocks), so `base-10` exercises load it.
- **KaTeX CSS** is loaded when any exercise title contains `$` (LaTeX).

## Exercise Types

| Type | Partial | Description |
|------|---------|-------------|
| `number-check` | `types/number-check.njk` | Default. Simple operation with answer input. Supports trou (hole) mode. Several `?` in one chain (`5 + &box(3 × 4) = 5 + ? = ?`, generator `calculPriorites`) take one answer each, in order. `bodyFirst: true` (word problems, `problemesDivision`) shows the body above the picture and the blanks. Generator `volumeCubes` (geometrie.js): the volume in unit cubes of a stack drawn like `compterCubes` (`shape` pave | tas, `dims`, `total`; `couches`: a pavé drawn layer by layer, one flat stack per layer, « N couches pareilles »). Generator `volumeComparer` (mcq, geometrie.js): two stacks A / B, the bigger volume or the same, at most 4 cubes apart. Both checked by `scripts/lib/cubes.js` (height maps, no hidden column). |
| `problem` | `types/problem.njk` | Word problem or emoji puzzle. Shows body, answer input. `operation` is hidden (never shown): the calculation trace for the answer oracle, steps separated by « ; », units allowed, no `?` (the player would count it as an input box): `operation: "8 × 4,50 = 36 € ; 15 × 1,20 = 18 € ; 36 − 18 = 18 €"`. Every step must hold, the last result must be the answer, and each number used must be in the statement (or an earlier step; percentages, whole ratios of given numbers and usual conversions 60, 24, 1000… count). Generator `histoireProbleme` (problemes.js, the story engine): a one-step problem of a Vergnaud class (`classes`: A1.1–A3.3, M1.1–M2.3) in a context (`contexts`: billes, cartes, autocollants, timbres, points, euros; each has a `cap`, the largest believable quantity), two people, fresh numbers (`min`, `max`, `maxFactor`, `maxGroups`, `compare` plus / moins). Besides the `problem` it returns `story` (`cls`, `ctx`, `people`, `facts[]`, `question`, `answer`): the structured situation other problem tools reuse. `scripts/lib/histoires.js` solves the statement from its text alone (who has how many, « de plus que », « fois plus », changes, « en tout », groups), so a « keyword » answer to a non-congruent story fails (oracle, tests/histoires.test.js). Generator `histoireProduit`: products of measures (M3) — `classes` M3.1 rows of chairs / a rectangle's area, M3.2 outfits and menus, M3.3 speed × time (or distance ÷ speed), M3.4 a tap's flow × time; `sens` direct (the product) / inverse (a factor); `max` (the product), `maxFactor`, `maxEach`; quantities kept believable (a bike 8–25 km/h, a tap ≤ 20 L/min, ≤ 30 chairs a row). `tableau: true` draws the M3.2 combinations table, for the canteen menus only (« Combien de menus ») : every entrée and dessert has its own emoji, one line per entrée, one column per dessert, every box shows its menu as the two emojis (🥕 🍎); up to 6 × 6; the oracle checks the size against the story and each box against its line and column. Its drawings (`chainHtml`, `gridHtml`) are also Eleventy filters, used on the reference problems page. The oracle reads which number is the whole (« il y a 280 chaises, rangées en », « une aire de », « peut faire 24 tenues », « parcourt … en ») and divides, else multiplies. |
| `matching` | `types/matching.njk` | Drag/click to match pairs. SVG lines between items. |
| `sequence` | `types/sequence.njk` | Fill blanks in a number sequence. Legacy `given[]`+`answers[]`, or interleaved `sequence.items[]` (`{value}` / `{blank, inputIdx, answer}`) from generators — e.g. `suiteAvecControle` (hidden step, last cell given as a self-check; params `steps`, `given`, `blanks`, `direction` asc/desc/mixed, `startMax`, `offset`). Generator `suiteSauts` (manips.js): equal jumps drawn as arcs « + ? » on a line above the cells (`steps`, `minStart`–`maxStart`, `terms`, `ask`, `down` true / any). |
| `number-strip` | `types/number-strip.njk` | Fill gaps in a number or picture strip by choosing tiles, then tapping empty cells. `invent` (with `reuse: true`): the pupil makes the pattern — a rhythm (`"ABB"`: same letter, same picture; different letters, different pictures) or `"libre"` (a motif of 2–4 pictures, at least two different, repeated to the end); `answers` is one example (validator: it follows the rule; solver). The player marks the cells that break it (`stripHint`). Series `gs/logique/inventer-collier-01`, `ce1/logique/inventer-suite-01`. Fields: `cells[]` (strings/numbers with `null` gaps), `choices[]` (distinct tile labels), `answers[]` (zero-based choice index for each gap, in cell order). Auto-checks when every gap is filled; wrong placements clear so pupils can retry. `reuse: true`: tiles are stamps (a tile stays picked and can fill several cells; answers may repeat, fewer choices than gaps) and pattern cells never use the dice layout — copy / translate a necklace (GS `copier-collier-01`, `traduire-collier-01`). The Markdown body (the model) shows above the strip. |
| `grid-board` | `types/grid-board.njk` | Robot on a square grid (codage de déplacements). `board.mode`: `follow` (tap the arrival cell; GS: the tap checks), `write` (compose a program with the instruction buttons; any program reaching `goal` without a crash is accepted, at most `maxSteps` if set; the walked trail shows after « Vérifier »), `debug` (tap the one wrong instruction, `bug`). Instructions: `U D L R` with optional count (`R3` = « 3 → »); with `dir` (N/E/S/W heading, ▲ on the robot) `F` (avance, `F2`), `TL` / `TR` (tourne sur place). `blocks` `[r, c, emoji?]` stop the robot. `scripts/lib/grid-board.js` replays every board (validator + oracle): follow stays on the grid, write is reachable within `maxSteps`, debug has exactly one fixable instruction. Generator `robotGrille` (logique.js). `mirror`: colour the mirror image of `shape` across `axis` (`v` / `h`: the grid line before column / row `at`; `d` / `a`: a diagonal through the cells of a square grid); exact set, extra cells flash red; the checker wants a connected shape on one side whose image stays in the grid. Generator `symetrieGrille` (logique.js: `axis` v / h / vh / diag / any, `cells`, `touch`, `offCentre`). `draw`: draw segments between grid points `[r, c]` (0…`rows`, 0…`cols`; `paper` grid / dots). Tap a point, then another: a segment; the pen stays on the last point, tapping it again lifts it; ↶ undoes, 🗑️ clears; arrows + Enter on the keyboard. Every figure is compared as unit steps (segments cut at the grid points they cross), so the way it was drawn does not matter. `task`: `copy` (`model` segments shown on their own small paper, reproduced anywhere — up to a translation — or from `anchor: {from, to}`, a model point and the red point it goes to), `complete` (`given` drawn, `target` the whole figure, exact; optional `axis: {axis: v / h / d / a, at}` drawn red, the target must be symmetric), `shape` (`want: {shape: carre / rectangle / triangleRectangle / triangle, sides, area, tilted, inclusive}`: any closed figure that fits — `sides` in squares, for a right triangle the sides of the right angle; `tilted`: no side on the grid lines; a square is a rectangle only with `inclusive`), `parallel` / `perp` (`ref` the line d, `through` the point A: one unbroken straight line through A, 2 steps at least). The draw methods live in `src/assets/js/grid-draw.js` (loaded by draw pages only, mixed into the player). `scripts/lib/grid-board.js` re-implements the check (`drawCheck`), finds an answer (`drawSolution`) and checks the board can be done. Generator `tracerGrille` (geometrie.js): `task` copy / complete / mirror / shape / parallel / perp (or a list), `size` [rows, cols], `paper`; copy `figure` ortho (outline of `cells` in a `box`) / free (convex, `corners`, slanted sides), `anchor`; complete `shapes`, `side`, `tilted`; mirror `axis` v / h / vh / diag / any, `diagonals`, `touch`, `segments`; shape `shapes`, `ask` sides / area / free / tilted (or a list), `side`, `area`; parallel / perp `slopes` axis / diag / any. `area`: colour a figure (squares touching, no gaps; aire par pavage): `task` aire (`area` squares in one piece), perimetre (and `perimeter` sides of squares), meme-aire (the area of the blue `model`, another shape — up to a turn or a flip), autre-perimetre (the model's area, another perimeter); always one piece, no hole, not touching the model; the hint says what is wrong (count, piece, hole, perimeter, same shape). `solution[]` ships one answer; `areaCheck` in scripts/lib/grid-board.js re-checks it. Generator `colorierAire` (geometrie.js: `task` or a list, `area`, `model`, `size`). |
| `bounding` | `types/bounding.njk` | Place a number between bounds (encadrement). Generated items put `{ number, answers, mask }` under `bounding`; `mask` (`["□□,□□", …]`) draws grey squares under each box, one per digit to write. Generator `precedentSuivantDecimal` (fractions-decimaux.js: « ? < 33,47 < ? » → 33,46 / 33,48; `decimals` 1 / 2 / 3 / list, `maxInt`, `traps` (175,999 → 176,000, 33,401 → 33,400, 0,025), `mask` false: « Garde 2 chiffres après la virgule. » instead). Answers are compared by value: 176 = 176,000. |
| `convert` | `types/convert.njk` | Unit conversion exercises. |
| `pyramid` | `types/pyramid.njk` | Addition pyramids — fill missing cells. Give at least one cell per unknown so the pyramid is **solvable step by step**: each hidden cell must follow from one addition or subtraction of known neighbours (a top-down pyramid needing algebra, e.g. `2 160 + 3 × ? = 3 240`, is too hard for CP–CM2). The build computes all cells algebraically and fails on contradictory data; `check:answers` rejects pyramids that are not solvable step by step. |
| `logic-grid` | `types/logic-grid.njk` | Logic grid puzzle — click cells to place marks. Clues are the body's list items; they must give **exactly one** solution. `validate:exercises` checks it when every clue is direct (« Théo ne fait ni football ni tennis. »); descriptive clues (« Adèle dribble avec un ballon ») are left to the human check. Classic trap: a clue excluding an element another clue already assigned — it adds nothing and leaves two people interchangeable. |
| `true-false` | `types/true-false.njk` | Vrai/Faux table — tick true or false per assertion. |
| `compare` | `types/compare.njk` | Compare numbers — pick < or > between two values. Fractions (`"6/8"`) compare by value. Per comparison `shape` (+ `rows`/`cols` for a grid `square`): each side drawn with `fractionShapesSvg` next to the stacked fraction (svg.js loaded for that page). Generator `comparerFractionsDessin` (fractions-decimaux.js: `mode` `same-d` / `same-n`, `count`). |
| `compare-expressions` | `types/compare-expressions.njk` | Compare two expression strings without calculating — pick < = >. Fields: `comparisons[]` (left, right; answer auto-computed or explicit). |
| `estimation` | `types/estimation.njk` | Two-stage: estimate first (≈), then compute exactly (=). Both validated on Vérifier. Fields: `operation`, `estimate` (or `estimates[]`), `answer`. |
| `multi-question` | `types/multi-question.njk` | Shared context + multiple sub-questions, each validated on Enter. Optional hidden `operation` per question (same trace as `problem`, checked against the body, context and question): the exercise counts as machine-verified once every question has one. Generator `suiteFigures` (manips.js): growing figures 1–3 drawn (matchstick squares 3n + 1, triangles 2n + 1, tables with chairs 2n + 2), questions for figure 4 and figure `far`; the oracle counts the matches / chairs in the drawing. |
| `mcq` | `types/mcq.njk` | Multiple choice — click the correct answer among 3-5 shuffled choices. Generator `histoireJumelle` (problemes.js): a story in a `<blockquote>`, « Quelle histoire se résout de la même façon ? » — the twin has its class and operation in another context with other children, the two look-alikes keep its context and children but need another operation (`classes`, `pool`, number params of `histoireProbleme`; checked by `scripts/lib/histoires.js`). Reference page: `src/fr/problemes-de-reference.md` (bars from `src/_data/referenceBars.js` through the `barModelSvg` filter), linked from both generators. Generator `comparerAngles` (geometrie.js): two drawn angles A / B in `body`, bigger / smaller / equal (`gap`, `equal`, `trap`: the bigger angle has the shorter arms). Chance generators (donnees.js) draw an urn / spinner / special die in `body` (`<svg data-chance>`, read back by `scripts/lib/hasard.js`): `hasardPossible` (impossible / possible / certain, `levels` 4–5 add peu / très probable and « une chance sur deux »), `hasardComparer` (A / B / autant, `sameTotal`, `trap`: the likelier one has fewer of the colour), `hasardChances` (« a chances sur b », no two choices equal in value). Generator `hasardDeuxIssues` (donnees.js: a child claims « deux possibilités, donc une chance sur deux »; the drawing says exactly, more or less than one in two; `source`/`sources`, `total`, `equal`). Generator `mesurerAngle` (geometrie.js, also number-check with `ask: nombre`): a protractor laid on an angle (`protractorSvg`: outer scale 0 on the right, inner scale 0 on the left; `side` right reads outer, left reads inner), the angle a multiple of `step`; the mcq offers 180 − the angle (the other scale) as the trap. Generator `arrondirDroite` (manips.js): round on a zoomed number line — the two round numbers, the middle marked, the number as a red point; choices low / middle / high (`to` / `tos` 10, 100, 1 000, `min`, `max`, `milieu`); the oracle reads `data-lo` / `data-hi` / `data-n` from the SVG. |
| `ruler` | `types/ruler.njk` | Graduated ruler with markers — read a value. SVG via `rulerSvg` getter. `divisions` / `subdivisions` per unit (10 × 10: hundredths), `labelDivisions` writes each division under its tick; 100 ticks a unit or more: the ruler keeps 640 px and scrolls sideways on a phone, opened on the marker. |
| `sort` | `types/sort.njk` | Order items by clicking them in sequence. Items listed in correct order in YAML, shuffled at runtime. By default the check re-sorts items as numbers; with `sortKeepOrder: true` items are labels (names) and the YAML order is the answer — put the data in a Markdown table in the body. `sortLabels: [from, to]` replaces "plus grand / plus petit". Generator `classerTableau` (params: `theme` prix/distances/durees, `count`, `direction` asc/desc/mixed, `min`/`max` in cents/metres/minutes, `mixedUnits`). |
| `drag-sort` | `types/drag-sort.njk` | Sort tiles by clicking pairs to swap them. Direction indicator. Tiles support HTML via `x-html`. Fields: `tiles[]` (strings), `direction` (`asc`/`desc`). Picture tiles (no number to read) keep their listed order as the answer. Generator `rangerAngles` (geometrie.js): 3–4 drawn angles, `gap` degrees apart, longer arms on the smaller angles (`trap`). Angle drawings are polylines end–vertex–end that `scripts/lib/shapes.js` `readAngle` measures again (oracle + LLM prompt). Generator `hasardRanger` (donnees.js): order the colours of a drawn urn / spinner by likelihood; colour tiles keep their listed order. Generator `programmeCalcul` with `sens: ordre` (calcul.js): put the instruction blocks (« Ajoute 2 », « Multiplie par 4 ») in the only order that turns the start number into the target; no `direction` (blocks keep their listed order, no size scale). |
| `fill-table` | `types/fill-table.njk` | Table with blank cells — student fills each digit/value. Supports `cur.svg` above the table. Uses `blankCount`, `headers`, `rows` (cells: `{blank, idx, answer}`). Area model (« multiplier avec un rectangle »): generator `multiplicationRectangle` adds `table.area = {a, b, cols, rows, total}`. The partial then draws a rectangle cut along the place values: column widths and row heights follow the parts. The pupil writes each part's product in its cell, then the total, which is the last field. Params: `a` / `b` (a number, or a list to draw from) or `minA`–`maxA` / `minB`–`maxB`. `splitB` is on by default when b ≥ 10. Fixed `a`/`b` work in static exercises. |
| `checkbox` | `types/checkbox.njk` | Tick all valid statements — multi-select with a verify button. Fields: `statements[]` (HTML strings), `checkedAnswers[]` (integer indices). Supports `cur.svg`. |
| `select` | `types/select.njk` | Complete sentences by choosing a word from a dropdown. Fields: `statements[]` (each with `template` using `___` placeholder, `answer`, and optional per-statement `choices[]`), global `choices[]` (optional fallback). Dropdowns start empty. |
| `svg-tiles` | `types/svg-tiles.njk` | Display grids of SVGs. User clicks on correct ones. Fields: `tiles[]` (Array of objects with `gen` and `par`), `answers[]` (integer indices). |
| `tile-select` | `types/tile-select.njk` | Click to select all correct tiles (multi-select). Fields: `tiles[]` (HTML strings), `tileAnswers[]` (0-indexed correct indices). Supports `svg:` field for SVG rendering. Generator `trouverFormes` (geometrie.js) draws plane shapes as inline SVG tiles in any orientation (`target` carre / rectangle / losange / triangle / triangleRectangle / disque / trapeze / trapezeRectangle / parallelogramme / quadrilatere / pentagone / hexagone / triangleIsocele / triangleEquilateral, `turn` all / some / none, `near` distractors, `inclusive` squares or equilateral triangles, `kid`; no parallelogram among trapèzes and no rectangle or rhombus among parallelograms, so either definition gives the same answer); `scripts/lib/shapes.js` reads the polygons back and names them from sides and angles (oracle + LLM prompt). Tiles keep their order; `positional: true` allows identical tiles when the answer is a place in the row (odd one out in a pattern); outside GS it also keeps the row on one line, tiles shrinking with their count (`.js-tiles-row`: a queue, CP `rang-file-01`). Generator `sommesCibles` (calcul.js): tap every sum equal to `target` (a number or `[min, max]`); `op: '-'`: differences, first term ≤ `max` (CP `differences-cibles-01`). Generator `empreintesSolide` (solides.js): a solid drawn, tap every print its faces can leave (square, rectangle, triangle, disc; checked by `scripts/lib/solides.js`). Generator `trouverAngles` (geometrie.js): tap the acute / right / obtuse angles (`target`, `near`), drawn turned with arms of random lengths. GS shape generators (geometrie.js, `shapeKit`; checked by `scripts/lib/formes-gs.js`): `formeModele` (the model in a dashed frame in the body, tap every upright shape of its family; `kinds`, `count`, `answers`), `trieurFormes` (mcq, boîte à formes: a turned piece, four upright holes — the one it fits is the same polygon turned, never flipped), and `trouverFormes` `ask: 'ou'` (« Où est le triangle ? Touche-le. », one answer). GS generators: `balanceGS` (mesures.js: balance in `body`, tap the heavier / lighter object, `ask`, `trap`: the lighter one drawn bigger; objects from weight tiers that match real life) and `jeuOie` (nombres.js: die in `body`, tap the cell where the frog lands; square SVG cells, `positional`). `scripts/lib/manipulations.js` reads balance, die and box of 10 back (oracle + LLM prompt). In GS pages it checks itself once as many tiles as answers are picked. Cubes (geometrie.js, checked by scripts/lib/cubes.js from the markup): `vueCubes` (pick the vue de face / de dessus / de droite of a stack drawn in perspective cavalière; distractors: the other views, mirror images, one square more or less) and `patronsCube` (tap the nets that fold into a cube among near misses; the checker folds each drawing by rolling a die over it). Generator `hasardIssues` (donnees.js): an urn / spinner / special die drawn, tap every possible outcome among colour or face tiles (`data-face`), 1–2 absent ones as distractors (`source`/`sources`, `total`, `mix`). |
| `fraction` | `types/fraction.njk` | Visual fraction representation — shade a shape. Fields: `shape` (`circle`/`square` — anything else draws nothing; `square` takes optional `rows`/`cols`), `numerator`, `denominator`, `answer`. Also `polygon` (regular d-gon cut from the centre: 5, 8, 9…), `flower` (d petals), `star` (square cut by diagonals + medians, d = 8, or diagonals, d = 4), `triangles` (trapezoid of equilateral triangles when d is a multiple of 4 ≥ 8, else one row) — `fractionPartsSvg` in svg.js. |
| `fraction-paint` | `types/fraction-paint.njk` | Colour a strip cut in `denominator` equal parts (tap or drag); any `numerator` parts coloured is right. Fields: `numerator`, `denominator`, `direction` (`cols` / `rows`). The body says what to colour (« Colorie **3/8** de la bande. »). |
| `fraction-wall` | `types/fraction-wall.njk` | « Mur de fractions »: a whole bar 1, a target bar n/d to scale, and a track to fill by tapping unit pieces 1/den from a tray (each drawn at its true length, one colour per kind, as on a classroom fraction wall); a laid piece is tapped to take it back; a piece that would pass the whole bar is greyed. Live status (short / exact / over, the overflow outlined red). Fields `fw`: `target` ("n/d"), `pieces` (tray denominators), `use` (only these pieces), `askDen` (once exact, « n/d = ?/D »), `kinds` (exactly that many kinds), `fewest` (at most that many pieces), `solution` (one answer, for the e2e solver). Judged by `fractionWallOk` in `player.js` (exact integer arithmetic on the lcm). Generator `murFractions` (fractions-decimaux.js): `mode` une (« Fais 1/4 avec des huitièmes », then 1/4 = ?/8) / libre / deux (two kinds: 3/4 = 1/2 + 1/4) / moins (6/8 with the fewest pieces, the count told); `dens` (the pieces of the level: [2, 4, 8], [2, 3, 4, 6, 12], [2, 5, 10]). The oracle re-adds the solution and searches the fewest count again. |
| `prob-tree` | `types/prob-tree.njk` | « Arbre des issues » (CM2, expérience en deux étapes) — generator-only. The tree is drawn by `arbreSvg` (donnees.js: root, stage 1, stage 2, issue column; `data-node` / `data-stage` / `data-parent` on each node, `data-blank` on a « ? »); `pt.view` gives the node positions (300-wide viewBox) so the player lays buttons over it. `pt.mode: 'fill'`: tap a « ? », then an outcome from `pt.palette[stage]`; right when stage 1 holds each first-step outcome once and every branch each second-step outcome once, in any order (`probTreeOk` in player.js; `pt.solution` is one completion, for the e2e solver). `pick`: tap every issue row where the event happens (`pt.answers`, node indices). Generators `arbreCompleter` (`blanks` branche / feuilles / tout) and `arbreIssues` (events: au moins une fois X, exactement une fois X, deux fois le même résultat, X puis Y, X et Y, une somme égale à / plus grande que…; `min` fitting issues). Same donnees.js trees in `mcq`: `arbreChances` (« a chances sur n », distractors a sur n1 + n2, n − a sur n, a sur n − a, 1 sur n, never two of the same value) and `arbreCompter` (how many issues; `aide: 'début'` draws the first branch only, `aucune` the sentence; distractor n1 + n2); `hasardMemoire` (independence: a row of 4–6 identical throws, then « autant de chances » or « 1 chance sur 6 / 2 »). Devices are always fair (coin, spinner with equal parts, urn with one ball per colour put back); `combos` pièces / pièceRoue / rouePièce / urne / roues / pièceNombres. Checker `scripts/lib/arbres.js`: devices read from the sentence, nodes from the drawing (fills and texts), the event from its words. |
| `glisse-nombre` | `types/glisse-nombre.njk` | Digits in a table, one per column; the number read from the table shows live underneath (« Le nombre : 3 450 »). Tap an empty cell to write a 0 there (again to clear it); an empty cell between the digits and the comma is a missing 0 (red after « Vérifier »). `gn.mode`: `glisse` (glisse-nombre: columns 10 000 … 0,001, the comma fixed after the units, ⬅ / ➡ slide every digit one column — × ÷ 10, 100, 1 000) or `conversion` (unit columns km … mm, kg … mg, hL … mL: tap the unit asked, the comma goes right after its column). Fields: `cols`, `digits`, `first` (column of the first digit), `comma`, `answer`, `prompt` (« 34,5 × 100 = ? », « 3,45 m = ? cm »). Generators (manips.js): `glisseNombre` (`op` × / ÷ / both, `pows`, `decimals`, `intDigits`, `zeros` true: a 0 to write, `aide`), `tableauConversion` (`grandeur` / `grandeurs`, `pairs` [[from, to]], `decimals`, `intDigits`, `aide`). State and check: `assets/js/manipulations.js` (loaded only by pages using one of its five types). Oracle: `scripts/lib/manips.js` recomputes the answer from the prompt, checks the laid-out number and that the answer fits the table. |
| `partage` | `types/partage.njk` | Sharing or grouping objects (sens de la division, the remainder). `pa.mode` `partage`: a pile of emojis and one plate per child (named); tap a plate to give one, tap an object on a plate to take it back, « Un à chacun » deals a round. `groupes`: « Un paquet de k » packs k objects in a box, ↶ unpacks. Then write « Chacun a / Paquets » and « Il reste ». Checked: the arrangement is finished (plates equal, less than a round left; or less than k left) and both numbers; `pa.equation` (« 17 = 3 × 5 + 2 ») shows once solved. Generator `partageObjets` (manips.js: `mode` / `modes`, `minN`–`maxN`, `minQ`–`maxQ`, `reste` true / false / either, `maxTotal`, `maxK`). Plates shrink for 5–6 children so they stay on one row (phone too). |
| `array-grid` | `types/array-grid.njk` | Objects in rows (« 3 rangées de 5 », sens de la multiplication). `ag.mode`: `build` (tap a cell: the rectangle from the top-left corner to it fills with the emoji; then write r × c; rows and columns swapped is refused with « les rangées vont de gauche à droite »), `area` (any rectangle of `area` objects, 2 rows and 2 per row at least — several answers), `read` (the rectangle drawn, write how many). Grid `R` × `C`. Generator `rectangleObjets` (manips.js: `mode` / `modes`, `minRows`–`maxRows`, `minCols`–`maxCols`, `areas`). |
| `balance` | `types/balance.njk` | Roberval balance: the object (emoji) on the left pan, tap the masses of the box (`bl.weights`, `bl.labels`) to put them on the right pan or take them off; the beam tilts toward the heavier side, level when the sums match; then write the mass in g. Checked: level and the number. Generator `balanceMasses` (manips.js: `kit` dizaines — 1 kg … 10 g — or complet — down to 1 g, `maxMass`, `objects`): realistic masses per object, at least 3 masses needed. |
| `prop-table` | `types/prop-table.njk` | Proportionality table (recipes, shopping, speed, map scale…): two rows (`pr.rows` label + emoji), columns `pr.cols` (`null` = a cell to write), arrows drawn above between columns (`pr.arrows` `{from, to, op: '× 3' / '÷ 2', level, blank}`) and maybe a coefficient from the top row to the bottom one (`pr.coef`). A `blank` arrow shows « ? »: tap it, then an operator from `pr.opChoices`. Checked: every cell (`pr.answers`, French decimals) and every chosen operator; wrong ones turn red. Generator `tableauProportionImage` (manips.js: `contexts` recette / courses / autres — crêpes, gâteau, citronnade, cookies, pâtes, sirop; marché, boulangerie, papeterie, tickets, essence, pommes de terre, tissu; vélo, robinet, carte, imprimante, billes, taxi, peinture —, `method` / `methods` somme (two columns given, the third their sum: « + » arrows, linéarité additive) / fois (× k, ÷ 2 from the given column) / unité (÷ to 1, then ×) / coefficient, `arrows` données / trouver, `cols`). |
| `fraction-check` | `types/fraction-check.njk` | Stacked fraction input (numerator/denominator boxes). Fields: `answers[]` (two strings: numerator, denominator), `equivalent` (any equal fraction accepted: 2/4 = 1/2 — required on calculation results, the validator refuses « a/b + c/d » without it; leave it off when the form is the question: « fraction décimale », « en quarts », the fraction you see). `given` (one box already written and locked: `[null, "4"]` for « 1/2 = ?/4 »). Supports `cur.operation` and `cur.svg`. Generator `fractionsEquivalentes` (fractions-decimaux.js: « 1/2 = ?/4 », `ask` agrandir / simplifier / denominateur / mixte, `visual` compte (both drawings shaded) / coupe (the second only cut) / aucun, `model` disque / bande / mixte, `maxDen`; drawing `fractionEquivSvg`). |
| `base-10` | `types/base-10.njk` | Base-10 blocks visual — decompose a number into hundreds/tens/ones. Fields: `answer`, plus either `number` or `hundreds`+`tens`+`ones`. |
| `error-analysis` | `types/error-analysis.njk` | Find the mistake — click the wrong step in a worked calculation, then type the correction. Fields: `steps[]` (strings), `wrongStep` (0-indexed), `correction` (correct value as string). |
| `clock` | `types/clock.njk` | Analog clock — read the time (type it), or `mode: set`: the pupil places the hands (a tap on the face points the chosen hand, − / + turn it; `step`: minutes per turn, default 5, the hour follows the minutes). Checked on the 12-hour face: `hour: 15` = 3 h. Fields: `hour`, `minute`, `answer`. `mode: read24`: one face, two fields — the morning time then the same 12 h later (« 1 h 20 » / « 13 h 20 »), answers computed from `hour`/`minute` (no `answer`). `minuteRing: true` draws the 5…60 minutes ring around the face. |
| `click-blocks` | `types/click-blocks.njk` | Click cells to fill columns from the bottom up (place-value blocks). Fields: `columns[]` (each with `label`, `value`, `color`, `answer`, `max`). Supports generators. |
| `number-line` | `types/number-line.njk` | Number line — read a labeled point or click to place one. SVG via `nlSvg` getter. Supports generators. Place mode takes a fraction answer (`"7/4"`, shown stacked; `subdivisions` per unit, which may differ from the denominator: 2/3 on a line in sixths). `mode: estimate`: only the ends are labelled (`step` defaults to the whole range; a smaller step adds unlabelled landmarks), click accepted within `tolerance` (default 5 % of the range), wrong click says « plus à droite / à gauche », solved shows the exact spot in green. Estimate mode `look: glass`: a straight glass instead of the line — tap or slide to set the water level (min = empty, max = full), hints « un peu plus / moins d’eau », the exact level shown dashed green once solved; `labels: ["0", "1 L"]` writes the bottom / top values beside it (none by default). Straight sides on purpose: the level is proportional to the amount. Generator `placerFractionEgale` (fractions-decimaux.js): a line cut in d-ths (`dens`), a fraction to place written with another denominator (`kind` équivalente: 6/8 on quarts; entier: 12/4 lands on 3); `kind: écrire` is a fraction-check « 3 = ?/4 ». Generator `verserMesure` (manips.js): look glass, pour an amount written another way (« ¾ L », « 250 mL ») into a 1 L / 2 L / 50 cL carafe graduated in cL (`caps`, `fractions`, `aide`). |
| `coordinate-grid` | `types/coordinate-grid.njk` | Coordinate grid — read (x ; y) for a labeled point, or click to place one. SVG via `coordinateGridSvg` getter. Supports generators. Place mode: `placeLabel`; `hideTarget: true` keeps the coordinates out of the prompt (the point follows from a figure: 4th vertex, midpoint, a move from a shown point). |
| `bar-chart` | `types/bar-chart.njk` | Bar chart — build mode (click cells to set bar heights) or read mode (static bars + answer inputs). Fields: `bc` object with chart config. Supports generators. Generator `graphiqueProbleme` (donnees.js, read): a themed chart (fruits sold, library books, animals seen — emoji labels, names of 8 letters at most) and questions: read a bar, how many more, how many in all, a two-step one (how many more to reach the biggest bar, or what a bar brought in at so many € each); `bars`, `step`, `max`, `asks`. Generator `graphiquePictogramme` (build): a pictogram (rows of emojis, « un dessin compte pour 2 ») to turn into a bar chart by tapping cells; `bars`, `scale`, `step`, `max`. The oracle answers each question from the bars and recounts the pictogram. |
| `calc-chain` | `types/calc-chain.njk` | Calculation chain — series of linked operations, fill in the blanks. Supports `cur.svg` and generators. `chain.start` must be a number: a decimal string (« 2,5 ») renders an empty start box. Generator `programmeCalcul` (calcul.js): a programme de calcul drawn as coloured instruction blocks; `sens` avant (run it from a start number) / remonter (« … et obtient 29 » — the chain starts at the result and undoes each block from the last; `aide` operations: the inverse steps written, cases: « … », the inverse to find, aucune: number-check, the number chosen only) / ordre (drag-sort); `steps` (2 | 3), `start`, `ops`, `addMin`, `addMax`, `factorMax`, `max` (every result on the way a whole number in [0, max]; never a step undoing the one before). |
| `column-op` | `types/column-op.njk` | Column operation (+, −, ×, ÷). Multi-digit numbers aligned by place value (commas lined up for + and −; × is right-aligned, comma only in the product); student fills in result digits. × by 2+ digits (whole numbers, no 0 in the multiplier) adds one partial-product row per digit, shifted 0s written in (`partials: false` → result only). `operation: "÷"` (whole `top` ≥ `bottom`, no `result`): French potence, fields for every quotient digit, product and remainder with the lowered digit, in algorithm order; `products: false` → remainders only, `steps: false` → quotient + « reste » only. Missing digits (« Trouve les chiffres manquants », + and − only): write the whole numbers and put each digit to find in brackets, in `top`, `bottom` or `result` (`bottom: "2 [7]8[6]"`) — fields are numbered top, bottom, result; the build checks top op bottom = result and that the brackets have **one** solution (at most 6). Generator `chiffresManquants` (operations.js: `op`, `digits`, `holes` ≤ 4, never two in one column). |
| `inverse-problem` | `types/inverse-problem.njk` | Inverse problems (Russie method) — base problem + derived variations. Fields: base operation + inverse operations array. |
| `number-hunt` | `types/number-hunt.njk` | Click numbers 1..N in order; emoji sits in center cell. Fields: `grid[]`, `cols`, `count`, `emoji`. Supports generators. |
| `count-objects` | `types/count-objects.njk` | Scattered emoji SVG — type the total count. Fields: `count`, `emoji`. Supports generators. Generator `sousLaTache` (nombres.js, Splat!: a card gives the total, a paint splat hides some — how many under it? `total`, `hidden`, `peek` ms: the whole set shows first, 👀 shows it again; GS `title` / `say` passed in params; checked by `splat` in `scripts/lib/visual-checks.js`). Generator `boiteDix` (nombres.js, GS): a box of 10 with tokens, `ask` combien / manque (« combien pour remplir ? »), `scatter`; `scripts/lib/manipulations.js` recounts cells and tokens. |
| `emoji-equations` | `types/emoji-equations.njk` | Emoji equation system — deduce each emoji's value line by line, answer the last line (e.g. 🍎+🍎+🍎=12, 🍎+🍌=5, 🍌=?). Fields: `eqLines[]` (strings `"🍎 + 🍌 = 5"`, split on the last `=`), `eqQuestion` (left side of the question line), `answer`. Generator `equationsEmojis` (params: `unknowns` 2|3, `min`, `max`, `mult`, `ask` value/sum/priority). |
| `number-forms` | `types/number-forms.njk` | Several writings of one number — target on the left, arrow fan, one row per writing with a blank anywhere (`40 = ? × 5 / 9 + ? / 100 − ? / ? : 2`). Fields: `target`, `forms[]` (strings with one `?`), `answers[]` optional (auto-solved at build time by bisection). Reuses `seqInputs`/`seqErrors`. Generator `ecrituresNombre` (params: `level` cm1/cm2, `targets`). |
| `op-triangle` | `types/op-triangle.njk` | Operator diagram — A →(op a)→ B →(op b)→ C plus the shortcut A →(op a·b)→ C (7 ×10→ 70 ×10→ 700, 7 ×100→ 700). Blanks on nodes and/or operator numbers; reuses `seqInputs`/`seqErrors`. Generator-only: `triangleOperateurs` (params: `op` mult/div/mixed, `pairs` [[a, b]…], `startMin`, `startMax`, `decimals`, `blanks` nodes/op/reverse/mixed). |
| `compare-groups` | `types/compare-groups.njk` | Two scattered emoji groups — click Autant / Plus / Moins. Fields: `groupA`, `groupB`, `answer`. Supports generators. |
| `magic-color` | `types/magic-color.njk` | Pixel-art coloriage magique — paint cells matching a rule (e.g. multiples). Fields: `grid`, `palette`. Supports generators. |
| `tri-arith` | `types/tri-arith.njk` | Arithmetic triangle — vertices and edges are linked by addition; fill in the missing values. Fields: `givenV[]`, `givenE[]`, `answers[]`. Supports generators. |
| `classify` | `types/classify.njk` | Click an item, then click its box. Fields: `categories[]` (`{id, label}`), `items[]` (`{html, cat}`, shuffled at build time; `cat` must be a category id). Supports generators. In GS pages it checks itself once every item is placed (no « Vérifier »). A category may carry `svg` (a drawing as the box label, shown before `label`, which can be empty): GS ribbons `court-moyen-long-01`, generator `quatreFamilles` (geometrie.js: turned squares / rectangles / triangles — never equilateral — / discs into four boxes labelled with an upright grey drawing; `count`). The body shows under the title. « Toujours, parfois, jamais vrai ? » series use three categories `toujours` / `parfois` / `jamais`. `classifyStack: true`: the boxes stacked full width and the items as text cards (stories to sort). Generator `trierHistoires` (problemes.js): 4–6 stories from the story engine sorted by structure — what is looked for, never which operation (`sort` famille / changement / comparaison / groupes / operations, `count`, number params of `histoireProbleme`); `scripts/lib/histoires.js` reads each story and the box labels. Generator `hasardOuPas` (donnees.js): chance or known beforehand (« 🎲 Le hasard décide » / « 📌 On le sait à l’avance »), emoji cards from a fixed list (`count`), classifyStack; the oracle reads each card (« sans regarder », « lance » vs « en regardant », a calculation, the calendar). Generator `classerAngles` (geometrie.js): angle drawings (`angleSvg`, turned) into four boxes aigu / droit / obtus / plat (`count`, `plat`, `near`); `readAngle` measures each again. |
| `decimal-triple` | `types/decimal-triple.njk` | Three-way decimal representation — fraction décimale, tableau de chiffres (place values), nombre décimal. One representation is shown as given; student fills in the other two. Fields: `dtGiven` (`fraction`/`decimal`/`places`), `dtFrac` (`{num, den}`), `dtDecimal` (string, comma notation), `dtPlaces` (5-element array `[dizaines, unites, dixiemes, centiemes, milliemes]`, null = column hidden). Supports generators. |
| `decomp` | `types/decomp.njk` | Additive place-value decomposition: `346 = [3] centaines + [4] dizaines + [6] unités`. Generator-only: `decompoAdditif`, `decompoAdditifDecimal` (`minInt`, `maxInt`). |
| `fact-family` | `types/fact-family.njk` | The 4 related equations of a number triple. Fields: `numbers[]` (`[a, b, a∘b]`), `operation` (`add` / `mul`). |
| `think-board` | `types/think-board.njk` | One fact in 4 quadrants: story, drawing, dot array, symbol. Fields: `expression`, `answer` (or `answers[]`), optional `manipLabel`, `storyHint`. |
| `bar-model` | `types/bar-model.njk` | Word problem with a bar diagram (Singapore). Fields: `answer`, `unit`, `bm` — `mode: part-whole` (`whole`, `parts[]`, `wholeLabel`, `partLabels[]`; equal parts `["?", "?", …]` for sharing) or `mode: comparison` (`ref`, `compared`, `diff`, `refLabel`, `compLabel`, `diffLabel`; the unknown is `"?"`). The story goes in the body. `build: true`: the pupil builds the diagram first — boxes drawn to scale, empty; tap a chip (the numbers of the statement, the « ? », decoys in `extra`), then its box; « Vérifier le schéma » gives a hint (whole / parts / longer bar / dashed gap / unused number), then the answer input appears. Built by `barModelBuild()` (.eleventy.js); the validator wants one « ? », every chip in the statement, decoys that fit no box, no digit in the labels. The drawing and the boxes live in `src/assets/js/generators/_bar.js` (`genBarModelSvg`, `barModelBuild`: the build and the browser, `window.BarModel`, loaded with problemes.js). Generator `histoireBarres` (problemes.js): a story of the engine (A1.1, A1.2, A3.1, A3.2, A3.3) whose bar model the pupil builds; checked by `scripts/lib/histoires.js` (the boxes hold the statement's numbers, add up, the longer bar is the child who has more). |
| `guided-problem` | `types/guided-problem.njk` | Story stays visible; steps unlock one by one. Fields: `story`, `steps[]` with `kind` `keywords` (`tokens[]`, `hint`) / `numbers` (`tokens[]`) / `operation` (`answers[]`, `choices[]`) / `calculate` (`answer`, `unit`). |
| `compare-solutions` | `types/compare-solutions.njk` | Two worked solutions side by side — click the right one. Fields: `solutions[]` (`{name, steps[]}`), `correctSolution` (index). The body (a word problem) shows above the solutions. |
| `function-machine` | `types/function-machine.njk` | Input → rule → output: compute the output or discover the rule. Generators `functionMachineCompute`, `functionMachineDiscover` (`min`, `max`). |
| `venn` | `types/venn.njk` | Classify items into two overlapping circles. Generators `vennNombres` (`level`), `vennEmojis`, `vennFormes`. |
| `maze` | `types/maze.njk` | Path through a number grid following a rule (only even numbers, multiples of 3…). Generator `labyrinthe` (`rule` even / odd / mult3 … mult9, `size`). |
| `futoshiki` | `types/futoshiki.njk` | N×N latin square with inequality signs. Field `futoshiki` or generator `futoshikiPuzzle` (`size`). |
| `kenken` | `types/kenken.njk` | N×N arithmetic cage puzzle. Field `kenken` or generator `kenkenPuzzle` (`size`, `ops`: cage operations allowed, default `['+', '-', '×', '÷']` — `['+', '-']` for CE1). |
| `numberlink` | `types/numberlink.njk` | Join matching number pairs with paths that never cross. Field `numberlink` or generator `numberlinkPuzzle` (`size`). |
| `jump-line` | `types/jump-line.njk` | « Pour aller à » (counting up) on an open line (not to scale): durations, change or complements. Fields: `kind` (`temps` / `monnaie` / `nombre`), `points[]` (`"8:45"` / `"6,40"` / `"57"`, increasing, round landmarks in between), `hide[]` (indices of points the pupil writes). Fields to fill: each jump (min / €), each hidden point, the total (h + min / € / number) — all computed by `jumpLine()` in `player.js`. Generator `compterEnAvancant` (mesures.js: `kind`, `hide`, `step`, `notes`, `bonds` — extra 5/10/20 € stops, off by default: the teacher's method is two hops, price → next euro → note; `target` 100 / 1000 and `tens` for `nombre`). `bands: true` (and generator param `bands`): jumps drawn to scale, each with its own colour — a band along the line and an arc of the same colour (the « durée du film » picture). |
| `fraction-op` | `types/fraction-op.njk` | Add / subtract two fractions with a drawing (`fractionOpSvg`, svg.js): first fraction blue, second amber; the result drawing stays empty until solved (subtraction then crosses out the parts taken away). Fields: `a`, `b` (`"1/2"`), `op` (`"+"` / `"−"`), `model` (`bande` / `disque` / `droite`), `cut` (false: no dashed re-cut lines), `askDen` (step 1 also asks the common denominator; use bande / disque — a number line is graduated in 1/D and shows it). Different denominators: step 1 writes each fraction over the lcm (« Coupe les demis en quarts »), step 2 the result, in any equivalent form (1/4 + 1/4 = 1/2); with `askDen` any common denominator is accepted — fields by `fractionOp()`, judged by `fractionOpCheck()` in `player.js`. Generator `fractionDessin` (fractions-decimaux.js: `mode` same / multiple / coprime, `op` add / sub / mixed, `model` + `mixte`, `maxDen`, `overOne`, `askDen`, `cut`). Generator `fractionHistoire`: the operation told as a story with its emoji (🍕 a pizza → disque, 🍫 a chocolate bar → bande, 🥾 a path → droite): `kinds` ensemble (two parts, « à eux deux » / morning + afternoon), reste (the whole d/d minus a part, « Le tout, c’est 8/8 »), encore (a part left, someone eats or walks some more); `contexts`, `mode` same | multiple, `maxDen`; the story shows at full size; the oracle reads the fractions and the question. |
| `money-pay` | `types/money-pay.njk` | Pay an amount by tapping coins and notes (drawn by `moneySvg`); tap a piece put down to take it back. Fields: `amount` (cents), `coins[]` (offered, cents; default all from 50 € to 1 c), `fewest` (also the fewest pieces), `showTotal` (running total shown). Generator `payerSomme` (mesures.js: `min`, `max`, `step`, `coins`, `fewest`, `showTotal`). |
| `broken-calc` | `types/broken-calc.njk` | Calculatrice cassée: a pocket calculator (left to right, like a real one: each operation applies to the result so far; C clears) with broken keys crossed out and disabled; keys missing from `ops` are left blank. « Fais afficher N »: solved when « = » shows the target; another result says « Tu obtiens …, pas … ». Fields (payload `calc`, not `bc`: bar-chart): `target`, `broken[]` (digits as strings and / or operation keys), `ops` (keys on the calculator, default `+ − × ÷`), `max` (biggest number typed by the example solution, 999). `bcSolve` / `bcProblem` (scripts/lib/broken-calc.js): the target holds a broken digit (else it can be typed), one operation between typable numbers reaches it, the shipped `solution` works (build, validator, oracle). Generator `calculatriceCassee` (calcul.js: `target` [min, max], `digits` (broken digits of the target), `brokenOps`, `ops`, `max`). |
| `picross` | `types/picross.njk` | Picross (nonogram): the numbers beside a row / above a column are the runs of coloured cells in it, in order. Press a cell to colour it (✕ mode: cross it out), slide to paint along the row or column the stroke starts on; a press on a cell already holding that empties it. A line whose runs match is greyed; solved as soon as every line matches (the cells take the picture's `color`, « C'est un chat ! 🐱 »). Fields (payload `px`): `rows[][]`, `cols[][]` (runs, `[0]` for an empty line), `picture[]` (`#` / `.` rows — the build derives the clues from it), `name`, `emoji`, `color`; `rowLabels` / `colLabels` (same shape, clues written as calculations: « 2+3 », « 12÷4 », « ¾ de 8 », « 2,5+1,5 »). `pxProblem` (scripts/lib/picross.js): clues match the picture, one solution only (line solving + backtracking), every label worth its number (build, validator, oracle). Generator `picrossImage` (logique.js: `size` 5 / 8 / 10, `pictures` (names), `labels` (`+`, `−`, `×`, `÷`, `frac`, `dec`)). |
| `tangram` | `types/tangram.njk` | Tangram: slide the pieces from the tray onto the grey silhouette; they land on whole points of a lattice whose unit squares are cut by their diagonals into 4 quarter-triangles (pieces cover whole quarters, so tangram pieces only turn by quarter turns). A tap turns a piece clockwise, ↔ flips the piece picked last; keyboard: arrows move, Enter turns, F flips. Solved as soon as the quarters covered are exactly the silhouette's, whichever pieces go where (« Deux pièces se chevauchent », « Une pièce dépasse », « Il reste des trous »). Generator only: payload `tg` = `w`, `h`, `boardH` (board above, tray below), `pieces[]` (`shape` gt / mt / pt / ca / pa, GS cq / re; `pts`, `sol` and `start` [x, y, quarter turns, flipped], `color`), `turn`, `outlines`, `name`, `emoji`. `tgProblem` (scripts/lib/tangram.js): known shapes, solution on the board without overlap, pieces start in the tray, the right way round when `turn: false` (validator, oracle). Generator `tangramFigure` (geometrie.js: `figures` from `TANGRAM_FIGURES` — 7 pieces carre, triangle, bateau, parallelogramme, bonhomme; fewer maison, poisson, fleche, maisonnette, bougie, oiseau; GS gs_maison, gs_maison3, gs_bateau, gs_sapin, gs_poisson, gs_fusee — `outlines`, `turn`). |
| `strategy-game` | `types/strategy-game.njk` | Jeu de stratégie contre l'ordinateur, turn by turn. `course`: say the next number by adding one of `moves` to the other player's (track of the numbers said, blue / orange; the buttons are the numbers the pupil can say); who says `total` wins. `allumettes`: take one of `moves` sticks; who takes the last one wins (loses when `misere`, Fort Boyard). The pupil gets the seat that can always win (`first`: the computer starts from a losing position); the computer plays its best move with probability `smart` (0 random, 1 perfect). A lost game is played again with a hint that grows: a question, a key number, then every winning number / stick count. Solved on a win. Fields (payload `sg`): `kind`, `total`, `moves[]`, `misere`, `smart`, `first`. `sgProblem` (scripts/lib/strategy-game.js): the pupil's seat can force a win (build, validator, oracle). Generator `jeuStrategie` (logique.js: `kind`, `total` (or [min, max]), `moves` (or a list of sets), `misere`, `smart`). |
| `target-blocks` | `types/target-blocks.njk` | Blocs cibles: number tiles dragged from the tray onto overlapping dashed blocks (or tap a tile, then the spot; keyboard: arrows move, Escape back to the tray). A tile in an overlap counts for every block around it. Each block combines its tiles with its operation (`+` or `×`, any number of tiles; no `−` / `÷`: their order cannot be shown on the board, dropped 2026-11-11) to reach its target; the legend shows each target and, when `live`, what the tiles make (✓ when right). Solved as soon as every block makes its target and every tile is in a block (unless decoys: `useAll: false`). Generator only: payload `tb` = `w`, `h` (board units), `blocks[]` (`x`, `y`, `s`, `target`, `color`, `op`), `tiles[]`, `solution[]` (a point per tile, null for a decoy), `op`, `useAll`, `live`. `tbProblem` (scripts/lib/target-blocks.js): blocks on the board, the solution works (validator, oracle). Generator `blocsCibles` (calcul.js: `layout` un / deux / chaine / trio, `op` or `ops`, `values`, `perRegion`, `minTiles`, `maxTarget`, `decoys`, `live`). |
| `hundred-board` | `types/hundred-board.njk` | Tableau des nombres: rows of ten from `start` (1 → 1…100, 0 → 0…99, 301 → 301…400), drawn as a CSS grid (no SVG). `mode`: `find` (tap the mystery number, then Vérifier: `clues[]` `{k, v, text}` — unites / dizaines / centaines / entre / pair / impair / somme / apres / avant / dessous / dessus / plus / moins, pointing to one number only — or `from` + `path` of arrows `d u r l` = ↓ +10, ↑ −10, → +1, ← −1, never across the edge; `hide`: only `shown` numbers written), `fill` (type `blanks[]`; `cells[]`: only a piece of the board is drawn, « morceau du tableau »; Enter moves field to field), `color` (tap the numbers of `rule` `{k: unites / dizaines / pas, v / from, step, to}`, `answer[]` exact). The hint names the clue the tapped number fails, the extra / missing cells. Generator only: payload `hb`. `hbProblem` (scripts/lib/hundred-board.js) rebuilds every text, answer and path from the structured data (validator, oracle). Generator `tableauNombres` (numeration.js: `mode`, `kind` mystere / deplacements / trous / morceau, `start` (or a list), `clues` (sets to pick from), `moves`, `steps`, `hide`, `landmarks`, `blanks`, `shapes`, `given`, `rules`, `maxCount`). |
| `dice-game` | `types/dice-game.njk` | Ferme la boîte (shut the box): tiles 1…`tiles`, « Lance les dés », then tap open tiles adding up to the dice — they close as soon as they make it, going over is refused (hint `3 + 6 = 9 : c’est plus que 8`). « Je ne peux plus jouer » ends the round, refused while a move exists (hint: then « Essaie 5 + 3 »). `oneDie`: one die once the open tiles make 6 or less. Solved when a round ends; score = the tiles left open. Generator only: payload `dg` = `kind: boite`, `tiles`, `dice`, `oneDie`. `dgProblem` (scripts/lib/dice-game.js): every first roll can be played (validator, oracle). Generator `fermeLaBoite` (logique.js). |
| `report-cotes` | `types/report-cotes.njk` | Périmètre « sans règle, au compas »: tap each side of a figure, it is carried onto the figure's line (sides end to end, a compass arc at each join; the drawing is the `rcSvg` getter, sides carry `data-side="figure-side"`). `rc.mode` comparer (two figures A / B, then « A est plus long / B est plus long / Les mêmes ») or mesurer (one figure; once every side is carried, a ruler in cm under the line, type the perimeter). Generator only: payload `rc` = `mode`, `k` (px per cm), `figs[]` (`name`, `pts`: vertices in cm), `answer`. Generator `reporterCotes` (mesures.js: rectangles, L shapes — a cut corner keeps the perimeter —, notched shapes — a notch adds to it —, the 3-4-5 triangle; comparer is a trap most of the time: the bigger perimeter does not go with the bigger area, `same` 0..1 how often equal). `rcProblem` (scripts/lib/report-cotes.js): whole-cm sides from the vertices, the answer, the line and the ruler long enough (validator, oracle). Series `ce2/mesures/perimetre-compas-01`. |
| `story-steps` | `types/story-steps.njk` | Histoire en étapes: a story shown stage by stage; each stage has its own story text (`html`, replacing the previous one) and a question (`ask`): `kind: choice` (tap one of `choices`, `answer` = its index; a wrong one flashes) or `kind: number` (type `answer`, optional `unit`), `kind: multi` / `kind: order` (see « Reading a problem » below), or `kind: diagram` (the before → change → after diagram: tap a chip of `chips`, then its box `start` / `change` / `end`; + or − for the arrow; `slots`, `sign`, `labels`; « Vérifier le schéma » hints at the « ? », the arrow, the order). A passed stage leaves a green trace line (`done`, « {} » = the choice or number found), folded away in a « Déjà trouvé (n) » box closed by default (the screen stays minimal; a story whose next stage needs an earlier result must say it again in its `html` or `ask.text`). Solved after the last stage. Generator only: payload `ss.stages[]`. Generators (problemes.js, from the story engine): `histoireSansNombres` — the story without its numbers (« des billes », « quelques billes de plus », « plusieurs fois plus »): « Qui a le plus de billes ? » / « plus ou moins qu’au début ? », then the numbers and the question (`classes` among A2.1, A2.2, A2.4, A3.2, A3.3, M2.1, M2.3); `trouveLaQuestion` — the facts without the question: the one question they answer among a child who is not in the story, « demain », an age, a price; then answer it; `schemaAvantApres` — a change story (A2.1 … A2.4): build the before → change → after diagram, then answer with the filled diagram in view; `problemeEtapes` — a two-step problem (`structures`: comparer-total A3.2→A1.1, deux-changements A2→A2 by day, acheter-retirer M1.1→A2.2, reunir-partager A1.1→M1.2, fois-total M2.1→A1.1, partie-comparer A1.2→A3.1, valeur-unitaire M1.4: « 5 cahiers coûtent 15 € » → one → 8, money only) whose help fades with `aide`: `exemple` (both steps worked out as `<div data-step>` with `data-calc`, question hidden: « À quelle question répond l’étape 1 ? »), `moitie` (step 1 worked out with its question, the pupil does step 2), `guide` (the first question given, then the story's), `question` (pick the first question among the story's own, one the story already answers, one about a child not in it; then both steps), `seul`; `resultatPossible` — another child's result: « sans calculer, peut-il être juste ? » (it is the answer, or the other operation's result on the wrong side of a story number), then calculate; `ordreDeGrandeur` — round the story's numbers to one digit and pick the answer's size among three round numbers ten times apart (only stories whose rounded calculation is within × 1.5), then the exact answer; `histoireBilan` — two changes in a row with nothing said about what the child has (A4): `ask: bilan` (Monday's and Tuesday's changes → won or lost over the two days, how many) or `mardi` (Monday's change and the whole → Tuesday's); stage 1 gagné / perdu, stage 2 the chain drawn (+12 puis −17 = ?) and how many; `phraseReponse` — calculate, then pick the sentence that answers the question (the others: same number about another child / another form — « de plus que », « avant », « en tout » — or the right words with another story number). `scripts/lib/histoires.js` (`world`) reads the two-step facts in order and answers any question asked of them; it checks each number asked against the question shown with it, that the first question is not said in the story and is needed (one more operation with a story number gives the answer), and the worked calculations. `scripts/lib/histoires.js` re-solves the story, the prediction and why each other question cannot be answered (oracle). Generator `prixUnitaire` (problemes.js, CM2): « 6 croissants coûtent 5,70 € » with rows of emojis and price tags; `aide` guide (the price of one, then the price asked) | seul; prices in cents, answers with a comma (the input switches to a decimal keyboard when the answer has one). Generator `quelSchema` (problemes.js): « Quel schéma ? » — a one-step story (A1.1, A1.2, A3.1–A3.3), first pick among 2–3 compact bar schemas (`miniSchemaSvg`, `data-schema`) the one that tells it (the others draw the other operation: the sum for a difference, the comparison the wrong way round), then calculate with it drawn; a choice ask with `pictures: true` lays its drawings side by side from sm. The oracle (`scripts/lib/histoires.js`) solves the story from its text and works out what each schema says. Fit: the schemas are capped at 4.5rem high on phones, 6rem from sm, so story, schemas and answer fit the screen. |
| `compte-est-bon` | `types/compte-est-bon.njk` | Le compte est bon: a target 🎯 and number tiles; tap a number, an operation, another number — the two tiles become their result (subtraction positive, division exact, else a hint); ↶ Annuler / 🔄 Recommencer; solved as soon as a tile is the target. Fields: `numbers[]`, `target`, `ops` (default `+ − × ÷`), `useAll` (Mathador: every number used, the last tile left is the target). The build finds a solution (`cebSolve`, scripts/lib/compte-est-bon.js, breadth first: the fewest steps) and fails if the target cannot be reached; `cebProblem` re-solves every deck and replays the shipped `solution` (validator + oracle). Generator `compteEstBon` (calcul.js, its own breadth-first search: `count` (4–5) numbers in `pool`, `big` (one of 25 / 50 / 75 / 100), `ops`, `target` [min, max], `minSteps` (2: not reachable in fewer operations), `useAll`). |
| `ten-frame` | `types/ten-frame.njk` | Box of 10 (2 × 5 cells; `frames: 2` = two boxes, up to 20): tap an empty cell to put a token in, a token to take it out; « Vérifier » (✅ in GS) checks the count. Fields: `target` (tokens wanted), `given` (red tokens at the start, first cells), `ask` montre (`show`: a number shown big, or `{dots: n}` a die) / plus / moins (`by`, default 1), `tenFirst` (no token in the second box while the first has a hole: « Remplis d’abord la première boîte. »). `tenFrameProblem()` (scripts/lib/manipulations.js) recomputes the target from `show` / `given ± by` (validator + oracle). Generator `boiteDixRemplir` (nombres.js: `ask`, `show` digit / des, `by`, `min`, `max`, `frames`, `tenFirst`; returns the GS `say` per ask — front-matter `say` must be the same). Reading a box (« combien ? ») is `boiteDix` (count-objects). |
| `decimal-blocks` | `types/decimal-blocks.njk` | a ± b in a decimal place-value table (10 · 1 \| 0,1 · 0,01 · 0,001, one colour per column; a hundreds column when needed): both numbers drawn as pieces, the pupil builds the result row (+ / −), exchanges 10 pieces for 1 on the left (`← 10 → 1`, shown at 10 or more), breaks 1 into 10 on the right (`1 → 10 →`, subtraction — that row starts with a's pieces), then writes the number. Checked: pieces per column = digits of the result and the number. Fields: `a`, `b` (≤ 3 decimals), `operation` (`+` / `-`, a ≥ b); columns from `decimalBlocks()` in `player.js`. Generator `tableauDecimauxOp` (fractions-decimaux.js: `op`, `intDigits`, `decimals`, `exchange` — 1 or 2 exchanges, `false`: none). |
| `memory` | `types/memory.njk` | Memory card game: cards face down, turn two; a pair stays up (green), two that do not go together turn back (at once when a third card is tapped); solved when every pair is found (no « Vérifier »). Fields: `pairs[]` of two cards — a string (text, Markdown inline) or one drawing: `{dots: 5}` (die pips, 7–10 on two dice 5 + rest), `{fingers: 7}`, `{emoji: 🍎, n: 3}`, `{pie: "3/4"}` (shaded disc), `{frac: "3/4"}` (stacked), `{clock: "3:15"}`, `{blocks: 34}` (tens rods + units); `sum` (two cards go together when their values add up to it: complements); `faceUp` (every card shown, tap two that go together). Faces drawn by `memoryCardHtml()` (svg.js). `scripts/lib/memory.js` reads every card's value (numbers, « 3 × 4 », « moitié de 14 », words « soixante et onze », times « 3 h 15 » / « 3 h moins le quart » on the 12-hour face): each pair must go together and **no card of one pair may go with a card of another** (two « 12 » pairs: a right pair would be turned back) — validator + oracle. Generator `memoryPaires` (nombres.js): `kind` quantites (`left` / `right` chiffre / des / doigts / objets / mixte, `min`, `max`) / complements (`sum`, `step`) / calculs (`op` add / sub / mul / double / moitie / mixte, `min`, `max`, `tables`) / blocs / fractions (disc ↔ fraction; `right: decimal` fraction ↔ decimal, `dens`) / heures (`step`, `text` chiffres / mots / soir); `pairs` (6), `faceUp`. |
| `thermometer` | `types/thermometer.njk` | Vertical thermometer — read the temperature. Fields: `min`, `max`, `markers[]` (`{value}`), `answer`, `step` (tick spacing, default 0.5 °C; `1` for whole degrees before decimals). `kind: jug` (measuring jug, the liquid level) or `kind: dial` (scale dial over 300°, a needle) with `label` (a number every…) and `unit` (drawn, and shown by the input). Generator `lireMesure` (mesures.js: `kind` jug | dial | thermo, `scales[]`, `between`, `body`; `thermo` draws the plain thermometer, numbered by the renderer — every 2 °C on a range of 10 or less, every 5 °C otherwise — and `below: true` keeps the reading under 0 °C, answer « -4 »). The thermometer is capped at `min(460px, 46vh)` so a 30-degree range fits at 1024 × 768. `gauge` in `scripts/lib/visual-checks.js` reads every kind back from the drawing (the level / needle must sit on a graduation). |

Shared verify button for sequence/bounding/convert: `types/seq-verify.njk`.

### Generators added 2026-11 (CP, CM)

- `dizainesCalcul` (calcul.js, number-check): add / take away tens drawn as rods of ten (added ones orange, taken ones crossed out); `mode` deux / nombre / mix, `op` + / - / mix, `max`.
- `pointsAlignes` (geometrie.js, mcq): five points A–E, exactly three aligned, the others ≥ 10 px off every line through two of them.
- `estimerQuotient` (operations.js, mcq): the nearest of 6 / 60 / 600 / 6 000 to a ÷ b; `divisor` ([3, 9] or two digits), `digits` of the quotient.
- `rendreMonnaie` `euros: true` (CP: whole euros, « ? € »); `balanceGS` `text: true` (the instruction as the title, no voice); `nombresPairsImpairs` writes 10 000 and more grouped by three.
- `mesurerObjets` (mesures.js, CE1): an object over a row of cubes or paper clips (`data-obj` / `data-u` carry x and width); `mode` compter (number-check: how many units) / bien (mcq: which of three rows is laid end to end from the start — the others start late or leave gaps); `n`, `units`.
- `decimauxEgaux` (fractions-decimaux.js, tile-select, CM1–CM2): tap every writing equal to a decimal (zeros added, decimal fraction, « 2 + 5/10 ») among the usual traps (2,05, 25, 25/100, swapped digits); `decimals` 2 | 3.
- `longueurFraction` (fractions-decimaux.js, fraction-check, CE2–CM2): the unit u drawn cut in d parts, AB under a scale in d-ths — AB = ?/d u; `dens`, `max` (units), `whole`.
- Layout: grid-board « copy » puts the model beside the paper on landscape screens ≤ 900 px tall (`.js-gb-draw`); checkbox lays 5+ short statements (≤ 26 characters) in two columns. The static sequence oracle also accepts two alternating steps and « ×a + b » rules.
- `compterDeNCE1` `cross: true` (the six terms go over a hundred: 497 … 502); `doublesMoities` `odd: true` (halves of odd numbers, « 3,5 »); `astuceDizaineSup` `tens: [1, 4]` (only 8, 9 … 38, 39).
- Oracles: `scripts/lib/cp-checks.js` (dizainesCalcul from the rods, pointsAlignes from the coordinates, mesurerObjets from the spans, estimerQuotient), `scripts/lib/formes-gs.js` (GS shapes).

### CM2 depth (2026-11-24)

New generators, checked by `scripts/lib/cm2-checks.js` (each reads what the pupil sees):
- `estimerProduit` (operations.js, mcq): « sans poser la multiplication », the nearest of three sizes to a × b; the estimate rounds each factor to one significant digit (`a`, `b` ranges).
- `proportionnelOuPas` (operations.js, classify stacked): small situation tables (2 rows × 3 values) into Proportionnel / Pas proportionnel; the non-proportional ones look regular (a fixed part added: taxi, location, âge / taille, carte de cinéma). `count`.
- `diviseursTile` (nombres.js, tile-select): `mode` tous (« tous les diviseurs de 24 », n ≤ `max`, 4–8 divisors, every divisor on a tile), communs (common divisors of two numbers ≤ 30), multiples (common multiples up to 40 / 50 / 60).
- `aireTriangle` (geometrie.js, number-check): a right triangle on squared paper (1 square = 1 cm², `data-tri`), `rect: true` draws the rectangle it is half of, dashed; « 7,5 » answers.
- `volumePave` (geometrie.js, number-check): a box in perspective with L, l, h in cm (`data-box`); `ask` volume (cm³) or hauteur (the volume given, a « ? » on the height).
- `diagrammeTexte` (donnees.js, bar-chart build): the data in a sentence — two values said, one « N de plus / moins que », one « deux fois plus / moins que » — work them out, then build the chart (`bars`, `step`, `max`).

Round 2: `mentalDecimaux` (calcul.js, number-check, checked from the operation: `modes` double / moitie — « double de 2,6 », « moitié de 7 » — tiers / quart, plusEntier « 8,7 + 6 », complement « 0,35 + ? = 1 », « 2,4 + ? = 10 »); `droiteGrandsNombres` (numeration.js, number-line: 10 steps of 10 000 / 100 000 / 1 000 000, `subdivisions` 1 / 2 / 5 / 10, `mode` read / place); `unitesNumeration` (numeration.js: `mode` combien « Combien de centaines y a-t-il dans 45 300 ? », ecrire « 3 millions = ? milliers », entre — tile-select, the numbers between two bounds). Series calcul/calcul-mental-decimaux-01, numeration/droite-grands-nombres-02, numeration/unites-numeration-01, decimaux/ecritures-decimales-02, fractions/fractions-droite-02, problemes/vraisemblance-01, logique/robot-programmes-02, geometrie/trapezes-02, and the static exercices/cm2/maths/geometrie/ecrire-programme-construction-01 (order the steps, the missing instruction, which programme draws the figure; figures drawn to the lengths written).

Round 3: `encadrerEntier` (numeration.js, bounding: « Encadre ce nombre entre deux milliers consécutifs », `units`, `max`), `encadrerFraction` (fractions-decimaux.js, bounding: « ? < 17/5 < ? », `dens`, `maxWhole`), `placerFractionDroite` (fractions-decimaux.js, number-line place: n/d or « 2 + 1/3 » on a line from 0 to `max` cut in d-ths, `dens`, `mixed`); series numeration/encadrer-02, fractions/fractions-plus-grandes-que-un-01, decimaux/arrondir-encadrer-02, calcul/diviser-decimaux-02, fractions/fractions-usuelles-decimaux-01, calcul/distributivite-02, geometrie/patrons-vues-02, problemes/choisir-operation-02. `arrondirDroite` supports `to` 10, 100, 1 000 only.

Number lines: `droiteDecimaux` (fractions-decimaux.js, number-line: `precision` dixiemes — k to k + 2, whole numbers written, units cut in 10 —, centiemes — a zoom 2,3 → 2,4 —, milliemes — 1,25 → 1,26; `mode` read / place / estimate — 0 → 1 or 0 → 10, ends only, tolerance 5 %); `droiteFractionsLire` (number-line read: the fraction at A on a line 0 → `max` cut in d, written in d-ths, below or above 1; `dens`). Series decimaux/droite-decimaux-02, fractions/fractions-droite-lire-01.

CM1 depth (2026-11-24): 18 series reuse these generators at CM1 settings (numeration/droite-nombres-02, comparer-encadrer-02, multiples-diviseurs-02; calcul/division-02, calcul-mental-02; fractions/fractions-droite-03, fractions-plus-grandes-que-un-02, fractions-egales-03; decimaux/decimaux-droite-02; mesures/aires-volumes-02, contenances-masses-02; geometrie/angles-02, figures-02, solides-03, plans-02; donnees/hasard-02, graphiques-02; logique/suites-programmes-02) and the static exercices/cm1/maths/calcul/soustractions-posees-02. `estimerSommeDiff` `place` is the rounding unit (1 / 10 / 100 / 1 000), not a digit position.

CM1 thin items (2026-11-25): thermometers in three levels — applications/cm1/maths/mesures/lire-thermometre-01 (facile: 1 °C ticks), -02 (moyen: 2 °C ticks, the 0,5 °C medical one), -03 (difficile: under 0 °C, plus two static questions) — and a second hand-written series for each item that had one: exercices/cm1/maths/calcul/proprietes-addition-02, numeration/paquets-1000-02, logique/suites-alternees-02, geometrie/programmes-construction-02. No CM1 programme item has a single series left.

Layout: robot boards (grid-board follow / debug / write) put the program or the instruction panel beside the grid on landscape screens ≤ 900 px tall (`.js-gb-robot`, smaller chips), like the copy boards (`.js-gb-draw`); the town map (`planVille`) is capped at 30vh; `volumeCubes` layers sit side by side.

New CM2 series (applications/cm2/maths/): calcul/estimer-produits-01, calcul/multiplier-diviser-01, proportions/proportionnel-ou-pas-01, numeration/diviseurs-01, numeration/pairs-impairs-grands-01, numeration/termes-lointains-01, mesures/aire-triangle-01, mesures/volume-pave-01, fractions/fractions-egales-02, donnees/diagramme-texte-01, donnees/issues-02, geometrie/plan-02, geometrie/droites-angles-02, geometrie/solides-02, geometrie/cercle-symetrie-02 — mostly existing generators at CM2 settings.

### Reading a problem (lecture.js, CE2–CM2)

Going from the sentences of a word problem to a model, then to the operations. `generators/lecture.js` reuses the story engine of problemes.js (`engine`: contexts, people, Vergnaud classes, two-step structures — `window.StoryEngine` in the browser; a page using lecture.js also loads problemes.js and _bar.js, see `generatorScripts`). Series: `applications/{ce2,cm1,cm2}/maths/problemes/` lire-enonce-01, trier-informations-01, du-texte-au-calcul-01, organiser-01, comparer-solutions-01, barres-unites-01 (CM). Oracle: `scripts/lib/lecture.js` (re-reads every text with the readers of lib/histoires.js; `world()` also reads « achète 3 cahiers à 4 € chacun et un stylo à 9 € », « partage équitablement ce qui reste entre », the cost without the money).

- story-steps ask kinds added: `multi` (tap every right choice, then Vérifier: `answer` = indices, `hintExtra` / `hintMissing`, `cols` two columns from sm) and `order` (tap the cards in order, each gets its number: `answer` = the indices in the right order, `hint`; a wrong order empties the picks). `choice` + `cols`: short choices on one row. The traces of the earlier stages are one tight block.
- `autreSens`: « Tom a 4 billes de plus que Léa » said from Léa's side (traps: the same word kept, the number given to Léa, for « fois » the additive look-alike), who has more, then the story (`classes` A3.2, A3.3, M2.1, M2.3).
- `vraiFauxHistoire` (classify): sentences about a story into Vrai / Faux / L’histoire ne le dit pas — who has more, a quantity (the false one is the keyword calculation), « à eux deux, plus de … », the gap, start / end / verb of a change; « ne le dit pas »: an age, demain, a child not in the story.
- `phrasesInutiles` (multi): 1–2 sentences that do not help (age, class, break, other things, another child's quantity — never between a name and its « il / elle »), then solve; `etapes: true` two-step stories. The oracle proves the rest still solves and each kept sentence is needed.
- `ordreHistoire` (order): a change story told out of time order (« Ce soir … À midi, il a gagné … »); order the moments (the one asked is a « ? » card), then the before → change → after diagram (`changes: 1`) or lundi soir (`changes: 2`, dimanche soir → mardi soir), then the answer.
- `queDitLaPhrase`: each sentence highlighted (`<mark>`) in turn — what does it tell (what a child has, the gap and who has more, start / change / end, number of groups, price of one); then what the question looks for; same labels at every stage, plus the gap the wrong way round.
- `calculHistoire`: the calculation the story tells, with a hole (« ? + 8 = 23 »; traps false for the answer), then the one that finds the « ? », then the result (`classes` A1.2, A2.3, A2.4, A3.1, A3.3, M1.2, M1.3, M2.3).
- `barresUnites` (CM): Singapore unit bars — `kinds` fois-total, somme-ecart, fraction-reste; pick the schema (`unitBarsSvg`, `data-units`), one unit, the answer.
- `decoupeProbleme` (multi): the sentences step 1 needs (deux-changements, acheter-retirer, valeur-unitaire), step 1, the answer.
- `plusieursFacons` (multi, two columns): four children's worked solutions, tap every right one (two are: the change over two days first, double then the gap, k + 1 parts, one price after the other, each part shared); `trouveErreur`: a worked solution with one calculation error (± 10, ± 1; the next step uses it) or none (`none`, default 0.25), then the right answer.
- `lePlan` (CM, order): three-step problems (`plans` achats, chaine, paquets) — the questions in the only order that works, each step, `expression: true` the one-line calculation with parentheses (traps: no parentheses, the wrong ones).
- `inventeQuestion`: a story's facts and a child's calculation — which question does it answer; then the story's question. `histoireQuiChange`: the same three numbers, the unknown moves (`familles` changement, comparaison, fois, groupes) — answer the first, pick the calculation of the others.

## Maternelle (GS)

Series under `src/fr/exercices/gs/` (level code `0` in the CSV) switch the player to « kid » mode (`level === 'GS'` in `series-player.njk` → `.kid` class + `data-kid="1"`): pupils are 5 and can't read.

- **Read aloud** — see « Voice » below. A 🔊 start screen covers the first exercise (its tap unlocks speech); then each exercise is read automatically, and the 🔊 next to the title reads it again. GS cards in the list show a 🔊 badge (« monte le son »). Spoken feedback on right/wrong answers.
- **Minimal text** — title = an emoji or two words (« Combien ? », « 🎨 »); the instruction goes in `say:`. Buttons, feedback (🎉 / 🤔) and the end screen (🏆 🔁 🏠) are emoji-only.
- **Click only** — no text input: use `mcq` (`compact: true` for numbers/emoji choices), `classify`, `compare-groups`, `tile-select`, `sort`, `memory` (3–4 pairs, pictures: dice, fingers, objects), `ten-frame`. Quantities ≤ 10, no + − < > signs.
- **One picture = one scene** — never draw « before » and « after » as two rows of the same objects: pupils count them all together. Give a total as a digit (« 5 🐰 ») and draw only the current scene.
- **Sizes** — `.kid` rules at the end of `src/css/input.css` enlarge emojis and click targets.
- **Difficulty** — GS is the lowest level (no screens before 5, never PS/MS). The programme's age columns: « avant 4 ans » and « 4 ans » → `facile`, « 5 ans » → `moyen`, « voire au-delà » → `difficile`.
- **Programme** — what to build next and the cycle 1 rules (no zero, shapes in every orientation, no solids in perspective…): [docs/maths_gs.md](../docs/maths_gs.md).

## Voice

Speech is prerecorded; do not use browser `speechSynthesis` or online voice APIs. Generation and playback details: [agents/voice.md](voice.md).

- GS instructions use front-matter `say:` or the exercise title when `say:` is absent. Every spoken phrase must map to a generated clip.
- Voice exercises set `voice: true` and provide `say` + `voiceAudio`; player reads clips on navigation and offers a 🔊 replay button.
- `dicteeNombre` supports integers to 999,999,999 and decimals by composing clips for number groups, scale words and decimal digits. `ecouteNombre` uses prerecorded clips for the bounded target numbers.
- `compterObjets` keeps its 16 object types; every generated prompt has a matching `objets/*.ogg` clip.
- Missing clip: show an audio error link; never fall back to browser speech.
- General title/statement read-aloud is intentionally unavailable.

## Timed Challenges (Défis)

Timed challenges live under `src/fr/defis/` (same nested structure as `exercices/`). They use a separate layout and Alpine component designed for fluency practice.


### Good and weak solvers (2026-11-25)

Hegarty, Mayer & Monk (1995): weak solvers translate the numbers and a key word (« moins ») into an operation; good solvers build a model of the situation first. Follow-ups: the hard case is the inconsistent comparison said with the marked « moins » (van der Schoot et al. 2009); placing both quantities on a number line before calculating cuts reversal errors (Lewis 1989); telling pupils that « moins » does not always mean subtract helps (de Koning et al. 2017); the question placed first helps build the model (Thevenot et al.).

- `traps` (problemes.js `trapsOf`, every `situation()`): the story's two numbers with the opposite operation, when it is a whole positive number other than the answer, and a hint that says what the story means (never the calculation). `histoireProbleme` puts it on the exercise (`traps: [{ answer, hint }]`), story-steps number stages on the ask (`autreSens`, `quelSchema`, the three below). The player shows the hint in an amber box (`trapHint`, `.js-trap-hint`) when the typed answer is a trap, until the stage passes or the exercise changes. Oracle: `trapsWrong` (lib/histoires.js) recomputes each trap from the story.
- More traps (`moreTraps`, kind = what the oracle `otherTrapWrong` checks): `copy` — a number of the story typed back (every situation), `sum` — all the story's numbers added, `step` — the first step's answer (problemeEtapes' last stage, two-step stories). Never the answer, never two traps with the same value; the key-word trap comes first.
- `histoireProbleme` `questionFirst: true`: the question above the facts (the oracle reads a question-first story too).
- `motsQuiTrompent` (story-steps): A3.2 / A3.3 (`classes`, `compare`); who has more → Lewis's number line (pictures, `data-line`: the other child right or left of the known one, the gap on the arc) → the calculation (known ± gap, both whole) → the answer with its trap. « Fois » version (`classes` M2.1 / M2.3, only when asked): `foisBarsSvg` unit bars instead of the line (the other child k parts and the known one 1, or the other way round; `data-bars`), then × or ÷ (the known number a multiple of k, so both are whole). Series `applications/{cm1,cm2}/maths/problemes/mots-qui-trompent-02`.
- `lisPuisCache` (story-steps): « J’ai lu » hides the story (🙈); from memory: who has more / more or less at the end, which sentence means the same (the other way round; never the story's own words: the meaning, not the wording), what is looked for; then the story again and the answer. Classes A2.1, A2.2, A2.4, A3.2, A3.3.
- `aQuoiSertCeNombre` (story-steps): for each number, what it counts (« Les billes de Léa », « La différence entre Léa et Tom », « Ce que Léa a perdu »…), then what the question looks for, then the answer. Classes A1.2 (two children), A2.1–A2.4, A3.1–A3.3.
- story-steps ask kind `build`: tap word pills (`pills[]`, shuffled) in order to write a sentence; a pill of the sentence goes back to the tray. `answers[]`: every sentence accepted, as the player joins the pills (spaces, « que Emma » → « qu’Emma »: `ssBuiltText`, same as `joinPills` in lecture.js); `end` (« . ») is added to the done line; `hint` on a wrong sentence.
- `ecrireEnLettres` (numeration.js, story-steps build): a number in digits → its name from word pills (one per word between spaces, so hyphens are never tested), traditional spelling (`nombreEnMots`); look-alikes cent / cents, mille / milles, million / millions, quatre-vingt / quatre-vingts, and 70–79 / 90–99 read as 60–69 / 80–89. Only the one spelling is accepted; the oracle (cm2-checks.js `frName`) spells it again on its own. params `min`, `max`, `zeros` (share of numbers with zeros inside: 2 005, 30 400). Series `applications/{ce1,ce2,cm1,cm2}/maths/numeration/nombres-en-lettres-01`.
- `phraseReponse` `build: true`: the answer sentence written with pills (look-alikes: another number of the story, the other child, the other moment, « en tout »); only the sentence in the question's form is accepted (the oracle enumerates every arrangement against the answer-sentence forms). Files `…/problemes/verifier-01/0N-ecris-la-phrase.md` (CE1–CM2).
- `calculEnLigne` (lecture.js, story-steps build, CM1–CM2): a two-step story (problemeEtapes' structures) → its calculation in one line from pills (the numbers, the signs, one more sign, a pair of brackets). Accepted: every arrangement that uses all the number pills, is well formed (one level of brackets, none around a lone number) and is worth the answer with whole positive steps (`exprAnswers`); `traps`: an accepted answer with its brackets left out, when that changes the result, with a hint (× ÷ first, or left to right). `lePlan` `expression: 'build'` writes the three-step plan's line the same way (plans with at most one pair of brackets, ≤ 10 pills). Oracle `lineAskWrong` (lib/lecture.js) enumerates and evaluates on its own. Series `applications/{cm1,cm2}/maths/problemes/calcul-en-ligne-01`.
- `heureEnMots` (mesures.js, story-steps build, CP–CE2): an analog clock drawn by the generator (numbers 1–12, `data-hand` h / m) → « Il est trois heures moins le quart » from pills; look-alikes: the hour before / after, « et quart » / « le quart », « et demie » / « et demi » (« midi et demi »); a ☀️ / 🌙 beside the clock decides midi / minuit. params `step` (60 o'clock only, 30, 15, 5) or `minutes`. Oracle (cm2-checks.js `clockOf`, `timeInWords`) reads the hands' angles and says the time again. Series `applications/{cp,ce1,ce2}/maths/mesures/heure-en-mots-01`.
- `ecrireProgramme` (geometrie.js, story-steps build, CM1–CM2): a figure drawn step by step, the step in colour written as an instruction from word pills; one look-alike per pill to choose (segment / droite, [AB] / (AB), perpendiculaire / parallèle, the other point or length, carré / rectangle, longueur / largeur, milieu / centre, côté / diagonale), each wrong sentence with its hint (`traps`); the sentences written so far show as one running text, without ticks (`ss.prose`: story-steps lays its done lines as a paragraph). `figures`: triangleRectangle, milieuCercle, parallele, perpendiculaire, carreDiagonales, rectangleCercle. The viewBox holds the whole figure so it stays still. Oracle `scripts/lib/programmes.js` (`says`) reads each sentence and checks it on `data-geo` (coordinates in cm: lengths measured, right angles and parallels computed, midpoint and centre found again); every trap must fail. Series `applications/{cm1,cm2}/maths/geometrie/ecrire-programme-01`.
- Realistic answers (Verschaffel, Greer & De Corte 2000; Silver, Shapiro & Deutsch 1993), lecture.js, story-steps:
  - `peutOnRepondre` (CE2–CM2): « Peut-on répondre ? » ✅ / 🧩. Answerable stories (`possible`, 0.5) may carry a sentence about another child (`extra`, 0.6); the others have one state or comparison said about another child of the same gender (never a change: « Sam gagne 5 billes » leaves Tom's unchanged, an answer). Then « Que faudrait-il savoir ? » among the missing fact, the fact given, what is looked for and the other child's number, then the full story and the answer with its traps. Every « il / elle » after a moved or added sentence, and the question, are named. `classes` among A1.2, A2.1–A2.4, A3.1–A3.3, `questionFirst`. Oracle: the sentences tied to the question (sharing a child with it, transitively) give two numbers or not; the full story adds exactly the missing sentence, and the right label is the only one that says what it gives (`linkedTo`, `givesOf`, `labelGives`).
  - `resteEnContexte` (CE2–CM2): a division with a remainder in a story; the question decides: `up` (one more car / box / note / trip for what is left), `down` (only the full boxes, the books one can buy, the pieces one can cut), `reste` (what is left). `aide` guide: how many times b in N, what is left, `resteSvg` (≤ 6 boxes drawn with « … », what is left dashed; `data-box`, `data-loose`) and « qu’en fait-on ? », then the answer; `seul`: the answer only. Traps with hints: the quotient, one more, the remainder, the decimal quotient (« 2,6 cars »). params `kinds`, `size` small (boxes 2–10, N ≤ 100, q ≤ 10) / big (N ≤ 1 000) / huge (N ≤ 5 000), `exact` (share with no remainder), `maxQ`. Oracle `restKind` reads the question; the drawing, the choice and every trap are checked against N ÷ b.
  - `peutOnRepondreEtapes` (CM1–CM2): a two-step story (`twoStep`), one number blurred in about 60 % (« plusieurs cartes », « quelques timbres de moins », « plusieurs fois plus », « de l’argent »; `possible` 0.4). Can it be answered? Without that number, can step 1 still be done (it can when the number only serves step 2: the one step 1's calculation does not use; `step2` 0.7)? — then the pupil does it; then the full story and the answer (trap: step 1's result). Oracle: the blurred number found against the full story, then changed and world() asked again — a question whose answer moves needs it. Series `applications/{cm1,cm2}/maths/problemes/peut-on-repondre-02`.
  - Series `applications/{ce2,cm1,cm2}/maths/problemes/peut-on-repondre-01`, `que-faire-du-reste-01`.
- Front matter `calculator: true` (any exercise, generated or not): a « Calculatrice » button (a plain outline icon); the calculator (`components/calculator.njk`, logic `modules/calculator.js`, `.calc-pad` in input.css) docks on the right of a landscape screen (≥ 960 px) beside the column and at the bottom of a portrait one, where tablets have room under the exercise (phones: it covers the bottom, ✕ closes it). × ÷ before + −, decimal comma, and a division of two whole numbers also shows « soit 2, reste 30 ». The keyboard types into it while it is open and no answer box has the focus (* / x : - . Enter Backspace Escape); « Mettre dans ma réponse » puts the result in the answer box used last (else the first on screen) as if typed, and focuses it. CM1–CM2 only (validate-exercises refuses it below: there the calculation is what is learnt). For problems whose calculation is not the point: on in CM1–CM2 `peut-on-repondre-02`, `que-faire-du-reste-01`, CM2 `peut-on-repondre-01`, `mots-qui-trompent-02`, `revision-problemes-01`, `deux-etapes-01`.
- Mixed review `applications/{ce2,cm1,cm2}/maths/problemes/revision-problemes-01`: one or two of each problem-solving generator in a row, help faded (misleading words — with « fois » from CM1 — what each number counts, can it be answered, tell the schema, the remainder, the answer sentence, the one-line calculation from CM1, two steps alone, then plain problems with their traps).
- Pills join with spaces, `\s+` collapsed — a `€` amount's non-breaking space becomes a plain one: build `answers` must be normalized the same way.
- `histoireDuSchema` (story-steps, build): from a bar schema (`miniSchemaSvg`, part-whole with the children's `names` under the parts, or the comparison) to the story — the facts it shows, then the question its « ? » asks, each built from pills with look-alikes (the other child, another number of the schema, « de plus » / « de moins »), then the « ? » calculated. Every true arrangement is accepted (« Tom a 5 billes de plus que Léa » and « Léa a 5 billes de moins que Tom »): the generator enumerates them (`readPills`), the oracle (lib/lecture.js `sayOf`, `schemaWorld`) enumerates them again from the schema and solves the story built. Classes A1.1, A1.2, A3.1, A3.2, A3.3. Series `applications/{ce2,cm1,cm2}/maths/problemes/du-schema-a-l-histoire-01`.
- Series: `applications/{ce2,cm1,cm2}/maths/problemes/mots-qui-trompent-01` (plus → moins → mixed → alone) and `comprendre-avant-01` (numbers, read then hide, question first, alone; inconsistent classes A1.2, A2.4, A3.1, A3.3). CE2 has the question first in the guided files, max 50; CM1 100; CM2 500.
### Structure

Each défi series has the same `index.yaml` as a regular series **plus** a required `duration` field (seconds):

```yaml
id: a2b3c4d5
title: "Tables de multiplication"
difficulty: moyen
duration: 90
```

The exercise `.md` files are identical to exercises — most defis use `generator:` with `repeat:` for fresh numbers each session.

### Layout & Component

- Layout: `src/_layouts/timed-player.njk` — 3-phase UI: ready → playing → done
- Component: `src/assets/js/timed-player.js` — `timedPlayer(exercises, seriesId, opts)`
  - Expands `_gen` placeholders at runtime via `window.AppGenerators`
  - Shuffles the pool, advances instantly on correct answer (120ms flash) or after brief err flash (380ms)
  - Countdown timer bar (green → amber → red); score report with rate/min stat

### Collections & CSV

- `collections.defis` — Eleventy collection of all `*.md` under `src/fr/defis/`
- `collections.defisMeta` — structured metadata like `seriesMeta` but adds `duration`; folder code `'d'`
- `src/_pages/defi-pages.njk` — pagination template generating pages at `/fr/defis/{id}/`
- Defis are included in `data.csv` with folder code `d`; `FOLDERS` map in `app.js` resolves `d` → `defis`
- Cards in the exercise listing show a ⏱ badge when `s.isDefi === true`

### Validation

`scripts/validate-exercises.js` validates defis like exercises and additionally checks that `duration` is present in each `index.yaml`.

## SVG Snippets

SVG files in `src/_includes/svg/` are embedded at build time using the `gen: file` pattern (see below). They use CSS custom properties with hardcoded fallbacks for standalone preview.

### Available SVG files

| Category | Files | Purpose |
|----------|-------|---------|
| **Perimeter (grid)** | `shape-on-grid-00.svg` through `shape-on-grid-03.svg` | Shapes on a grid for perimeter counting |
| **Perimeter (figures)** | `l-shape-perimeter.svg`, `t-shape-perimeter.svg`, `u-shape-perimeter.svg`, `staircase-perimeter.svg` | Composite figures with labeled dimensions |
| **Symmetry lines** | `symmetry-line-none-01.svg`, `symmetry-line-one-01.svg`, `symmetry-line-two-02.svg`, `symmetry-line-four-01.svg`, `symmetry-line-four-02.svg`, `symmetry-line-five-01.svg`, `symmetry-line-six-01.svg`, `symmetry-line-infinite-01.svg` | Figures for counting lines of symmetry |
| **Symmetry axes** | `sym-axis-easy-*.svg`, `sym-axis-med-*.svg`, `sym-axis-hard-*.svg` (5 each) | Figures for identifying the correct axis of symmetry |
| **Geometric shapes** | `grid.svg`, `isosceles-trapezoid.svg`, `kite.svg` | Standalone shape illustrations |

### CSS variable usage in SVGs

SVGs use CSS custom properties defined in `design-tokens.json`:
```xml
<rect fill="var(--green, #3a9a55)" stroke="var(--cs, #475569)" />
```
The first value is the CSS var (works when embedded in HTML); the fallback is for standalone SVG preview in editors.

## The `gen: file` / `embedSvg` Pattern

To embed a static SVG from `_includes/svg/` into an exercise:

### In front-matter (YAML):
```yaml
svg:
  gen: file
  par:
    name: "shape-on-grid-00.svg"
```

### What happens at build time:
`.eleventy.js` reads `src/_includes/svg/shape-on-grid-00.svg`, and transforms the payload to:
```json
{ "gen": "embedSvg", "par": { "svg": "<svg ...>...</svg>" } }
```

### At runtime:
`embedSvg()` in `svg.js` simply returns its argument (the SVG markup string). The template renders it via `window[cur.svg.gen](...Object.values(cur.svg.par))`.

### `tile-select` with `svg:` field

The `tile-select` type supports an `svg:` field on individual tiles, rendered the same way:
```yaml
tiles:
  - text: "Rectangle"
    svg:
      gen: file
      par:
        name: "shape-on-grid-01.svg"
```

## Adding a New Exercise Type

Complete checklist — every step is required:

### 1. Template partial
Create `src/_includes/types/your-type.njk`.
- Wrap everything in `<div x-show="cur.type === 'your-type'">`.
- Keep `:class` objects on a **single line** — multi-line blocks render verbatim whitespace into built HTML and inflate page size.
- Include a "Vérifier" button inside the partial (or reuse `seq-verify.njk` for sequence-style types). Every exercise with a text field shows one — `layout-health` fails otherwise.
- Enter, the same everywhere: one field → `check()`. Several fields → `@keydown.enter="enterField($el, key)"`: that field alone is checked (green / red flash, the focus stays on a wrong one), then the focus goes to the next empty field; once all are filled, Enter checks the whole exercise. `key` indexes the type's inputs array; add the type to `_fieldOk()` in `player.js` (and to `FIELDS` in `solve.spec.js`, which checks no right field is judged wrong). Independent questions (multi-question, bar-chart read) keep their own per-question check (`mqCheck(i, $el)`).

### 2. `series-player.njk` — two places
```njk
{# Conditional include (~line 57, with other type includes) #}
{% if 'your-type' in usedTypes %}{% include "types/your-type.njk" %}{% endif %}

{# Error feedback span (~line 130, inside the showError div) #}
{% if 'your-type' in usedTypes %}
<span x-show="cur.type === 'your-type'">Message d'erreur. Essaie encore !</span>
{% endif %}
```

### 3. `app.js` — four places
- **State variables** (top of `seriesPlayer` data object): add all input/error/display arrays.
- **`init()`**: initialize state for the first exercise (index 0).
- **`goTo(idx)`**: reset state when navigating to a new exercise.
- **`check()`**: add a type branch — `solvedFlags[currentIndex] = true` + auto-advance on success; `showError = true` + timeout reset on failure.
- **Methods** (before `goTo`): add any interaction handlers.

### 4. `.eleventy.js` — `seriesPayload` filter
If the type has custom YAML fields beyond `title/type/operation/body/answers`, add a block before `payload.push(item)`:
```js
if (ex.data.type === 'your-type' && ex.data.yourField) {
  item.yourField = ex.data.yourField;
}
```

### 5. `scripts/validate-exercises.js` — `TYPE_SCHEMAS`
Register the type so the validator accepts it:
```js
'your-type': { required: ['requiredField'], arrays: ['arrayField'] },
```

### 6. `scripts/generate-maths-ex.js` — two places
- **`TYPE_CHOICES`**: add `{ name: 'your-type — Description', value: 'your-type' }`.
- **`TEMPLATES`**: add the empty scaffold YAML string.

### 7. Sample content + IDs
Create at least one series under `src/fr/exercices/`, then run `npm run generate:ids`.

### 7b. Solver for the solvability test
Add an entry for the type in `S = { … }` in `tests/e2e/solve.spec.js`: write the correct answer into the player state (the fields the partial binds to) and call the validation the UI calls; with `w = true`, write a wrong answer instead. Then run `npm run check`. Types without a solver are listed as "not covered" at the end of the check.

### 8. Documentation
- Add a row to the **Exercise Types** table above.
- Add new YAML fields to the **Front-Matter Schema** section below.

### `operation` string conventions (`number-check` / generators)

The `operation` field is parsed into visual parts by the `trouParts` getter. Numbers and text alternate as separate flex items. To keep words and numbers together (no line-break between them), use `__` as a **non-breaking space glue**:

```javascript
// Bad: "6 dizaines et 5 unités = ?" — "6" wraps to its own line
operation: `6 dizaines et 5 unités = ?`

// Good: the whole phrase becomes one non-breaking flex item
operation: `6__dizaines__et__5__unités__=__?`
```

`__` is replaced with `&nbsp;` and the whole segment is kept atomic. Use it whenever a number appears mid-phrase (e.g. unit phrases, equality statements).

## Answer matching (`normalizeAnswer`, `modules/utils.js`)

Typed answers and expected answers both go through `normalizeAnswer`, so write the expected answer in its simplest form; these are accepted as equal:

| Rule | Examples treated as equal |
|------|---------------------------|
| Case, spaces (incl. no-break) | `Jeudi` = `jeudi`, `12 500` = `12500` |
| Decimal comma, trailing zeros | `4,50` = `4.5` = `4,5` |
| Leading zeros of whole numbers | `08` = `8` |
| Times | `16:30` = `16h30` = `16 h 30` = `16h30min`; `16h` = `16:00`; `09h05` = `9:05` |
| Operations (whole answer) | `soustraction` = `moins` = `-` = `−` · `multiplication` = `fois` = `x` = `*` = `×` · `division` = `:` = `/` = `÷` · `addition` = `plus` = `+` (« une … » / « la … » ignored) |

Not covered (keep answers away from it): multi-word phrases — one unambiguous word at most.

## Adding a New Generator

1. Add the generator to the topic module in `src/assets/js/generators/` that matches the content folder it serves (e.g. `operations.js` for written operations in `maths/calcul/`; module names predate the 2026-10 topic list). Shared helpers come from `_core.js` — add a helper there only if several modules need it, and list it in the module destructuring at the top. A new module must be added to `MODULES` in `generators/index.js` (load order).
2. Generators must return seriesPlayer-compatible items:
   ```javascript
   { type: 'number-check', operation: '5 + 3', answers: ['8'] }
   ```
3. Create an `.md` file in `src/fr/applications/{series}/` with:
   ```yaml
   type: number-check
   generator: "yourGenerator"
   repeat: 10
   params:
     min: 1
     max: 100
   ```
4. **The front-matter `type` must be the type the generator returns.** The page only includes the partials of front-matter types, so a mismatch renders a blank exercise. `npm run validate:exercises` runs every generator 20× with the file's `params` and fails on: unknown generator, exception, `NaN`/`undefined`/`Infinity` in the output, `svg.gen` helper missing from `svg.js`, or a type mismatch.

## Cubes and areas (geometrie.js, no new type)

Drawn by the generator, checked again from the markup by the oracle (`GEN_CHECKS`, via scripts/lib/cubes.js and scripts/lib/aires.js):

| Generator | Type | What |
|---|---|---|
| `compterCubes` | `number-check` | Count the cubes of a stack (height map `H[y][x]`, y = 0 the front row) in perspective cavalière: front faces true squares, depth up-right. Only stacks where every column shows its top (none behind a taller one), so hidden cubes are always under a visible one; `note` adds « Aucun cube ne flotte ». The `<svg>` carries `data-h`; the checker also counts 3 faces (2 polygons each) per cube. |
| `vueCubes` | `tile-select` | The vue de face / dessus / droite of a stack (see the tile-select row). |
| `patronsCube` | `tile-select` | The nets that fold into a cube (the 11 nets, turned / flipped, among 10 near misses). |
| `patronsPave` | `tile-select` | The nets of a pavé drawn as a block of unit cubes (lengths 1–3): rectangles on squared paper; near misses: one face of the wrong length, or a layout where two faces fold onto each other. The checker requires whole-edge contacts, rolls a box over the net and matches its lengths to the cubes. |
| `faceOpposee` | `mcq` | A lettered cube net: which face is opposite the one asked? |
| `aireQuadrillage` | `number-check` | Area in squares of a figure on squared paper: whole squares (`<rect>`) and half squares (`halves`, right triangles with a leg along the figure); the checker measures every polygon. Answers like « 7,5 ». |
| `comparerAires` | `mcq` | Which of two figures has the bigger area, or the same? `trap`: the bigger one is compact (shorter outline). |
| `colorierAire` | `grid-board` | `area` mode (see the grid-board row). |

## Solids, drawn geometry and plans (solides.js, espace.js, plans.js, no new type)

Three modules, loaded only by the pages that use them. Each drawing is read back from its markup by the oracle (`GEN_CHECKS` via scripts/lib/solides.js, scripts/lib/espace.js and scripts/lib/plans.js), never from the generator's own code.

| Generator | Type | What |
|---|---|---|
| `trouverSolides` | `tile-select` | Tap every cube / pavé / pyramide / prisme / cylindre / cône / boule (`target`, `among`, `count`, `answers`). Polyhedra in perspective cavalière (depth at 45°, half length; prisms at 25°), hidden edges always dashed. A cube never stands among pavés (it is one). Checker: vertices and edges from the `<line>`s, faces by Euler, cube vs pavé from edge lengths; curved solids from their outline. |
| `compterSolide` | `number-check` | Faces, sommets or arêtes of a cube, pavé, pyramide or prisme (`solids`, `ask`). |
| `nommerSolide` | `mcq` | `ask: 'nom'` name the drawn solid · `'faces'` which figures make its faces (« 1 carré et 4 triangles ») · `'objet'` which drawn solid looks like 🥫 / 🎲 / ⛺… (the choices are drawings). |
| `droitesPositions` | `tile-select` / `mcq` | Tap the pairs of `perpendiculaires` or `paralleles` lines, or (`ask: 'classer'`) say how one pair is. `near`: sécantes almost perpendicular or almost parallel; `outside`: share of pairs drawn as segments that stop before they cross. |
| `cercleVocabulaire` | `mcq` | Lettered circle with a radius, a diameter, a chord and a segment from the centre that stops short or goes past: which point is the centre, which segment is a rayon / diamètre / corde (`ask`). |
| `axeSymetrie` | `tile-select` | Figures on squared paper, each with a red dashed line: tap those where it is an axis of symmetry. Traps: line moved one square, line in another direction, one corner moved. `axes`: vertical, horizontal, diagonal, antidiagonal. |
| `positionsEspace` | `mcq` | Animals on 3 shelves: who is just right of / left of / above / below an animal, or between two (`ask`). |
| `planVille` (plans.js) | `mcq` / `number-check` | Town map in lettered squares (A–F × 1–6, `size` 5–6: wider does not fit a phone), north arrow, grey road rows / columns, named places drawn once (🏫 🏥 🏊…), houses and trees as filler. `ask`: `case` (which square is a place; traps: row and column swapped, neighbours), `contenu` (what is in B3), `direction` (nord / sud / est / ouest of another place, same row or column), `trajet` (two legs « 3 cases vers l’est, puis 2 vers le sud »; traps: a leg reversed, the first leg only), `chemin` (road squares crossed on the shortest way; `works`: a 🚧 square on it forces a detour; `scale`: metres per square, the answer in m). Checker scripts/lib/plans.js: squares from the rects, names from the labels, shortest way by BFS. |
| `planClasse` (plans.js) | `mcq` | Classroom from above: board at the top, door on one side, windows on the other, 3 rangs × 3 animals, each behind a table. `ask`: `qui` (« au 2e rang, côté fenêtre »), `ou` (where an animal sits), `devant` / `derriere` (same column, rang ∓ 1). The checker counts rangs from the board and columns from the door. |
| `proprietesFigure` (geometrie.js) | `number-check` / `mcq` | One figure from `trouverFormes`' kit, turned or not (`turned`, share): number of `cotes` / `sommets` / `anglesDroits`, pairs of parallel sides (`paralleles`), or which triangle it is (`triangle`; with `codes: true` equal sides carry ticks and right angles a square, and the checker reads the codes back too). `kinds` narrows the figures. |

## SVG Generation Helpers (svg.js)

Functions in `src/assets/js/svg.js` (loaded on series pages that need SVG):

| Function | Purpose |
|----------|---------|
| `embedSvg(svg)` | Identity function — returns its argument. Used for build-time embedded SVGs. |
| `mathGridSvg(cols, rows, filled, color)` | Rectangular grid with filled/empty cells. |
| `slicedPieSvg(n, k, size, color)` | Pie chart with `k` of `n` slices filled. Optimized: 2dp rounding, `<g>` wrapper for shared stroke. |
| `fractionStripsSvg(rows, whole)` | Fraction wall: strips of one length cut in equal parts, `rows` = `[den, shaded]` (or `den`), `whole` adds a « 1 » strip on top; parts read « 1/den » when wide enough. Use with `svg: {gen: fractionStripsSvg, par: {rows: [[3, 2], [6, 0]], whole: true}}` on compare / number-check / tile-select. |
| `percentGridSvg(filled)` | Hundred grid for percentages: 10 × 10 squares, `filled` coloured row by row, thick lines in four blocks of 25. Generator `pourcentages` (operations.js, mode `grille`). |
| `percentBarSvg(parts, shaded, total, ask)` | Percentage bar: the whole (100 % = `total`) cut in `parts`, `shaded` coloured; percents above, quantities below, « ? » above (`ask: 'percent'`) or below (`'value'`). Generator `pourcentages` (modes `de`, `etape`, `quel`, `probleme`; `percents`, `visual`, `round`, `maxTotal`). |
| `decoupeSvg(kind, pieces, total, piece, emoji)` | Cutting picture: `kind: 'coupe'` a bar cut in `pieces` by red cut lines, `'intervalles'` a path with `emoji` at both ends and between `pieces` gaps; `total` above, `piece` (« 40 cm » or « ? ») under the first piece. Generator `problemesDivision` (modes `coupe`, `intervalles`, `ranger`, `partage`; `visual`, `reste`, `ask`, `meters`, `decimal`). |
| `moneySvg(items)` | Euro notes (5–200 €) and coins (1 c–2 €), `items` in cents, any order: notes row(s) then coins, real colours and proportions, `aria-label` listing the content. Used by generator `porteMonnaie` (`multi-question`: euros, centimes, total; params `notes`, `euroCoins`, `cents` in cents, `minNotes`/`maxNotes`, `maxEuroCoins`, `minCents`/`maxCents`, `carryRate`) and `rendreMonnaie` (`number-check` `? € ? c`: « Léa a acheté … pour 8 € 20 c, elle paye avec un billet de 10 € » — names and items are fixed lists in the generator; params `notes`, `step`, `smallestNote`). Related, no SVG: `centimesEnEuros` (`number-check` `240 c = ? € ? c`; params `min`, `max`, `step`, `trickyRate` — share of « 305 c » / « 400 c » cases). |

Note: `.eleventy.js` has a build-time duplicate of `slicedPieSvg` for pre-rendering. Keep both in sync.

## Build-time vs Client-side SVG: Decision Criteria

Use **build-time SVG** (generated in `.eleventy.js`, embedded in the HTML payload) when:
- The SVG is **static** — it doesn't depend on runtime state or random generation.
- The SVG is **shared** across many exercises (e.g. a file from `_includes/svg/` via `gen: file`).
- The SVG is **small** (a few hundred bytes max per exercise).

Use **client-side SVG** (generated in `generators/*.js` or `svg.js`, called from Alpine templates) when:
- The SVG depends on **exercise-specific data** that varies per exercise (e.g. a number to decompose).
- The SVG is **parameterized** and the same function is called with different values across many exercises in a series.
- Generating it at build time would **bloat** the HTML payload (rule of thumb: if a single series page with ~10 exercises would exceed ~15–20 kB of SVG, move it to runtime).

**Anti-pattern to avoid**: pre-generating large parametric SVGs at build time and embedding them inline. This was the root cause of 90 kB+ HTML files for `base-10` exercises — each number produced a full SVG block, multiplied across every exercise in every series. The fix was a `base10Render()` function called client-side via Alpine `x-data`.

## Front-Matter Schema

### Static exercise (`.md` in a series folder)

```yaml
---
type: "number-check"      # Exercise type (see table above)
class: "S1.1.1"            # Skill code (see docs/classification.md)
# class: "A1.1"            # OR Vergnaud class (ONLY for 'problem' type)
title: "Calcule"           # Display title
answer: 42                 # Expected answer (number or string)
# Type-specific fields:
columns: ["A", "B"]        # logic-grid
rows: ["X", "Y"]           # logic-grid
solution: { A: "X" }       # logic-grid
statements:                # true-false
  - text: "Assertion"
    answer: true
comparisons:               # compare
  - left: 56673
    right: 89939
  - left: "6/8"            #   fractions compare by value; shape (+ rows / cols): drawn on each side
    right: "3/8"
    shape: flower          #   circle | square | polygon | flower | star | triangles
choices:                   # mcq (shuffled at build time)
  - "correct answer"
  - "wrong 1"
  - "wrong 2"
min: 0                     # ruler — range start (integer)
max: 10                    # ruler — range end (integer)
divisions: 10              # ruler — divisions per unit
subdivisions: 0            # ruler — optional subdivisions per division
markers:                   # ruler — labeled points on the ruler
  - label: "A"
    value: 2.7
context: "267 543 109"     # multi-question shared context
questions:                 # multi-question
  - text: "Sub-question?"
    answer: "answer"
items:                     # sort — listed in CORRECT order, shuffled at runtime
  - "3,07"
  - "3,7"
  - "30,7"
direction: asc             # sort / drag-sort — "asc" (petit → grand) or "desc"
sortKeepOrder: true        # sort — items are names in the correct order (not numbers)
sortLabels: ["le plus cher", "le moins cher"]  # sort — ends of the direction arrow
tiles:                     # drag-sort — HTML strings, listed in CORRECT order
  - "1/6"
  - "1/4"
  - "1/2"
statements:                # checkbox — list of HTML/text strings
  - "Affirmation 1"
  - "Affirmation 2"
  - "Affirmation 3"
checkedAnswers: [0, 2]     # checkbox — 0-indexed integers (NOT strings)
tiles:                     # svg-tiles — array of SVG generator objects
  - gen: "circleSvg"
    par:
      r: 40
  - gen: "squareSvg"
    par:
      size: 80
  - gen: "embed"
    par:
      svg: "<svg><circle r='10'/></svg>"
  - gen: "file"
    par:
      name: "my-icon.svg"  # Looks in src/_includes/svg/
answers: [1]               # svg-tiles — 0-indexed integers
tiles:                     # tile-select — HTML strings (can include markup/fractions)
  - "2/3"
  - "3/4"
tileAnswers: [0]           # tile-select — 0-indexed correct tiles
svg:                       # tile-select / fill-table / checkbox — optional SVG display
  gen: file
  par:
    name: "shape-on-grid-00.svg"
columns:                   # click-blocks — place-value columns
  - label: "100"
    value: 100
    color: "#dc2626"
    answer: 3              # expected number of filled cells (digit at that position)
    max: 9                 # max cells in column
  - label: "10"
    value: 10
    color: "#7c3aed"
    answer: 2
    max: 9
eqLines:                   # emoji-equations — "lhs = rhs" strings, solvable top to bottom
  - "🍎 + 🍎 + 🍎 = 12"
  - "🍎 + 🍌 = 5"
eqQuestion: "🍌"          # emoji-equations — left side of the question line (answer: 1)
board:                     # grid-board — robot on a grid; rows go down, [r, c] from the top left
  mode: write              # follow | write | debug
  rows: 5
  cols: 5
  start: [4, 0]
  dir: N                   # optional heading → instructions F / TL / TR instead of arrows
  blocks: [[2, 2], [1, 3, "🌳"]]  # optional obstacles (emoji optional, default 🪨)
  goal: [0, 4]             # write / debug: target (goalEmoji: optional, default ⭐)
  maxSteps: 8              # write: optional cap on instructions
  program: ["R2", "U"]     # follow / debug: U D L R (+count), F (+count), TL, TR
  bug: 1                   # debug: index of the wrong instruction (must be the only fixable one)
# board (mirror mode):      { mode: mirror, rows: 7, cols: 6, axis: v, at: 3, shape: [[0, 2], [1, 1], [1, 2]] }
#   axis v | h (at = grid line before that column / row) | d (r = c) | a (anti-diagonal); the pupil colours the image
target: 40                 # number-forms — the number on the left
forms: ["? × 5", "9 + ?", "100 − ?", "? : 2"]  # number-forms — one "?" each; answers auto-computed
answers:                   # fraction-check — [numerator, denominator] as strings
  - "3"
  - "4"
a: "1/2"                   # fraction-op — the two fractions, the operation, the drawing
b: "1/4"
op: "+"                    # "+" | "−" (quoted)
model: bande               # bande | disque | droite; cut: false hides the re-cut lines; askDen: true
pairs:                     # memory — two cards each: text, or {dots} {fingers} {emoji, n} {pie} {frac} {clock} {blocks}
  - ["3 × 4", "12"]
  - [{clock: "3:15"}, "3 h et quart"]
broken: ["7", "+"]         # broken-calc — with target: 47, ops: ["+", "−"] (keys on the calculator)
total: 20                  # strategy-game — with kind: course | allumettes, moves: [1, 2], misere, smart: 0–1
picture: [".#.#.", "#####"] # picross — rows of # (coloured) and .; with name: "un cœur", emoji, color
numbers: [3, 7, 8, 25]     # compte-est-bon — with target: 183, ops: ["+", "−", "×"], useAll: true
target: 5                  # ten-frame — tokens wanted; given: 4 (red at the start), ask: plus, by: 1,
                           #   show: 7 | {dots: 7} (montre), frames: 2, tenFirst: true
a: "36,825"                # decimal-blocks — with b: "11,496", operation: "+" | "-" (a ≥ b)
top: "69 [3]52"            # column-op missing digits — [d] = a field, in top / bottom / result
mode: read24               # clock — two fields: morning time, then + 12 h; minuteRing: true (5…60 ring)
bands: true                # jump-line — jumps to scale, one colour each
look: glass                # number-line estimate — fill a glass; labels: ["0", "1 L"]
sum: 10                    # memory — optional: the two values add up to it (complements); faceUp: true
---

Markdown body shown as instructions.
```

### Generated exercise (application)

```yaml
---
type: number-check
title: "Addition simple"
generator: "additionSimple"
repeat: 10
params:
  minA: 10
  maxA: 99
---

Instructions shown above each exercise.
```

### Series metadata (`index.yaml`)

```yaml
id: "a1b2c3d4"            # Required — 8-char hex, generated by npm run generate:ids
title: "Additions simples"
class: "S1.1.1"            # Required — docs/classification.md (skills) or docs/maths_classification_vergnaud.md (problems)
difficulty: facile         # facile, moyen, difficile
# level, topic, subtopic are derived from directory path:
# src/fr/exercices/{level}/maths/{subtopic}/{leaf}/
```

## Example Series

### Perimeter on grid (`perimetre-quadrillage`)
Location: `src/fr/exercices/cm1/maths/mesures/perimetre-quadrillage/`
Uses `shape-on-grid-*.svg` files via `gen: file` pattern. Students count grid units around a shape.

### Perimeter of composite figures (`perimetre-figures`)
Location: `src/fr/exercices/cm1/maths/mesures/perimetre-figures/`
Uses `l-shape-perimeter.svg`, `t-shape-perimeter.svg`, etc. Students calculate perimeter from labeled dimensions.

### Axes of symmetry (`axes-symetrie-01`)
Location: `src/fr/exercices/cm1/maths/geometrie/axes-symetrie-01/`
Uses `symmetry-line-*.svg` files. Students count how many lines of symmetry a figure has.

### Symmetry axis identification (`symetrie-axe-01` through `symetrie-axe-03`)
Location: `src/fr/exercices/cm1/maths/geometrie/symetrie-axe-01/` (and 02, 03)
Uses `sym-axis-*.svg` files. Students identify which drawn line is the correct axis of symmetry.
