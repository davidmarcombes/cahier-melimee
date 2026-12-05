import { describe, it, expect } from 'vitest';
import { tokens, evaluate, show, calcPad } from '../src/assets/js/modules/calculator.js';

const run = (expr) => show(evaluate(tokens(expr)));
const press = (keys) => {
  const c = calcPad();
  for (const k of keys) c.calcKey(k);
  return c;
};

describe('calculatrice', () => {
  it('computes × ÷ before + −, with a decimal comma', () => {
    expect(run('2+3×4')).toBe('14');
    expect(run('12×37')).toBe('444');
    expect(run('7,5+2,25')).toBe('9,75');
    expect(run('10−4−3')).toBe('3');
    expect(run('100÷4÷5')).toBe('5');
    expect(run('5−8')).toBe('−3');
    expect(run('1000000×3')).toBe('3 000 000');
  });

  it('refuses a calculation that does not read', () => {
    expect(tokens('12×')).toBeNull();
    expect(tokens('×3')).toBeNull();
    expect(Number.isNaN(evaluate(tokens('4÷0')))).toBe(true);
  });

  it('gives the remainder of a division of whole numbers', () => {
    const c = press(['1', '3', '0', '÷', '5', '0', '=']);
    expect(c.calcResult).toBe('2,6');
    expect(c.calcRest).toBe('soit 2, reste 30');
    expect(press(['1', '0', '0', '÷', '4', '=']).calcRest).toBe('');
  });

  it('goes on from a result with a sign, starts again with a digit', () => {
    const c = press(['6', '×', '7', '=', '+', '1', '=']);
    expect(c.calcResult).toBe('43');
    expect(press(['6', '×', '7', '=', '2']).calcExpr).toBe('2');
  });

  it('keeps one sign between numbers and one comma per number', () => {
    expect(press(['5', '+', '×', '2']).calcExpr).toBe('5×2');
    expect(press([',', '5', ',', '1']).calcExpr).toBe('0,51');
    expect(press(['4', '÷', '0', '=']).calcResult).toMatch(/Erreur/);
  });

  it('takes the keyboard while open, never from an answer box', () => {
    const c = calcPad();
    const key = (k, target = { matches: () => false, isContentEditable: false }) =>
      c.calcKeydown({ key: k, target, preventDefault() {} });
    key('7');
    expect(c.calcExpr).toBe('');
    c.calcOpen = true;
    for (const k of ['1', '2', '*', '3', 'Enter']) key(k);
    expect(c.calcResult).toBe('36');
    key('Escape');
    expect(c.calcExpr).toBe('');
    key('4', { matches: () => true, isContentEditable: false });
    expect(c.calcExpr).toBe('');
  });

  it('sends a number only', () => {
    expect(press(['1', '3', '0', '÷', '5', '0', '=']).calcCanSend).toBe(true);
    expect(press(['4', '÷', '0', '=']).calcCanSend).toBe(false);
    expect(press(['4', '+']).calcCanSend).toBe(false);
  });
});
