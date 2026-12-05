/**
 * Oracle for ecrireProgramme (geometrie.js): each instruction the pupil can write is read as a sentence and
 * checked against the drawing — the points' coordinates in cm and the elements in colour (data-geo), never
 * the generator's sentence: lengths are measured, right angles and parallels computed, a midpoint or a
 * centre found again. The accepted sentences must say what is in colour; every trap sentence must not.
 */
const { Unparseable, clean } = require('./arith.js');

const EPS = 1e-6;
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const dist = (p, q) => Math.hypot(...sub(p, q));
const cross = (u, v) => u[0] * v[1] - u[1] * v[0];
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const near = (a, b) => Math.abs(a - b) < 1e-6;
const samePt = (p, q) => dist(p, q) < EPS;

function geoOf(html) {
  const m = String(html).match(/data-geo='([^']*)'/);
  if (!m) throw new Unparseable('a drawing without data-geo');
  return JSON.parse(m[1].replace(/&#39;/g, "'"));
}

// An element of the drawing as geometry: a line { p, u }, a segment { p, q }, a circle { c, r }, a point, a polygon
function shapeOf(e, g) {
  const P = (n) => {
    if (!g.pts[n]) throw new Unparseable(`no point ${n}`);
    return g.pts[n];
  };
  switch (e.t) {
    case 'seg':
      return { t: 'seg', p: P(e.a), q: P(e.b) };
    case 'line': {
      const L = e.name ? g.lines[e.name] : { p: P(e.a), dir: e.dir };
      return { t: 'line', p: L.p, u: L.dir, name: e.name };
    }
    case 'circle':
      return { t: 'circle', c: P(e.c), r: e.through ? dist(P(e.c), P(e.through)) : e.r };
    case 'point':
      return { t: 'point', name: e.a, p: P(e.a) };
    case 'poly':
      return { t: 'poly', v: e.v.map(P), names: e.v.join('') };
    default:
      return null; // marks: right angles, lengths, ticks
  }
}

const onLine = (pt, L) => Math.abs(cross(L.u, sub(pt, L.p))) / Math.hypot(...L.u) < EPS;
const lineOf = (a, b) => ({ p: a, u: sub(b, a) });

// Does the sentence say exactly what is in colour? → null or why not
function says(sentence, html) {
  const g = geoOf(html);
  const cur = g.cur.map((e) => shapeOf(e, g)).filter(Boolean);
  const old = g.old.map((e) => shapeOf(e, g)).filter(Boolean);
  const P = (n) => g.pts[n];
  const t = clean(sentence).replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  const one = (type) => {
    const xs = cur.filter((s) => s.t === type);
    return xs.length === 1 && cur.length === 1 ? xs[0] : null;
  };
  const segIs = (s, a, b) =>
    s && P(a) && P(b) && ((samePt(s.p, P(a)) && samePt(s.q, P(b))) || (samePt(s.p, P(b)) && samePt(s.q, P(a))));
  // a line named in the sentence: (AB) through two points, (d) by its name
  const named = (w) => {
    let m;
    if ((m = w.match(/^\((\w)(\w)\)$/))) return P(m[1]) && P(m[2]) ? lineOf(P(m[1]), P(m[2])) : null;
    if ((m = w.match(/^\((\w)\)$/))) return g.lines[m[1]] ? { p: g.lines[m[1]].p, u: g.lines[m[1]].dir } : null;
    return null;
  };
  // the last line drawn before this step (« cette droite », « elle »)
  const lastLine = old.filter((s) => s.t === 'line' && !s.name).at(-1);
  const opposite = (poly, a, b) => {
    const i = poly.names.indexOf(a);
    const j = poly.names.indexOf(b);
    return i >= 0 && j >= 0 && Math.abs(i - j) === 2;
  };
  let m;
  if ((m = t.match(/^Trace un segment \[(\w)(\w)\] de (\d+) cm$/))) {
    const s = one('seg');
    return segIs(s, m[1], m[2]) && near(dist(P(m[1]), P(m[2])), +m[3]) ? null : 'not the segment in colour';
  }
  if ((m = t.match(/^Trace le segment \[(\w)(\w)\]$/)))
    return segIs(one('seg'), m[1], m[2]) ? null : 'not the segment in colour';
  if ((m = t.match(/^Trace une droite \((\w)\)$/))) {
    const L = one('line');
    return L && L.name === m[1] ? null : 'not the line in colour';
  }
  if ((m = t.match(/^Trace la (perpendiculaire|parallèle) à (\(\w+\)) passant par (\w)$/))) {
    const L = cur.find((s) => s.t === 'line');
    const ref = named(m[2]);
    if (!L || !ref || !P(m[3])) return 'no line in colour';
    if (!onLine(P(m[3]), L)) return `the line does not pass through ${m[3]}`;
    const c = cross(L.u, ref.u);
    const d = dot(L.u, ref.u);
    const ok = m[1] === 'perpendiculaire' ? near(d, 0) : near(c, 0) && !onLine(ref.p, L);
    return ok ? null : `the line is not ${m[1]}`;
  }
  if ((m = t.match(/^Place (?:le|un) point (\w) (.+)$/))) {
    const pt = cur.find((s) => s.t === 'point');
    if (!pt || pt.name !== m[1]) return 'not the point in colour';
    const rest = m[2];
    let k;
    if ((k = rest.match(/^(?:sur cette droite à (\d+) cm de (\w)|à (\d+) cm de (\w) sur cette droite)$/))) {
      const [n, from] = k[1] ? [k[1], k[2]] : [k[3], k[4]];
      return lastLine && onLine(pt.p, lastLine) && P(from) && near(dist(pt.p, P(from)), +n) ? null : 'not there';
    }
    if ((k = rest.match(/^qui n’est pas sur (\(\w\))$/))) return onLine(pt.p, named(k[1])) ? 'it is on the line' : null;
    if ((k = rest.match(/^sur (\(\w\))$/))) return onLine(pt.p, named(k[1])) ? null : 'it is not on the line';
    if ((k = rest.match(/^où elle coupe (\(\w\))$/)))
      return lastLine && onLine(pt.p, lastLine) && onLine(pt.p, named(k[1])) ? null : 'not where they cross';
    if ((k = rest.match(/^au croisement des (diagonales|côtés)$/))) {
      const poly = old.find((s) => s.t === 'poly');
      if (!poly || k[1] !== 'diagonales') return 'not where the diagonals cross';
      const [a, b, c, d] = poly.v;
      return onLine(pt.p, lineOf(a, c)) && onLine(pt.p, lineOf(b, d)) ? null : 'not where the diagonals cross';
    }
    throw new Unparseable(`« ${t} »`);
  }
  if ((m = t.match(/^Place le (milieu|centre) (\w) de \[(\w)(\w)\]$/))) {
    const pt = cur.find((s) => s.t === 'point');
    if (m[1] !== 'milieu') return 'a segment has a midpoint, not a centre';
    const [a, b] = [P(m[3]), P(m[4])];
    return pt && pt.name === m[2] && a && b && samePt(pt.p, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
      ? null
      : 'not the midpoint';
  }
  if ((m = t.match(/^Trace le cercle de centre (\w) (?:qui passe par (\w)|et de rayon (\d+) cm)$/))) {
    const c = one('circle');
    if (!c || !P(m[1]) || !samePt(c.c, P(m[1]))) return 'not the centre';
    const r = m[2] ? (P(m[2]) ? dist(P(m[1]), P(m[2])) : NaN) : +m[3];
    return near(c.r, r) ? null : 'not the radius';
  }
  if (
    (m = t.match(
      /^Trace un (carré|rectangle) (\w{4}) (?:de (\d+) cm de côté|de longueur (\d+) cm et de largeur (\d+) cm)$/
    ))
  ) {
    const poly = one('poly');
    if (!poly || poly.names !== m[2]) return 'not the polygon in colour';
    const v = poly.v;
    const sides = v.map((p, i) => dist(p, v[(i + 1) % 4]));
    const right = v.every((p, i) => near(dot(sub(v[(i + 1) % 4], p), sub(v[(i + 3) % 4], p)), 0));
    if (!right) return 'not a rectangle';
    const square = near(sides[0], sides[1]);
    if (m[1] === 'carré') return square && m[3] && near(sides[0], +m[3]) ? null : 'not that square';
    const [L, l] = [Math.max(...sides), Math.min(...sides)];
    return !square && m[4] && near(L, +m[4]) && near(l, +m[5]) ? null : 'not that rectangle';
  }
  if ((m = t.match(/^Trace (?:la diagonale \[(\w)(\w)\]|les diagonales \[(\w)(\w)\] et \[(\w)(\w)\])$/))) {
    const poly = old.find((s) => s.t === 'poly');
    const pairs = m[1]
      ? [[m[1], m[2]]]
      : [
          [m[3], m[4]],
          [m[5], m[6]],
        ];
    if (!poly || !pairs.every(([a, b]) => opposite(poly, a, b))) return 'not diagonals';
    const segs = cur.filter((s) => s.t === 'seg');
    return segs.length === pairs.length && pairs.every(([a, b]) => segs.some((s) => segIs(s, a, b)))
      ? null
      : 'not the diagonals in colour';
  }
  if (/^Trace (?:la diagonale|les diagonales|le côté|les côtés|une droite|un segment|la droite|le segment) /.test(t))
    return 'the wrong word';
  if (/^Place (?:le centre|le milieu) /.test(t)) return 'the wrong word';
  throw new Unparseable(`« ${t} »`);
}

const PROGRAMME_CHECKS = {
  ecrireProgramme: (e) => {
    for (const [k, st] of e.ss.stages.entries()) {
      const a = st.ask;
      if (a.kind !== 'build') return `stage ${k + 1} is not a build`;
      for (const s of a.answers) {
        // the pills make it
        const words = [...a.pills];
        let rest = s;
        while (rest.length) {
          const p = words.filter((w) => rest === w || rest.startsWith(`${w} `)).sort((x, y) => y.length - x.length)[0];
          if (!p) return `stage ${k + 1}: « ${s} » cannot be made with the pills`;
          words.splice(words.indexOf(p), 1);
          rest = rest.slice(p.length).trimStart();
        }
        const why = says(s, st.html);
        if (why) return `stage ${k + 1}: « ${s} »: ${why}`;
      }
      for (const tr of a.traps || []) {
        if (!String(tr.hint || '').trim()) return `the trap « ${tr.answer} » has no hint`;
        let why;
        try {
          why = says(tr.answer, st.html);
        } catch (err) {
          if (!(err instanceof Unparseable)) throw err;
          why = 'unreadable';
        }
        if (!why) return `stage ${k + 1}: the trap « ${tr.answer} » says what is in colour`;
      }
    }
    return null;
  },
};

module.exports = { PROGRAMME_CHECKS };
