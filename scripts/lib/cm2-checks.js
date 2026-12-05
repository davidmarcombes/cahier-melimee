/**
 * Oracle for the CM2 depth generators (2026-11-24): estimerProduit (the nearest size of a × b),
 * proportionnelOuPas (each table read back: one ratio or not), diviseursTile (divisors / common divisors /
 * common multiples from the title's numbers), aireTriangle (the legs read from the drawing), volumePave (the
 * box's lengths from the drawing and the text), diagrammeTexte (the text read: numbers and relations).
 * Each check reads what the pupil sees. (item) → null | error.
 */
const { Unparseable, clean, num, same } = require('./arith.js');

const sorted = (xs) => [...xs].sort((a, b) => a - b).join(',');
const NUMBER_WORDS = { deux: 2, trois: 3, quatre: 4 };

const UNIT_WORDS = {
  dizaines: 10,
  centaines: 100,
  milliers: 1000,
  'dizaines de mille': 10000,
  'centaines de mille': 100000,
  millions: 1000000,
};
const unitOf = (w) => {
  const v = UNIT_WORDS[w.trim()];
  if (!v) throw new Unparseable(`unit « ${w} »`);
  return v;
};

// A whole number's French name, traditional spelling (hyphens under a hundred, « et un », « cents » and
// « quatre-vingts » with an s only at the end of the number or before « millions », « mille » invariable)
const FR = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' ');
const DIZ = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
function frBelow100(n) {
  if (n < 17) return FR[n];
  if (n < 20) return `dix-${FR[n - 10]}`;
  const [t, u] = [Math.floor(n / 10), n % 10];
  if (t === 7 || t === 9) {
    const base = t === 7 ? 'soixante' : 'quatre-vingt';
    return t === 7 && u === 1 ? 'soixante et onze' : `${base}-${frBelow100(10 + u)}`;
  }
  if (t === 8) return u ? `quatre-vingt-${FR[u]}` : 'quatre-vingts';
  return u === 0 ? DIZ[t] : u === 1 ? `${DIZ[t]} et un` : `${DIZ[t]}-${FR[u]}`;
}
function frBelow1000(n, last) {
  const [c, r] = [Math.floor(n / 100), n % 100];
  const tail = r ? frBelow100(r) : '';
  const head = c === 0 ? '' : c === 1 ? 'cent' : `${FR[c]} cent${!r && last ? 's' : ''}`;
  let w = [head, tail].filter(Boolean).join(' ');
  if (!last) w = w.replace(/quatre-vingts$/, 'quatre-vingt');
  return w;
}
function frName(n) {
  if (n === 0) return 'zéro';
  const [m, k, u] = [Math.floor(n / 1e6), Math.floor(n / 1000) % 1000, n % 1000];
  const out = [];
  // before « millions » (a noun) « cents » / « quatre-vingts » keep their s; before « mille » they do not
  if (m) out.push(m === 1 ? 'un million' : `${frBelow1000(m, true)} millions`);
  if (k) out.push(k === 1 ? 'mille' : `${frBelow1000(k, false)} mille`);
  if (u) out.push(frBelow1000(u, true));
  return out.join(' ');
}

// The time an analog clock shows, read from its hands (data-hand h / m: angles from 12 o'clock), and how
// one says it: « trois heures et quart », « quatre heures moins le quart », « midi et demi »
function clockOf(html) {
  const hand = (k) => {
    const m = String(html).match(
      new RegExp(`<line data-hand="${k}" x1="([\\d.]+)" y1="([\\d.]+)" x2="([\\d.]+)" y2="([\\d.]+)"`)
    );
    if (!m) throw new Unparseable(`no ${k} hand`);
    const [x1, y1, x2, y2] = m.slice(1).map(Number);
    return ((Math.atan2(x2 - x1, y1 - y2) * 180) / Math.PI + 360) % 360;
  };
  const minute = Math.round(hand('m') / 6) % 60;
  const hour = Math.round((hand('h') - minute / 2) / 30) % 12 || 12;
  return {
    hour,
    minute,
    day: /aria-label="Le jour"/.test(html) ? true : /aria-label="La nuit"/.test(html) ? false : null,
  };
}
function timeInWords({ hour, minute, day }) {
  const name = (k) => {
    if (k === 12) {
      if (day === null) throw new Unparseable('noon or midnight without the sky');
      return day ? 'midi' : 'minuit';
    }
    return k === 1 ? 'une heure' : `${FR[k]} heures`;
  };
  const after = (hour % 12) + 1;
  const SAY = { 5: 'cinq', 10: 'dix', 15: 'quart', 20: 'vingt', 25: 'vingt-cinq' };
  if (minute === 0) return name(hour);
  if (minute === 30) return `${name(hour)} et ${hour === 12 ? 'demi' : 'demie'}`;
  if (minute === 15) return `${name(hour)} et quart`;
  if (minute < 30) return `${name(hour)} ${SAY[minute]}`;
  if (minute === 45) return `${name(after)} moins le quart`;
  return `${name(after)} moins ${SAY[60 - minute]}`;
}

