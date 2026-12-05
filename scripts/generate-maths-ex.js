const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { program, Option } = require('commander');
const { select, input, number: numberPrompt, Separator } = require('@inquirer/prompts');

// ---------------------------------------------------------------------------
// Allowed values for choice-based parameters
// ---------------------------------------------------------------------------
const MODES = ['exercice', 'application'];

// Descriptive labels for interactive prompts
const LEVEL_CHOICES = [
  { name: 'GS  — Grande Section (maternelle)', value: 'gs' },
  { name: 'CP  — Cours Préparatoire', value: 'cp' },
  { name: 'CE1 — Cours Élémentaire 1', value: 'ce1' },
  { name: 'CE2 — Cours Élémentaire 2', value: 'ce2' },
  { name: 'CM1 — Cours Moyen 1', value: 'cm1' },
  { name: 'CM2 — Cours Moyen 2', value: 'cm2' },
  { name: '6e  — Sixième', value: '6e' },
];
const LEVELS = LEVEL_CHOICES.map((c) => c.value);
// Topics = scripts/validate-exercises.js VALID_TOPICS (see agents/content.md « Topics »)
const CATEGORY_CHOICES = [
  { name: 'Numération  — Lire, écrire, décomposer, comparer, ranger, encadrer, multiples', value: 'numeration' },
  { name: 'Calcul      — Mental, posé, tables, à trou, estimation (entiers et décimaux)', value: 'calcul' },
  { name: 'Fractions   — Parts, représentations, comparer, équivalentes, fractions décimales', value: 'fractions' },
  { name: 'Décimaux    — Écrire, décomposer, comparer, ranger, placer des décimaux', value: 'decimaux' },
  { name: 'Proportions — Proportionnalité, pourcentages', value: 'proportions' },
  { name: 'Mesures     — Longueurs, masses, contenances, durées, heure, monnaie, périmètres, aires', value: 'mesures' },
  { name: 'Géométrie   — Figures, solides, angles, droites, symétrie, repérage', value: 'geometrie' },
  { name: 'Problèmes   — Résolution de problèmes', value: 'problemes' },
  { name: 'Logique     — Raisonnement, grilles, suites de figures, énigmes', value: 'logique' },
  { name: 'Données     — Tableaux, diagrammes', value: 'donnees' },
];
const CATEGORIES = CATEGORY_CHOICES.map((c) => c.value).filter((v) => v !== 'Autre');

const DIFFICULTY_CHOICES = [
  { name: '⭐ Facile', value: 'facile' },
  { name: '⭐⭐ Moyen', value: 'moyen' },
  { name: '⭐⭐⭐ Difficile', value: 'difficile' },
];
const DIFFICULTIES = DIFFICULTY_CHOICES.map((c) => c.value);

