import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { histoireProbleme } = require('../src/assets/js/generators/problemes.js');
const { HISTOIRE_CHECKS, solveStory } = require('../scripts/lib/histoires.js');

const CLASSES = ['A1.1', 'A1.2', 'A2.1', 'A2.2', 'A2.3', 'A2.4', 'A3.1', 'A3.2', 'A3.3'].concat([
  'M1.1',
  'M1.2',
  'M1.3',
  'M2.1',
  'M2.2',
  'M2.3',
]);

describe('histoireProbleme', () => {
  for (const cls of CLASSES)
    it(`${cls}: the statement, read back, gives the answer`, () => {
      for (const max of [20, 100, 1000, 10000])
        for (let k = 0; k < 100; k++) {
          const e = histoireProbleme.generate({ classes: [cls], max, min: max >= 1000 ? 20 : 2 });
          expect(e.type).toBe('problem');
          expect(e.story.cls).toBe(cls);
          expect(HISTOIRE_CHECKS.histoireProbleme(e)).toBeNull();
          // the statement reads as the class it was written for
          expect(solveStory(e.body).cls).toBe(cls);
          expect(/undefined|NaN/.test(e.body)).toBe(false);
        }
    });

  it('keeps every quantity of a context believable', () => {
    for (let k = 0; k < 500; k++) {
      const e = histoireProbleme.generate({ contexts: ['billes'], max: 10000 });
      const nums = [...e.body.matchAll(/<strong>(\d[\d\u00a0]*)/g)].map((m) => Number(m[1].replace(/\D/g, '')));
      expect(Math.max(...nums, Number(e.answers[0]))).toBeLessThanOrEqual(200);
    }
  });
});

describe('the story oracle reads statements, not the generator', () => {
  const ask = (facts, q) => solveStory(`<p>${facts}</p><p>${q}</p>`).value;
  it('non-congruent comparisons: « de plus que » can mean a subtraction', () => {
    expect(
      ask(
        'Luc a <strong>10 billes</strong>. Il a <strong>3 billes</strong> de plus que Léa.',
        'Combien de billes Léa a-t-elle ?'
      )
    ).toBe(7);
    expect(
      ask(
        'Luc a <strong>30 €</strong>. Il a <strong>3 fois</strong> plus d’argent que Léa.',
        'Combien d’euros Léa a-t-elle ?'
      )
    ).toBe(10);
  });
  it('a start state: undo the change', () => {
    expect(
      ask(
        'Au marché, Zoé dépense <strong>20 €</strong>. Maintenant, elle a <strong>26 €</strong>.',
        'Combien d’euros avait-elle avant ?'
      )
    ).toBe(46);
  });
  it('refuses the keyword answer', () => {
    for (let k = 0; k < 200; k++) {
      const e = histoireProbleme.generate({ classes: ['A3.3', 'A2.4', 'M2.3'] });
      // the « keyword » reading: « de plus » → +, « perd » → −, « fois plus » → ×
      const [a, b] = [...e.body.matchAll(/<strong>(\d+)/g)].map((m) => Number(m[1]));
      const naive = /fois plus/.test(e.body)
        ? a * b
        : /fois moins/.test(e.body)
          ? a / b
          : /de plus|gagne|reçoit|achète|marque/.test(e.body)
            ? a + b
            : Math.abs(a - b);
      if (naive === Number(e.answers[0])) continue;
      expect(HISTOIRE_CHECKS.histoireProbleme({ ...e, answers: [String(naive)] })).not.toBeNull();
    }
  });
});

describe('problemeEtapes: two-step problems', () => {
  const { problemeEtapes } = require('../src/assets/js/generators/problemes.js');
  for (const aide of ['exemple', 'moitie', 'guide', 'question', 'seul'])
    it(`${aide}: every stage checks out against the story`, () => {
      for (const max of [20, 100, 1000, 10000])
        for (let k = 0; k < 100; k++) {
          const e = problemeEtapes.generate({ aide, max });
          expect(HISTOIRE_CHECKS.problemeEtapes(e)).toBeNull();
          expect(/undefined|NaN/.test(JSON.stringify(e))).toBe(false);
        }
    });
  it('refuses a first question the story already answers, and a wrong worked step', () => {
    const story =
      '<p>Léa a <strong>12 billes</strong>. Tom a <strong>5 billes</strong> de plus que Léa.</p><p>Combien de billes ont-ils en tout ?</p>';
    const stage = (choices, answer) => ({
      type: 'story-steps',
      ss: {
        stages: [{ html: story, ask: { kind: 'choice', text: 'Que faut-il chercher d’abord ?', choices, answer } }],
      },
    });
    const qs = [
      'Combien de billes Tom a-t-il ?',
      'Combien de billes Léa a-t-elle ?',
      'Combien de billes Zoé a-t-elle ?',
    ];
    expect(HISTOIRE_CHECKS.problemeEtapes(stage(qs, 0))).toBeNull();
    expect(HISTOIRE_CHECKS.problemeEtapes(stage(qs, 1))).not.toBeNull();
    const workedOut = (r) => ({
      type: 'story-steps',
      ss: {
        stages: [
          {
            html: `${story}<div data-worked><div data-step="1"><span data-q>Combien de billes Tom a-t-il ?</span><span data-calc>12 + 5 = ${r}</span></div></div>`,
            ask: { kind: 'number', text: 'Étape 2 : maintenant, réponds à la question de l’histoire.', answer: '29' },
          },
        ],
      },
    });
    expect(HISTOIRE_CHECKS.problemeEtapes(workedOut(17))).toBeNull();
    expect(HISTOIRE_CHECKS.problemeEtapes(workedOut(18))).not.toBeNull();
  });
});

