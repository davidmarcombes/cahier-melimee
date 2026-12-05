#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const VALID_DIFFICULTIES = ['facile', 'moyen', 'difficile'];

// Series class codes: the bold codes of the two classification docs, and known to the dashboard (CSV_CLASSES)
const ROOT = path.join(__dirname, '..');
const DOC_CLASSES = new Set(
  ['docs/classification.md', 'docs/maths_classification_vergnaud.md'].flatMap((f) =>
    [...fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/^\| \*\*([A-Z]\d+(?:\.\d+)*)\*\*/gm)].map((m) => m[1])
  )
);
// Vergnaud group codes (A1–A4, M1–M3): a problem series mixing the sub-classes of one group
for (const c of DOC_CLASSES) if (/^[AM]\d\./.test(c)) DOC_CLASSES.add(c.split('.')[0]);
const CSV_CLASSES = new Set(
  [
    ...fs
      .readFileSync(path.join(ROOT, '.eleventy.js'), 'utf8')
      .match(/const CSV_CLASSES = \[([^\]]*)\]/)[1]
      .matchAll(/'([^']*)'/g),
  ].map((m) => m[1])
);
// Topic = the folder after maths/ (listing filter). Fixed list, see agents/content.md « Topics »
const VALID_TOPICS = [
  'numeration',
  'calcul',
  'fractions',
  'decimaux',
  'proportions',
  'mesures',
  'geometrie',
  'problemes',
  'logique',
  'donnees',
];
// French number words — a title made only of these spells a number (and may be the answer)
const NUMBER_WORDS = new Set(
  'zéro un une deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize vingt vingts trente quarante cinquante soixante cent cents mille et'.split(
    ' '
  )
);

const TYPE_SCHEMAS = {
  'number-check': { required: [], requireOneOf: [['answer'], ['answers'], ['generator']] },
  problem: { required: [], requireOneOf: [['answer'], ['answers'], ['generator']] },
  matching: { required: ['pairs'], arrays: ['pairs'], arrayFields: { pairs: ['left', 'right'] } },
  pyramid: { required: ['pyramid'], arrays: ['pyramid'] },
  sequence: { required: ['given', 'answers'], arrays: ['given', 'answers'] },
  bounding: { required: ['number', 'answers'], arrays: ['answers'] },
  convert: { required: ['items'], arrays: ['items'], arrayFields: { items: ['prompt', 'answer'] } },
  'logic-grid': { required: ['columns', 'rows', 'solution'], arrays: ['columns', 'rows'] },
  'true-false': { required: ['statements'], arrays: ['statements'], arrayFields: { statements: ['text', 'answer'] } },
  compare: { required: ['comparisons'], arrays: ['comparisons'], arrayFields: { comparisons: ['left', 'right'] } },
  'multi-question': { required: ['questions'], arrays: ['questions'], arrayFields: { questions: ['text', 'answer'] } },
  mcq: { required: ['answer', 'choices'], arrays: ['choices'] },
  classify: {
    required: ['categories', 'items'],
    arrays: ['categories', 'items'],
    arrayFields: { categories: ['id', 'label'], items: ['html', 'cat'] },
  },
  fraction: { required: ['shape', 'numerator', 'denominator', 'answer'] },
  'base-10': { required: ['answer'], requireOneOf: [['number'], ['hundreds', 'tens', 'ones']] },
  clock: { required: ['hour', 'minute', 'answer'] },
  sort: { required: ['items'], arrays: ['items'] },
  'number-strip': { required: ['cells', 'choices', 'answers'], arrays: ['cells', 'choices', 'answers'] },
  'drag-sort': { required: ['tiles'], arrays: ['tiles'] },
  'fill-table': { required: ['headers', 'rows', 'answers'], arrays: ['headers', 'rows', 'answers'] },
  'column-op': { required: ['top', 'operation'], requireOneOf: [['result'], ['bottom']] },
  ruler: { required: [] },
  thermometer: { required: [] },
  'number-line': { required: ['min', 'max', 'answer'] },
  'coordinate-grid': { required: ['answer'] },
  'fraction-check': { required: [], requireOneOf: [['answer'], ['answers']], arrays: ['answers'] },
  'tile-select': { required: ['tiles', 'tileAnswers'], arrays: ['tiles', 'tileAnswers'] },
  checkbox: { required: ['statements', 'checkedAnswers'], arrays: ['statements', 'checkedAnswers'] },
  select: { required: ['statements'], arrays: ['statements'] },
  'svg-tiles': { required: ['tiles', 'answers'], arrays: ['tiles', 'answers'], arrayFields: { tiles: ['gen'] } },
  'click-blocks': { required: ['columns'], arrays: ['columns'] },
  'number-hunt': { required: [] },
  'compare-groups': { required: [] },
  'fraction-paint': { required: ['numerator', 'denominator'] },
  'fraction-wall': { required: ['generator'] },
  'prob-tree': { required: ['generator'] },
  'glisse-nombre': { required: ['generator'] },
  partage: { required: ['generator'] },
  'array-grid': { required: ['generator'] },
  balance: { required: ['generator'] },
  'prop-table': { required: ['generator'] },
  'count-objects': { required: [] },
  'emoji-equations': {
    required: [],
    requireOneOf: [['eqLines', 'eqQuestion', 'answer'], ['generator']],
    arrays: ['eqLines'],
  },
  'number-forms': { required: [], requireOneOf: [['target', 'forms'], ['generator']], arrays: ['forms'] },
  'op-triangle': { required: ['generator'] },
  'bar-chart': { required: ['labels', 'values', 'yMax', 'yStep'], arrays: ['labels', 'values'] },
  'calc-chain': { required: ['chain'] },
  'inverse-problem': { required: ['ipBase', 'ipInverses'], arrays: ['ipInverses'] },
  'decimal-triple': { required: [], requireOneOf: [['dtFrac', 'dtDecimal', 'dtPlaces', 'dtGiven'], ['generator']] },
  'compare-expressions': {
    required: ['comparisons'],
    arrays: ['comparisons'],
    arrayFields: { comparisons: ['left', 'right'] },
  },
  estimation: {
    required: [],
    requireOneOf: [
      ['estimate', 'answer'],
      ['estimates', 'answer'],
    ],
  },
  'error-analysis': { required: ['steps', 'wrongStep', 'correction'], arrays: ['steps'] },
  'compare-solutions': { required: ['solutions', 'correctSolution'], arrays: ['solutions'] },
  'guided-problem': { required: ['story', 'steps'], arrays: ['steps'] },
  'think-board': { required: ['expression'], requireOneOf: [['answer'], ['answers']] },
  'fact-family': { required: ['numbers', 'operation'], arrays: ['numbers'] },
  'bar-model': { required: ['bm', 'answer'] },
  futoshiki: { required: [], requireOneOf: [['futoshiki'], ['generator']] },
  kenken: { required: [], requireOneOf: [['kenken'], ['generator']] },
  numberlink: { required: [], requireOneOf: [['numberlink'], ['generator']] },
  'grid-board': { required: [], requireOneOf: [['board'], ['generator']] },
  'jump-line': { required: [], requireOneOf: [['points'], ['generator']], arrays: ['points'] },
  'money-pay': { required: [], requireOneOf: [['amount'], ['generator']] },
  'fraction-op': { required: [], requireOneOf: [['a'], ['generator']] },
  memory: { required: [], requireOneOf: [['pairs'], ['generator']], arrays: ['pairs'] },
  'ten-frame': { required: [], requireOneOf: [['target'], ['generator']] },
  'decimal-blocks': { required: [], requireOneOf: [['a', 'b'], ['generator']] },
  'broken-calc': { required: [], requireOneOf: [['target', 'broken'], ['generator']], arrays: ['broken'] },
  tangram: { required: ['generator'] },
  'target-blocks': { required: ['generator'] },
  'hundred-board': { required: ['generator'] },
  'dice-game': { required: ['generator'] },
  'report-cotes': { required: ['generator'] },
  'story-steps': { required: ['generator'] },
  'strategy-game': { required: [], requireOneOf: [['total'], ['generator']], arrays: ['moves'] },
  picross: { required: [], requireOneOf: [['picture', 'name', 'emoji'], ['generator']], arrays: ['picture'] },
  'compte-est-bon': { required: [], requireOneOf: [['numbers', 'target'], ['generator']], arrays: ['numbers'] },
};

