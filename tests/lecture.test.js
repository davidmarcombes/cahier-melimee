import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { readFacts, judge, relOf, timeline, eventOf } = require('../scripts/lib/lecture.js');

describe('reading a problem: the oracle reads sentences, not the generator', () => {
  it('a comparison, either word, additive or « fois »', () => {
    expect(relOf('Tom a 4 billes de plus que Léa.')).toEqual({ who: 'Tom', k: 4, dir: 'plus', of: 'Léa', mult: false });
    expect(relOf('Léa a 3 fois moins d’argent qu’Hugo.')).toEqual({
      who: 'Léa',
      k: 3,
      dir: 'moins',
      of: 'Hugo',
      mult: true,
    });
    expect(relOf('Léa a 4 billes.')).toBeNull();
  });

  it('true, false, or the story does not say', () => {
    const K = readFacts('<p>Luc a <strong>10 billes</strong>. Il a <strong>3 billes</strong> de plus que Léa.</p>');
    expect(K.have).toEqual({ Luc: 10, Léa: 7 });
    expect(judge('Léa a <strong>7 billes</strong>.', K)).toBe('vrai');
    // the keyword reading: « de plus » → 10 + 3
    expect(judge('Léa a <strong>13 billes</strong>.', K)).toBe('faux');
    expect(judge('Luc a plus de billes que Léa.', K)).toBe('vrai');
    expect(judge('Zoé a plus de billes que Luc.', K)).toBe('nsp');
    expect(judge('Luc a <strong>9 ans</strong>.', K)).toBe('nsp');
  });

  it('a change told end first: the start comes back', () => {
    const K = readFacts(
      '<p>Au marché, Zoé dépense <strong>20 €</strong>. Maintenant, elle a <strong>26 €</strong>.</p>'
    );
    expect([K.start, K.end]).toEqual([46, 26]);
    expect(judge('Au début, Zoé avait plus d’argent qu’à la fin.', K)).toBe('vrai');
    expect(judge('Zoé a reçu <strong>20 €</strong>.', K)).toBe('faux');
  });

  it('a time line out of order', () => {
    const ev = [
      eventOf('Mardi soir, Léo a 40 billes.'),
      eventOf('Lundi, Léo a gagné 12 billes.'),
      eventOf('Mardi, Léo a perdu 7 billes.'),
      { rank: 0, kind: 'state', v: '?' },
    ];
    const T = timeline(ev);
    expect(T.value).toBe(35);
    expect(T.middle).toBe(47);
  });
});