const CM2_CHECKS = {
  // the time the clock's hands show, said in words: the one sentence accepted, made of the pills
  heureEnMots: (e) => {
    const st = e.ss.stages[0];
    const want = `Il est ${timeInWords(clockOf(st.html))}`;
    if (st.ask.answers.length !== 1 || st.ask.answers[0] !== want)
      return `the clock says « ${want} », accepted « ${st.ask.answers} »`;
    // some pills, in some order, make it; others are left as look-alikes
    const make = (rest, used) =>
      !rest
        ? used.length < st.ask.pills.length
        : st.ask.pills.some(
            (p, k) =>
              !used.includes(k) &&
              (rest === p || rest.startsWith(`${p} `)) &&
              make(rest.slice(p.length).trim(), [...used, k])
          );
    return make(want, []) ? null : `the pills cannot make « ${want} » with a look-alike left`;
  },
  // the number shown, written in words with the pills: the one spelling accepted, every word of it a pill
  ecrireEnLettres: (e) => {
    const st = e.ss.stages[0];
    const n = num(clean(st.html).replace(/[\s\u00a0]/g, ''));
    const want = frName(n);
    if (st.ask.answers.length !== 1 || st.ask.answers[0] !== want)
      return `${n} is « ${want} », accepted « ${st.ask.answers} »`;
    const left = [...st.ask.pills];
    for (const w of want.split(' ')) {
      const i = left.indexOf(w);
      if (i < 0) return `no pill « ${w} » for « ${want} »`;
      left.splice(i, 1);
    }
    return left.length ? null : 'no look-alike pill';
  },
  // a whole number framed by two consecutive multiples of the unit the title names
  encadrerEntier: (e) => {
    const m = clean(e.title).match(/entre deux (.+) consécutifs$/);
    if (!m) throw new Unparseable(`title « ${clean(e.title)} »`);
    const u = unitOf(m[1]);
    const n = num(clean(e.bounding.number));
    const [lo, hi] = e.bounding.answers.map((a) => num(clean(a)));
    if (n % u === 0) return `${n} is a multiple of ${u}`;
    return lo % u === 0 && hi - lo === u && lo < n && n < hi ? null : `${lo} < ${n} < ${hi} is not a frame in ${m[1]}`;
  },
  // a fraction between two consecutive whole numbers
  encadrerFraction: (e) => {
    const v = num(e.bounding.number);
    const [lo, hi] = e.bounding.answers.map(num);
    return Number.isInteger(lo) && hi === lo + 1 && lo < v && v < hi
      ? null
      : `${e.bounding.number} is not between ${lo} and ${hi}`;
  },
  // the fraction the title asks for (n/d or « a + b/d ») is the answer, on a graduation of the line
  placerFractionDroite: (e) => {
    const m = clean(e.title).match(/^Place (?:(\d+) \+ )?(\d+)\/(\d+) sur/);
    if (!m) throw new Unparseable(`title « ${clean(e.title)} »`);
    const d = Number(m[3]);
    const want = (m[1] ? Number(m[1]) : 0) + Number(m[2]) / d;
    const v = num(e.answers[0]);
    if (!same(v, want)) return `the title asks ${want}, the answer is ${v}`;
    const { min, max, step, subdivisions } = e.nl;
    if (subdivisions !== d || step !== 1) return `the line is cut in ${subdivisions}, not ${d}`;
    return v > min && v < max && same(Math.round(v * d), v * d) ? null : `${v} is not on the line`;
  },
  // decimals on a line: read — the point is the answer; place — the title's number is the answer; both on
  // a graduation strictly inside (min + i × step / 10); estimate — the number lies on the line
  droiteDecimaux: (e) => {
    const nl = e.nl;
    const v = num(e.answers[0]);
    if (nl.mode === 'estimate') {
      const m = clean(e.title).match(/^Place ([\d,]+) à peu près/);
      if (!m || !same(num(m[1]), v)) return `the title asks « ${clean(e.title)} », the answer is ${v}`;
      return v > nl.min && v < nl.max ? null : `${v} is off the line`;
    }
    const tick = nl.step / (nl.subdivisions || 1);
    const at = (v - nl.min) / tick;
    if (!(v > nl.min && v < nl.max) || Math.abs(at - Math.round(at)) > 1e-6) return `${v} is not on a graduation`;
    if (nl.mode === 'read') return same(nl.value, v) ? null : `the point is at ${nl.value}, the answer ${v}`;
    const m = clean(e.title).match(/^Place ([\d,]+) sur/);
    return m && same(num(m[1]), v) ? null : `the title asks « ${clean(e.title)} », the answer is ${v}`;
  },
  // a fraction read on a line cut in d: the point's value, written in d-ths (the body names them)
  droiteFractionsLire: (e) => {
    const nl = e.nl;
    const m = String(e.answers[0]).match(/^(\d+)\/(\d+)$/);
    if (!m) throw new Unparseable(`answer « ${e.answers[0]} »`);
    const d = Number(m[2]);
    if (d !== nl.subdivisions || nl.step !== 1) return `the line is cut in ${nl.subdivisions}, the answer in ${d}`;
    return same(Number(m[1]) / d, nl.value) && nl.value > nl.min && nl.value < nl.max
      ? null
      : `the point is at ${nl.value}, the answer ${e.answers[0]}`;
  },
  // big numbers on a line: 10 steps from a round start, the point on a graduation strictly inside, the
  // number asked in the title (place) is the answer
  droiteGrandsNombres: (e) => {
    const nl = e.nl;
    const tick = nl.step / (nl.subdivisions || 1);
    const v = num(e.answers[0]);
    if (nl.max - nl.min !== 10 * nl.step) return `the line is ${nl.max - nl.min} long, steps of ${nl.step}`;
    if (!(v > nl.min && v < nl.max) || !Number.isInteger((v - nl.min) / tick)) return `${v} is not on a graduation`;
    if (nl.mode === 'read' && nl.value !== v) return `the point is at ${nl.value}, the answer ${v}`;
    if (nl.mode === 'place') {
      const m = clean(e.title).match(/^Place ([\d ]+) sur/);
      if (!m || num(m[1].trim()) !== v) return `the title asks « ${clean(e.title)} », the answer is ${v}`;
    }
    return null;
  },
  // units of numeration: how many units of a kind in a number, a change of unit, numbers between two bounds
  unitesNumeration: (e) => {
    const t = clean(e.title);
    let m;
    if ((m = t.match(/^Combien de (.+) y a-t-il dans ([\d ]+) \?$/))) {
      const want = Math.floor(num(m[2].trim()) / unitOf(m[1]));
      return same(num(e.answers[0]), want) ? null : `${want}, declared ${e.answers[0]}`;
    }
    if (/^Change d’unité/.test(t)) {
      const op = clean(e.operation).replace(/__/g, ' ').replace(/\s+/g, ' ');
      const k = op.match(/^(\d+) (.+?) = \? (.+)$/);
      if (!k) throw new Unparseable(`operation « ${op} »`);
      const want = (Number(k[1]) * unitOf(k[2])) / unitOf(k[3]);
      return same(num(e.answers[0]), want) ? null : `${want}, declared ${e.answers[0]}`;
    }
    if ((m = t.match(/^Touche les nombres compris entre ([\d ]+) et ([\d ]+)\.$/))) {
      const [lo, hi] = [num(m[1].trim()), num(m[2].trim())];
      const good = e.tiles.map((x, i) => (num(clean(x)) > lo && num(clean(x)) < hi ? i : -1)).filter((i) => i >= 0);
      return sorted(good) === sorted(e.tileAnswers) && good.length
        ? null
        : `between: ${good}, declared ${e.tileAnswers}`;
    }
    throw new Unparseable(`title « ${t} »`);
  },

  // the declared choice is the nearest size to a × b, every other one ten times away or more
  estimerProduit: (e) => {
    const m = clean(e.operation)
      .replace(/\s/g, '')
      .match(/^(\d+)×(\d+)$/);
    if (!m) throw new Unparseable(`operation « ${e.operation} »`);
    const p = Number(m[1]) * Number(m[2]);
    const vals = e.mcqChoices.map((c) => Number(String(c).replace(/\s/g, '')));
    const dist = vals.map((v) => Math.abs(Math.log(v / p)));
    const best = dist.indexOf(Math.min(...dist));
    if (best !== e.mcqAnswer) return `${p}: nearest ${e.mcqChoices[best]}, declared ${e.mcqChoices[e.mcqAnswer]}`;
    if (dist.some((d, i) => i !== best && d < Math.log(4))) return 'another choice is close too';
    return null;
  },
  // a table is proportional when the second row is the first times one number; both boxes used
  proportionnelOuPas: (e) => {
    const label = Object.fromEntries(e.categories.map((c) => [c.id, clean(c.label)]));
    for (const it of e.items) {
      const rows = [...String(it.html).matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) =>
        [...r[1].matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((c) => num(c[1]))
      );
      if (rows.length !== 2 || rows[0].length < 3 || rows[0].length !== rows[1].length)
        throw new Unparseable('a table is not 2 rows of values');
      const k = rows[1][0] / rows[0][0];
      const prop = rows[0].every((x, i) => same(rows[1][i], x * k));
      const want = prop ? /^✅ Proportionnel/ : /Pas proportionnel/;
      if (!want.test(label[it.cat]))
        return `a table (${rows.map((r) => r.join(' ')).join(' / ')}) filed in « ${label[it.cat]} »`;
    }
    const cats = new Set(e.items.map((i) => i.cat));
    return cats.size === e.categories.length ? null : 'a box with nothing in it';
  },
  // the tiles to tap, from the title alone
  diviseursTile: (e) => {
    const t = clean(e.title);
    const nums = (t.match(/\d+/g) || []).map(Number);
    let ok;
    if (/^Touche tous les diviseurs de/.test(t)) ok = (x) => nums[0] % x === 0;
    else if (/^Touche les diviseurs communs/.test(t)) ok = (x) => nums[0] % x === 0 && nums[1] % x === 0;
    else if (/^Touche les multiples communs/.test(t))
      ok = (x) => x % nums[0] === 0 && x % nums[1] === 0 && x <= nums[2];
    else throw new Unparseable(`title « ${t} »`);
    const tiles = e.tiles.map(num);
    const good = tiles.map((x, i) => (ok(x) ? i : -1)).filter((i) => i >= 0);
    if (sorted(good) !== sorted(e.tileAnswers)) return `right tiles ${good}, declared ${e.tileAnswers}`;
    if (/^Touche tous les diviseurs/.test(t)) {
      const all = Array.from({ length: nums[0] }, (_, i) => i + 1).filter((d) => nums[0] % d === 0);
      if (all.some((d) => !tiles.includes(d))) return `a divisor of ${nums[0]} is not on a tile`;
    }
    if (/communs/.test(t) && /diviseurs/.test(t)) {
      const all = Array.from({ length: nums[0] }, (_, i) => i + 1).filter(
        (d) => nums[0] % d === 0 && nums[1] % d === 0
      );
      if (all.some((d) => !tiles.includes(d))) return 'a common divisor is not on a tile';
    }
    return good.length && good.length < tiles.length ? null : 'nothing to tap, or everything';
  },
  // the legs from the drawing (data-tri, and the polygon: a right angle at a corner, sides along the grid)
  aireTriangle: (e) => {
    const svg = String(e.body);
    const m = svg.match(/data-tri="(\d+),(\d+)"/);
    const pts = (svg.match(/<polygon points="([^"]+)"/) || [])[1];
    if (!m || !pts) throw new Unparseable('no triangle');
    const P = pts.split(' ').map((p) => p.split(',').map(Number));
    const U = 22;
    const xs = [...new Set(P.map((p) => p[0]))];
    const ys = [...new Set(P.map((p) => p[1]))];
    if (P.length !== 3 || xs.length !== 2 || ys.length !== 2) return 'not a right triangle with sides along the grid';
    const a = Math.abs(xs[0] - xs[1]) / U;
    const b = Math.abs(ys[0] - ys[1]) / U;
    if (a !== Number(m[1]) || b !== Number(m[2])) return `drawn ${a} × ${b}, data says ${m[1]} × ${m[2]}`;
    const area = (a * b) / 2;
    return same(num(e.answers[0]), area) ? null : `the area is ${area}, declared ${e.answers[0]}`;
  },
  // the box: its three lengths written on the drawing (or the volume in the text and the « ? »)
  volumePave: (e) => {
    const svg = String(e.body);
    const box = (svg.match(/data-box="(\d+),(\d+),(\d+)"/) || []).slice(1).map(Number);
    if (box.length !== 3) throw new Unparseable('no box');
    const written = [...svg.matchAll(/>(\d+|\?) cm<|>\?</g)].map((x) => x[0]);
    const lens = [...svg.matchAll(/>(\d+) cm</g)].map((x) => Number(x[1]));
    const op = clean(e.operation);
    if (/hauteur/.test(op)) {
      const V = num((clean(svg.replace(/<svg[\s\S]*<\/svg>/, '')).match(/(\d[\d ]*) cm³/) || [])[1]);
      if (lens.length !== 2 || !written.some((w) => w.includes('?')))
        return 'two lengths and a « ? » should be written';
      const h = V / (lens[0] * lens[1]);
      return same(num(e.answers[0]), h) ? null : `the height is ${h}, declared ${e.answers[0]}`;
    }
    if (lens.length !== 3) return `${lens.length} lengths written`;
    if (sorted(lens) !== sorted(box)) return `written ${lens}, drawn ${box}`;
    const V = lens[0] * lens[1] * lens[2];
    return same(num(e.answers[0]), V) ? null : `the volume is ${V}, declared ${e.answers[0]}`;
  },
  // the text read: two numbers given, a third « N de plus / moins que de X », a fourth « deux fois plus / moins
  // de Y que de Z »; the bars to build are those values, buildable on the chart
  diagrammeTexte: (e) => {
    const t = clean((String(e.body).match(/<p data-texte>([\s\S]*?)<\/p>/) || [])[1] || '').replace(/\s+/g, ' ');
    if (!t) throw new Unparseable('no text');
    const names = e.bc.labels.map((l) => clean(l).replace(/^\S+\s/, ''));
    const val = {};
    const m1 = t.match(/on a compté (\d+) (.+?) et (\d+) (.+?)\. /);
    if (!m1) throw new Unparseable(`« ${t} »`);
    val[m1[2]] = Number(m1[1]);
    val[m1[4]] = Number(m1[3]);
    const m2 = t.match(/Il y a (\d+) (.+?) de (plus|moins) que (?:de |d’)(.+?)(?:,|\.)/);
    if (!m2 || !(m2[4] in val)) throw new Unparseable(`relation in « ${t} »`);
    val[m2[2]] = val[m2[4]] + (m2[3] === 'plus' ? 1 : -1) * Number(m2[1]);
    const m3 = t.match(/(\w+) fois (plus|moins) (?:de |d’)(.+?) que (?:de |d’)(.+?)\./);
    if (m3) {
      const k = NUMBER_WORDS[m3[1]];
      if (!k || !(m3[4] in val)) throw new Unparseable(`« ${m3[0]} »`);
      val[m3[3]] = m3[2] === 'plus' ? val[m3[4]] * k : val[m3[4]] / k;
    }
    const out = [];
    names.forEach((n, i) => {
      if (!(n in val)) out.push(`the text says nothing of ${n}`);
      else if (!same(val[n], e.bc.values[i])) out.push(`${n}: the text gives ${val[n]}, the bar ${e.bc.values[i]}`);
      if (e.bc.values[i] % e.bc.yStep || e.bc.values[i] > e.bc.yMax || e.bc.values[i] <= 0)
        out.push(`${e.bc.values[i]} cannot be built`);
    });
    return out.length ? out.join('; ') : null;
  },
};

module.exports = { CM2_CHECKS };