const TYPE_CHOICES = [
  { name: 'number-check    — Vérifier un calcul (vrai/faux)', value: 'number-check' },
  { name: 'problem         — Problème avec réponse libre', value: 'problem' },
  { name: 'matching        — Associer des paires', value: 'matching' },
  { name: 'pyramid         — Pyramide de nombres', value: 'pyramid' },
  { name: 'sequence        — Compléter une suite', value: 'sequence' },
  { name: 'bounding        — Encadrement de nombre', value: 'bounding' },
  { name: "convert         — Conversion d'unités", value: 'convert' },
  { name: 'logic-grid      — Grille de logique', value: 'logic-grid' },
  { name: 'true-false      — Vrai ou faux', value: 'true-false' },
  { name: 'compare         — Comparer deux nombres', value: 'compare' },
  { name: 'compare-expressions — Comparer deux expressions sans calculer', value: 'compare-expressions' },
  { name: 'estimation        — Estimer puis calculer exactement', value: 'estimation' },
  { name: "error-analysis   — Trouver l'erreur dans un calcul et la corriger", value: 'error-analysis' },
  { name: 'compare-solutions — Deux solutions proposées, choisir la correcte', value: 'compare-solutions' },
  { name: 'emoji-equations — Équations à emojis (trouver la valeur d’un emoji)', value: 'emoji-equations' },
  { name: 'number-forms    — Écritures d’un nombre (40 = ? × 5, 9 + ?…)', value: 'number-forms' },
  { name: 'op-triangle     — Schéma d’opérateurs (7 ×10→ 70 ×10→ 700, 7 ×100→ 700)', value: 'op-triangle' },
  { name: 'multi-question  — Questions sur un contexte', value: 'multi-question' },
  { name: 'mcq             — QCM (choix multiples)', value: 'mcq' },
  { name: 'fraction        — Représentation de fraction', value: 'fraction' },
  { name: 'base-10         — Décomposition en base 10', value: 'base-10' },
  { name: "clock           — Lire l'heure", value: 'clock' },
  { name: 'sort            — Ordonner des valeurs (click-to-rank)', value: 'sort' },
  { name: 'drag-sort       — Trier des tuiles par glissement/échange', value: 'drag-sort' },
  { name: 'fill-table      — Compléter un tableau', value: 'fill-table' },
  { name: 'checkbox        — Cocher les affirmations vraies', value: 'checkbox' },
  { name: 'select          — Choisir un mot dans un menu déroulant', value: 'select' },
  { name: 'svg-tiles       — Tuiles avec SVG générés via helpers', value: 'svg-tiles' },
  { name: 'tile-select     — Cliquer toutes les tuiles correctes', value: 'tile-select' },
  { name: 'number-strip   — Compléter une bande numérique', value: 'number-strip' },
  {
    name: 'grid-board     — Quadrillage (robot : suivre / écrire / déboguer ; symétrie ; tracer)',
    value: 'grid-board',
  },
  { name: 'fraction-check  — Saisir une fraction (numérateur/dénominateur)', value: 'fraction-check' },
  { name: 'ruler           — Lire une valeur sur une règle graduée', value: 'ruler' },
  { name: 'click-blocks    — Colorier des blocs pour représenter la valeur', value: 'click-blocks' },
  { name: 'inverse-problem — Problème de base + problèmes inverses (Russie)', value: 'inverse-problem' },
  { name: 'jump-line       — Compter en avançant : durées, monnaie (droite ouverte)', value: 'jump-line' },
  { name: 'money-pay       — Payer une somme avec des pièces et des billets', value: 'money-pay' },
  {
    name: 'fraction-op     — Ajouter / soustraire des fractions avec un dessin (bandes, disques, droite)',
    value: 'fraction-op',
  },
  { name: 'memory          — Memory : retrouver les paires de cartes qui vont ensemble', value: 'memory' },
  { name: 'ten-frame       — Boîte de 10 : mettre ou enlever des jetons', value: 'ten-frame' },
  {
    name: 'decimal-blocks  — Tableau de numération décimal : ajouter / soustraire avec des pièces, échanges',
    value: 'decimal-blocks',
  },
  { name: 'compte-est-bon  — Le compte est bon : atteindre la cible avec les nombres', value: 'compte-est-bon' },
  { name: 'broken-calc     — Calculatrice cassée : afficher un nombre sans les touches cassées', value: 'broken-calc' },
  { name: 'strategy-game   — Jeu de stratégie contre l’ordinateur (course à 20, allumettes)', value: 'strategy-game' },
  {
    name: 'target-blocks   — Blocs cibles : placer des nombres dans des blocs qui se chevauchent',
    value: 'target-blocks',
  },
  { name: 'dice-game       — Jeu de dés : Ferme la boîte', value: 'dice-game' },
  { name: 'report-cotes    — Périmètre au compas : reporter les côtés', value: 'report-cotes' },
  { name: 'story-steps     — Histoire en étapes (sans nombres, trouver la question)', value: 'story-steps' },
  {
    name: 'hundred-board   — Tableau des nombres : nombre mystère, déplacements, morceaux, motifs',
    value: 'hundred-board',
  },
  { name: 'tangram         — Tangram : poser les pièces sur la silhouette', value: 'tangram' },
  { name: 'picross         — Picross : colorier les cases d’après les nombres, un dessin apparaît', value: 'picross' },
];

