import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const lib = require('../src/assets/js/manipulations.js');
const G = require('../src/assets/js/generators/index.js');

describe('manipulations.js helpers', () => {
  it('canon: French decimals without useless zeros', () => {
    expect(lib.canon('003,450')).toBe('3,45');
    expect(lib.canon('3 450')).toBe('3450');
    expect(lib.canon('0,0')).toBe('0');
    expect(lib.canon('abc')).toBeNull();
  });

  it('gnRead: a missing 0 between the digits and the comma is a gap', () => {
    // 3 | 4 | _ , _  → 34? no: the units cell is empty
    expect(lib.gnRead(['3', '4', null, null], 2)).toEqual({ value: null, gaps: [2] });
    expect(lib.gnRead(['3', '4', '0', null], 2).value).toBe('340');
    // 0,07: units and tenths must hold a 0
    expect(lib.gnRead([null, null, '7'], 0).gaps).toEqual([0, 1]);
    expect(lib.gnRead(['0', '0', '7'], 0).value).toBe('0,07');
  });

  it('glisse-nombre: sliding the digits by the power gives the answer', () => {
    for (let k = 0; k < 200; k++) {
      const { gn } = G.glisseNombre.generate({ op: 'both', pows: [1, 2, 3], decimals: 2 });
      const p = gn.op.replace(/\D/g, '').length - 1;
      const cells = lib.gnCells(gn, gn.op.startsWith('×') ? -p : p, []);
      const { gaps } = lib.gnRead(cells, gn.comma);
      expect(lib.gnRead(lib.gnCells(gn, gn.op.startsWith('×') ? -p : p, gaps), gn.comma).value).toBe(
        lib.canon(gn.answer)
      );
    }
  });

  it('conversion: the comma after the unit asked gives the answer', () => {
    for (let k = 0; k < 200; k++) {
      const { gn } = G.tableauConversion.generate({ decimals: 2 });
      const comma = gn.cols.indexOf(gn.to);
      const { gaps } = lib.gnRead(lib.gnCells(gn, 0, []), comma);
      expect(lib.gnRead(lib.gnCells(gn, 0, gaps), comma).value).toBe(lib.canon(gn.answer));
    }
  });

  it('partage: done only when shared fairly with less than one round left', () => {
    const pa = { mode: 'partage', total: 14, n: 3 };
    expect(lib.paState(pa, [4, 4, 4], 0)).toMatchObject({ pile: 2, done: true, answers: ['4', '2'] });
    expect(lib.paState(pa, [4, 4, 3], 0).done).toBe(false);
    expect(lib.paState(pa, [3, 3, 3], 0).done).toBe(false);
    expect(lib.paState({ mode: 'groupes', total: 23, k: 6 }, [], 3)).toMatchObject({
      pile: 5,
      done: true,
      answers: ['3', '5'],
    });
  });

  it('array-grid: rows go across; any rectangle of the area', () => {
    expect(lib.agOk({ mode: 'build', rows: 3, cols: 5 }, 3, 5, '15')).toBe(true);
    expect(lib.agOk({ mode: 'build', rows: 3, cols: 5 }, 5, 3, '15')).toBe(false);
    expect(lib.agOk({ mode: 'area', area: 12, min: 2 }, 2, 6, '')).toBe(true);
    expect(lib.agOk({ mode: 'area', area: 12, min: 2 }, 1, 12, '')).toBe(false);
  });

  it('prop-table: wrong cells and wrong operators are both reported', () => {
    const pr = { answers: { '1,1': '12' }, arrows: [{ from: 0, to: 1, op: '× 2', blank: true }], coef: null };
    expect(lib.propCheck(pr, { '1,1': '12' }, { 0: '× 2' })).toEqual({ cells: [], arrows: [] });
    expect(lib.propCheck(pr, { '1,1': '11' }, { 0: '× 3' })).toEqual({ cells: ['1,1'], arrows: [0] });
    expect(lib.applyOp('÷ 4', 10)).toBe(2.5);
  });
});
