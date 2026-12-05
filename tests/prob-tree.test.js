import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { probTreeOk } from '../src/assets/js/modules/player.js';

const require = createRequire(import.meta.url);
const { arbreCompleter, arbreIssues } = require('../src/assets/js/generators/donnees.js');
const { readTree } = require('../scripts/lib/arbres.js');

describe('probability tree (prob-tree type)', () => {
  it('fill: the solution passes, a branch in another order too, a repeated outcome fails', () => {
    for (const blanks of ['branche', 'feuilles', 'tout'])
      for (let k = 0; k < 60; k++) {
        const { pt } = arbreCompleter.generate({ blanks });
        expect(probTreeOk(pt, pt.solution, [])).toBe(true);
        const blank = pt.view.nodes.filter((n) => n.o === null);
        // an incomplete tree is never right
        expect(probTreeOk(pt, { ...pt.solution, [blank[0].k]: undefined }, [])).toBe(false);
        // two blanks of one branch swapped: still a right tree
        const pair = blank.filter((n) => n.parent === blank[blank.length - 1].parent && n.stage === 2);
        if (pair.length >= 2) {
          const f = { ...pt.solution, [pair[0].k]: pt.solution[pair[1].k], [pair[1].k]: pt.solution[pair[0].k] };
          expect(probTreeOk(pt, f, [])).toBe(true);
          expect(probTreeOk(pt, { ...pt.solution, [pair[0].k]: pt.solution[pair[1].k] }, [])).toBe(false);
        }
      }
  });
  it('pick: exactly the answers', () => {
    for (let k = 0; k < 60; k++) {
      const { pt } = arbreIssues.generate({});
      expect(probTreeOk(pt, {}, [...pt.answers].reverse())).toBe(true);
      expect(probTreeOk(pt, {}, pt.answers.slice(1))).toBe(false);
    }
  });
  it('the overlay positions match the nodes drawn', () => {
    for (let k = 0; k < 40; k++) {
      const { pt } = arbreCompleter.generate({ blanks: 'tout' });
      const drawn = readTree(pt.svg);
      expect(drawn.problems).toEqual([]);
      for (const n of drawn.nodes) {
        const v = pt.view.nodes.find((x) => x.k === n.k);
        expect([v.x, Math.round(v.y * 10) / 10]).toEqual([n.x, n.y]);
      }
    }
  });
});