describe('checking a result: possible, size, answer sentence', () => {
  const gens = require('../src/assets/js/generators/problemes.js');
  for (const name of ['resultatPossible', 'ordreDeGrandeur', 'phraseReponse'])
    it(`${name}: every draw checks out against the story`, () => {
      for (const [min, max] of [
        [2, 100],
        [10, 1000],
        [100, 10000],
      ])
        for (let k = 0; k < 150; k++) {
          const e = gens[name].generate({ min, max, maxFactor: 9 });
          expect(HISTOIRE_CHECKS[name](e)).toBeNull();
          expect(/undefined|NaN/.test(JSON.stringify(e))).toBe(false);
        }
    });
  const story =
    '<p>Léa a <strong>45 billes</strong>. Elle a <strong>12 billes</strong> de plus que Tom.</p><p>Combien de billes Tom a-t-il ?</p>';
  const possible = (shown, answer) => ({
    ss: {
      stages: [
        {
          html: story,
          ask: {
            kind: 'choice',
            text: `Zoé a trouvé <strong>${shown} billes</strong>. Sans calculer, son résultat peut-il être juste ?`,
            choices: ['Oui, elle a peut-être raison', 'Non, c’est impossible'],
            answer,
          },
        },
        { html: story, ask: { kind: 'number', answer: '33' } },
      ],
    },
  });
  it('« de plus que » added: more than Léa, impossible', () => {
    expect(HISTOIRE_CHECKS.resultatPossible(possible(57, 1))).toBeNull();
    expect(HISTOIRE_CHECKS.resultatPossible(possible(57, 0))).not.toBeNull();
    expect(HISTOIRE_CHECKS.resultatPossible(possible(33, 0))).toBeNull();
    // 30 is wrong, but only a calculation tells: not a « sans calculer » question
    expect(HISTOIRE_CHECKS.resultatPossible(possible(30, 1))).not.toBeNull();
  });
  it('the answer sentence says the answer about the child asked', () => {
    const pick = (choices, answer) => ({
      ss: {
        stages: [
          { html: story, ask: { kind: 'number', answer: '33' } },
          { html: story, ask: { kind: 'choice', choices, answer } },
        ],
      },
    });
    const choices = [
      'Tom a <strong>33 billes</strong>.',
      'Léa a <strong>33 billes</strong>.',
      'Tom a <strong>33 billes</strong> de moins que Léa.',
      'Tom a <strong>45 billes</strong>.',
    ];
    expect(HISTOIRE_CHECKS.phraseReponse(pick(choices, 0))).toBeNull();
    for (const i of [1, 2, 3]) expect(HISTOIRE_CHECKS.phraseReponse(pick(choices, i))).not.toBeNull();
  });
});

describe('two changes in a row, products of measures', () => {
  const gens = require('../src/assets/js/generators/problemes.js');
  it('histoireBilan and histoireProduit draws check out', () => {
    for (const max of [100, 1000])
      for (let k = 0; k < 200; k++) {
        expect(HISTOIRE_CHECKS.histoireBilan(gens.histoireBilan.generate({ max }))).toBeNull();
        expect(HISTOIRE_CHECKS.histoireProduit(gens.histoireProduit.generate({ max }))).toBeNull();
      }
  });
  it('a product read as a factor (or the other way) is refused', () => {
    const p = (body, answer, operation) => ({ type: 'problem', title: '', body, answers: [answer], operation });
    const inverse =
      '<p>Dans la salle, il y a <strong>48 chaises</strong>, rangées en <strong>6 rangées</strong> égales.</p><p>Combien de chaises y a-t-il dans chaque rangée ?</p>';
    expect(HISTOIRE_CHECKS.histoireProduit(p(inverse, '8', '48 ÷ 6 = 8'))).toBeNull();
    expect(HISTOIRE_CHECKS.histoireProduit(p(inverse, '288', '48 × 6 = 288'))).not.toBeNull();
    const menus =
      '<p>À la cantine, il y a <strong>3 entrées</strong> et <strong>4 desserts</strong>. Un menu, c’est une entrée et un dessert.</p><p>Combien de menus différents peut-on composer ?</p>';
    expect(HISTOIRE_CHECKS.histoireProduit(p(menus, '12', '3 × 4 = 12'))).toBeNull();
    // the « addition » error: 3 + 4
    expect(HISTOIRE_CHECKS.histoireProduit(p(menus, '7', '3 + 4 = 7'))).not.toBeNull();
  });
  it('the menus table: a line per entrée, a column per dessert, each box its two emojis', () => {
    for (let k = 0; k < 300; k++) {
      const e = gens.histoireProduit.generate({ classes: ['M3.2'], tableau: true, max: 36, maxFactor: 5, maxEach: 6 });
      expect(e.body).toContain('data-grid');
      expect(HISTOIRE_CHECKS.histoireProduit(e)).toBeNull();
      // one line missing
      const short = { ...e, body: e.body.replace(/<tr><th scope="row"[^]*?<\/tr>/, '') };
      expect(HISTOIRE_CHECKS.histoireProduit(short)).not.toBeNull();
      // a box that is not its line's entrée with its column's dessert
      const wrong = { ...e, body: e.body.replace(/(<td class[^>]*>)[^<]*/, '$1vert') };
      expect(HISTOIRE_CHECKS.histoireProduit(wrong)).not.toBeNull();
    }
  });
});
