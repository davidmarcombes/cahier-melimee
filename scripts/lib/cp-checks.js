/**
 * CP–CE1 generators drawn as pictures (dizainesCalcul, pointsAlignes, mesurerObjets) — the answer recomputed
 * from the drawing; estimerQuotient (CM1–CM2) — the nearest order of magnitude.
 */
const { num } = require('./arith.js');

const fmtQ = (q) => q.toFixed(1);

// A drawing of mesurerObjets → the object's span and the units' spans, in drawing order
const spans = (svg) => ({
  obj: [...String(svg).matchAll(/data-obj data-x="([\d.]+)" data-w="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]),
  units: [...String(svg).matchAll(/data-u data-x="([\d.]+)" data-w="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]),
});
// Units laid well: the first at the object's start, each one touching the last, the last ending at the object's end
const measuredWell = ({ obj, units }) => {
  if (obj.length !== 1 || !units.length) return false;
  const [x, w] = obj[0];
  let at = x;
  for (const [ux, uw] of units) {
    if (Math.abs(ux - at) > 0.01) return false;
    at = ux + uw;
  }
  return Math.abs(at - (x + w)) < 0.01;
};

const CP_CHECKS = {
  // Measure with objects: compter — the units drawn fill the object end to end and their number is the answer;
  // bien — exactly one row is laid well, the declared one
  mesurerObjets: (e) => {
    if (e.type === 'mcq') {
      const good = e.mcqChoices.map((c) => measuredWell(spans(c)));
      if (good.filter(Boolean).length !== 1) return `${good.filter(Boolean).length} rows measured well`;
      return good[e.mcqAnswer] ? null : `row ${good.indexOf(true)} is the good one, declared ${e.mcqAnswer}`;
    }
    const sp = spans(e.body);
    if (!measuredWell(sp)) return 'the units do not fill the object end to end';
    if (num(e.answers[0]) !== sp.units.length) return `${sp.units.length} units drawn, declared ${e.answers[0]}`;
    const drawn = /<rect data-u/.test(e.body) ? 'cubes' : 'trombones';
    if (!String(e.operation).includes(drawn)) return `the operation does not name the ${drawn} drawn`;
    return null;
  },
  // Estimate a quotient: the declared choice is the nearest to a ÷ b, every other one at least 4 times off
  estimerQuotient: (e) => {
    const m = String(e.operation)
      .replace(/\s/g, '')
      .match(/^(\d+)÷(\d+)$/);
    if (!m) return `operation « ${e.operation} »`;
    const q = Number(m[1]) / Number(m[2]);
    const vals = e.mcqChoices.map((c) => Number(String(c).replace(/\s/g, '')));
    const dist = vals.map((v) => Math.abs(Math.log(v / q)));
    const best = dist.indexOf(Math.min(...dist));
    if (best !== e.mcqAnswer) return `${fmtQ(q)}: nearest ${e.mcqChoices[best]}, declared ${e.mcqChoices[e.mcqAnswer]}`;
    if (dist.some((d, i) => i !== best && d < Math.log(4))) return 'another choice is close too';
    return null;
  },
  // Rods of ten and unit cubes: the drawing shows the first term (rods not added + units), the tens added
  // (orange) or crossed out; the declared answer is the calculation and what is left in the drawing
  dizainesCalcul: (e) => {
    const body = String(e.body || '');
    const rods = (k) => (body.match(new RegExp(`data-rod="${k}"`, 'g')) || []).length;
    const units = (body.match(/data-unit/g) || []).length;
    const m = String(e.operation).match(/^(\d+) ([+−]) (\d+)$/);
    if (!m) return `operation « ${e.operation} »`;
    const [a, op, b] = [Number(m[1]), m[2], Number(m[3])];
    if (b % 10) return 'the second term is not a multiple of 10';
    const first = (rods('a') + rods('out')) * 10 + units;
    if (first !== a) return `the drawing shows ${first}, the operation ${a}`;
    if ((op === '+' ? rods('in') : rods('out')) * 10 !== b)
      return 'the tens added / taken away are not the second term';
    const left = (rods('a') + rods('in')) * 10 + units;
    const res = op === '+' ? a + b : a - b;
    if (left !== res) return `the drawing leaves ${left}, the calculation gives ${res}`;
    if (num(e.answers[0]) !== res) return `${e.operation} = ${res}, declared ${e.answers[0]}`;
    return null;
  },
  // Five points: exactly one triple within 1.5 px of a line, every other triple at least 8 px off
  pointsAlignes: (e) => {
    const pts = {};
    for (const m of String(e.body).matchAll(/data-p="([A-G])" cx="(-?[\d.]+)" cy="(-?[\d.]+)"/g))
      pts[m[1]] = [+m[2], +m[3]];
    const L = Object.keys(pts).sort();
    if (L.length < 4) return `${L.length} points`;
    const off = (p, q, r) =>
      Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / Math.hypot(q[0] - p[0], q[1] - p[1]);
    const aligned = [];
    const out = [];
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++)
        for (let k = j + 1; k < L.length; k++) {
          // the largest distance of a point to the line through the other two
          const [p, q, r] = [pts[L[i]], pts[L[j]], pts[L[k]]];
          const d = Math.max(off(p, q, r), off(q, r, p), off(r, p, q));
          const t = `${L[i]}, ${L[j]}, ${L[k]}`;
          if (d < 3) aligned.push(t);
          else if (d < 8) out.push(`${t} almost aligned (${d.toFixed(1)} px)`);
        }
    if (aligned.length !== 1) out.push(`${aligned.length} aligned triples`);
    else if (e.mcqChoices[e.mcqAnswer] !== aligned[0])
      out.push(`aligned: ${aligned[0]}, declared ${e.mcqChoices[e.mcqAnswer]}`);
    if (new Set(e.mcqChoices).size !== e.mcqChoices.length) out.push('two choices are the same');
    return out.length ? out.join('; ') : null;
  },
};

module.exports = { CP_CHECKS };
