/**
 * report-cotes (perimeters « au compas »): the figures' sides are read from their vertices — each must be a
 * whole number of cm — and the answer worked out again: the longer perimeter (A, B or « = ») or the
 * perimeter itself (mesurer). The line under the drawing must hold the longest perimeter, and the ruler reach
 * its end. rcProblem(rc) → null | what is wrong
 */
const W = 320;
const X0 = 22;

function perimeterOf(pts) {
  let per = 0;
  for (let i = 0; i < pts.length; i++) {
    const [p, q] = [pts[i], pts[(i + 1) % pts.length]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (Math.abs(d - Math.round(d)) > 1e-9 || d < 1) return { error: `side ${i} is ${d} cm` };
    per += Math.round(d);
  }
  return { per };
}

function rcProblem(rc) {
  if (!rc || !Array.isArray(rc.figs) || !rc.figs.length) return 'no figures';
  if (!(rc.k > 0)) return 'no scale';
  const pers = [];
  for (const f of rc.figs) {
    if (!Array.isArray(f.pts) || f.pts.length < 3) return 'a figure with fewer than 3 vertices';
    const r = perimeterOf(f.pts);
    if (r.error) return r.error;
    if (r.per * rc.k > W - X0 - 6) return `a perimeter of ${r.per} cm does not fit on the line`;
    pers.push(r.per);
  }
  if (rc.mode === 'comparer') {
    if (rc.figs.length !== 2) return 'comparer needs two figures';
    const want = pers[0] === pers[1] ? '=' : pers[0] > pers[1] ? 'A' : 'B';
    return rc.answer === want ? null : `perimeters ${pers.join(' / ')}: the answer is ${want}, not ${rc.answer}`;
  }
  if (rc.mode === 'mesurer') {
    if (rc.figs.length !== 1) return 'mesurer needs one figure';
    if (pers[0] > Math.floor((W - 10 - X0) / rc.k)) return 'the ruler is shorter than the perimeter';
    return Number(rc.answer) === pers[0] ? null : `the perimeter is ${pers[0]} cm, not ${rc.answer}`;
  }
  return `unknown mode ${rc.mode}`;
}

module.exports = { rcProblem, perimeterOf };