const COLORS = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m',
  bold: '\x1b[1m',
};

function findFiles(dir, name) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...findFiles(full, name));
    else if (entry.name === name || (name === '*.md' && entry.name.endsWith('.md'))) results.push(full);
  }
  return results;
}

function parseFrontmatter(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  try {
    return yaml.load(match[1]);
  } catch {
    return null;
  }
}

// ─── Generated exercises ──────────────────────────────────────────────────────
// Run each generator with the file's own params (GEN_RUNS times) and check that the output
// can actually render: known generator, no exception, no NaN/undefined/Infinity, SVG helper
// exists in svg.js, and the produced type equals the front-matter type — the page only
// includes the partials of front-matter types, so a mismatch renders a blank exercise.

const GEN_RUNS = 20;
global.clockSvg = () => '<svg/>'; // svg.js helper called at generation time (browser global)
const generators = require('../src/assets/js/generators/index.js');
const { solveGrid } = require('./lib/logic-grid.js');
const { boardProblems } = require('./lib/grid-board.js');
const { normalizeCard, checkMemory } = require('./lib/memory.js');
const { tenFrameProblem } = require('./lib/manipulations.js');
const { cebProblem } = require('./lib/compte-est-bon.js');
const { bcProblem } = require('./lib/broken-calc.js');
const { pxClues, pxProblem } = require('./lib/picross.js');
const { tgProblem } = require('./lib/tangram.js');
const { tbProblem } = require('./lib/target-blocks.js');
const { hbProblem } = require('./lib/hundred-board.js');
const { dgProblem } = require('./lib/dice-game.js');
const { rcProblem } = require('./lib/report-cotes.js');
const { sgFirst, sgProblem } = require('./lib/strategy-game.js');
const { Unparseable } = require('./lib/arith.js');

// A memory deck where a pair does not go together, or two pairs match the same value (a right
// pair would be turned back). Cards the oracle cannot read are left to the human check.
function memoryProblem(mem) {
  try {
    return checkMemory(mem);
  } catch (e) {
    if (e instanceof Unparseable) return null;
    return e.message;
  }
}
const logicGrids = { checked: 0, unchecked: 0 }; // uniqueness of the solution (see lib/logic-grid.js)
const svgSource = fs.readFileSync(path.join(__dirname, '../src/assets/js/svg.js'), 'utf8');
const svgHelperExists = (name) =>
  name === 'embedSvg' || svgSource.includes(`function ${name}(`) || svgSource.includes(`${name} =`);