// ---------------------------------------------------------------------------
// Static exercise templates (empty shells)
// ---------------------------------------------------------------------------
const TEMPLATES = {
  'number-check': 'answer: ""\noperation: ""',
  problem: 'answer: ""',
  matching: 'pairs:\n  - left: ""\n    right: ""\n  - left: ""\n    right: ""',
  pyramid: 'pyramid:\n  - [, , , ]\n  - [null, , null]\n  - [null, null]\n  - []',
  sequence: 'given: [, , ]\nanswers: [, , ]',
  bounding: 'number: \nanswers: [, ]',
  convert: 'items:\n  - prompt: ""\n    answer: ""\n    unit: ""',
  'logic-grid': 'columns: ["", "", ""]\nrows: ["", "", ""]\nsolution:\n  "": ""\n  "": ""\n  "": ""',
  'true-false': 'statements:\n  - text: ""\n    answer: true\n  - text: ""\n    answer: false',
  compare: 'comparisons:\n  - left: \n    right: ',
  'multi-question': 'context: ""\nquestions:\n  - text: ""\n    answer: ""',
  mcq: 'answer: ""\nchoices:\n  - ""\n  - ""\n  - ""',
  fraction: 'shape: "circle"\nnumerator: \ndenominator: \nanswer: ""',
  'base-10': 'number: \nanswer: ""',
  clock: 'hour: \nminute: \nanswer: ""',
  sort: 'direction: asc\nitems:\n  - ""\n  - ""\n  - ""\n  - ""',
  'drag-sort': 'direction: asc\ntiles:\n  - ""\n  - ""\n  - ""\n  - ""',
  'fill-table':
    'headers: ["Col1", "Col2", "Col3"]\nrows:\n  - ["valeur", "?", "valeur"]\n  - ["valeur", "valeur", "?"]\nanswers:\n  - ["?"]\n  - ["?"]',
  checkbox: 'statements:\n  - ""\n  - ""\n  - ""\n  - ""\ncheckedAnswers: []',
  select:
    'choices: ["", "", "", "", ""]\nstatements:\n  - template: "___ de ___"\n    answer: ""\n  - template: "___ de ___"\n    answer: ""',
  'svg-tiles':
    'tiles:\n  - gen: "circleSvg"\n    par:\n      r: 40\n  - gen: "squareSvg"\n    par:\n      size: 40\nanswers: []',
  'tile-select': 'tiles:\n  - ""\n  - ""\n  - ""\ntileAnswers: []',
  'number-strip': 'cells: ["1", null, "3", "4"]\nchoices: ["2", "5", "6"]\nanswers: [0]',
  'grid-board': 'board:\n  mode: follow\n  rows: 4\n  cols: 4\n  start: [3, 0]\n  program: ["R", "R", "U"]',
  'fraction-check': 'answers:\n  - ""\n  - ""',
  'jump-line': 'kind: temps\npoints: ["8:45", "9:00", "10:00", "10:20"]\nhide: []',
  'fraction-op': 'a: "1/2"\nb: "1/4"\nop: "+"\nmodel: bande',
  'money-pay': 'amount: 735\ncoins: [500, 200, 100, 50, 20, 10, 5]\nfewest: false\nshowTotal: true',
  'broken-calc': 'target: 47\nbroken: ["7"]\nops: ["+", "−"]',
  'strategy-game': 'kind: course\ntotal: 20\nmoves: [1, 2]\nsmart: 1',
  'dice-game': 'generator: fermeLaBoite\nparams:\n  tiles: 9\n  oneDie: true',
  'report-cotes': 'generator: reporterCotes\nparams:\n  mode: comparer',
  'story-steps': 'generator: histoireSansNombres\nparams:\n  max: 100',
  'hundred-board': 'generator: tableauNombres\nparams:\n  mode: find\n  clues: [[dizaines, unites]]',
  'target-blocks': 'generator: blocsCibles\nparams:\n  layout: deux\n  values: [1, 9]',
  tangram: 'generator: tangramFigure\nparams:\n  figures: [bateau, maison]',
  picross: 'name: "un cœur"\nemoji: "❤️"\npicture:\n  - ".#.#."\n  - "#####"\n  - "#####"\n  - ".###."\n  - "..#.."',
  'compte-est-bon': 'numbers: [3, 7, 8, 25]\ntarget: 183\nuseAll: false',
  'ten-frame': 'ask: plus\ngiven: 4\ntarget: 5',
  'decimal-blocks': 'operation: "+"\na: "36,825"\nb: "11,496"',
  memory:
    'pairs:\n  - ["3 × 4", "12"]\n  - [{dots: 5}, "5"]\n  - [{pie: "1/4"}, {frac: "1/4"}]\n  - [{clock: "3:15"}, "3 h 15"]',
  ruler: 'min: 0\nmax: 10\ndivisions: 10\nmarkers:\n  - label: "A"\n    value: ',
  'click-blocks':
    'columns:\n  - label: "100"\n    value: 100\n    color: "#dc2626"\n    answer: 0\n    max: 9\n  - label: "10"\n    value: 10\n    color: "#7c3aed"\n    answer: 0\n    max: 9\n  - label: "1"\n    value: 1\n    color: "#2563eb"\n    answer: 0\n    max: 9',
  'inverse-problem':
    'ipBase:\n  text: "Lucie a 15 billes. Elle en donne 4 à son frère. Combien lui en reste-t-il ?"\n  answer: 11\nipInverses:\n  - text: "Lucie a des billes. Elle en donne 4 à son frère. Il lui en reste 11. Combien en avait-elle au début ?"\n    answer: 15\n  - text: "Lucie a 15 billes. Elle en donne quelques-unes à son frère. Il lui en reste 11. Combien en a-t-elle données ?"\n    answer: 4',
  'compare-expressions':
    'comparisons:\n  - left: "47 + 38"\n    right: "47 + 35"\n  - left: "5 × 6"\n    right: "2 × 15"',
  estimation: 'operation: "48 + 37"\nestimate: "80"\nanswer: "85"',
  'number-forms': 'target: 40\nforms:\n  - "? × 5"\n  - "9 + ?"\n  - "100 − ?"\n  - "? : 2"',
  'emoji-equations': 'eqLines:\n  - "🍎 + 🍎 + 🍎 = 12"\n  - "🍎 + 🍌 = 5"\neqQuestion: "🍌"\nanswer: 1',
  'error-analysis': 'steps:\n  - "47 + 38"\n  - "= 75"\nwrongStep: 1\ncorrection: "85"',
  'compare-solutions':
    'solutions:\n  - name: "Léa"\n    steps:\n      - "43 - 28"\n      - "= 25"\n  - name: "Tom"\n    steps:\n      - "43 - 28"\n      - "= 15"\ncorrectSolution: 1',
};

