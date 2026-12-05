import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const yaml = require('js-yaml');
globalThis.clockSvg = () => '';
const generators = require('../src/assets/js/generators/index.js');
const {
  GEN_CHECKS,
  toRoman,
  fromRoman,
  vennRule,
  wordsToNumber,
  countSymbols,
} = require('../scripts/lib/gen-checks.js');

// Every content file that uses a generator, with its params
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const uses = (name) =>
  walk('src/fr')
    .filter((f) => f.endsWith('.md'))
    .map((f) => readFileSync(f, 'utf8'))
    .filter((s) => new RegExp(`^generator:\\s*["']?${name}["']?\\s*$`, 'm').test(s))
    .map((s) => yaml.load(s.split(/^---\s*$/m)[1])?.params || {});

// story-steps: stage k's ask changed by f(ask)
const askAt = (e, k, f) => ({
  ...e,
  ss: { stages: e.ss.stages.map((st, i) => (i === k ? { ...st, ask: { ...st.ask, ...f(st.ask) } } : st)) },
});

// A wrong version of each generated item: the check must refuse it
const CORRUPT = {
  // the « ? » moved to another box (the whole ↔ a part); comparison: the bars' names swapped
  histoireBarres: (e) => {
    const bm = e.bm;
    if (bm.mode === 'part-whole')
      return bm.whole === '?'
        ? { ...e, bm: { ...bm, whole: bm.parts[0], parts: ['?', ...bm.parts.slice(1)] } }
        : { ...e, bm: { ...bm, whole: '?', parts: bm.parts.map((x) => (x === '?' ? bm.whole : x)) } };
    return { ...e, bm: { ...bm, refLabel: bm.compLabel, compLabel: bm.refLabel } };
  },
  histoireProduit: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  quelSchema: (e) => ({
    ...e,
    ss: {
      stages: [
        {
          ...e.ss.stages[0],
          ask: { ...e.ss.stages[0].ask, answer: (e.ss.stages[0].ask.answer + 1) % e.ss.stages[0].ask.choices.length },
        },
        e.ss.stages[1],
      ],
    },
  }),
  histoireBilan: (e) => {
    const [one, two] = e.ss.stages;
    return { ...e, ss: { stages: [{ ...one, ask: { ...one.ask, answer: 1 - one.ask.answer } }, two] } };
  },
  phraseReponse: (e) => {
    const [one, two] = e.ss.stages;
    return {
      ...e,
      ss: { stages: [one, { ...two, ask: { ...two.ask, answer: (two.ask.answer + 1) % two.ask.choices.length } }] },
    };
  },
  resultatPossible: (e) => {
    const [one, two] = e.ss.stages;
    return { ...e, ss: { stages: [{ ...one, ask: { ...one.ask, answer: 1 - one.ask.answer } }, two] } };
  },
  ordreDeGrandeur: (e) => {
    const [one, two] = e.ss.stages;
    return {
      ...e,
      ss: { stages: [{ ...one, ask: { ...one.ask, answer: (one.ask.answer + 1) % one.ask.choices.length } }, two] },
    };
  },
  // the first stage's choice moved to another one, or its number off by one
  problemeEtapes: (e) => {
    const [one, ...rest] = e.ss.stages;
    const a = one.ask;
    const ask =
      a.kind === 'choice'
        ? { ...a, answer: (a.answer + 1) % a.choices.length }
        : { ...a, answer: String(Number(a.answer) + 1) };
    return { ...e, ss: { stages: [{ ...one, ask }, ...rest] } };
  },
  schemaAvantApres: (e) => {
    const [one, two] = e.ss.stages;
    return { ...e, ss: { stages: [{ ...one, ask: { ...one.ask, sign: one.ask.sign === '+' ? '−' : '+' } }, two] } };
  },
  histoireSansNombres: (e) => {
    const [one, two] = e.ss.stages;
    return { ...e, ss: { stages: [{ ...one, ask: { ...one.ask, answer: 1 - one.ask.answer } }, two] } };
  },
  trouveLaQuestion: (e) => {
    const [one, two] = e.ss.stages;
    return {
      ...e,
      ss: { stages: [{ ...one, ask: { ...one.ask, answer: (one.ask.answer + 1) % one.ask.choices.length } }, two] },
    };
  },
  trierHistoires: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: e.categories.find((c) => c.id !== it.cat).id })),
  }),
  histoireJumelle: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  histoireProbleme: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  multiplicationRectangle: (e) => ({
    ...e,
    table: {
      ...e.table,
      area: { ...e.table.area, total: { ...e.table.area.total, answer: String(e.table.area.a * e.table.area.b + 10) } },
    },
  }),
  compterEnAvancant: (e) => ({ ...e, jl: { ...e.jl, points: [...e.jl.points].reverse() } }),
  murFractions: (e) => ({ ...e, fw: { ...e.fw, solution: [...e.fw.solution, e.fw.solution[0]] } }),
  placerFractionEgale: (e) => ({ ...e, answers: [e.answers[0].replace(/^(\d+)/, (n) => String(Number(n) + 1))] }),
  fractionHistoire: (e) => ({ ...e, fo: { ...e.fo, op: e.fo.op === '+' ? '−' : '+' } }),
  fractionDessin: (e) => ({ ...e, title: e.fo.op === '−' ? 'Additionne les fractions' : 'Soustrais les fractions' }),
  payerSomme: (e) => ({ ...e, mp: { ...e.mp, amount: e.mp.amount + 5 } }),
  astuceDizaineSup: (e) =>
    e.type === 'calc-chain'
      ? {
          ...e,
          chain: {
            ...e.chain,
            steps: [e.chain.steps[0], { ...e.chain.steps[1], answer: String(Number(e.chain.steps[1].answer) + 1) }],
          },
        }
      : { ...e, answers: [String(Number(e.answers[0]) + 1)] },
  decodageEmojis: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  arrondirNombre: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 10)] }),
  arrondirDecimal: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  blocsValeurPosition: (e) => ({
    ...e,
    columns: e.columns.map((c, i) => (i === 0 ? { ...c, answer: (c.answer + 1) % 9 } : c)),
  }),
  huntNombres: (e) => ({ ...e, grid: e.grid.map((v) => (v === 1 ? 2 : v)) }),
  vennNombres: (e) => ({
    ...e,
    venn: {
      ...e.venn,
      items: e.venn.items.map((it, i) => (i ? it : { ...it, zone: it.zone === 'out' ? 'ab' : 'out' })),
    },
  }),
  functionMachineDiscover: (e) => ({
    ...e,
    machine: { ...e.machine, answer: (e.machine.answer + 1) % e.machine.choices.length },
  }),
  functionMachineCompute: (e) => ({ ...e, machine: { ...e.machine, answer: e.machine.answer + 1 } }),
  comparerNombres: (e) => ({ ...e, tileAnswers: [(e.tileAnswers[0] + 1) % e.tiles.length] }),
  sommesCibles: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  romanNumerals: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  comptageFruits: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  comptageInsectes: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  multiplicationsEtapes: (e) => ({ ...e, answers: [e.answers[0], String(Number(e.answers[1]) + 10)] }),
  perimetreFormes: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  decomposerDecimal: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  calcMentalGrands: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 100)] }),
  trierDecimaux: (e) => ({ ...e, tiles: [...e.tiles.slice(0, -1), e.tiles[0]] }),
  pairOuImpair: (e) => ({ ...e, answers: [e.answers[0] === 'pair' ? 'impair' : 'pair'] }),
  lireTableauTile: (e) => ({ ...e, tileAnswers: [(e.tileAnswers[0] + 1) % e.tiles.length] }),
  comparaisonNombres: (e) => ({
    ...e,
    comparisons: e.comparisons.map((c, i) => (i ? c : { ...c, answer: c.answer === '<' ? '>' : '<' })),
  }),
  lireAbacus: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  classerMultiples: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: e.categories.find((c) => c.id !== it.cat).id })),
  }),
  multiplesOfTile: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  nombreChiffresSelect: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  chiffrePlaceValeur: (e) => ({ ...e, answers: [String((Number(e.answers[0]) + 1) % 10)] }),
  romanNumeralsReverse: (e) => ({ ...e, answers: [e.answers[0] + 'I'] }),
  divisionEuclidienne: (e) => ({
    ...e,
    mqQuestions: e.mqQuestions.map((q, i) => (i ? { ...q, answer: String(Number(q.answer) + 1) } : q)),
  }),
  classerFractions: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: it.cat === 'lt' ? 'gt' : 'lt' })),
  }),
  fractionEnLettres: (e) => ({ ...e, answers: [e.answers[0].replace(/^(\d+)/, (n) => String(Number(n) + 1))] }),
  comparerVolumes: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 }),
  comparerLongueurs: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 }),
  decimalTriple: (e) => ({ ...e, dtDecimal: e.dtDecimal + '1' }),
  decompoAdditif: (e) => ({
    ...e,
    decomp: {
      ...e.decomp,
      parts: e.decomp.parts.map((p, i) => (i ? p : { ...p, answer: String((Number(p.answer) + 1) % 10) })),
    },
  }),
  decompoAdditifDecimal: (e) => ({
    ...e,
    decomp: {
      ...e.decomp,
      parts: e.decomp.parts.map((p, i) => (i ? p : { ...p, answer: String((Number(p.answer) + 1) % 10) })),
    },
  }),
  egalitesFractions: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  fractionsEgales5: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  plusGrandeFraction: (e) => ({ ...e, tileAnswers: [(e.tileAnswers[0] + 1) % e.tiles.length] }),
  fractionsEquivalentes: (e) => ({
    ...e,
    answers: [e.answers[0].replace(/^(\d+)\/(\d+)$/, (_, n, d) => `${n}/${Number(d) + 1}`)],
  }),
  trouverFractionsEgales: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  fractionVersDecimal: (e) => ({ ...e, answers: [...e.answers.slice(0, -1), e.answers.at(-1) + '1'] }),
  calculPriorites: (e) =>
    e.type === 'mcq'
      ? { ...e, mcqAnswer: (e.mcqAnswer + 1) % 4 }
      : { ...e, answers: [...e.answers.slice(0, -1), String(Number(e.answers.at(-1)) + 1)] },
  estimerSommeDiff: (e) =>
    e.type === 'mcq'
      ? { ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }
      : { ...e, answers: [...e.answers.slice(0, -1), String(Number(e.answers.at(-1)) + 10)] },
  problemesDivision: (e) => ({
    ...e,
    answers: [...e.answers.slice(0, -1), String(Number(e.answers.at(-1).replace(',', '.')) + 1)],
  }),
  siAlorsDivision: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  suitesRegle: (e) => {
    if (e.type === 'mcq') return { ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length };
    if (e.type === 'sequence') {
      const items = e.sequence.items.map((it) => (it.blank ? { ...it, answer: `${it.answer}1` } : it));
      return { ...e, sequence: { items } };
    }
    return { ...e, answers: [`${e.answers[0]}1`] };
  },
  pourcentages: (e) => ({ ...e, answers: [...e.answers.slice(0, -1), String(Number(e.answers.at(-1)) + 1)] }),
  precedentSuivantDecimal: (e) => ({
    ...e,
    bounding: {
      ...e.bounding,
      answers: [e.bounding.answers[0], e.bounding.answers[1].replace(/\d$/, (d) => (Number(d) + 1) % 10)],
    },
  }),
  recomposerFractions: (e) => ({ ...e, answers: [e.answers[0].replace(/^(\d+)/, (n) => String(Number(n) + 1))] }),
  enigmeSymboles: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  lireTableauNombre: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  ajouterPositionnel: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  convertirValeurPos: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  mcqDecimaux: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  decompositionBase10: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  robotGrille: (e) => {
    const b = e.board;
    if (b.mode === 'write') return { ...e, board: { ...b, blocks: [...(b.blocks || []), b.goal] } };
    if (b.mode === 'debug') return { ...e, board: { ...b, bug: (b.bug + 1) % b.program.length } };
    return { ...e, board: { ...b, program: [...b.program, b.dir ? 'F20' : 'U20'] } };
  },
  // The mirror of a figure cell joins the figure: across the axis, or twice (on a diagonal axis)
  symetrieGrille: (e) => {
    const b = e.board;
    const [r, c] = b.shape[0];
    const m = { v: [r, 2 * b.at - 1 - c], h: [2 * b.at - 1 - r, c], d: [c, r], a: [b.cols - 1 - c, b.rows - 1 - r] };
    return { ...e, board: { ...b, shape: [...b.shape, m[b.axis]] } };
  },
  // A side that is not part of the figure, a shape that cannot fit, or no line to draw parallel to
  tracerGrille: (e) => {
    const b = e.board;
    if (b.task === 'copy')
      return {
        ...e,
        board: {
          ...b,
          model: [
            ...b.model,
            [
              [0, 0],
              [b.rows + 1, 0],
            ],
          ],
        },
      };
    if (b.task === 'complete')
      return {
        ...e,
        board: {
          ...b,
          given: [
            ...b.given,
            [
              [0, 0],
              [b.rows, b.cols],
            ],
          ],
        },
      };
    if (b.task === 'shape') return { ...e, board: { ...b, want: { ...b.want, area: 999 } } };
    return { ...e, board: { ...b, ref: [b.ref[0], b.ref[0]] } };
  },
  // One shape to find is left out of the answers
  trouverFormes: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  planVille: (e) =>
    e.type === 'mcq'
      ? { ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }
      : { ...e, answers: [String(Number(e.answers[0]) + 1)] },
  planClasse: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  proprietesFigure: (e) =>
    e.type === 'mcq'
      ? { ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }
      : { ...e, answers: [String(Number(e.answers[0]) + 1)] },
  // Cubes and areas: another count, another tile / choice, a coloured figure that misses a square
  compterCubes: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  vueCubes: (e) => ({ ...e, tileAnswers: [(e.tileAnswers[0] + 1) % e.tiles.length] }),
  patronsCube: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  patronsPave: (e) => ({
    ...e,
    tileAnswers: [...e.tileAnswers, e.tiles.findIndex((_, i) => !e.tileAnswers.includes(i))],
  }),
  faceOpposee: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  aireQuadrillage: (e) => ({ ...e, answers: [String(Number(e.answers[0].replace(',', '.')) + 1).replace('.', ',')] }),
  comparerAires: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 }),
  colorierAire: (e) => ({ ...e, board: { ...e.board, solution: e.board.solution.slice(1) } }),
  trouverAngles: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  comparerAngles: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 }),
  suiteQuarts: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 4 }),
  classerAngles: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: it.cat === 'aigu' ? 'obtus' : 'aigu' })),
  }),
  mesurerAngle: (e) =>
    e.type === 'number-check'
      ? { ...e, answers: [String(Number(e.answers[0]) + 5)] }
      : { ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length },
  rangerAngles: (e) => ({ ...e, tiles: [...e.tiles].reverse() }),
  // Another answer, or one ball / sector / face changed in the drawing
  hasardPossible: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  hasardComparer: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 }),
  hasardChances: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  hasardRanger: (e) => ({ ...e, tiles: [...e.tiles].reverse() }),
  prixUnitaire: (e) => ({
    ...e,
    ss: {
      stages: e.ss.stages.map((st, i, all) =>
        i === all.length - 1
          ? { ...st, ask: { ...st.ask, answer: st.ask.answer.replace(/\d$/, (d) => String((Number(d) + 5) % 10)) } }
          : st
      ),
    },
  }),
  graphiqueProbleme: (e) => ({
    ...e,
    bc: { ...e.bc, questions: e.bc.questions.map((q, i) => (i ? q : { ...q, answer: String(Number(q.answer) + 5) })) },
  }),
  graphiquePictogramme: (e) => ({
    ...e,
    bc: { ...e.bc, values: [...e.bc.values].reverse().map((v, i) => (i ? v : v + e.bc.yStep)) },
  }),
  hasardIssues: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  hasardDeuxIssues: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 }),
  hasardOuPas: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: it.cat === 'hasard' ? 'avance' : 'hasard' })),
  }),
  boiteDix: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  jeuOie: (e) => ({ ...e, tileAnswers: [e.tileAnswers[0] - 1] }),
  balanceGS: (e) => ({ ...e, tileAnswers: [1 - e.tileAnswers[0]] }),
  formeModele: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  empreintesSolide: (e) => ({
    ...e,
    tileAnswers: [...e.tileAnswers, [0, 1, 2, 3].find((i) => !e.tileAnswers.includes(i))],
  }),
  estimerQuotient: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  dizainesCalcul: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 10)] }),
  pointsAlignes: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  longueurFraction: (e) => ({ ...e, answers: [e.answers[0].replace(/^\d+/, (n) => String(Number(n) + 1))] }),
  decimauxEgaux: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  mesurerObjets: (e) =>
    e.type === 'mcq'
      ? { ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }
      : { ...e, answers: [String(Number(e.answers[0]) + 1)] },
  trieurFormes: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  quatreFamilles: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: it.cat === 'carre' ? 'disque' : 'carre' })),
  }),
  // Solids and drawn geometry (lib/solides.js, lib/espace.js): another answer
  trouverSolides: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  compterSolide: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  programmeCalcul: (e) =>
    e.type === 'drag-sort'
      ? { ...e, tiles: [...e.tiles].reverse() }
      : e.type === 'number-check'
        ? { ...e, answers: [String(Number(e.answers[0]) + 1)] }
        : {
            ...e,
            chain: {
              ...e.chain,
              steps: e.chain.steps.map((st, i, all) =>
                i === all.length - 1 ? { ...st, answer: String(Number(st.answer) + 1) } : st
              ),
            },
          },
  volumeCubes: (e) => ({ ...e, answers: [String(Number(e.answers[0]) - 1)] }),
  volumeComparer: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 }),
  nommerSolide: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  droitesPositions: (e) =>
    e.type === 'mcq' ? { ...e, mcqAnswer: (e.mcqAnswer + 1) % 3 } : { ...e, tileAnswers: e.tileAnswers.slice(1) },
  cercleVocabulaire: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  axeSymetrie: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  positionsEspace: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  // the first blank given the outcome of a node beside it: an outcome twice on one branch
  arbreCompleter: (e) => {
    const nodes = e.pt.view.nodes;
    const first = nodes.find((n) => n.o === null);
    const sib = nodes.find((n) => n.k !== first.k && n.parent === first.parent);
    const o = sib.o === null ? e.pt.solution[sib.k] : sib.o;
    return { ...e, pt: { ...e.pt, solution: { ...e.pt.solution, [first.k]: o } } };
  },
  arbreIssues: (e) => ({ ...e, pt: { ...e.pt, answers: e.pt.answers.slice(1) } }),
  arbreChances: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  arbreCompter: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  hasardMemoire: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  // manipulations (lib/manips.js): the answer one column off, the sentence and the payload apart
  glisseNombre: (e) => ({ ...e, gn: { ...e.gn, answer: '1' + e.gn.answer } }),
  tableauConversion: (e) => ({ ...e, gn: { ...e.gn, answer: '1' + e.gn.answer } }),
  partageObjets: (e) => ({ ...e, pa: { ...e.pa, total: e.pa.total + 1 } }),
  rectangleObjets: (e) =>
    e.ag.mode === 'area' ? { ...e, ag: { ...e.ag, area: 7 } } : { ...e, ag: { ...e.ag, rows: e.ag.rows + 1 } },
  balanceMasses: (e) => ({ ...e, bl: { ...e.bl, labels: [...e.bl.labels.slice(1), e.bl.labels[0]] } }),
  tableauProportionImage: (e) => {
    const k = Object.keys(e.pr.answers)[0];
    return { ...e, pr: { ...e.pr, answers: { ...e.pr.answers, [k]: e.pr.answers[k] + '1' } } };
  },
  arrondirDroite: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  suiteSauts: (e) => ({
    ...e,
    sequence: { ...e.sequence, answers: [...e.sequence.answers.slice(0, -1), '1' + e.sequence.answers.at(-1)] },
  }),
  suiteFigures: (e) => ({
    ...e,
    mqQuestions: e.mqQuestions.map((q, i) => (i ? { ...q, answer: String(Number(q.answer) + 1) } : q)),
  }),
  verserMesure: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 10)] }),
  // CM2 depth (lib/cm2-checks.js)
  // another time said: « … pile »
  heureEnMots: (e) => askAt(e, 0, (a) => ({ answers: [`${a.answers[0]} pile`] })),
  // a look-alike in the spelling (« cents » for « cent »…)
  ecrireEnLettres: (e) => askAt(e, 0, (a) => ({ answers: [`${a.answers[0]}s`] })),
  droiteDecimaux: (e) => ({ ...e, answers: [String(Number(e.answers[0].replace(',', '.')) + 1).replace('.', ',')] }),
  droiteFractionsLire: (e) => ({
    ...e,
    answers: [`${Number(e.answers[0].split('/')[0]) + 1}/${e.answers[0].split('/')[1]}`],
  }),
  encadrerEntier: (e) => ({
    ...e,
    bounding: { ...e.bounding, answers: [e.bounding.answers[1], e.bounding.answers[1]] },
  }),
  encadrerFraction: (e) => ({
    ...e,
    bounding: { ...e.bounding, answers: [e.bounding.answers[1], String(Number(e.bounding.answers[1]) + 1)] },
  }),
  placerFractionDroite: (e) => ({
    ...e,
    answers: [`${Number(e.answers[0].split('/')[0]) + 1}/${e.answers[0].split('/')[1]}`],
  }),
  droiteGrandsNombres: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + e.nl.step)] }),
  unitesNumeration: (e) =>
    e.tileAnswers
      ? { ...e, tileAnswers: e.tileAnswers.slice(1) }
      : { ...e, answers: [String(Number(e.answers[0]) * 10)] },
  estimerProduit: (e) => ({ ...e, mcqAnswer: (e.mcqAnswer + 1) % e.mcqChoices.length }),
  proportionnelOuPas: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: it.cat === 'oui' ? 'non' : 'oui' })),
  }),
  diviseursTile: (e) => ({ ...e, tileAnswers: e.tileAnswers.slice(1) }),
  aireTriangle: (e) => ({ ...e, answers: [String(Number(e.answers[0].replace(',', '.')) * 2)] }),
  volumePave: (e) => ({ ...e, answers: [String(Number(e.answers[0]) + 1)] }),
  diagrammeTexte: (e) => ({
    ...e,
    bc: { ...e.bc, values: [...e.bc.values.slice(0, -1), e.bc.values.at(-1) + e.bc.yStep] },
  }),
  // Reading a problem (generators/lecture.js): a stage's answer changed
  autreSens: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  vraiFauxHistoire: (e) => ({
    ...e,
    items: e.items.map((it, i) => (i ? it : { ...it, cat: it.cat === 'vrai' ? 'faux' : 'vrai' })),
  }),
  // a needed sentence tapped as useless too
  phrasesInutiles: (e) =>
    askAt(e, 0, (a) => ({ answer: [...a.answer, a.choices.findIndex((_, i) => !a.answer.includes(i))] })),
  ordreHistoire: (e) => askAt(e, 0, (a) => ({ answer: [...a.answer].reverse() })),
  queDitLaPhrase: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  calculHistoire: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  barresUnites: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  // every sentence for step 1
  decoupeProbleme: (e) => askAt(e, 0, (a) => ({ answer: a.choices.map((_, i) => i) })),
  plusieursFacons: (e) => askAt(e, 0, (a) => ({ answer: a.answer.slice(1) })),
  trouveErreur: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  lePlan: (e) => askAt(e, 0, (a) => ({ answer: [...a.answer].reverse() })),
  inventeQuestion: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  histoireQuiChange: (e) => askAt(e, 1, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  // good and weak solvers: who has more / what a number counts, swapped
  motsQuiTrompent: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  lisPuisCache: (e) => askAt(e, 2, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  aQuoiSertCeNombre: (e) => askAt(e, 0, (a) => ({ answer: (a.answer + 1) % a.choices.length })),
  // one calculation worth the answer refused
  calculEnLigne: (e) => askAt(e, 0, (a) => ({ answers: a.answers.slice(1) })),
  // a false sentence accepted: the pills in the tray order
  histoireDuSchema: (e) => askAt(e, 0, (a) => ({ answers: [...a.answers, a.pills.join(' ')] })),
  // a look-alike sentence accepted (« (AB) » for « [AB] »…)
  ecrireProgramme: (e) => askAt(e, 0, (a) => ({ answers: [a.traps[0].answer] })),
  // « step 1 is possible » the other way round
  peutOnRepondreEtapes: (e) =>
    askAt(e, 1, (a) => (a.kind === 'choice' ? { answer: 1 - a.answer } : { answer: String(Number(a.answer) + 1) })),
  // « Oui » for « Non » (and the other way round)
  peutOnRepondre: (e) => askAt(e, 0, (a) => ({ answer: 1 - a.answer })),
  // the last answer one more (one more car where the full ones were asked…)
  resteEnContexte: (e) => askAt(e, e.ss.stages.length - 1, (a) => ({ answer: String(Number(a.answer) + 1) })),
};

describe('per-generator oracle checks', () => {
  it('has a corruption for every check', () => {
    expect(Object.keys(CORRUPT).sort()).toEqual(Object.keys(GEN_CHECKS).sort());
  });

  for (const name of Object.keys(GEN_CHECKS)) {
    it(`${name}: accepts real draws, refuses corrupted ones`, () => {
      const paramsList = uses(name);
      expect(paramsList.length).toBeGreaterThan(0);
      for (const params of paramsList)
        for (let k = 0; k < 10; k++) {
          const item = generators[name].generate(JSON.parse(JSON.stringify(params)));
          expect(GEN_CHECKS[name](item, params)).toBeNull();
          let refused;
          try {
            refused = GEN_CHECKS[name](CORRUPT[name](item), params) !== null;
          } catch {
            refused = true;
          }
          expect(refused).toBe(true);
        }
    });
  }
});

describe('independent helpers', () => {
  it('roman numerals both ways, canonical form only', () => {
    expect(toRoman(1994)).toBe('MCMXCIV');
    expect(fromRoman('CCXIII')).toBe(213);
    expect(fromRoman('IIII')).toBeNaN();
  });

  it('French number words, strictly', () => {
    expect(wordsToNumber('quatre-vingt-trois mille soixante-trois')).toBe(83063);
    expect(wordsToNumber('soixante et onze')).toBe(71);
    expect(wordsToNumber('deux cents')).toBe(200);
    expect(() => wordsToNumber('huit mille trois mille soixante-trois')).toThrow(); // the old generator bug
  });

  it('counts pictures in an operation', () => {
    expect(countSymbols('🍉 🍉 + 🍉 🍉 🍉 🍉')).toBe('2 + 4');
    expect(countSymbols('🐜 🐜 🐜 − 2')).toBe('3 − 2');
  });

  it('Venn labels as displayed', () => {
    expect(vennRule('Diviseur de 36')(12)).toBe(true);
    expect(vennRule('Nombre premier')(9)).toBe(false);
    expect(vennRule('Nombre premier')(7)).toBe(true);
    expect(vennRule('Inférieur à 10')(10)).toBe(false);
  });
});