// Two identical buttons / tiles: the pupil clicks the « other » right value and is refused
// (`positional: true` on a tile-select opts out: the tile's place is the answer, not its value)
function duplicateChoice(item) {
  const plain = (s) =>
    String(typeof s === 'object' ? JSON.stringify(s) : s)
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  for (const key of ['mcqChoices', 'choices', 'tiles']) {
    // positional: the answer is a place in the row (odd one out in a pattern, rank) — repeats are the point
    if (key === 'tiles' && item.positional) continue;
    const list = item[key];
    if (!Array.isArray(list) || list.length < 2) continue;
    const seen = new Set();
    // A picture-only tile (shapes SVG) has no text, and a sized one (data-size: the same animal drawn
    // small / big, GS) differs only by its size: compare their markup
    for (const c of list.map((x) => (/\bdata-size\b/.test(String(x)) ? String(x) : plain(x) || String(x)))) {
      if (seen.has(c)) return `« ${c} »`;
      seen.add(c);
    }
  }
  return null;
}

function statementOf(mdPath) {
  return fs
    .readFileSync(mdPath, 'utf8')
    .replace(/^---[\s\S]*?\n---/, '')
    .trim();
}

function validateGenerated(relMd, data, errors, bodyText = '') {
  const name = data.generator;
  const gen = generators[name];
  if (!gen) {
    errors.push(`${relMd}: unknown generator "${name}"`);
    return;
  }
  const expected = data.type || 'number-check';
  for (let i = 0; i < GEN_RUNS; i++) {
    let out;
    try {
      out = gen.generate(data.params || {});
    } catch (e) {
      errors.push(`${relMd}: generator "${name}" throws with these params — ${e.message}`);
      return;
    }
    if (!out || typeof out.type !== 'string') {
      errors.push(`${relMd}: generator "${name}" returned no "type"`);
      return;
    }
    if (out.type !== expected) {
      errors.push(`${relMd}: generator "${name}" produces type "${out.type}" but front-matter says "${expected}"`);
      return;
    }
    const bad = JSON.stringify(out).match(/NaN|undefined|Infinity/);
    if (bad) {
      errors.push(`${relMd}: generator "${name}" output contains "${bad[0]}"`);
      return;
    }
    if (out.svg && out.svg.gen && !svgHelperExists(out.svg.gen)) {
      errors.push(`${relMd}: generator "${name}" uses SVG helper "${out.svg.gen}" missing from svg.js`);
      return;
    }
    if (out.type === 'grid-board') {
      const pb = boardProblems(out.board);
      if (pb.length) {
        errors.push(`${relMd}: generator "${name}" draws a bad board — ${pb.join('; ')}`);
        return;
      }
    }
    const dup = duplicateChoice(out);
    if (dup) {
      errors.push(`${relMd}: generator "${name}" shows the same choice twice (${dup}) — one of them is refused`);
      return;
    }
    if (out.type === 'strategy-game' && sgProblem(out.sg)) {
      errors.push(`${relMd}: generator "${name}" sets up a bad game — ${sgProblem(out.sg)}`);
      return;
    }
    if (out.type === 'dice-game' && dgProblem(out.dg)) {
      errors.push(`${relMd}: generator "${name}" sets up a bad dice game — ${dgProblem(out.dg)}`);
      return;
    }
    if (out.type === 'report-cotes' && rcProblem(out.rc)) {
      errors.push(`${relMd}: generator "${name}" draws bad figures — ${rcProblem(out.rc)}`);
      return;
    }
    if (out.type === 'hundred-board' && hbProblem(out.hb)) {
      errors.push(`${relMd}: generator "${name}" draws a bad hundred board — ${hbProblem(out.hb)}`);
      return;
    }
    if (out.type === 'target-blocks' && tbProblem(out.tb)) {
      errors.push(`${relMd}: generator "${name}" builds bad blocks — ${tbProblem(out.tb)}`);
      return;
    }
    if (out.type === 'tangram' && tgProblem(out.tg)) {
      errors.push(`${relMd}: generator "${name}" lays out a bad tangram — ${tgProblem(out.tg)}`);
      return;
    }
    if (out.type === 'picross' && pxProblem(out.px)) {
      errors.push(`${relMd}: generator "${name}" draws a bad picross — ${pxProblem(out.px)}`);
      return;
    }
    if (out.type === 'broken-calc' && bcProblem(out.calc)) {
      errors.push(`${relMd}: generator "${name}" builds a bad calculator — ${bcProblem(out.calc)}`);
      return;
    }
    if (out.type === 'compte-est-bon' && cebProblem(out.ceb)) {
      errors.push(`${relMd}: generator "${name}" deals a bad compte est bon — ${cebProblem(out.ceb)}`);
      return;
    }
    if (out.type === 'ten-frame' && tenFrameProblem(out.tf)) {
      errors.push(`${relMd}: generator "${name}" draws a bad ten-frame — ${tenFrameProblem(out.tf)}`);
      return;
    }
    if (out.type === 'memory') {
      const pb = memoryProblem(out.mem);
      if (pb) {
        errors.push(`${relMd}: generator "${name}" deals a bad memory deck — ${pb}`);
        return;
      }
    }
    if (expected === 'matching' && !data.title && !out.title && !bodyText && !out.body) {
      errors.push(`${relMd}: matching exercise has no title and no statement — say what to link`);
      return;
    }
  }
}