const TYPES = Object.keys(TEMPLATES);

// ---------------------------------------------------------------------------
// CLI options
// ---------------------------------------------------------------------------
program
  .addOption(new Option('-m, --mode <mode>', 'Mode').choices(MODES))
  .addOption(new Option('-l, --level <level>', 'Niveau scolaire').choices(LEVELS))
  .addOption(new Option('-c, --category <category>', 'Catégorie').choices([...CATEGORIES, 'Autre']))
  .addOption(new Option('-d, --difficulty <difficulty>', 'Difficulté').choices(DIFFICULTIES))
  .addOption(new Option('-t, --type <type>', "Type d'exercice").choices(TYPES))
  .option('-n, --name <name>', "Nom de l'exercice (slug)")
  .option('-i, --count <number>', 'Nombre de fichiers MD', parseInt)
  .option('-g, --generator <name>', 'Nom du générateur (mode application)')
  .option('-r, --repeat <number>', "Nombre d'exercices générés à l'exécution", parseInt)
  .parse(process.argv);

const options = program.opts();

// ---------------------------------------------------------------------------
// Available generators (read dynamically from generators/index.js)
// ---------------------------------------------------------------------------
function getAvailableGenerators() {
  try {
    const gens = require('../src/assets/js/generators/index.js');
    return Object.keys(gens);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// ID generation (same logic as generate-ids.js)
// ---------------------------------------------------------------------------
function collectExistingIds() {
  const ids = new Set();
  const dirs = [path.resolve(__dirname, '../src/fr/exercices'), path.resolve(__dirname, '../src/fr/applications')];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const yamlPath of findFiles(dir, 'index.yaml')) {
      const content = fs.readFileSync(yamlPath, 'utf8');
      const m = content.match(/^id:\s*["']?([^"'\n]+)["']?/m);
      if (m) ids.add(m[1].trim());
    }
  }
  return ids;
}

function generateUniqueId(folderName, existing) {
  let id;
  do {
    const seed = `${folderName}-${process.hrtime.bigint()}-${Math.random()}`;
    id = crypto.createHash('md5').update(seed).digest('hex').slice(0, 8);
  } while (existing.has(id));
  existing.add(id);
  return id;
}

function findFiles(dir, name) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...findFiles(full, name));
    else if (entry.name === name) results.push(full);
  }
  return results;
}

