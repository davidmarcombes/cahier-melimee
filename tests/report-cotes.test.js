import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { reporterCotes } = require('../src/assets/js/generators/mesures.js');
const { rcProblem, perimeterOf } = require('../scripts/lib/report-cotes.js');

describe('report-cotes (périmètre au compas)', () => {
  it('reads whole-cm sides from the vertices, refuses others', () => {
    expect(
      perimeterOf([
        [0, 0],
        [4, 0],
        [0, 3],
      ]).per
    ).toBe(12);
    expect(
      perimeterOf([
        [0, 0],
        [2, 0],
        [0, 1],
      ]).error
    ).toBeTruthy();
  });
  it('every draw is sound, and a wrong answer is refused', () => {
    for (const mode of ['comparer', 'mesurer'])
      for (let k = 0; k < 300; k++) {
        const { rc } = reporterCotes.generate({ mode });
        expect(rcProblem(rc)).toBeNull();
        const wrong =
          mode === 'comparer' ? { ...rc, answer: rc.answer === 'A' ? 'B' : 'A' } : { ...rc, answer: rc.answer + 1 };
        expect(rcProblem(wrong)).not.toBeNull();
      }
  });
  it('a cut corner keeps the perimeter (the classic trap)', () => {
    const rect = perimeterOf([
      [0, 0],
      [5, 0],
      [5, 3],
      [0, 3],
    ]).per;
    const cut = perimeterOf([
      [0, 0],
      [3, 0],
      [3, 1],
      [5, 1],
      [5, 3],
      [0, 3],
    ]).per;
    expect(cut).toBe(rect);
  });
});