// Does the type's partial display the statement (cur.body)? Types without their own partial use
// the generic player text, which does.
const _showsBody = {};
function typeShowsBody(type) {
  if (!(type in _showsBody)) {
    const f = path.join(__dirname, '../src/_includes/types', `${type}.njk`);
    _showsBody[type] = !fs.existsSync(f) || fs.readFileSync(f, 'utf8').includes('cur.body');
  }
  return _showsBody[type];
}

function validateSeries(seriesDir, errors) {
  const indexPath = path.join(seriesDir, 'index.yaml');
  const rel = path.relative(process.cwd(), seriesDir).replace(/\\/g, '/');

  // Validate index.yaml
  if (!fs.existsSync(indexPath)) {
    errors.push(`${rel}: missing index.yaml`);
    return;
  }

  let meta;
  try {
    meta = yaml.load(fs.readFileSync(indexPath, 'utf8'));
  } catch (e) {
    errors.push(`${rel}/index.yaml: invalid YAML — ${e.message}`);
    return;
  }

  if (!meta.title) errors.push(`${rel}/index.yaml: missing "title"`);
  // src/fr/{folder}/{level}/maths/{topic}/{leaf}: known topic, series in its own leaf folder
  const parts = rel.split('/');
  const topic = parts[parts.indexOf('maths') + 1];
  if (!VALID_TOPICS.includes(topic))
    errors.push(`${rel}: unknown topic "${topic}" (expected: ${VALID_TOPICS.join(', ')})`);
  else if (parts.length < parts.indexOf('maths') + 3)
    errors.push(`${rel}: series sits directly on the topic folder — move it into its own folder`);
  if (!meta.class) errors.push(`${rel}/index.yaml: missing "class" (see docs/classification.md)`);
  else if (!DOC_CLASSES.has(String(meta.class)))
    errors.push(`${rel}/index.yaml: class "${meta.class}" is in neither docs/classification.md nor the Vergnaud doc`);
  else if (!CSV_CLASSES.has(String(meta.class)))
    errors.push(`${rel}/index.yaml: class "${meta.class}" missing from CSV_CLASSES (.eleventy.js and app.js)`);
  if (!meta.difficulty) {
    errors.push(`${rel}/index.yaml: missing "difficulty"`);
  } else if (!VALID_DIFFICULTIES.includes(meta.difficulty)) {
    errors.push(
      `${rel}/index.yaml: invalid difficulty "${meta.difficulty}" (expected: ${VALID_DIFFICULTIES.join(', ')})`
    );
  }

  // Validate exercise .md files
  // A few series folders also hold other series (applications/ce2/maths/mesures) — those are
  // validated on their own, so skip any .md whose nearest index.yaml is not this series'
  const ownSeries = (mdPath) => {
    for (let d = path.dirname(mdPath); d !== seriesDir; d = path.dirname(d))
      if (fs.existsSync(path.join(d, 'index.yaml'))) return false;
    return true;
  };
  const mdFiles = findFiles(seriesDir, '*.md').filter(ownSeries);
  for (const mdPath of mdFiles) {
    const relMd = path.relative(process.cwd(), mdPath).replace(/\\/g, '/');
    const data = parseFrontmatter(mdPath);
    if (!data) {
      errors.push(`${relMd}: missing or invalid frontmatter`);
      continue;
    }

    // The statement: Markdown under the front matter, else a front-matter `body:` (the build shows either)
    const bodyText = statementOf(mdPath) || String(data.body || '').trim();
    // A word problem with no statement renders an empty card (CE1 comparaisons-01, 2026-10-06)
    if (['problem', 'bar-model'].includes(data.type) && !data.generator && !bodyText)
      errors.push(`${relMd}: ${data.type} has no statement — write it under the front matter`);
    // The matching template shows no prompt of its own: without a title or statement the pupil sees
    // two columns and no instruction (« Relie chaque horloge… » was missing in lire-heure-matching)
    if ((data.type || 'number-check') === 'matching' && !data.title && !bodyText && !data.generator)
      errors.push(`${relMd}: matching exercise has no title and no statement — say what to link`);

    // The calculator is for CM1–CM2 problems only: before CM1 the calculation is what is learnt
    if (data.calculator && !/\/(cm1|cm2)\//.test(relMd))
      errors.push(`${relMd}: calculator: true outside CM1–CM2 — the calculation is the point at this level`);

    // Generated exercises: no static schema, run the generator instead
    if (data.generator) {
      validateGenerated(relMd, data, errors, bodyText);
      continue;
    }

    const type = data.type || 'number-check';
    const schema = TYPE_SCHEMAS[type];
    if (!schema) {
      errors.push(`${relMd}: unknown type "${type}"`);
      continue;
    }

    // A statement the type's template never displays is invisible to the pupil
    // (« Colorie 3/5 de la bande » under fraction-paint, hidden until 2026-10)
    if (type === 'classify' && Array.isArray(data.categories) && Array.isArray(data.items)) {
      const ids = new Set(data.categories.map((c) => String(c.id)));
      for (const it of data.items)
        if (!ids.has(String(it.cat))) errors.push(`${relMd}: classify item "${it.html}" has unknown cat "${it.cat}"`);
    }
    if (type === 'strategy-game' && data.total != null) {
      const sg = { kind: data.kind || 'course', total: data.total, moves: data.moves || [1, 2], misere: !!data.misere };
      sg.smart = data.smart ?? 1;
      const pb = sgProblem({ ...sg, first: sgFirst(sg) });
      if (pb) errors.push(`${relMd}: ${pb}`);
    }
    if (type === 'picross' && Array.isArray(data.picture)) {
      const pb = pxProblem({
        ...pxClues(data.picture),
        picture: data.picture,
        rowLabels: data.rowLabels,
        colLabels: data.colLabels,
      });
      if (pb) errors.push(`${relMd}: ${pb}`);
    }
    if (type === 'broken-calc' && Array.isArray(data.broken)) {
      const pb = bcProblem({ target: data.target, broken: data.broken.map(String), ops: data.ops, max: data.max });
      if (pb) errors.push(`${relMd}: ${pb}`);
    }
    if (type === 'compte-est-bon' && Array.isArray(data.numbers)) {
      const pb = cebProblem({ numbers: data.numbers, target: data.target, ops: data.ops, useAll: data.useAll });
      if (pb) errors.push(`${relMd}: ${pb}`);
    }
    if (type === 'memory' && Array.isArray(data.pairs)) {
      let mem;
      try {
        mem = { pairs: data.pairs.map((p) => (Array.isArray(p) ? p.map((c) => normalizeCard(c)) : p)), sum: data.sum };
      } catch (e) {
        errors.push(`${relMd}: ${e.message}`);
      }
      const pb = mem && memoryProblem(mem);
      if (pb) errors.push(`${relMd}: ${pb}`);
    }
    // A token the story doesn't contain is never tappable: the step can't be done (« 1 h 40 » vs « 1 heure 40 minutes »).
    // Same match as the build (.eleventy.js, case-insensitive), within one run of text: the build
    // wraps between tags, so a token straddling a ** boundary is never tappable either.
    if (type === 'guided-problem' && data.story && Array.isArray(data.steps)) {
      const runs = String(data.story).split('**');
      for (const s of data.steps)
        for (const t of Array.isArray(s.tokens) ? s.tokens : []) {
          const esc = String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const re = new RegExp(`(?<![\\p{L}\\d_])${esc}(?![\\p{L}\\d_])`, 'iu');
          if (!runs.some((r) => re.test(r))) errors.push(`${relMd}: guided-problem token "${t}" is not in the story`);
        }
    }
    // A calculation result may be written in any equivalent form (1/4 + 1/4 = 1/2): only « write the
    // fraction you see » / « en dixièmes » questions stay exact (user rule, 2026-11-04)
    if (
      type === 'fraction-check' &&
      !data.equivalent &&
      /\d+\/\d+\s*[+−-]\s*\d+\/\d+/.test(`${data.title} ${bodyText}`)
    )
      errors.push(`${relMd}: fraction calculation without \`equivalent: true\` — 2/4 must also accept 1/2`);
    // The pupil types the correction: a sentence can never be matched (« « de plus » → c'est A qui… »)
    if (type === 'error-analysis' && /\p{L}{3,}.*\s.*\p{L}{3,}/u.test(String(data.correction ?? '')))
      errors.push(
        `${relMd}: error-analysis correction "${data.correction}" is a sentence — use the right result (a number)`
      );
    // Internal curriculum codes are for us, not for pupils (« Les salles — erreur A3.3 »)
    if (/\b[ADIMNS]\d(\.\d)+\b/.test(String(data.title || '')))
      errors.push(`${relMd}: title "${data.title}" shows an internal class code`);
    // The player shows the Markdown under the front matter; a `body:` key is never displayed
    // (49 statements invisible until 2026-10: bar-model series, prompt:problems output)
    if (data.body !== undefined)
      errors.push(`${relMd}: \`body:\` in the front matter is never shown — put the statement under the closing ---`);
    const dupStatic = duplicateChoice(data);
    if (dupStatic) errors.push(`${relMd}: the same choice appears twice (${dupStatic}) — one of them is refused`);
    if (bodyText && !typeShowsBody(type))
      errors.push(
        `${relMd}: has a statement but the ${type} template never displays cur.body — show it in src/_includes/types/${type}.njk`
      );

    // Check required fields
    for (const field of schema.required) {
      // clock read24: both answers come from hour / minute
      if (type === 'clock' && data.mode === 'read24' && field === 'answer') continue;
      if (data[field] === undefined || data[field] === null) {
        errors.push(`${relMd}: type "${type}" requires "${field}"`);
      }
    }

    // Check requireOneOf (e.g., base-10 needs either "number" or "hundreds"+"tens"+"ones")
    if (schema.requireOneOf) {
      const satisfied = schema.requireOneOf.some((group) =>
        group.every((f) => data[f] !== undefined && data[f] !== null)
      );
      if (!satisfied) {
        const options = schema.requireOneOf.map((g) => g.join(' + ')).join('" or "');
        errors.push(`${relMd}: type "${type}" requires one of: "${options}"`);
      }
    }

    // Check arrays are actually arrays
    if (schema.arrays) {
      for (const field of schema.arrays) {
        if (data[field] !== undefined && !Array.isArray(data[field])) {
          errors.push(`${relMd}: "${field}" must be an array`);
        }
      }
    }

    // Check array item fields
    if (schema.arrayFields) {
      for (const [field, subFields] of Object.entries(schema.arrayFields)) {
        if (Array.isArray(data[field]) && data[field].length > 0) {
          for (let i = 0; i < data[field].length; i++) {
            const item = data[field][i];
            if (typeof item !== 'object' || item === null) continue;
            for (const sub of subFields) {
              if (item[sub] === undefined || item[sub] === null) {
                errors.push(`${relMd}: ${field}[${i}] missing "${sub}"`);
              }
            }
          }
        }
      }
    }

    // answers[i] holds the blanks of rows[i], in order — a row without « ? » still needs its [] entry
    if (type === 'fill-table' && !data.generator && Array.isArray(data.rows) && Array.isArray(data.answers)) {
      data.rows.forEach((row, i) => {
        const blanks = (row || []).filter((cell) => cell === '?').length;
        const given = (data.answers[i] || []).length;
        if (blanks !== given)
          errors.push(`${relMd}: fill-table row ${i + 1} has ${blanks} « ? » but ${given} answer(s) in answers[${i}]`);
      });
      if (data.answers.length > data.rows.length)
        errors.push(
          `${relMd}: fill-table has more answer rows (${data.answers.length}) than rows (${data.rows.length})`
        );
    }

    // Bars are drawn in whole cells of yStep: 45 with yStep 10 shows as 40
    if (type === 'bar-chart' && Array.isArray(data.values) && Number(data.yStep) > 0) {
      const off = data.values.filter((v) => Number(v) % Number(data.yStep) !== 0 || Number(v) > Number(data.yMax));
      if (off.length)
        errors.push(
          `${relMd}: bar-chart value(s) ${off.join(', ')} not a multiple of yStep ${data.yStep} or above yMax`
        );
    }

    // + − × need the result template (« ??? »); ÷ builds its own steps from top ÷ bottom
    if (type === 'column-op' && data.operation !== '÷' && data.result == null)
      errors.push(`${relMd}: column-op ${data.operation} needs a result template`);

    // Estimate number line: the number must sit strictly between the two labelled ends,
    // and the tolerance must still make it an estimate (≤ a quarter of the line)
    if (type === 'number-line' && data.mode === 'estimate' && !data.generator) {
      const num = (v) => {
        const [n, d = 1] = String(v).replace(/\s/g, '').replace(',', '.').split('/');
        return parseFloat(n) / parseFloat(d);
      };
      const [lo, hi, a] = [num(data.min), num(data.max), num(data.answer)];
      if (!(a > lo && a < hi))
        errors.push(`${relMd}: number-line estimate answer ${data.answer} not inside ${lo}–${hi}`);
      if (data.tolerance != null && !(num(data.tolerance) > 0 && num(data.tolerance) <= (hi - lo) / 4))
        errors.push(
          `${relMd}: number-line estimate tolerance ${data.tolerance} must be > 0 and ≤ a quarter of the line`
        );
    }

    // Bar model: the bars must add up once "?" is replaced by the answer
    if (type === 'bar-model' && data.bm && data.answer !== undefined) {
      const bm = data.bm;
      const n = (v) =>
        String(v) === '?' ? n(data.answer) : parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
      const close = (a, b) => Math.abs(a - b) < 1e-6;
      if (bm.mode === 'part-whole' && Array.isArray(bm.parts)) {
        const sum = bm.parts.reduce((t, p) => t + n(p), 0);
        if (!close(sum, n(bm.whole)))
          errors.push(`${relMd}: bar-model parts [${bm.parts.join(', ')}] do not add up to whole ${bm.whole}`);
      }
      if (bm.mode === 'comparison') {
        if (String(bm.ref) === '?') errors.push(`${relMd}: bar-model comparison ref cannot be "?" (use compared)`);
        else if (bm.diff !== undefined && !close(Math.abs(n(bm.ref) - n(bm.compared)), n(bm.diff)))
          errors.push(`${relMd}: bar-model |ref - compared| ≠ diff (${bm.ref}, ${bm.compared}, ${bm.diff})`);
      }
      // Built by the pupil: one « ? », every chip is a number of the statement, decoys fit no box,
      // and no label already says where a number goes
      if (bm.build) {
        const boxes =
          bm.mode === 'part-whole'
            ? [bm.whole, ...(bm.parts || [])]
            : [bm.ref, bm.compared, ...(n(bm.ref) === n(bm.compared) ? [] : [bm.diff])];
        if (boxes.some((v) => v === undefined)) errors.push(`${relMd}: bar-model build needs every box (diff too)`);
        if (boxes.filter((v) => String(v) === '?').length !== 1)
          errors.push(`${relMd}: bar-model build needs exactly one "?" box`);
        const text = (bodyText || '').replace(/\*\*/g, '').replace(/(\d)\s(?=\d{3}\b)/g, '$1');
        const inText = new Set((text.match(/\d+(?:,\d+)?/g) || []).map((v) => n(v)));
        for (const v of [...boxes, ...(bm.extra || [])].filter((v) => v !== undefined && String(v) !== '?'))
          if (!inText.has(n(v))) errors.push(`${relMd}: bar-model build chip ${v} is not in the statement`);
        for (const v of bm.extra || [])
          if (boxes.some((b) => String(b) !== '?' && close(n(b), n(v))))
            errors.push(`${relMd}: bar-model build decoy ${v} is also a box`);
        for (const k of ['wholeLabel', 'refLabel', 'compLabel'])
          if (/\d/.test(String(bm[k] || ''))) errors.push(`${relMd}: bar-model build ${k} gives a number away`);
      }
    }

    if (
      type === 'number-strip' &&
      Array.isArray(data.cells) &&
      Array.isArray(data.choices) &&
      Array.isArray(data.answers)
    ) {
      const blankCount = data.cells.filter((cell) => cell === null).length;
      if (blankCount === 0) errors.push(`${relMd}: number-strip needs at least one null cell`);
      if (blankCount !== data.answers.length)
        errors.push(`${relMd}: number-strip has ${blankCount} blank cells but ${data.answers.length} answers`);
      if ((!data.reuse && data.choices.length < blankCount) || data.choices.length > 10)
        errors.push(`${relMd}: number-strip needs at least one choice per blank and no more than 10 choices`);
      const answerIndexes = data.answers.map(Number);
      if (answerIndexes.some((idx) => !Number.isInteger(idx) || idx < 0 || idx >= data.choices.length))
        errors.push(`${relMd}: number-strip answers must be valid zero-based choice indexes`);
      if (!data.reuse && new Set(answerIndexes).size !== answerIndexes.length)
        errors.push(`${relMd}: number-strip answers must use distinct choices`);
      const choiceLabels = data.choices.map((choice) => String(choice).replace(/\s+/g, ' ').trim().toLowerCase());
      if (new Set(choiceLabels).size !== choiceLabels.length)
        errors.push(`${relMd}: number-strip choices must be distinct`);
      if (data.cells.length < 3 || data.cells.length > 10)
        errors.push(`${relMd}: number-strip must contain between 3 and 10 cells`);
      if (data.cells.some((cell) => cell !== null && typeof cell !== 'string' && typeof cell !== 'number'))
        errors.push(`${relMd}: number-strip cells must be strings, numbers, or null`);
      // invent: the pupil makes the pattern; the answers are one example, which must follow the rule
      if (data.invent !== undefined) {
        const rule = String(data.invent);
        if (!/^(libre|[A-D]{2,4})$/.test(rule) || (rule !== 'libre' && rule[0] !== 'A'))
          errors.push(`${relMd}: number-strip invent must be « libre » or a rhythm like ABB`);
        if (!data.reuse) errors.push(`${relMd}: number-strip invent needs reuse: true`);
        let k = 0;
        const row = data.cells.map((cell) => (cell === null ? `#${data.answers[k++]}` : String(cell)));
        const p = rule === 'libre' ? 0 : rule.length;
        if (p) {
          const letters = new Set(rule).size;
          if (data.choices.length <= letters)
            errors.push(`${relMd}: number-strip invent needs more pictures than letters`);
          if (row.length < 2 * p) errors.push(`${relMd}: number-strip invent shows the rhythm fewer than twice`);
          const pic = {};
          const ok = row.every((v, i) => {
            const L = rule[i % p];
            if (!(L in pic)) {
              if (Object.values(pic).includes(v)) return false;
              pic[L] = v;
            }
            return pic[L] === v;
          });
          if (!ok) errors.push(`${relMd}: number-strip invent example does not follow ${rule}`);
        } else {
          const fits = [2, 3, 4].some(
            (q) =>
              2 * q <= row.length &&
              new Set(row.slice(0, q)).size >= 2 &&
              row.every((v, i) => i < q || v === row[i % q])
          );
          if (!fits) errors.push(`${relMd}: number-strip invent example is not a repeating motif`);
        }
      }
    }

    if (type === 'grid-board' && data.board)
      for (const pb of boardProblems(data.board)) errors.push(`${relMd}: grid-board ${pb}`);

    // The operation line is shown very large (text-5xl): it must hold the calculation only.
    // A sentence with — or → ("Achat : 3,50 € — payé : 5 €…") reads as minus signs and wraps
    // badly; its data belongs in the body, e.g. body "Tu paies 5 €…", operation "monnaie = ? €".
    if (typeof data.operation === 'string' && /[—→]/.test(data.operation)) {
      errors.push(`${relMd}: "operation" contains — or →, put the data in the body and keep only the calculation`);
    }

    // The title must not give the answer away: "Sept cent cinquante-quatre" above base-10 blocks
    // whose answer is 754, or a title containing the expected number itself.
    if (typeof data.title === 'string') {
      const words = data.title
        .toLowerCase()
        .replace(/[-’']/g, ' ')
        .replace(/[?!.:]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
      if (words.length && words.every((w) => NUMBER_WORDS.has(w)))
        errors.push(
          `${relMd}: title "${data.title}" is a number in words — it may give away the answer, use a generic title`
        );
      const answer = data.answer != null ? String(data.answer).trim() : '';
      // number-line place / estimate: the answer is the number to place — the pupil must read it
      const toPlace = type === 'number-line' && (data.mode === 'place' || data.mode === 'estimate');
      if (
        !toPlace &&
        /^[0-9]{2,}$/.test(answer) &&
        new RegExp(`(^|[^0-9])${answer}([^0-9]|$)`).test(data.title.replace(/\s/g, ''))
      )
        errors.push(`${relMd}: title "${data.title}" contains the answer ${answer}`);
    }

    // logic-grid: .eleventy.js reads solution[column] = row. Keys written the other way round
    // produce an all-false solution matrix, i.e. a grid that can never be solved.
    if (type === 'logic-grid' && data.solution && Array.isArray(data.columns) && Array.isArray(data.rows)) {
      const cols = data.columns.map(String),
        rows = data.rows.map(String);
      for (const [key, value] of Object.entries(data.solution)) {
        if (!cols.includes(String(key)))
          errors.push(`${relMd}: solution key "${key}" is not a column (keys = columns)`);
        if (!rows.includes(String(value))) errors.push(`${relMd}: solution value "${value}" is not a row`);
      }
      // Clues must lead to exactly one solution — the stored one. Checked when every clue is
      // direct (names its elements); descriptive clues are left to the human check.
      const grid = solveGrid({
        columns: cols,
        rows,
        body: fs.readFileSync(mdPath, 'utf8').replace(/^---[\s\S]*?\n---/, ''),
      });
      if (grid.checked) {
        logicGrids.checked++;
        const show = (s) => cols.map((c) => `${c}=${s[c]}`).join(', ');
        if (!grid.solutions.length) errors.push(`${relMd}: the clues contradict each other (no solution)`);
        else if (grid.solutions.length > 1)
          errors.push(
            `${relMd}: ${grid.solutions.length} solutions fit the clues (${grid.solutions.map(show).join(' | ')}) — a clue is redundant`
          );
        else if (cols.some((c) => grid.solutions[0][c] !== String(data.solution[c])))
          errors.push(`${relMd}: the clues give ${show(grid.solutions[0])}, not the stored solution`);
      } else logicGrids.unchecked++;
    }
  }

  return mdFiles.length;
}

// Find all directories that contain .md files but no index.yaml (orphaned series)
function findOrphanedSeriesDirs(dir) {
  const orphans = [];
  if (!fs.existsSync(dir)) return orphans;
  const walk = (d) => {
    const entries = fs.readdirSync(d, { withFileTypes: true });
    const hasIndex = entries.some((e) => e.isFile() && e.name === 'index.yaml');
    const hasMd = entries.some((e) => e.isFile() && e.name.endsWith('.md'));
    if (hasMd && !hasIndex) orphans.push(d);
    if (!hasIndex) {
      for (const e of entries) {
        if (e.isDirectory()) walk(path.join(d, e.name));
      }
    }
  };
  walk(dir);
  return orphans;
}

// Main
const errors = [];
let seriesCount = 0;
let exerciseCount = 0;
const dirs = ['src/fr/exercices', 'src/fr/applications'];
const defiDirs = ['src/fr/defis'];

// First: flag any series folder missing index.yaml
for (const dir of [...dirs, ...defiDirs]) {
  for (const orphan of findOrphanedSeriesDirs(dir)) {
    const rel = path.relative(process.cwd(), orphan).replace(/\\/g, '/');
    errors.push(`${rel}: missing index.yaml`);
  }
}

for (const dir of dirs) {
  const indexFiles = findFiles(dir, 'index.yaml');
  for (const indexFile of indexFiles) {
    const seriesDir = path.dirname(indexFile);
    seriesCount++;
    const mdCount = validateSeries(seriesDir, errors);
    if (mdCount) exerciseCount += mdCount;
  }
}

// Validate defis — same as exercises plus require "duration"
for (const dir of defiDirs) {
  const indexFiles = findFiles(dir, 'index.yaml');
  for (const indexFile of indexFiles) {
    const seriesDir = path.dirname(indexFile);
    seriesCount++;
    const mdCount = validateSeries(seriesDir, errors);
    if (mdCount) exerciseCount += mdCount;
    // Extra: duration is required for timed challenges
    const rel = path.relative(process.cwd(), seriesDir).replace(/\\/g, '/');
    let meta;
    try {
      meta = yaml.load(fs.readFileSync(indexFile, 'utf8'));
    } catch {
      meta = null;
    }
    if (meta && meta.duration == null) {
      errors.push(`${rel}/index.yaml: missing "duration" (required for timed challenges)`);
    }
  }
}

if (errors.length > 0) {
  console.error(`\n${COLORS.red}${COLORS.bold}${'='.repeat(70)}`);
  console.error(`  EXERCISE VALIDATION: ${errors.length} error(s) found`);
  console.error(`${'='.repeat(70)}${COLORS.reset}`);
  for (const err of errors) {
    console.error(`  ${COLORS.red}-${COLORS.reset} ${err}`);
  }
  console.error('');
  process.exit(1);
} else {
  console.log(
    `\n${COLORS.green}${COLORS.bold}  ✓ ${seriesCount} series, ${exerciseCount} exercises validated${COLORS.reset}\n` +
      `  logic grids: ${logicGrids.checked} with a unique solution, ${logicGrids.unchecked} with descriptive clues (human check)\n`
  );
}