// ---------------------------------------------------------------------------
// Unique directory path (append -02, -03, … if exists)
// ---------------------------------------------------------------------------
function getUniqueDirPath(basePath) {
  let target = basePath;
  let counter = 1;
  while (fs.existsSync(target)) {
    counter++;
    target = `${basePath}-${String(counter).padStart(2, '0')}`;
  }
  return target;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function run() {
  const genNames = getAvailableGenerators();

  // --- mode ---
  const mode =
    options.mode ||
    (await select({
      message: 'Quel mode ?',
      choices: [
        { name: 'Exercice (contenu statique)', value: 'exercice' },
        { name: 'Application (générateur dynamique)', value: 'application' },
      ],
    }));

  // --- common questions ---
  const level =
    options.level ||
    (await select({
      message: 'Niveau scolaire :',
      choices: LEVEL_CHOICES,
    }));

  let category =
    options.category ||
    (await select({
      message: 'Quelle catégorie ?',
      choices: CATEGORY_CHOICES,
    }));
  if (category === 'Autre') {
    category = await input({ message: 'Saisissez la catégorie :' });
  }

  const name =
    options.name ||
    (await input({
      message: 'Nom de la série (slug-name) :',
      validate: (v) =>
        /^[a-z0-9-]+$/.test(v) ||
        'Utilisez uniquement des lettres minuscules, chiffres et tirets (ex: addition-simple)',
    }));

  const difficulty =
    options.difficulty ||
    (await select({
      message: 'Difficulté :',
      choices: DIFFICULTY_CHOICES,
    }));

  // --- type (common to both modes) ---
  const type =
    options.type ||
    (await select({
      message: mode === 'application' ? "Type d'exercice généré :" : "Quel type d'exercice ?",
      choices: TYPE_CHOICES,
    }));

  // --- count ---
  const count =
    options.count ||
    (await numberPrompt({
      message: mode === 'application' ? 'Nombre de fichiers .md (variantes) :' : 'Nombre de fichiers à créer :',
      default: 1,
      validate: (v) => (Number.isInteger(v) && v > 0) || 'Le nombre doit être un entier supérieur à 0',
    }));

  // --- application-specific ---
  let generator;
  let repeat;
  if (mode === 'application') {
    const genChoices = genNames.length
      ? [...genNames.map((g) => ({ name: g, value: g })), new Separator(), { name: 'Autre', value: 'Autre' }]
      : [{ name: 'Autre', value: 'Autre' }];
    generator =
      options.generator ||
      (await select({
        message: 'Quel générateur ?',
        choices: genChoices,
      }));
    if (generator === 'Autre') {
      generator = await input({
        message: 'Nom du générateur (doit exister dans src/assets/js/generators/) :',
        validate: (v) => /^[a-zA-Z][a-zA-Z0-9]*$/.test(v) || 'Utilisez un nom camelCase valide',
      });
    }
    repeat =
      options.repeat ||
      (await numberPrompt({
        message: "Nombre d'exercices générés à chaque chargement :",
        default: 10,
        validate: (v) => (Number.isInteger(v) && v > 0) || 'Le nombre doit être un entier supérieur à 0',
      }));
  }

  const cleanTitle = name.replace(/-/g, ' ');

  // Determine base directory
  const root = mode === 'application' ? '../src/fr/applications/' : '../src/fr/exercices/';
  const baseDir = path.resolve(__dirname, root);
  const targetDir = getUniqueDirPath(path.join(baseDir, level, 'maths', category, name));

  fs.mkdirSync(targetDir, { recursive: true });

  // Generate a unique ID
  const existingIds = collectExistingIds();
  const id = generateUniqueId(name, existingIds);

  // Write index.yaml
  const yamlContent = `id: ${id}
title: "${cleanTitle}"
difficulty: ${difficulty}
`;
  fs.writeFileSync(path.join(targetDir, 'index.yaml'), yamlContent);
  console.log(`📋 Créé : index.yaml (id: ${id})`);

  // Write .md files
  if (mode === 'application') {
    // Application mode: generator-based .md files
    for (let i = 1; i <= count; i++) {
      const num = String(i).padStart(2, '0');
      const fileName = `${num}-${name}.md`;
      const mdContent = `---
type: ${type}
title: "${cleanTitle}${count > 1 ? ' - ' + i : ''}"
generator: "${generator}"
repeat: ${repeat}
---

`;
      fs.writeFileSync(path.join(targetDir, fileName), mdContent);
      console.log(`📄 Créé : ${fileName}`);
    }
  } else {
    // Exercise mode: static template .md files
    const extraFields = TEMPLATES[type] || 'answer: ""';
    for (let i = 1; i <= count; i++) {
      const num = String(i).padStart(2, '0');
      const fileName = `${num}-${name}.md`;
      const mdContent = `---
type: ${type}
title: "${cleanTitle}${count > 1 ? ' - ' + i : ''}"
${extraFields}
---

`;
      fs.writeFileSync(path.join(targetDir, fileName), mdContent);
      console.log(`📄 Créé : ${fileName}`);
    }
  }

  const relPath = path.relative(path.resolve(__dirname, '..'), targetDir);
  console.log(`\n✅ Terminé ! Chemin : ${relPath}`);
}

run();
