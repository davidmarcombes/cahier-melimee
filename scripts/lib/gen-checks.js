/**
 * Per-generator answer checks for the oracle (scripts/check-answers.js), tested by
 * tests/gen-checks.test.js on real draws and on corrupted answers.
 */
const { Unparseable, clean, tokenize, evaluate, num, same, fmt, checkEquation } = require('./arith.js');
const { boardProblems } = require('./grid-board.js');
const { readShape, shapeNames, codeProblems, angles, turned, targetOf, readAngle, angleKind } = require('./shapes.js');
const { readChance, readEvent, tileColour, countOf } = require('./hasard.js');
const { readTensFrame, readDie, readBalance } = require('./manipulations.js');
const { CUBE_CHECKS } = require('./cubes.js');
const { AREA_CHECKS } = require('./aires.js');
const { SOLID_CHECKS } = require('./solides.js');
const { SPACE_CHECKS } = require('./espace.js');
const { PLAN_CHECKS } = require('./plans.js');
const { HISTOIRE_CHECKS } = require('./histoires.js');
const { LECTURE_CHECKS } = require('./lecture.js');
const { CM2_CHECKS } = require('./cm2-checks.js');
const { ARBRE_CHECKS } = require('./arbres.js');
const { MANIP_CHECKS } = require('./manips.js');
const { FORME_GS_CHECKS } = require('./formes-gs.js');
const { CP_CHECKS } = require('./cp-checks.js');
const { PROGRAMME_CHECKS } = require('./programmes.js');

// Generated exercises whose answer is not an "operation = ?" the type checks can read. Each check
// recomputes the answer from what the pupil SEES (title, labels, tiles, rule text) — never from
// the generator's own helpers, which would only re-run the same code. (item, params) → null | error

const strongOf = (html) => {
  const m = String(html || '').match(/<strong>([^<]+)<\/strong>/);
  if (!m) throw new Unparseable('no <strong> value');
  return num(m[1]);
};

const ROMAN = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];
const toRoman = (n) =>
  ROMAN.reduce((s, [v, r]) => {
    while (n >= v) {
      s += r;
      n -= v;
    }
    return s;
  }, '');
const fromRoman = (s) => {
  const val = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = val[s[i]];
    if (!v) throw new Unparseable('roman ' + s);
    total += v < (val[s[i + 1]] || 0) ? -v : v;
  }
  if (toRoman(total) !== s) return NaN; // not in canonical form (IIII, VX…)
  return total;
};

// Venn labels as displayed → predicate
function vennRule(label) {
  const l = clean(label).toLowerCase();
  let m;
  if (l === 'nombre pair') return (n) => n % 2 === 0;
  if (l === 'nombre impair') return (n) => n % 2 !== 0;
  if (l === 'nombre premier')
    return (n) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d);
  if ((m = l.match(/^multiple de (\d+)$/))) return (n) => n % Number(m[1]) === 0;
  if ((m = l.match(/^diviseur de (\d+)$/))) return (n) => n > 0 && Number(m[1]) % n === 0;
  if ((m = l.match(/^inférieur à (\d+)$/))) return (n) => n < Number(m[1]);
  if ((m = l.match(/^supérieur à (\d+)$/))) return (n) => n > Number(m[1]);
  throw new Unparseable('venn label ' + label);
}

// "🍉 🍉 + 🍉 🍉 🍉 🍉" → "2 + 4": each operand made of repeated symbols becomes its count
function countSymbols(operation) {
  return String(operation)
    .split(/\s*([+−\-×÷:=])\s*/)
    .map((part, i) => {
      if (i % 2 === 1 || /^[0-9 ,?]+$/.test(part.trim())) return part;
      return String(part.trim().split(/\s+/).filter(Boolean).length);
    })
    .join(' ');
}

// French number words → number, strict (one « mille », known words only): « quatre-vingt-trois
// mille soixante-trois » → 83063. Written independently of the generators' number-to-words.
const WORDS = {
  zéro: 0,
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
  treize: 13,
  quatorze: 14,
  quinze: 15,
  seize: 16,
  vingt: 20,
  vingts: 20,
  trente: 30,
  quarante: 40,
  cinquante: 50,
  soixante: 60,
};
function wordsToNumber(text) {
  const words = clean(text)
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((w) => w && w !== 'et');
  let total = 0,
    cur = 0,
    thousands = false;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === 'mille') {
      if (thousands) throw new Unparseable('two « mille » in ' + text);
      thousands = true;
      total = (cur || 1) * 1000;
      cur = 0;
    } else if (w === 'cent' || w === 'cents') cur = (cur || 1) * 100;
    else if ((w === 'vingt' || w === 'vingts') && words[i - 1] === 'quatre') cur += 80 - 4;
    else if (w in WORDS) cur += WORDS[w];
    else throw new Unparseable('word ' + w);
  }
  return total + cur;
}

const PLACES = {
  unités: 1,
  dizaines: 10,
  centaines: 100,
  milliers: 1000,
  'dizaines de milliers': 10000,
  'centaines de milliers': 100000,
  dixièmes: 0.1,
  centièmes: 0.01,
  millièmes: 0.001,
};
const placeOf = (word) => {
  const p =
    PLACES[
      clean(word)
        .toLowerCase()
        .replace(/^(unité|dizaine|centaine|millier|dixième|centième|millième)(?!s)/, '$1s') // 1 dizaine de milliers
    ];
  if (!p) throw new Unparseable('place ' + word);
  return p;
};
const isPlaceComponent = (v) => v > 0 && /^[1-9]0*$|^0[.,]0*[1-9]$/.test(fmt(v).replace(',', '.'));

// HTML fraction spans → "n/d", then "a + n/d + …" → value
const fracText = (html) =>
  clean(
    String(html)
      .replace(/<span class="fn">([^<]*)<\/span><span class="fd">([^<]*)<\/span>/g, '$1/$2')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
const fracValue = (html) => num(fracText(html));

// « deux dixièmes », « douze dix-neuvièmes », « trois quarts » → [n, d]
const ORDINALS = { demi: 2, demis: 2, tiers: 3, quart: 4, quarts: 4 };
function fractionWords(text) {
  const words = clean(text).toLowerCase().split(/\s+/);
  const last = words.pop();
  let d = ORDINALS[last];
  if (!d) {
    const base = last.replace(/ièmes?$/, '');
    if (base === last) throw new Unparseable('ordinal ' + last);
    const fix = base.replace(/neuv$/, 'neuf').replace(/cinqu$/, 'cinq');
    try {
      d = wordsToNumber(fix);
    } catch {
      d = wordsToNumber(fix + 'e'); // quatr(e), onz(e), douz(e), seiz(e), trent(e)…
    }
  }
  return [wordsToNumber(words.join(' ')), d];
}

// « 2900 millilitres », « 15 mètres » → value in base unit
const UNIT_WORDS = {
  millilitres: 0.001,
  centilitres: 0.01,
  décilitres: 0.1,
  litres: 1,
  décalitres: 10,
  hectolitres: 100,
  millimètres: 0.001,
  centimètres: 0.01,
  décimètres: 0.1,
  mètres: 1,
  décamètres: 10,
  hectomètres: 100,
  kilomètres: 1000,
};
const measure = (s) => {
  const m = clean(s).match(/^([0-9][0-9 ,]*)\s*([a-zéè]+)$/i);
  const unit = m && m[2].toLowerCase().replace(/s?$/, 's'); // litre → litres
  if (!m || !(unit in UNIT_WORDS)) throw new Unparseable('measure ' + s);
  return num(m[1]) * UNIT_WORDS[unit];
};

// Rows of a generated HTML table: [[label, value], …]
const tableRows = (html) =>
  [...String(html).matchAll(/<tr[^>]*>\s*<td[^>]*>([^<]+)<\/td>\s*<td[^>]*>([^<]+)<\/td>/g)].map((m) => [
    clean(m[1]),
    num(m[2]),
  ]);

const DECOMP_PLACES = {
  dizaines: 10,
  unités: 1,
  centaines: 100,
  milliers: 1000,
  'unités de mille': 1000,
  'dizaines de mille': 10000,
  'centaines de mille': 100000,
  dixièmes: 0.1,
  centièmes: 0.01,
  millièmes: 0.001,
};
// Each labelled part is the digit of that place in the number
// Counted in thousandths with integers: rounding n / place instead read 69,997 as 7 tens (6,9997 → 7,000)
const decompCheck = (e) => {
  const n = Math.round(num(e.decomp.number) * 1000);
  for (const p of e.decomp.parts) {
    if (p.comma) continue;
    const place = DECOMP_PLACES[p.label];
    if (!place) throw new Unparseable('place ' + p.label);
    const digit = Math.floor(n / Math.round(place * 1000)) % 10;
    if (digit !== num(p.answer)) return `${p.label} of ${e.decomp.number} is ${digit}, declared ${p.answer}`;
  }
  return null;
};

// MCQ « Lequel est le plus grand, A ou B ? » with choices A / B / « aucun : les deux sont égaux »
const compareMeasures = (e) => {
  const m = clean(e.title).match(/plus grand, (.+) ou (.+) \?$/);
  if (!m) throw new Unparseable('question');
  const a = measure(m[1]),
    b = measure(m[2]);
  const want = same(a, b) ? 2 : a > b ? 0 : 1;
  return e.mcqAnswer === want ? null : `expected « ${e.mcqChoices[want]} », declared « ${e.mcqChoices[e.mcqAnswer]} »`;
};

// Tile selections over numbers written with fractions: the selected tiles are exactly the
// ones equal to the target
const selectEqual = (e, target) => {
  const vals = e.tiles.map(fracValue);
  const good = vals.map((v, i) => (same(v, target) ? i : -1)).filter((i) => i >= 0);
  const sel = [...e.tileAnswers].sort((a, b) => a - b);
  return JSON.stringify(good) === JSON.stringify(sel)
    ? null
    : `tiles equal to ${fmt(target)}: ${good.join(',')}, selected ${sel.join(',')}`;
};

// Figures cut in 4 (suiteQuarts): the shaded quarters, read from the fills
const quartsOf = (svg) => {
  const q = [...String(svg).matchAll(/data-q="(\d)" fill="([^"]+)"/g)];
  if (q.length !== 4) throw new Unparseable('figure without 4 quarters');
  return q
    .filter((m) => !/^var\(--sf\b/.test(m[2]))
    .map((m) => Number(m[1]))
    .sort()
    .join(',');
};

const GEN_CHECKS = {
  // Cube stacks, views and nets (lib/cubes.js)
  ...CUBE_CHECKS,
  ...SOLID_CHECKS,
  ...SPACE_CHECKS,
  ...PLAN_CHECKS,
  ...HISTOIRE_CHECKS,
  // Reading a problem (lib/lecture.js): the generators of generators/lecture.js
  ...LECTURE_CHECKS,
  // CM2 depth (lib/cm2-checks.js)
  ...CM2_CHECKS,
  ...ARBRE_CHECKS,
  // Manipulations: glisse-nombre, partage, rectangles, balance, proportion tables, rounding… (lib/manips.js)
  ...MANIP_CHECKS,
  ...FORME_GS_CHECKS,
  ...CP_CHECKS,
  ...PROGRAMME_CHECKS,
  // Areas on squared paper and area boards (lib/aires.js)
  ...AREA_CHECKS,
  // Open line « pour aller à »: the title's start / end are the line's ends, the line goes up, and every
  // point in between is a round landmark (a whole hour; a whole euro; a ten)
  // Area model: the parts shown add up to the factors shown, each cell is its column × its row,
  // the total is the product
  multiplicationRectangle: (e) => {
    const t = e.table;
    if (!t || !t.area) throw new Unparseable('no area');
    const cols = t.headers.slice(1).map(num);
    const rows = t.rows.map((r) => num(r[0].value));
    const sum = (xs) => xs.reduce((x, y) => x + y, 0);
    if (sum(cols) !== t.area.a) return `columns ${cols.join(' + ')} ≠ ${t.area.a}`;
    if (sum(rows) !== t.area.b) return `rows ${rows.join(' + ')} ≠ ${t.area.b}`;
    for (const [ri, r] of t.rows.entries())
      for (const [ci, c] of r.slice(1).entries())
        if (!c.blank || num(c.answer) !== cols[ci] * rows[ri]) return `cell ${cols[ci]} × ${rows[ri]}: ${c.answer}`;
    return num(t.area.total.answer) === t.area.a * t.area.b ? null : `total ${t.area.total.answer}`;
  },
  compterEnAvancant: (e) => {
    const kind = e.jl.kind;
    const time = kind === 'temps';
    const vs = e.jl.points.map((p) => {
      if (!time) return Math.round(num(p) * 100);
      const [h, m] = String(p).split(':');
      return Number(h) * 60 + Number(m);
    });
    if (vs.some((v, i) => i && v <= vs[i - 1])) return `points do not go up: ${e.jl.points.join(' → ')}`;
    if (vs.slice(1, -1).some((v) => v % (time ? 60 : kind === 'nombre' ? 1000 : 100)))
      return `a landmark is not round: ${e.jl.points.join(' → ')}`;
    const re = time ? /(\d+) h(?: (\d+))?/g : kind === 'nombre' ? /(\d{1,3}(?: \d{3})*)/g : /(\d+(?:,\d+)?) €/g;
    const said = [...clean(e.title).matchAll(re)].map((m) =>
      time ? Number(m[1]) * 60 + Number(m[2] || 0) : Math.round(num(m[1].replace(/ /g, '')) * 100)
    );
    if (said.length < 2) throw new Unparseable('no start / end in the title');
    if (said[0] !== vs[0] || said[said.length - 1] !== vs[vs.length - 1])
      return `title says ${said.join(' / ')}, line goes ${vs[0]} → ${vs[vs.length - 1]}`;
    return null;
  },
  // Fraction drawing a ± b: the title's verb is the operation, the result is a whole number of parts of
  // the common denominator, positive, and (params) the denominators are the same / multiples / coprime
  fractionDessin: (e, params = {}) => {
    const [[an, ad], [bn, bd]] = [e.fo.a, e.fo.b].map((f) => String(f).split('/').map(Number));
    const sub = e.fo.op === '−';
    if (/^Additionne/.test(e.title) === sub) return `title « ${e.title} » for ${e.fo.op}`;
    const value = an / ad + (sub ? -1 : 1) * (bn / bd);
    if (value <= 0) return `${e.fo.a} ${e.fo.op} ${e.fo.b} is not positive`;
    if (!params.overOne && value > 1 + 1e-9) return `${e.fo.a} ${e.fo.op} ${e.fo.b} passes 1`;
    const mode = params.mode ?? 'same';
    const ok =
      mode === 'same'
        ? ad === bd
        : mode === 'multiple'
          ? ad !== bd && (ad % bd === 0 || bd % ad === 0)
          : ad % bd && bd % ad;
    return ok ? null : `${e.fo.a} ${e.fo.op} ${e.fo.b}: denominators are not ${mode}`;
  },
  // Fraction story: the fractions of the story, in order, and its question say a ± b: « à eux deux » /
  // « dans la journée » add the two parts; « reste » takes the part from the whole (« Le tout, c'est 8/8 »)
  // or from what was left (« Il reste 6/10 … en mange 1/5 »)
  // Fraction wall: the target and the tray read from the data; a solution must exist under the rules
  // (re-added in exact fractions), the « avec des quarts » piece must be in the tray, the fewest count is
  // the true minimum (searched again), and the title says the target and the rule
  murFractions: (e) => {
    const fw = e.fw;
    const out = [];
    const gcd = (x, y) => (y ? gcd(y, x % y) : x);
    const [n, d] = String(fw.target).split('/').map(Number);
    if (!(n > 0 && n < d)) out.push(`target ${fw.target} is not between 0 and 1`);
    const L = [d, ...fw.pieces].reduce((a, b) => (a * b) / gcd(a, b), 1);
    const t = (n * L) / d;
    const sum = (list) => list.reduce((x, den) => x + L / den, 0);
    const sol = fw.solution || [];
    if (sum(sol) !== t) out.push(`the solution makes ${sum(sol)}/${L}, the target ${t}/${L}`);
    if (sol.some((den) => !fw.pieces.includes(den))) out.push('the solution uses a piece not in the tray');
    if (new Set(fw.pieces).size !== fw.pieces.length) out.push('a piece twice in the tray');
    const title = clean(
      String(e.title)
        .replace(/<span class="fn">(\d+)<\/span><span class="fd">(\d+)<\/span>/g, '$1/$2')
        .replace(/<[^>]*>/g, '')
    );
    if (!title.includes(fw.target)) out.push(`title « ${title} » does not say ${fw.target}`);
    if (fw.use) {
      if (sol.some((den) => !fw.use.includes(den))) out.push('the solution breaks « use »');
      if (fw.askDen && (n * fw.askDen) % d) out.push(`${fw.target} = ?/${fw.askDen} is not whole`);
      if (!fw.pieces.includes(fw.use[0])) out.push('the piece to use is not in the tray');
    }
    if (fw.kinds && new Set(sol).size !== fw.kinds)
      out.push(`the solution has ${new Set(sol).size} kinds, ${fw.kinds} asked`);
    if (fw.fewest) {
      const best = new Array(t + 1).fill(Infinity);
      best[0] = 0;
      for (let x = 1; x <= t; x++)
        for (const den of fw.pieces) if (L / den <= x) best[x] = Math.min(best[x], best[x - L / den] + 1);
      if (best[t] !== fw.fewest) out.push(`fewest is ${best[t]}, declared ${fw.fewest}`);
      if (!new RegExp(`en ${fw.fewest} pièce`).test(clean(String(e.body).replace(/<[^>]*>/g, ''))))
        out.push('the body does not say the fewest count');
    }
    return out.length ? out.join('; ') : null;
  },
  // A fraction to place on a line cut in d-ths, written with another denominator: it lands on a graduation
  // (equivalente: not a whole number; entier: a whole number), within the line
  // The segment's drawn length over the unit's, in the unit's parts: the declared fraction, over the given denominator
  longueurFraction: (e) => {
    const u = String(e.body).match(/data-unit data-w="([\d.]+)" data-d="(\d+)"/);
    const seg = String(e.body).match(/data-seg data-w="([\d.]+)"/);
    if (!u || !seg) throw new Unparseable('no unit or segment drawn');
    const [n, d] = String(e.answers[0]).split('/').map(Number);
    if (String(d) !== String(e.given[1]) || d !== Number(u[2])) return `denominator ${d}, unit cut in ${u[2]}`;
    return same(n / d, Number(seg[1]) / Number(u[1]))
      ? null
      : `AB is ${Number(seg[1]) / Number(u[1])} u, declared ${n}/${d}`;
  },
  // Every tile's value (decimal, fraction, « 2 + 5/10 ») against the target in the title: the equal ones are the answers
  decimauxEgaux: (e) => {
    const m = clean(String(e.title).replace(/<[^>]+>/g, '')).match(/égaux à (\d+,\d+)/);
    if (!m) throw new Unparseable('no target in the title');
    const target = num(m[1]);
    const equal = e.tiles.map((t, i) => (same(fracValue(t), target) ? i : -1)).filter((i) => i >= 0);
    const declared = [...e.tileAnswers].sort((x, y) => x - y);
    if (!equal.length || equal.length === e.tiles.length) return `${equal.length} equal tiles of ${e.tiles.length}`;
    return equal.join() === declared.join()
      ? null
      : `equal to ${m[1]}: ${equal.map((i) => fracText(e.tiles[i])).join(' ; ')}, declared ${declared.join()}`;
  },
  placerFractionEgale: (e) => {
    if (e.type === 'fraction-check') {
      const [n, D] = String(e.answers[0]).split('/').map(Number);
      const w = num(e.operation);
      if (String(D) !== e.given[1]) return `denominator ${D}, given ${e.given[1]}`;
      return n === w * D ? null : `${w} = ${w * D}/${D}, declared ${n}/${D}`;
    }
    const nl = e.nl;
    const m = String(e.answers[0]).match(/^(\d+)\/(\d+)$/);
    if (!m) throw new Unparseable(`answer ${e.answers[0]}`);
    const [n, D] = [Number(m[1]), Number(m[2])];
    const out = [];
    const v = n / D;
    if (v <= nl.min || v > nl.max) out.push(`${n}/${D} is off the line [${nl.min}, ${nl.max}]`);
    if ((v * nl.subdivisions) % 1 > 1e-9) out.push(`${n}/${D} is not on a graduation of ${nl.subdivisions}`);
    if (D === nl.subdivisions) out.push(`${n}/${D} is already written in the line's parts`);
    const whole = Number.isInteger(v);
    if (/nombre entier/.test(e.body) !== whole)
      out.push(`${n}/${D}: ${whole ? 'a whole number' : 'not whole'} vs « ${e.body} »`);
    return out.length ? out.join('; ') : null;
  },
  fractionHistoire: (e) => {
    const fr = [...String(e.body).matchAll(/<span class="fn">(\d+)<\/span><span class="fd">(\d+)<\/span>/g)].map(
      (m) => `${m[1]}/${m[2]}`
    );
    const text = clean(String(e.body).replace(/<[^>]*>/g, ' '));
    const q = clean(e.title);
    let want;
    if (/à eux deux|dans la journée/.test(q)) want = [fr[0], fr[1], '+'];
    else if (/reste/.test(q) && /Le tout/.test(text)) want = [fr[1], fr[0], '−'];
    else if (/reste/.test(q) && /Il reste/.test(text)) want = [fr[0], fr[1], '−'];
    else throw new Unparseable(`question « ${q} »`);
    if (fr.length !== 2) return `${fr.length} fractions in the story`;
    if (/Le tout/.test(text) && fr[1].split('/')[0] !== fr[1].split('/')[1]) return `« Le tout » is ${fr[1]}`;
    const got = [e.fo.a, e.fo.b, e.fo.op];
    if (String(got) !== String(want))
      return `the story says ${want[0]} ${want[2]} ${want[1]}, the drawing ${got.join(' ')}`;
    const [[an, ad], [bn, bd]] = [e.fo.a, e.fo.b].map((f) => f.split('/').map(Number));
    const value = an / ad + (e.fo.op === '−' ? -1 : 1) * (bn / bd);
    if (value <= 0 || value > 1 + 1e-9) return `${e.fo.a} ${e.fo.op} ${e.fo.b} = ${value}`;
    return null;
  },
  // « coûte 7,35 € » in the title is the amount to pay, and the coins offered can make it
  payerSomme: (e) => {
    const m = clean(e.title).match(/(\d+(?:,\d+)?) €/);
    if (!m) throw new Unparseable('no price in the title');
    if (Math.round(num(m[1]) * 100) !== e.mp.amount) return `title says ${m[1]} €, amount is ${e.mp.amount} c`;
    let left = e.mp.amount;
    for (const c of [...e.mp.coins].sort((a, b) => b - a)) left %= c;
    return left ? `${e.mp.amount} c cannot be made with ${e.mp.coins.join(', ')}` : null;
  },
  // « 467 + 99 » : b ends in 8 or 9 (≤ 99); the chain goes to the next ten, then corrects by 1 or 2
  astuceDizaineSup: (e) => {
    const src = e.type === 'calc-chain' ? String(e.title).replace(/^Calcule | avec.*$/g, '') : String(e.operation);
    const m = clean(src).match(/^([\d\s]+?)\s*([+−-])\s*(\d+)$/);
    if (!m) throw new Unparseable(`no « a ± b » in ${src}`);
    const [a, sign, b] = [num(m[1]), m[2] === '+' ? '+' : '-', Number(m[3])];
    if (b > 99 || ![8, 9].includes(b % 10)) return `${b} does not end in 8 or 9`;
    const result = sign === '+' ? a + b : a - b;
    if (e.type !== 'calc-chain') return checkEquation(`${fmt(a)} ${sign} ${b}`, e.answers);
    const round = Math.ceil(b / 10) * 10;
    const [s1, s2] = e.chain.steps;
    if (num(e.chain.start) !== a) return `chain starts at ${e.chain.start}, not ${a}`;
    if (num(clean(s1.op).replace(/^[+−-]\s*/, '')) !== round)
      return `first step ${s1.op} is not the next ten (${round})`;
    if (!same(num(s2.answer), result)) return `${a} ${sign} ${b} = ${result}, chain ends at ${s2.answer}`;
    return null;
  },
  // "🍎 = 8" chips in the title, emojis in the operation
  decodageEmojis: (e) => {
    const legend = [...String(e.title).matchAll(/>([^<>]+?) = (-?[0-9]+)</g)].map((m) => [m[1].trim(), m[2]]);
    if (!legend.length) throw new Unparseable('no emoji legend');
    let op = String(e.operation);
    for (const [sym, v] of legend.sort((a, b) => b[0].length - a[0].length)) op = op.split(sym).join(v);
    return checkEquation(op, e.answers);
  },
  // "902 ≈ ?" rounded to 10^order
  arrondirNombre: (e, p) => {
    const n = num(clean(e.operation).replace(/≈.*$/, ''));
    const unit = 10 ** (p.order ?? 1);
    const want = Math.round(n / unit) * unit;
    return same(num(e.answers[0]), want) ? null : `${n} rounded to ${unit} is ${want}, declared ${e.answers[0]}`;
  },
  // "12,7 ≈ ?" rounded to the unit, or "Partie entière de 12,7 = ?"
  arrondirDecimal: (e) => {
    const m = clean(e.operation).match(/\d+,\d+/);
    if (!m) throw new Unparseable('no decimal');
    const x = num(m[0]);
    const want = /partie enti/i.test(clean(e.operation)) ? Math.floor(x) : Math.round(x);
    return same(num(e.answers[0]), want) ? null : `${m[0]} → ${want}, declared ${e.answers[0]}`;
  },
  // Blocks to colour: Σ answer × value = the number of the title, one digit per place
  blocsValeurPosition: (e) => {
    const n = strongOf(e.title);
    const cols = e.columns || [];
    if (cols.some((c) => c.answer > 9 || c.answer > c.max)) return 'a place needs more than 9 blocks';
    const sum = cols.reduce((s, c) => s + c.answer * c.value, 0);
    return sum === n ? null : `blocks make ${sum}, title says ${n}`;
  },
  // Every number 1…count in the grid exactly once
  huntNombres: (e) => {
    const seen = e.grid.filter((v) => v >= 1);
    for (let k = 1; k <= e.count; k++)
      if (seen.filter((v) => v === k).length !== 1) return `${k} appears ${seen.filter((v) => v === k).length} times`;
    return null;
  },
  vennNombres: (e) => {
    const a = vennRule(e.venn.labelA),
      b = vennRule(e.venn.labelB);
    for (const it of e.venn.items) {
      const n = num(it.char);
      const zone = a(n) && b(n) ? 'ab' : a(n) ? 'a' : b(n) ? 'b' : 'out';
      if (zone !== it.zone) return `${it.char} belongs in ${zone}, placed in ${it.zone}`;
    }
    return null;
  },
  // The proposed rule fits every pair, and no other choice does (one right answer)
  functionMachineDiscover: (e) => {
    const fits = (rule) => e.machine.pairs.every((pr) => same(num(`${pr.in} ${rule}`), pr.out));
    const ok = e.machine.choices.map(fits);
    if (!ok[e.machine.answer]) return `rule ${e.machine.choices[e.machine.answer]} does not fit the pairs`;
    if (ok.filter(Boolean).length > 1)
      return `several rules fit: ${e.machine.choices.filter((_, i) => ok[i]).join(' / ')}`;
    return null;
  },
  functionMachineCompute: (e) => {
    const out = num(`${e.machine.input} ${e.machine.rule}`);
    return same(out, num(e.machine.answer))
      ? null
      : `${e.machine.input} ${e.machine.rule} = ${fmt(out)}, declared ${e.machine.answer}`;
  },
  // "plus petit" / "plus grand": the selected tile is the min / max, and it is unique
  comparerNombres: (e) => {
    const vals = e.tiles.map(num);
    const small = /plus petit/.test(e.title),
      big = /plus grand/.test(e.title);
    if (!small && !big) throw new Unparseable('comparison word');
    const target = small ? Math.min(...vals) : Math.max(...vals);
    const idx = vals.map((v, i) => (v === target ? i : -1)).filter((i) => i >= 0);
    if (idx.length !== 1) return `${fmt(target)} appears ${idx.length} times`;
    return e.tileAnswers.length === 1 && e.tileAnswers[0] === idx[0] ? null : `expected tile ${e.tiles[idx[0]]}`;
  },
  // Exactly the tiles whose sum is the target are selected
  sommesCibles: (e) => {
    const target = strongOf(e.body);
    const good = e.tiles.map((t, i) => (same(num(t), target) ? i : -1)).filter((i) => i >= 0);
    const sel = [...e.tileAnswers].sort((a, b) => a - b);
    return JSON.stringify(good) === JSON.stringify(sel)
      ? null
      : `tiles equal to ${fmt(target)}: ${good.join(',')}, selected ${sel.join(',')}`;
  },
  romanNumerals: (e) => {
    const v = fromRoman(clean(e.operation));
    return same(v, num(e.answers[0])) ? null : `${e.operation} = ${v}, declared ${e.answers[0]}`;
  },
  // Counting pictures: "🐜 🐜 🐜 − 2" → "3 − 2"
  comptageFruits: (e) => checkEquation(countSymbols(e.operation), e.answers),
  comptageInsectes: (e) => checkEquation(countSymbols(e.operation), e.answers),
  // "8 × 30 = &box(8 × 3) × 10 = ? × 10 = ?" → answers [8 × 3, 8 × 30]
  multiplicationsEtapes: (e) => {
    const op = clean(e.operation);
    const left = op.split('=')[0];
    const inner = (String(e.operation).match(/&box\(([^)]*)\)/) || [])[1];
    if (!inner) throw new Unparseable('no &box');
    const [a0, a1] = e.answers.map(num);
    if (!same(num(inner), a0)) return `${inner} = ${fmt(num(inner))}, declared ${e.answers[0]}`;
    return same(num(left), a1) ? null : `${left} = ${fmt(num(left))}, declared ${e.answers[1]}`;
  },
  // Side labels of the drawn shape
  perimetreFormes: (e) => {
    const p = e.svg.par;
    const cm = (s) => num(String(s).replace(/\s*cm$/, ''));
    const shape = (e.title.match(/du (carré|rectangle|triangle)/) || [])[1];
    const per =
      shape === 'carré'
        ? 4 * cm(p.label)
        : shape === 'rectangle'
          ? 2 * (cm(p.labelW) + cm(p.labelH))
          : shape === 'triangle'
            ? cm(p.labelA) + cm(p.labelB) + cm(p.labelC)
            : NaN;
    if (Number.isNaN(per)) throw new Unparseable('shape');
    return same(per, num(e.answers[0])) ? null : `perimeter ${fmt(per)}, declared ${e.answers[0]}`;
  },
  // Selected tiles are place-value parts (4 ; 0,2) that add up to the number of the title
  decomposerDecimal: (e) => {
    const target = num(clean(e.title).replace(/^.*composent\s*/, ''));
    const parts = e.tileAnswers.map((i) => num(e.tiles[i]));
    if (!parts.every(isPlaceComponent)) return `selected tiles are not place-value parts: ${parts.map(fmt).join(', ')}`;
    const sum = parts.reduce((s, v) => s + v, 0);
    return same(sum, target) ? null : `selected tiles make ${fmt(sum)}, not ${fmt(target)}`;
  },
  // "Enlève 8 milliers et Ajoute 2 centaines" applied to the number of the title
  calcMentalGrands: (e) => {
    let n = num(e.title);
    for (const step of clean(e.operation).split(/\s+et\s+/)) {
      const m = step.match(/^(Ajoute|Enlève)\s+(\d+)\s+(.+)$/);
      if (!m) throw new Unparseable('step ' + step);
      n += (m[1] === 'Ajoute' ? 1 : -1) * Number(m[2]) * placeOf(m[3]);
    }
    return same(n, num(e.answers[0])) ? null : `result ${fmt(n)}, declared ${e.answers[0]}`;
  },
  // The order is computed by the game; the content must not contain equal values (two right orders)
  trierDecimaux: (e) => {
    const vals = e.tiles.map(num);
    return new Set(vals).size === vals.length ? null : `equal values among ${e.tiles.join(' ; ')}`;
  },
  pairOuImpair: (e) => {
    const want = num(e.operation) % 2 === 0 ? 'pair' : 'impair';
    return clean(e.answers[0]).toLowerCase() === want ? null : `${e.operation} is ${want}`;
  },
  // Table in the body; « le moins / le plus »: the selected row is the unique min / max
  lireTableauTile: (e) => {
    const rows = [...String(e.body).matchAll(/<tr[^>]*>\s*<td[^>]*>([^<]+)<\/td>\s*<td[^>]*>([^<]+)<\/td>/g)].map(
      (m) => [clean(m[1]), num(m[2])]
    );
    if (!rows.length) throw new Unparseable('table');
    // « le moins », « la plus basse », « le plus petit » → min ; « le plus », « la plus haute » → max
    const least = /moins|basse|plus petit/.test(e.title),
      most = !least && /plus|haute/.test(e.title);
    if (!least && !most) throw new Unparseable('question word');
    const target = least ? Math.min(...rows.map((r) => r[1])) : Math.max(...rows.map((r) => r[1]));
    const winners = rows.filter((r) => r[1] === target).map((r) => r[0]);
    if (winners.length !== 1) return `${winners.length} rows have ${fmt(target)}`;
    const picked = e.tileAnswers.map((i) => clean(e.tiles[i]));
    return picked.length === 1 && picked[0] === winners[0]
      ? null
      : `expected ${winners[0]}, selected ${picked.join(', ')}`;
  },
  // "748" vs "1c2d2u" (1 centaine, 2 dizaines, 2 unités)
  comparaisonNombres: (e) => {
    const val = (s) => {
      const m = clean(s).match(/^(?:(\d+)c)?(?:(\d+)d)?(?:(\d+)u)?$/);
      return m && /[cdu]/.test(s) ? Number(m[1] || 0) * 100 + Number(m[2] || 0) * 10 + Number(m[3] || 0) : num(s);
    };
    for (const c of e.comparisons) {
      const a = val(c.left),
        b = val(c.right);
      const want = a < b ? '<' : a > b ? '>' : '=';
      if (c.answer !== want) return `${c.left} ${want} ${c.right}, declared ${c.answer}`;
    }
    return null;
  },
  // Beads per row × row value
  lireAbacus: (e) => {
    const rows = e.svg.par.rows;
    if (rows.some((r) => r.value > 9)) return 'a row has more than 9 beads';
    const n = rows.reduce((s, r) => s + r.value * num(r.label), 0);
    return same(n, num(e.answers[0])) ? null : `abacus shows ${n}, declared ${e.answers[0]}`;
  },
  // Each number is a multiple of its category's divisor — and of no other category (else ambiguous)
  classerMultiples: (e) => {
    const div = Object.fromEntries(
      e.categories.map((c) => {
        const m = c.label.match(/multiples? de (\d+)/);
        if (!m) throw new Unparseable('category ' + c.label);
        return [c.id, Number(m[1])];
      })
    );
    for (const it of e.items) {
      const n = num(it.html);
      const fits = Object.keys(div).filter((id) => n % div[id] === 0);
      if (!fits.includes(it.cat)) return `${n} is not a multiple of ${div[it.cat]}`;
      if (fits.length > 1) return `${n} fits several categories (${fits.map((id) => div[id]).join(', ')})`;
    }
    return null;
  },
  multiplesOfTile: (e) => {
    const k = Number((clean(e.title).match(/multiples de (\d+)/) || [])[1]);
    if (!k) throw new Unparseable('divisor');
    const good = e.tiles.map((t, i) => (num(t) % k === 0 ? i : -1)).filter((i) => i >= 0);
    const sel = [...e.tileAnswers].sort((a, b) => a - b);
    return JSON.stringify(good) === JSON.stringify(sel)
      ? null
      : `multiples of ${k}: ${good.join(',')}, selected ${sel.join(',')}`;
  },
  // Number words: read each tile, count its digits
  nombreChiffresSelect: (e) => {
    const WANT = { deux: 2, trois: 3, quatre: 4, cinq: 5 };
    const d = WANT[(clean(e.title).match(/avec (\w+) chiffres/) || [])[1]];
    if (!d) throw new Unparseable('digit count');
    const good = e.tiles.map((t, i) => (String(wordsToNumber(t)).length === d ? i : -1)).filter((i) => i >= 0);
    const sel = [...e.tileAnswers].sort((a, b) => a - b);
    return JSON.stringify(good) === JSON.stringify(sel)
      ? null
      : `${d}-digit tiles: ${good.join(',')}, selected ${sel.join(',')}`;
  },
  // "Dans 455, quel est le chiffre des unités ?"
  chiffrePlaceValeur: (e) => {
    const strongs = [...String(e.title).matchAll(/<strong>([^<]+)<\/strong>/g)].map((m) => m[1]);
    if (strongs.length < 2) throw new Unparseable('title');
    const n = num(strongs[0]),
      p = placeOf(strongs[1]);
    const digit = Math.floor(n / p) % 10;
    return same(digit, num(e.answers[0])) ? null : `${strongs[1]} digit of ${strongs[0]} is ${digit}`;
  },
  // « 80 = (3 × ?) + ? » → quotient 26, remainder 2
  divisionEuclidienne: (e) => {
    const m = clean(e.mqContext).match(/^(\d+) = \((\d+) × \?\) \+ \?$/);
    if (!m) throw new Unparseable('context');
    const [a, b] = [Number(m[1]), Number(m[2])];
    const [q, r] = e.mqQuestions.map((x) => num(x.answer));
    return q === Math.floor(a / b) && r === a % b
      ? null
      : `${a} = ${b} × ${Math.floor(a / b)} + ${a % b}, declared ${q}, ${r}`;
  },
  // Fractions sorted into < 1 / = 1 / > 1
  classerFractions: (e) => {
    const cmp = { lt: (v) => v < 1, eq: (v) => same(v, 1), gt: (v) => v > 1 };
    for (const it of e.items) {
      const v = fracValue(it.html);
      if (!cmp[it.cat]) throw new Unparseable('category ' + it.cat);
      if (!cmp[it.cat](v) || (it.cat !== 'eq' && same(v, 1))) return `${fracText(it.html)} is not in « ${it.cat} »`;
    }
    return null;
  },
  fractionEnLettres: (e) => {
    const [n, d] = fractionWords(e.operation);
    return clean(e.answers[0]) === `${n}/${d}` ? null : `« ${e.operation} » is ${n}/${d}, declared ${e.answers[0]}`;
  },
  comparerVolumes: compareMeasures,
  comparerLongueurs: compareMeasures,
  // Fraction = decimal, and the place digits [dizaines, unités, dixièmes, centièmes, millièmes]
  decimalTriple: (e) => {
    const v = e.dtFrac.num / e.dtFrac.den;
    if (!same(v, num(e.dtDecimal))) return `${e.dtFrac.num}/${e.dtFrac.den} = ${fmt(v)}, declared ${e.dtDecimal}`;
    // In thousandths, as a whole number: dividing the decimal (49,998 / 10) and rounding misreads digits
    const places = [10000, 1000, 100, 10, 1];
    const th = Math.round(v * 1000);
    for (const [i, d] of e.dtPlaces.entries()) {
      if (d == null) continue;
      const digit = Math.floor(th / places[i]) % 10;
      if (digit !== d) return `place ${places[i] / 1000} of ${fmt(v)} is ${digit}, declared ${d}`;
    }
    return null;
  },
  decompoAdditif: decompCheck,
  decompoAdditifDecimal: decompCheck,
  // « Coche toutes les expressions qui valent 35/10 »
  egalitesFractions: (e) => selectEqual(e, fracValue(e.title.replace(/^.*valent\s*/, ''))),
  // « Clique sur les 3 nombres égaux »: the selected tiles share one value no other tile has
  fractionsEgales5: (e) => {
    const k = Number((clean(e.title).match(/les (\d+) nombres égaux/) || [])[1]);
    if (!k) throw new Unparseable('count');
    const v = fracValue(e.tiles[e.tileAnswers[0]]);
    if (e.tileAnswers.length !== k) return `${e.tileAnswers.length} tiles selected, ${k} asked`;
    return selectEqual(e, v);
  },
  // « 1/2 = ?/4 »: the answer equals the shown fraction, keeps the given box, and the drawing shows both
  fractionsEquivalentes: (e, params = {}) => {
    const [an, ad] = e.answers[0].split('/').map(Number);
    const [ln, ld] = fracText(e.operation).split('/').map(Number);
    if (an * ld !== ln * ad) return `${ln}/${ld} ≠ ${e.answers[0]}`;
    if (an === ln) return `${e.answers[0]} is the same fraction as ${ln}/${ld}`;
    const given = e.given.map((v, i) => v != null && Number(v) !== [an, ad][i]).some(Boolean);
    if (given || e.given.filter((v) => v != null).length !== 1) return `given ${JSON.stringify(e.given)}`;
    if (!e.svg) return params.visual === 'aucun' ? null : 'no drawing';
    const p = e.svg.par;
    if (p.n !== ln || p.d !== ld || p.D !== ad || (p.N !== an && p.N !== 0)) return `drawing ${JSON.stringify(p)}`;
    return p.N === 0 && e.given[0] != null ? 'only the denominator is asked: its cuts give the answer' : null;
  },
  // « Clique sur les fractions égales à 1/2 »: exactly the tiles worth 1/2
  trouverFractionsEgales: (e) => selectEqual(e, fracValue(e.title.replace(/^.*égales à\s*/, ''))),
  // « 3/2 = ? », « 3/4 = ?/100 = ? », « 1,5 = ?/2 »: every answer is the value of the fraction, never whole
  fractionVersDecimal: (e, params = {}) => {
    const m = String(e.operation).match(
      /^(?:&frac\((\d+),(\d+)\)|([\d,]+)) = \?\/(\d+)(?: = \?)?$|^&frac\((\d+),(\d+)\) = \?$/
    );
    if (!m) throw new Unparseable(`operation ${e.operation}`);
    const [n, d] = m[5]
      ? [m[5], m[6]].map(Number)
      : m[3]
        ? [num(e.answers[0]), Number(m[4])]
        : [m[1], m[2]].map(Number);
    if (!(params.dens ?? [2, 4, 5]).includes(d) || n % d === 0) return `${n}/${d} is whole or off the denominators`;
    const v = n / d;
    if (m[3]) return same(num(m[3]), v) ? null : `${m[3]} ≠ ${n}/${d}`;
    if (m[4] && !same(num(e.answers[0]) / Number(m[4]), v)) return `${n}/${d} ≠ ${e.answers[0]}/${m[4]}`;
    return same(num(e.answers[e.answers.length - 1]), v) ? null : `${n}/${d} ≠ ${e.answers.at(-1)}`;
  },
  // « 5 + 3 × 4 = ? »: each line of a chain worth the first one (holes filled in order), whole and ≥ 0;
  // a direct or boxed line must give another result from left to right. mcq: only the answer gives the title
  calculPriorites: (e) => {
    const val = (s, holes = []) =>
      evaluate(tokenize(s.replace(/<[^>]*>/g, '').replace(/&box\(([^)]*)\)/g, '$1')), holes);
    if (e.type === 'mcq') {
      const target = Number((e.title.match(/donne (\d+)/) || [])[1]);
      const hits = e.mcqChoices.map((c, i) => (same(val(c), target) ? i : -1)).filter((i) => i >= 0);
      return hits.length === 1 && hits[0] === e.mcqAnswer ? null : `${target}: choices ${hits.join(', ')} fit`;
    }
    const answers = e.answers.map(num);
    let h = 0;
    for (const eq of e.operation.split(' et ')) {
      const [first, ...rest] = eq.split(' = ');
      const v = val(first);
      if (!Number.isInteger(v) || v < 0) return `${first} = ${v}`;
      for (const seg of rest) {
        const n = (seg.match(/\?/g) || []).length;
        if (!same(val(seg, answers.slice(h, h + n)), v)) return `${first} ≠ ${seg} with ${answers.slice(h, h + n)}`;
        h += n;
      }
      if (!e.operation.includes(' et ')) {
        const ltr = first
          .replace(/&box\(([^)]*)\)/g, '$1')
          .split(' ')
          .reduce((acc, w, i, ws) => (i % 2 ? `(${acc} ${w} ${ws[i + 1]})` : i ? acc : w), '');
        if (same(val(ltr), v)) return `${first}: left to right gives the same result`;
      }
    }
    return h === answers.length ? null : `${answers.length} answers for ${h} holes`;
  },
  // « 25 % de 80 = ? », « 20 sur 80 = ? % », grid « ? % », soldes / group / score problems: every answer
  // recomputed from the text, whole; the bar (whole = 100 %) or the grid must show the same numbers
  pourcentages: (e) => {
    const op = clean(e.operation);
    const strong = [...String(e.body || '').matchAll(/<strong>−?(\d+)(?:[ \u00a0][€%])?<\/strong>/g)].map((m) =>
      Number(m[1])
    );
    const a = e.answers.map(num);
    let want, pc, total, base;
    let m;
    if (op === '? %' && e.svg && e.svg.gen === 'percentGridSvg') {
      want = [e.svg.par.filled];
    } else if ((m = op.match(/^(\d+) % de (\d+) = \?$/))) {
      [pc, total] = [Number(m[1]), Number(m[2])];
      want = [(pc * total) / 100];
    } else if ((m = op.match(/^(\d+) % de (\d+) = (\d+) × \? = \?$/))) {
      // the base percent is in the title: « 30 %, c’est 3 × 10 % »
      const t = clean(e.title).match(/^(\d+) %, c’est (\d+) × (\d+) %\.$/);
      [pc, total] = [Number(m[1]), Number(m[2])];
      if (!t || Number(t[1]) !== pc || t[2] !== m[3] || Number(t[2]) * Number(t[3]) !== pc)
        return `title « ${e.title} »`;
      base = Number(t[3]);
      want = [(base * total) / 100, (pc * total) / 100];
    } else if ((m = op.match(/^&frac\((\d+),(\d+)\) = \?\/100 = \? %$/))) {
      total = Number(m[2]);
      pc = (100 * Number(m[1])) / total;
      want = [pc, pc];
    } else if ((m = op.match(/^(\d+) sur (\d+) = \? %$/))) {
      total = Number(m[2]);
      pc = (100 * Number(m[1])) / total;
      want = [pc];
    } else if ((m = op.match(/^(\d+) € − \? € = \? €$/))) {
      [total, pc] = strong;
      if (Number(m[1]) !== total) return `${op}: price ${total}`;
      want = [(pc * total) / 100, total - (pc * total) / 100];
    } else if (op === '? %') {
      const [v, t] = strong;
      [pc, total] = [(100 * v) / t, t];
      want = [pc];
    } else if (/^\? [^\d%€?]+$/.test(op)) {
      [total, pc] = strong;
      want = [(pc * total) / 100];
    } else throw new Unparseable(`operation ${op}`);
    if (!want.every(Number.isInteger)) return `${op}: ${want.join(' / ')} not whole`;
    if (want.length !== a.length || want.some((w, i) => !same(w, a[i])))
      return `${op}: ${want.join(' / ')}, declared ${e.answers.join(' / ')}`;
    if (e.svg && e.svg.gen === 'percentBarSvg') {
      // etape: one part = the base percent, the colour = pc; else the colour alone = pc
      const { parts, shaded, total: t } = e.svg.par;
      if (t !== total || !same((100 * shaded) / parts, pc) || (base && !same(100 / parts, base)))
        return `bar ${shaded}/${parts} of ${t} for ${pc} % of ${total}`;
    }
    return null;
  },
  // « ? < 33,47 < ? »: 33,46 and 33,48 — one step of the last decimal, written with as many decimals
  // Estimates: each term rounded to the place named in the title (« à la dizaine »…), then computed.
  // « 38,7 + 21,2 ≈ ? + ? = ? » / « … ≈ ? » / a problem « ≈ ? km » (sum when « en tout ») / mcq: the
  // order of magnitude, « Est-ce possible ? » (Oui iff the result shown is exact), « as-tu assez ? »
  estimerSommeDiff: (e) => {
    const text = clean(`${e.title} ${e.body || ''}`);
    const PLACES = { 'à l’unité': 1, 'à la dizaine': 10, 'à la centaine': 100, 'au millier': 1000 };
    const place = Object.entries(PLACES).find(([k]) => text.includes(k))?.[1];
    const round = (x) => Math.round(x / place) * place;
    const parts = (expr) => clean(expr).split(/ ([+−]) /);
    const value = (p, f = (x) => x) =>
      p.reduce((t, w, i) => (i % 2 ? t : i ? (p[i - 1] === '+' ? t + f(num(w)) : t - f(num(w))) : f(num(w))), 0);
    const strong = [...String(e.body || '').matchAll(/<strong>([^<]+)<\/strong>/g)].map((m) =>
      num(clean(m[1]).replace(/ [^\d\s].*$/, ''))
    );
    if (e.type === 'mcq') {
      const said = e.mcqChoices[e.mcqAnswer];
      if (/assez/.test(text)) {
        const [budget, ...prices] = strong;
        const sum = prices.reduce((a, b) => a + b, 0);
        const est = prices.reduce((a, b) => a + Math.round(b), 0);
        if (sum <= budget !== est <= budget) return `the rounded prices (${est}) and the exact sum (${sum}) disagree`;
        return said === (sum <= budget ? 'Oui' : 'Non') ? null : `${sum} € for ${budget} €: declared ${said}`;
      }
      if (/possible/.test(text)) {
        const [expr, shown] = clean(e.operation).split(' = ');
        const p = parts(expr);
        const exact = value(p);
        const ok = same(num(shown), exact);
        if (!ok && Math.abs(num(shown) - exact) < p.length * place) return `${shown} too close to ${exact}`;
        return said === (ok ? 'Oui' : 'Non') ? null : `${expr} = ${exact}, shown ${shown}: declared ${said}`;
      }
      // the order of magnitude: the choice closest to the exact result, by a factor
      const exact = value(parts(e.operation));
      const gap = (c) => Math.abs(Math.log10(num(c) / exact));
      const best = e.mcqChoices.reduce((b, c) => (gap(c) < gap(b) ? c : b));
      if (gap(best) > Math.log10(2)) return `no choice near ${exact}`;
      return said === best ? null : `${exact}: ${best} is nearest, declared ${said}`;
    }
    if (!place) throw new Unparseable('no rounding place');
    const a = e.answers.map(num);
    const op = clean(e.operation);
    if (op.startsWith('≈')) {
      if (strong.length !== 2) throw new Unparseable('two values expected');
      const est = /en tout/.test(text) ? round(strong[0]) + round(strong[1]) : round(strong[0]) - round(strong[1]);
      return same(a[0], est) ? null : `≈ ${est}, declared ${e.answers[0]}`;
    }
    const [left, right] = op.split(' ≈ ');
    const p = parts(left);
    const want = [];
    if (right !== '?') {
      const holes = right.split(' = ')[0];
      if (holes !== p.map((w, i) => (i % 2 ? w : '?')).join(' ')) return `the rounded line « ${holes} » ≠ « ${left} »`;
      want.push(...p.filter((w, i) => i % 2 === 0).map((w) => round(num(w))));
    }
    want.push(value(p, round));
    if (value(p) <= 0 || want.at(-1) <= 0) return 'a result below 0';
    if (want.length !== a.length || want.some((w, i) => !same(w, a[i])))
      return `want ${want.join(', ')}, declared ${e.answers.join(', ')}`;
    return null;
  },
  // Division word problems, read from the <strong> values of the statement:
  // cuts (k cuts → k + 1 pieces; a length in m answered in cm), trees « un à chaque bout » (L ÷ d + 1),
  // sharing (« Chacun : ? — reste : ? », euros to the cent), boxes (pleines / reste / toutes = one more)
  problemesDivision: (e) => {
    const body = clean(e.body);
    const strong = [...String(e.body || '').matchAll(/<strong>([^<]+)<\/strong>/g)].map((m) => clean(m[1]));
    const val = (s) => {
      const m = String(s ?? '').match(/^\d[\d ]*(?:,\d+)?/);
      if (!m) throw new Unparseable(`no number in « ${s} »`);
      return num(m[0].trim());
    };
    const [x, y] = strong.map(val);
    const op = clean(e.operation);
    let want;
    if (/scie|ciseaux/.test(body)) {
      const L = / m$/.test(strong[0]) ? Math.round(x * 100) : x;
      want = op === '? cm' ? [L / (y + 1)] : [L / y - 1];
    } else if (/chaque bout/.test(body)) {
      want = op === '? m' ? [y / (x - 1)] : [y / x + 1];
    } else if (/partag/.test(body)) {
      if (op === '? €') want = [y / x];
      else if (/reste/i.test(op)) want = [Math.floor(x / y), x % y];
      else want = [x / y];
    } else {
      const [q, r] = [Math.floor(x / y), x % y];
      if (/reste-t-il/.test(body)) want = [r];
      else if (/obtient-on/.test(body)) want = [q];
      else if (/faut-il pour/.test(body)) want = [Math.ceil(x / y)];
      else if (r) return `${x} ÷ ${y} leaves ${r}: « faut-il ? » is ambiguous`;
      else want = [q];
    }
    if (op !== '? €' && want.some((w) => !Number.isInteger(w) || w < 0))
      return `not a whole answer: ${want.join(', ')}`;
    const a = e.answers.map(num);
    const ok =
      op === '? €' ? a.every((v) => same(v, want[0])) : a.length === want.length && a.every((v, i) => same(v, want[i]));
    return ok ? null : `want ${want.join(', ')}, declared ${e.answers.join(', ')}`;
  },
  // « Si 9 × 3 = 27, alors… » + « 27 ÷ ? = 9 »: the given fact holds, the equation holds with the answer,
  // and it is the same family (its numbers are the fact's, the dividend and quotient maybe × 10 / × 100)
  siAlorsDivision: (e) => {
    const m = clean(e.title).match(/^Si (\d[\d ]*) ([×÷]) (\d+) = (\d[\d ]*), alors…$/);
    if (!m) throw new Unparseable(`title « ${e.title} »`);
    const [p, q, r] = [num(m[1]), num(m[3]), num(m[4])];
    if (m[2] === '×' ? p * q !== r : p / q !== r) return `the fact « ${clean(e.title)} » is false`;
    const bad = checkEquation(e.operation, e.answers);
    if (bad) return bad;
    const filled = clean(e.operation).replace('?', e.answers[0]);
    const n = filled.split(/ [×÷=] /).map(num);
    const family = [p, q, r];
    const ok = [1, 10, 100].some((k) =>
      n.every((v, i) => family.includes(v) || (i !== 1 && /÷/.test(filled) && family.includes(v / k)))
    );
    return ok ? null : `« ${filled} » is not from the fact « ${clean(e.title)} »`;
  },
  // Sequences « + / − a step » or « × / ÷ a ratio », read from what is shown: the run (cells, the line in
  // the body or the operation) must follow one rule, and the answer is the next / missing / p-th term,
  // the rule's number, or the only choice that fits the whole run
  suitesRegle: (e) => {
    const terms = (s) =>
      clean(s)
        .split(' ; ')
        .filter((w) => w !== '…')
        .map(num);
    const near = (x, y) => Math.abs(x - y) < 1e-9;
    const rule = (xs) => {
      const d = xs[1] - xs[0];
      if (xs.every((v, i) => !i || near(v - xs[i - 1], d))) return { d };
      const r = xs[1] / xs[0];
      if (xs.every((v, i) => !i || near(v / xs[i - 1], r))) return { r };
      return null;
    };
    if (e.type === 'sequence') {
      const xs = e.sequence.items.map((it) => num(clean(it.value ?? it.answer)));
      return rule(xs) ? null : `no rule fits ${xs.join(' ; ')}`;
    }
    const line = String(e.body || '').match(/<p[^>]*>([^<]*)<\/p>/)?.[1];
    if (e.type === 'mcq') {
      const xs = terms(e.operation);
      const fits = (c) => {
        const [op, k] = [c[0], num(c.slice(2))];
        return xs.every(
          (v, i) =>
            !i || near({ '+': xs[i - 1] + k, '−': xs[i - 1] - k, '×': xs[i - 1] * k, '÷': xs[i - 1] / k }[op], v)
        );
      };
      const good = e.mcqChoices.filter(fits);
      if (good.length !== 1) return `${good.length} choices fit ${xs.join(' ; ')}`;
      return e.mcqChoices[e.mcqAnswer] === good[0]
        ? null
        : `« ${good[0]} » fits, declared « ${e.mcqChoices[e.mcqAnswer]} »`;
    }
    const a = num(e.answers[0]);
    const op = clean(e.operation);
    let m;
    if ((m = op.match(/^(\d+)ᵉ nombre : \?$/))) {
      const xs = terms(line);
      const r = rule(xs);
      if (!r || r.d === undefined) return 'not a + / − run';
      return near(a, xs[0] + (Number(m[1]) - 1) * r.d) ? null : `term ${m[1]} is ${xs[0] + (Number(m[1]) - 1) * r.d}`;
    }
    if ((m = op.match(/^On (ajoute|enlève|multiplie par|divise par) \?$/))) {
      const r = rule(terms(line));
      if (!r) return 'no rule fits the run';
      const want = { ajoute: r.d, enlève: -r.d, 'multiplie par': r.r, 'divise par': 1 / r.r }[m[1]];
      return want > 0 && near(a, want) ? null : `want ${want}, declared ${e.answers[0]}`;
    }
    const xs = terms(op.replace('?', e.answers[0]));
    return rule(xs) ? null : `no rule fits ${xs.join(' ; ')}`;
  },
  precedentSuivantDecimal: (e, params = {}) => {
    const { number, answers, mask } = e.bounding;
    const k = (number.split(',')[1] || '').length;
    if (![].concat(params.decimals ?? [1, 2]).includes(k) || number.endsWith('0')) return `${number}: ${k} decimals`;
    const [n, lo, hi] = [number, ...answers].map(num);
    if (!same(n - lo, 10 ** -k) || !same(hi - n, 10 ** -k)) return `${answers[0]} < ${number} < ${answers[1]}`;
    if (answers.some((a) => (a.split(',')[1] || '').length !== k)) return `${answers.join(' / ')}: not ${k} decimals`;
    if (mask) return mask.every((m, i) => m === answers[i].replace(/\d/g, '□')) ? null : `mask ${mask.join(' / ')}`;
    return e.body.includes(`${k} chiffre`) ? null : `body « ${e.body} » for ${k} decimals`;
  },
  plusGrandeFraction: (e) => {
    const vals = e.tiles.map(fracValue);
    const max = Math.max(...vals);
    const idx = vals.map((v, i) => (same(v, max) ? i : -1)).filter((i) => i >= 0);
    if (idx.length !== 1) return `${idx.length} tiles have the largest value`;
    return e.tileAnswers.length === 1 && e.tileAnswers[0] === idx[0] ? null : `expected tile ${idx[0]}`;
  },
  // « 1 + 5/10 + 2/100 » = 152/100
  recomposerFractions: (e) => {
    const v = fracValue(e.operation);
    return same(v, num(e.answers[0])) ? null : `${fracText(e.operation)} = ${fmt(v)}, declared ${e.answers[0]}`;
  },
  // « 🏆 vaut **5** et 🎖️ vaut **2**. Quelle combinaison vaut **21** ? » — exactly one choice is right
  enigmeSymboles: (e) => {
    const vals = [...String(e.title).matchAll(/(\S+) vaut \*\*(\d+)\*\*/g)];
    const target = vals.pop();
    if (!vals.length || !target) throw new Unparseable('symbols');
    const worth = (choice) => {
      let rest = choice.replace(/\s+/g, ''),
        total = 0;
      for (const [, sym, v] of vals.sort((a, b) => b[1].length - a[1].length)) {
        const n = rest.split(sym).length - 1;
        total += n * Number(v);
        rest = rest.split(sym).join('');
      }
      if (rest) throw new Unparseable('unknown symbol in ' + choice);
      return total;
    };
    const good = e.mcqChoices.map((c, i) => (worth(c) === Number(target[2]) ? i : -1)).filter((i) => i >= 0);
    if (good.length !== 1) return `${good.length} choices make ${target[2]}`;
    return good[0] === e.mcqAnswer ? null : `choice ${good[0]} makes ${target[2]}, declared ${e.mcqAnswer}`;
  },
  // Table: « en tout / total / somme » → sum, otherwise the row named in the question
  lireTableauNombre: (e) => {
    const rows = tableRows(e.body);
    if (!rows.length) throw new Unparseable('table');
    const q = clean(String(e.title).replace(/<[^>]+>/g, ''));
    let want;
    if (/en tout|total|somme/.test(q)) want = rows.reduce((s, r) => s + r[1], 0);
    else {
      const row = rows.find((r) => new RegExp(`(^|[^\\p{L}])${r[0].replace('.', '\\.')}([^\\p{L}]|$)`, 'u').test(q));
      if (!row) throw new Unparseable('row in question');
      want = row[1];
    }
    return same(want, num(e.answers[0])) ? null : `expected ${fmt(want)}, declared ${e.answers[0]}`;
  },
  // « 991 + 6 unités »
  ajouterPositionnel: (e) => {
    const m = clean(e.operation).match(/^([0-9 ]+) \+ (\d+) (.+)$/);
    if (!m) throw new Unparseable('operation');
    const want = num(m[1]) + Number(m[2]) * placeOf(m[3]);
    return same(want, num(e.answers[0])) ? null : `${e.operation} = ${want}, declared ${e.answers[0]}`;
  },
  // « ? centaines = 50 dizaines », « 8 dizaines = ? unités »
  convertirValeurPos: (e) => {
    const m = clean(e.operation).match(/^(\?|\d+) (\S+) = (\?|\d+) (\S+)$/);
    if (!m) throw new Unparseable('operation');
    const [, a, pa, b, pb] = m;
    const want = a === '?' ? (Number(b) * placeOf(pb)) / placeOf(pa) : (Number(a) * placeOf(pa)) / placeOf(pb);
    return same(want, num(e.answers[0])) ? null : `${e.operation}: ${fmt(want)}, declared ${e.answers[0]}`;
  },
  // Three question forms: fraction → decimal, digit of a place, largest / smallest
  mcqDecimaux: (e) => {
    // Two identical buttons: clicking the « other » right value is refused
    if (new Set(e.mcqChoices.map((c) => clean(c))).size !== e.mcqChoices.length)
      return `duplicate choices: ${e.mcqChoices.join(' | ')}`;
    const t = fracText(e.title);
    const answer = clean(e.mcqChoices[e.mcqAnswer]);
    let want;
    let m;
    if ((m = t.match(/Écris (\d+\/\d+) sous forme décimale/))) want = fmt(num(m[1]));
    else if ((m = t.match(/Dans ([0-9,]+) ?, quel est le chiffre des (\S+) \?/))) {
      const place = { dixièmes: 0.1, centièmes: 0.01, millièmes: 0.001, unités: 1, dizaines: 10 }[m[2]];
      if (!place) return `unknown place « ${m[2]} »`;
      want = String(Math.floor(Math.round((num(m[1]) / place) * 1000) / 1000) % 10);
    } else if (/plus (grand|petit) de ces nombres/.test(t)) {
      const vals = e.mcqChoices.map(num);
      want = fmt(/grand/.test(t) ? Math.max(...vals) : Math.min(...vals));
    } else throw new Unparseable('mcq form');
    return same(num(answer), num(want)) ? null : `expected ${want}, declared ${answer}`;
  },
  // « 5__dizaines 2__unités__=__? »
  decompositionBase10: (e) => {
    const s = clean(String(e.operation).replace(/_+/g, ' '));
    const parts = [...s.matchAll(/(\d+) (dizaines?|unités?|centaines?)/g)];
    if (!parts.length) throw new Unparseable('operation');
    const want = parts.reduce((t, p) => t + Number(p[1]) * placeOf(p[2]), 0);
    return same(want, num(e.answers[0])) ? null : `${s} → ${want}, declared ${e.answers[0]}`;
  },
  // Robot board: replayed move by move (lib/grid-board.js) — follow stays on the grid, write is
  // reachable within maxSteps, debug has exactly one fixable instruction and it is the declared one
  robotGrille: (e) => {
    const pb = boardProblems(e.board);
    return pb.length ? pb.join('; ') : null;
  },
  symetrieGrille: (e) => {
    const pb = boardProblems(e.board);
    return pb.length ? pb.join('; ') : null;
  },
  // Drawing on squared paper: the board is replayed by lib/grid-board.js — the model fits, the given sides
  // belong to the figure, the target is symmetric about the axis, the shape asked for fits the grid, the line
  // through A has room — and its own answer (drawSolution) is accepted by its own check (drawCheck)
  tracerGrille: (e) => {
    const pb = boardProblems(e.board);
    return pb.length ? pb.join('; ') : null;
  },
  // Shapes in any orientation: each tile read back from its polygon / circle and named from its
  // sides and angles (lib/shapes.js); the answers are exactly the tiles that are the target
  trouverFormes: (e, params = {}) => {
    const target = targetOf(e.say || e.title);
    if (!target) return `no shape name in « ${e.title} »`;
    const out = [];
    const shapes = e.tiles.map(readShape);
    const named = shapes.map(shapeNames);
    named.forEach((n, i) => n.unclear.forEach((u) => out.push(`tile ${i}: ${u}`)));
    // Sides almost equal matter when the question is about equal sides; a corner almost right when it is
    // about trapèzes
    const softFor = /triangleIsocele|triangleEquilateral/.test(target)
      ? /sides/
      : /trapeze/.test(target)
        ? /corner/
        : null;
    if (softFor)
      named.forEach((n, i) => n.soft.filter((u) => softFor.test(u)).forEach((u) => out.push(`tile ${i}: ${u}`)));
    const drawn = (name) => named.some((n) => n.names.has(name));
    if (target === 'trapeze' && drawn('parallelogramme'))
      out.push('a parallelogram is drawn: it is a trapèze or not depending on the definition');
    if (target === 'parallelogramme' && (drawn('rectangle') || drawn('losange')))
      out.push('a rectangle or rhombus is drawn: it is a parallelogram too');
    const want = named.map((n, i) => (n.names.has(target) ? i : -1)).filter((i) => i >= 0);
    const got = [...e.tileAnswers].sort((a, b) => a - b);
    if (String(want) !== String(got)) out.push(`${target} tiles are [${want}], declared [${got}]`);
    const inclusive = /toutes les figures qui sont/.test(e.title);
    if (!inclusive && (target === 'rectangle' || target === 'losange') && named.some((n) => n.names.has('carre')))
      out.push('a square is drawn, but the instruction does not say it counts');
    if (!inclusive && target === 'triangleIsocele' && drawn('triangleEquilateral'))
      out.push('an equilateral triangle is drawn, but the instruction does not say it counts');
    const anyTurn = ['disque', 'pentagone', 'hexagone'].includes(target);
    if (params.turn !== 'none' && !anyTurn && !want.some((i) => turned(shapes[i]))) out.push('no answer is turned');
    if (new Set(e.tiles).size !== e.tiles.length) out.push('two tiles are the same');
    return out.length ? out.join('; ') : null;
  },
  // One figure, a property: read back from the polygon (lib/shapes.js), the codes too when drawn
  proprietesFigure: (e) => {
    const pics = String(e.body || '').match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    if (pics.length !== 1) return `${pics.length} drawings in the body`;
    const shape = readShape(pics[0]);
    if (!shape || shape.kind !== 'polygon') return 'no polygon drawn';
    const n = shapeNames(shape);
    const out = [...n.unclear];
    const coded = /data-code/.test(pics[0]);
    if (coded) out.push(...codeProblems(pics[0], shape.pts));
    const op = String(e.operation || '');
    const isRight = (a) => Math.abs(a - 90) < 1.5;
    let want;
    if (/côtés\.$|sommets\.$/.test(op)) want = String(shape.pts.length);
    else if (/angle\(s\)__droit\(s\)$/.test(op)) {
      out.push(...n.soft.filter((u) => /corner/.test(u)));
      if (shape.pts.length > 4 && angles(shape.pts).some((a) => !isRight(a) && Math.abs(a - 90) < 8))
        out.push('a corner almost right');
      want = String(angles(shape.pts).filter(isRight).length);
    } else if (/paires de côtés parallèles/.test(e.title)) {
      if (shape.pts.length !== 4) return 'not a quadrilateral';
      const pairs = n.names.has('parallelogramme') ? 2 : n.names.has('trapeze') ? 1 : 0;
      want = e.mcqChoices.indexOf(['aucune', '1 paire', '2 paires'][pairs]);
      if (want < 0) return `${pairs} pairs: not among the choices`;
    } else if (/ce triangle/.test(e.title)) {
      if (shape.pts.length !== 3) return 'not a triangle';
      if (!coded) out.push(...n.soft.filter((u) => /sides/.test(u)));
      const NAME = {
        'un triangle rectangle': 'triangleRectangle',
        'un triangle isocèle': 'triangleIsocele',
        'un triangle équilatéral': 'triangleEquilateral',
        'un triangle quelconque': 'triangleQuelconque',
      };
      const truth = e.mcqChoices.map((c) => n.names.has(NAME[c]));
      if (e.mcqChoices.some((c) => !NAME[c])) out.push('a choice is not a triangle name');
      if (truth.filter(Boolean).length !== 1) out.push(`${truth.filter(Boolean).length} choices are true`);
      want = truth.indexOf(true);
    } else return `unknown question « ${e.title} » / « ${op} »`;
    const got = e.type === 'mcq' ? e.mcqAnswer : String(e.answers[0]);
    if (String(got) !== String(want)) out.push(`answer is ${want}, declared ${got}`);
    return out.length ? out.join('; ') : null;
  },
  // Angles: each drawing is measured again (lib/shapes.js readAngle) — kind, order, comparison
  trouverAngles: (e) => {
    const m = String(e.title).match(/angles (aigus|droits|obtus)/);
    if (!m) return `no angle kind in « ${e.title} »`;
    const target = { aigus: 'aigu', droits: 'droit', obtus: 'obtus' }[m[1]];
    const out = [];
    const angles = e.tiles.map(readAngle);
    if (angles.some((a) => !a || !a.arcOk)) return 'a tile is not an angle drawing (or its arc is off the arms)';
    const kinds = angles.map((a) => angleKind(a.deg));
    kinds.forEach((k, i) => k.unclear.forEach((u) => out.push(`tile ${i}: ${u}`)));
    const want = kinds.map((k, i) => (k.kind === target ? i : -1)).filter((i) => i >= 0);
    const got = [...e.tileAnswers].sort((a, b) => a - b);
    if (String(want) !== String(got)) out.push(`${target} tiles are [${want}], declared [${got}]`);
    if (!want.some((i) => angles[i].turned)) out.push('no answer has both arms off the axes');
    if (new Set(e.tiles).size !== e.tiles.length) out.push('two tiles are the same');
    return out.length ? out.join('; ') : null;
  },
  suiteQuarts: (e) => {
    const row = (String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || []).map(quartsOf);
    const choices = e.mcqChoices.map(quartsOf);
    if (row.length < 3) return 'fewer than 3 figures before the « ? »';
    if (new Set(choices).size !== choices.length) return 'two choices look the same';
    const turn = (set, d) =>
      set
        .split(',')
        .map((q) => (Number(q) + d) % 4)
        .sort()
        .join(',');
    // every rotation that explains the whole row; they must all predict the same next figure
    const steps = [0, 1, 2, 3].filter((d) => row.every((f, i) => i === 0 || turn(row[i - 1], d) === f));
    if (!steps.length) return 'the figures do not turn by a constant step';
    const next = new Set(steps.map((d) => turn(row[row.length - 1], d)));
    if (next.size > 1) return 'several rules fit the row';
    if (steps.includes(0)) return 'the figure does not move';
    const want = choices.indexOf([...next][0]);
    if (want < 0) return 'the next figure is not among the choices';
    return e.mcqAnswer === want ? null : `answer ${e.mcqAnswer}, the next figure is choice ${want}`;
  },
  comparerAngles: (e, params = {}) => {
    const pics = String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    const angles = pics.map(readAngle);
    if (angles.length !== 2 || angles.some((a) => !a || !a.arcOk)) return 'body is not two angle drawings';
    const [a, b] = angles.map((x) => x.deg);
    const out = angles.flatMap((x, i) =>
      angleKind(x.deg)
        .unclear.filter((u) => !/right/.test(u))
        .map((u) => `${'AB'[i]}: ${u}`)
    );
    const equal = Math.abs(a - b) < 1; // points are rounded to 0.1 px
    if (!equal && Math.abs(a - b) < 8) out.push(`A ${a.toFixed(0)}° and B ${b.toFixed(0)}° too close to tell apart`);
    const ask = /plus grand/.test(e.title) ? 'grand' : /plus petit/.test(e.title) ? 'petit' : null;
    if (!ask) out.push(`no « plus grand / petit » in « ${e.title} »`);
    const want = equal ? 2 : a > b === (ask === 'grand') ? 0 : 1;
    if (!/^L'angle A$/.test(e.mcqChoices[0]) || !/^L'angle B$/.test(e.mcqChoices[1]) || !/égaux/.test(e.mcqChoices[2]))
      out.push(`choices are ${e.mcqChoices.join(' / ')}`);
    if (e.mcqAnswer !== want)
      out.push(`A ${a.toFixed(0)}°, B ${b.toFixed(0)}°: answer is ${want}, declared ${e.mcqAnswer}`);
    // The trap: the bigger angle has the shorter arms
    if (params.trap !== false && !equal) {
      const [big, small] = a > b ? angles : [angles[1], angles[0]];
      if (Math.max(...big.arms) >= Math.min(...small.arms)) out.push('the bigger angle does not have the shorter arms');
    }
    return out.length ? out.join('; ') : null;
  },
  // Angles in four boxes: each drawing measured again (flat: 180°), its box from the measure
  classerAngles: (e) => {
    const out = [];
    const ids = e.categories.map((c) => c.id);
    e.items.forEach((it, i) => {
      const a = readAngle(it.html);
      if (!a || !a.arcOk) return out.push(`item ${i} is not an angle drawing`);
      const k = Math.abs(a.deg - 180) < 1 ? { kind: 'plat', unclear: [] } : angleKind(a.deg);
      k.unclear.forEach((u) => out.push(`item ${i}: ${u}`));
      if (k.kind && k.kind !== it.cat) out.push(`item ${i} measures ${a.deg.toFixed(0)}° (${k.kind}), in ${it.cat}`);
    });
    for (const id of ids) if (!e.items.some((it) => it.cat === id)) out.push(`box ${id} is empty`);
    return out.length ? out.join('; ') : null;
  },
  // Protractor: the angle measured from the drawing; one arm on the baseline (its 0); the mcq offers the
  // other scale's reading (180 − the angle) as the trap
  mesurerAngle: (e) => {
    const a = readAngle(e.body);
    if (!a) return 'no angle drawing';
    const deg = Math.round(a.deg);
    const out = [];
    if (Math.abs(a.deg - deg) > 0.3) out.push(`the angle measures ${a.deg.toFixed(1)}°`);
    const pts = String(e.body)
      .match(/<polyline\b[^>]*\spoints="([^"]+)"/)[1]
      .trim()
      .split(/\s+/)
      .map((p) => p.split(',').map(Number));
    if (Math.abs(pts[0][1] - pts[1][1]) > 0.2) out.push('no arm on the protractor baseline');
    if (!/data-protractor=/.test(e.body)) out.push('no protractor');
    if (e.type === 'number-check') {
      if (Number(e.answers[0]) !== deg) out.push(`${deg}°, declared ${e.answers[0]}`);
    } else {
      const vals = e.mcqChoices.map((c) => Number(String(c).replace('°', '')));
      if (vals[e.mcqAnswer] !== deg) out.push(`${deg}°, declared ${e.mcqChoices[e.mcqAnswer]}`);
      if (vals.filter((v) => v === deg).length !== 1) out.push('the measure is offered twice or not at all');
      if (deg !== 90 && !vals.includes(180 - deg)) out.push('no « other scale » choice');
    }
    return out.length ? out.join('; ') : null;
  },
  rangerAngles: (e, params = {}) => {
    const angles = e.tiles.map(readAngle);
    if (angles.some((a) => !a || !a.arcOk)) return 'a tile is not an angle drawing';
    const degs = angles.map((a) => a.deg);
    const out = degs.flatMap((d, i) =>
      angleKind(d)
        .unclear.filter((u) => !/right/.test(u))
        .map((u) => `tile ${i}: ${u}`)
    );
    const desc = e.direction === 'desc';
    if (desc !== /plus grand au plus petit/.test(e.title)) out.push(`direction ${e.direction} vs « ${e.title} »`);
    // Picture tiles keep their listed order: it must be the answer, angles far enough apart to see
    degs.slice(1).forEach((d, i) => {
      const step = desc ? degs[i] - d : d - degs[i];
      if (step < 8) out.push(`tiles ${i} and ${i + 1}: ${degs[i].toFixed(0)}° then ${d.toFixed(0)}°`);
    });
    if (params.trap !== false) {
      const byDeg = angles.map((a, i) => i).sort((i, j) => degs[i] - degs[j]);
      byDeg.slice(1).forEach((j, n) => {
        if (Math.max(...angles[j].arms) > Math.max(...angles[byDeg[n]].arms) + 0.5)
          out.push(`the ${degs[j].toFixed(0)}° angle has longer arms than the ${degs[byDeg[n]].toFixed(0)}° one`);
      });
    }
    return out.length ? out.join('; ') : null;
  },
  // Chance: urns / spinners / dice read again from the drawing (lib/hasard.js), the event from the title
  hasardPossible: (e) => {
    const pics = String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    const r = pics.length === 1 && readChance(pics[0]);
    if (!r) return 'body is not one chance drawing';
    const out = [...r.problems];
    const { items, not } = readEvent(e.title, r.source);
    if (!items.length) return `no outcome named in « ${e.title} »`;
    const n = r.outcomes.length;
    const a = r.outcomes.filter((o) => items.includes(o) !== not).length;
    const fits = {
      Impossible: a === 0,
      Possible: a > 0 && a < n,
      'Peu probable': a > 0 && 4 * a <= n,
      'Une chance sur deux': 2 * a === n,
      'Très probable': a < n && 4 * a >= 3 * n,
      Certain: a === n,
    };
    if (e.mcqChoices.some((c) => !(c in fits))) return `choices are ${e.mcqChoices.join(' / ')}`;
    const want = e.mcqChoices.map((c, i) => (fits[c] ? i : -1)).filter((i) => i >= 0);
    if (want.length !== 1) out.push(`${a} chances in ${n}: ${want.length} choices fit`);
    else if (e.mcqAnswer !== want[0])
      out.push(`${a} chances in ${n}: answer is ${e.mcqChoices[want[0]]}, declared ${e.mcqChoices[e.mcqAnswer]}`);
    return out.length ? out.join('; ') : null;
  },
  hasardComparer: (e, params = {}) => {
    const pics = String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    const rs = pics.map(readChance);
    if (rs.length !== 2 || rs.some((r) => !r)) return 'body is not two chance drawings';
    const out = rs.flatMap((r, i) => r.problems.map((p) => `${'AB'[i]}: ${p}`));
    const { items } = readEvent(e.title, rs[0].source);
    if (items.length !== 1) return `not one colour in « ${e.title} »`;
    const [ca, cb] = rs.map((r) => r.outcomes.filter((o) => o === items[0]).length);
    const [na, nb] = rs.map((r) => r.outcomes.length);
    const ask = /le plus de chances/.test(e.title) ? 'plus' : /le moins de chances/.test(e.title) ? 'moins' : null;
    if (!ask) out.push(`no « le plus / moins de chances » in « ${e.title} »`);
    // a / na vs b / nb, in whole numbers
    const [pa, pb] = [ca * nb, cb * na];
    const want = pa === pb ? 2 : pa > pb === (ask === 'plus') ? 0 : 1;
    if (!/ A$/.test(e.mcqChoices[0]) || !/ B$/.test(e.mcqChoices[1]) || !/^Autant/.test(e.mcqChoices[2]))
      out.push(`choices are ${e.mcqChoices.join(' / ')}`);
    if (e.mcqAnswer !== want) out.push(`A ${ca}/${na}, B ${cb}/${nb}: answer is ${want}, declared ${e.mcqAnswer}`);
    if (pa !== pb && na !== nb && Math.abs(ca / na - cb / nb) < 0.1)
      out.push(`A ${ca}/${na} and B ${cb}/${nb} too close`);
    if (params.sameTotal && na !== nb) out.push(`${na} and ${nb} outcomes, not the same total`);
    if (params.trap && pa !== pb && (pa > pb ? ca >= cb : cb >= ca))
      out.push('the likelier one does not have fewer of the colour');
    return out.length ? out.join('; ') : null;
  },
  hasardChances: (e) => {
    const pics = String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    const r = pics.length === 1 && readChance(pics[0]);
    if (!r) return 'body is not one chance drawing';
    const out = [...r.problems];
    const { items, not } = readEvent(e.title, r.source);
    if (!items.length) return `no outcome named in « ${e.title} »`;
    const n = r.outcomes.length;
    const a = r.outcomes.filter((o) => items.includes(o) !== not).length;
    const read = e.mcqChoices.map((c) => {
      const m = String(c).match(/^(\d+) chances? sur (\d+)$/);
      if (!m) throw new Unparseable('choice ' + c);
      return [Number(m[1]), Number(m[2])];
    });
    const want = read.map(([x, y], i) => (x === a && y === n ? i : -1)).filter((i) => i >= 0);
    if (want.length !== 1) out.push(`${a} chances in ${n}: ${want.length} choices say so`);
    else if (e.mcqAnswer !== want[0]) out.push(`${a} chances in ${n}, declared « ${e.mcqChoices[e.mcqAnswer]} »`);
    // No other choice with the same value (« 1 chance sur 2 » for 3 in 6)
    read.forEach(([x, y], i) => {
      if (!want.includes(i) && x * n === a * y) out.push(`« ${e.mcqChoices[i]} » is also right`);
      read.slice(0, i).forEach(([u, v], j) => {
        if (u * y === x * v) out.push(`« ${e.mcqChoices[j]} » and « ${e.mcqChoices[i]} » are the same`);
      });
      if ((x === 1) !== /chance sur/.test(e.mcqChoices[i])) out.push(`« ${e.mcqChoices[i]} »: chance(s)`);
    });
    return out.length ? out.join('; ') : null;
  },
  hasardRanger: (e) => {
    const pics = String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    const r = pics.length === 1 && readChance(pics[0]);
    if (!r) return 'body is not one chance drawing';
    const out = [...r.problems];
    const counts = countOf(r.outcomes);
    const cols = e.tiles.map(tileColour);
    if (cols.some((c) => !c)) return 'a tile is not one colour';
    if (String([...cols].sort()) !== String([...counts.keys()].sort()))
      out.push(`tiles ${cols.join(', ')} vs drawing ${[...counts.keys()].join(', ')}`);
    const desc = e.direction === 'desc';
    if (desc !== /de la plus probable/.test(e.title)) out.push(`direction ${e.direction} vs « ${e.title} »`);
    // Colour tiles keep their listed order: it must be the answer, no two colours as likely
    const c = cols.map((x) => counts.get(x) || 0);
    c.slice(1).forEach((x, i) => {
      if (desc ? x >= c[i] : x <= c[i]) out.push(`${cols[i]} (${c[i]}) then ${cols[i + 1]} (${x})`);
    });
    return out.length ? out.join('; ') : null;
  },
  // The price of one: « 6 croissants coûtent 5,70 € », « veut acheter 4 croissants »; the emoji rows
  // say the same counts; step 1 the price of one, the last step the price asked (in cents, exact)
  prixUnitaire: (e) => {
    const stages = e.ss.stages;
    const html = String(stages[0].html);
    const t = clean(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
    const m = t.match(/(\d+) (.+?) coûtent (\d+),(\d\d) € \. .* veut acheter (\d+) (.+?) \./);
    if (!m) throw new Unparseable(`story « ${t} »`);
    const [g, total, h] = [Number(m[1]), Number(m[3]) * 100 + Number(m[4]), Number(m[5])];
    const out = [];
    const rows = [...html.matchAll(/data-row="(\d+)"/g)].map((x) => Number(x[1]));
    if (String(rows) !== String([g, h])) out.push(`rows ${rows} for ${g} and ${h}`);
    if (total % g) return `${total} c is not shared into ${g} equal prices`;
    const cents = (s) => {
      const c = String(s).match(/^(\d+),(\d\d)$/);
      if (!c) throw new Unparseable(`answer ${s}`);
      return Number(c[1]) * 100 + Number(c[2]);
    };
    const last = stages.at(-1).ask;
    if (cents(last.answer) !== (total / g) * h) out.push(`${h} cost ${(total / g) * h} c, declared ${last.answer}`);
    if (!new RegExp(`payer pour ${h} `).test(clean(last.text))) out.push(`last question « ${last.text} »`);
    if (stages.length > 1) {
      const first = stages[0].ask;
      if (!/combien coûte une? /.test(clean(first.text))) out.push(`step 1 « ${first.text} »`);
      if (cents(first.answer) !== total / g) out.push(`one costs ${total / g} c, declared ${first.answer}`);
    }
    return out.length ? out.join('; ') : null;
  },
  // Bar chart problems: each question answered again from the bars alone (labels « 🍎 pommes »)
  graphiqueProbleme: (e) => {
    const bc = e.bc;
    const out = [];
    const val = new Map(bc.labels.map((l, i) => [clean(l).replace(/^\S+\s/, ''), bc.values[i]]));
    bc.values.forEach((v) => {
      if (v % bc.yStep || v > bc.yMax || v <= 0) out.push(`bar ${v} is off the graduation`);
    });
    const of = (n) => {
      if (!val.has(n)) throw new Unparseable(`no bar « ${n} »`);
      return val.get(n);
    };
    for (const q of bc.questions) {
      const t = clean(q.text);
      let m;
      let want;
      if ((m = t.match(/^Combien de (.+) de plus que de (.+) \?$/))) want = of(m[1]) - of(m[2]);
      else if (/en tout \?$/.test(t)) want = bc.values.reduce((x, y) => x + y, 0);
      else if ((m = t.match(/^Combien de (.+) faudrait-il en plus pour en avoir autant que de (.+) \?$/)))
        want = of(m[2]) - of(m[1]);
      else if ((m = t.match(/coûte (\d+) €\. Combien d’euros ont rapporté les (.+) \?$/)))
        want = Number(m[1]) * of(m[2]);
      else if ((m = t.match(/^Combien de (.+) \?$/))) want = of(m[1]);
      else throw new Unparseable(`question « ${t} »`);
      if (want <= 0) out.push(`« ${t} » gives ${want}`);
      if (Number(q.answer) !== want) out.push(`« ${t} »: ${want}, declared ${q.answer}`);
    }
    return out.length ? out.join('; ') : null;
  },
  // Pictogram → bar chart to build: each row's emojis counted, times what one emoji is worth
  graphiquePictogramme: (e) => {
    const bc = e.bc;
    const out = [];
    const text = clean(String(e.body).replace(/<[^>]*>/g, ' '));
    const scale = Number((text.match(/un dessin compte pour\s+(\d+)/i) || [])[1]);
    if (!scale) throw new Unparseable('no « un dessin compte pour »');
    const rows = [...String(e.body).matchAll(/<td[^>]*>([^<]+)<\/td><td data-picto="([^"]+)"[^>]*>([^<]*)<\/td>/g)];
    if (rows.length !== bc.labels.length) return `${rows.length} pictogram rows for ${bc.labels.length} bars`;
    rows.forEach(([, name, icon, icons], i) => {
      const n = [...icons.matchAll(new RegExp(icon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gu'))].length;
      if (!clean(bc.labels[i]).endsWith(clean(name).trim())) out.push(`row « ${name} » vs bar « ${bc.labels[i]} »`);
      if (!bc.labels[i].startsWith(icon)) out.push(`row icon ${icon} vs bar « ${bc.labels[i]} »`);
      if (n * scale !== bc.values[i]) out.push(`${name}: ${n} × ${scale}, declared ${bc.values[i]}`);
      if (bc.values[i] % bc.yStep || bc.values[i] > bc.yMax) out.push(`${bc.values[i]} cannot be built`);
    });
    return out.length ? out.join('; ') : null;
  },
  // Every possible outcome tapped: the colours (or faces) the drawing has, each once; no other tile
  hasardIssues: (e) => {
    const pics = String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    const r = pics.length === 1 && readChance(pics[0]);
    if (!r) return 'body is not one chance drawing';
    const out = [...r.problems];
    const there = new Set(r.outcomes);
    const read = e.tiles.map((t) => {
      const face = String(t).match(/data-face="(\d)"/);
      return face ? Number(face[1]) : tileColour(t);
    });
    if (read.some((x) => x === null)) return 'a tile is neither a colour nor a face';
    if (new Set(read).size !== read.length) out.push(`two tiles say the same: ${read.join(', ')}`);
    const want = read.map((x, i) => (there.has(x) ? i : -1)).filter((i) => i >= 0);
    if (want.length !== there.size) out.push(`the drawing has ${[...there].join(', ')}, the tiles ${read.join(', ')}`);
    if (String([...e.tileAnswers].sort()) !== String(want))
      out.push(`possible tiles ${want}, declared ${e.tileAnswers}`);
    if (want.length === read.length) out.push('every tile is possible');
    return out.length ? out.join('; ') : null;
  },
  // « Two outcomes, so one chance in two »: the drawing says if the event is exactly, more or less
  hasardDeuxIssues: (e) => {
    const pics = String(e.body).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    const r = pics.length === 1 && readChance(pics[0]);
    if (!r) return 'body is not one chance drawing';
    const out = [...r.problems];
    const { items } = readEvent(e.title.replace(/:.*$/, ''), r.source);
    if (items.length !== 1) return `not one outcome in « ${e.title} »`;
    const a = r.outcomes.filter((o) => o === items[0]).length;
    const n = r.outcomes.length;
    if (!a) out.push(`${items[0]} is not on the drawing`);
    const said = String(e.body).replace(/<[^>]*>/g, '');
    if (!/une chance sur deux/.test(said)) out.push('no « une chance sur deux » claim');
    const want = 2 * a === n ? /^Oui/ : 2 * a > n ? /plus d’une chance/ : /moins d’une chance/;
    const fit = e.mcqChoices.map((c, i) => (want.test(c) ? i : -1)).filter((i) => i >= 0);
    if (fit.length !== 1 || e.mcqAnswer !== fit[0])
      out.push(`${a} chances in ${n}, declared « ${e.mcqChoices[e.mcqAnswer]} »`);
    return out.length ? out.join('; ') : null;
  },
  // Chance or known beforehand, read from the card: nobody looks, a die / coin is thrown, a wheel spun,
  // a name drawn; looking, putting the die down or a calculation, the calendar, nature: known
  hasardOuPas: (e) => {
    const ids = e.categories.map((c) => c.id).join();
    if (ids !== 'hasard,avance') return `boxes ${ids}`;
    const out = [];
    for (const it of e.items) {
      const t = String(it.html).replace(/<[^>]*>/g, '');
      const known = /en regardant|avec la main|calcule|demain|soleil|glaçon/.test(t);
      const chance = !known && /sans regarder|lance|tourner|tire au sort/.test(t);
      if (!known && !chance) throw new Unparseable(`card « ${t} »`);
      if ((it.cat === 'hasard') !== chance) out.push(`« ${t} » in ${it.cat}`);
    }
    const n = e.items.filter((it) => it.cat === 'hasard').length;
    if (!n || n === e.items.length) out.push('one box is empty');
    return out.length ? out.join('; ') : null;
  },
  // Programmes de calcul: the instruction blocks read back from their words, the chain checked by
  // running them (avant), undoing them from the last (remonter), or the tiles' order (ordre, the only one)
  programmeCalcul: (e) => {
    const WORDS = [
      [/^Ajoute (\d+)$/, '+'],
      [/^Retire (\d+)$/, '−'],
      [/^Multiplie par (\d+)$/, '×'],
      [/^Divise par (\d+)$/, '÷'],
    ];
    const blockOf = (html) => {
      const t = clean(
        String(html)
          .replace(/<span aria-hidden="true">[^<]*<\/span>/g, '')
          .replace(/<[^>]*>/g, '')
      )
        .replace(/\s+/g, ' ')
        .trim();
      for (const [re, op] of WORDS) {
        const m = t.match(re);
        if (m) return [op, Number(m[1])];
      }
      throw new Unparseable(`block « ${t} »`);
    };
    const run = (x, [op, n]) => (op === '+' ? x + n : op === '−' ? x - n : op === '×' ? x * n : x / n);
    const INV = { '+': '−', '−': '+', '×': '÷', '÷': '×' };
    const out = [];
    if (e.type === 'drag-sort') {
      const blocks = e.tiles.map(blockOf);
      const t = clean(String(e.title)).match(/transforme (\d+) en (\d+)/);
      if (!t) throw new Unparseable(`title « ${e.title} »`);
      const [x, end] = [Number(t[1]), Number(t[2])];
      const perms = (a) =>
        a.length < 2 ? [a] : a.flatMap((v, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [v, ...p]));
      const ok = (p) => {
        let v = x;
        for (const st of p) {
          v = run(v, st);
          if (!Number.isInteger(v) || v < 0) return false;
        }
        return v === end;
      };
      if (!ok(blocks)) out.push(`the listed order does not turn ${x} into ${end}`);
      const n = new Set(perms(blocks).filter(ok).map(String)).size;
      if (n !== 1) out.push(`${n} orders turn ${x} into ${end}`);
      return out.length ? out.join('; ') : null;
    }
    const blocks = [...String(e.body).matchAll(/<span data-instr[^>]*>([\s\S]*?)<\/span><\/div>/g)].map((m) =>
      blockOf(m[1])
    );
    if (blocks.length < 2) throw new Unparseable(`${blocks.length} blocks`);
    const backwards = /obtient (\d+)/.exec(clean(e.title));
    // no help: only the number chosen, which the programme turns into the result
    if (e.type === 'number-check') {
      if (!backwards) throw new Unparseable(`title « ${e.title} »`);
      const x = num(e.answers[0]);
      return blocks.reduce(run, x) === Number(backwards[1]) ? null : `${x} run forwards does not give ${backwards[1]}`;
    }
    const steps = backwards ? [...blocks].reverse().map(([op, n]) => [INV[op], n]) : blocks;
    const start = num(e.chain.start);
    if (backwards && start !== Number(backwards[1]))
      out.push(`chain starts at ${start}, the result is ${backwards[1]}`);
    if (!backwards && !new RegExp(`avec ${start}\\.$`).test(clean(e.title)))
      out.push(`chain starts at ${start}: « ${e.title} »`);
    if (e.chain.steps.length !== steps.length) return `${e.chain.steps.length} boxes for ${steps.length} blocks`;
    let v = start;
    e.chain.steps.forEach((st, i) => {
      const [op, n] = steps[i];
      // « … »: the step to find is not written (the box still holds its result)
      if (st.op !== '…' && clean(st.op).replace(/\s+/g, ' ') !== `${op} ${n}`)
        out.push(`box ${i + 1} is « ${st.op} », want ${op} ${n}`);
      v = run(v, [op, n]);
      if (!same(num(st.answer), v)) out.push(`box ${i + 1}: ${v}, declared ${st.answer}`);
    });
    // going back up lands on a number the programme does turn into the result
    if (backwards && blocks.reduce(run, v) !== start) out.push(`${v} run forwards does not give ${start}`);
    return out.length ? out.join('; ') : null;
  },
  // GS manipulations: box of 10, game track, balance — read again from the drawing (lib/manipulations.js)
  boiteDix: (e) => {
    const f = readTensFrame(e.svgHtml);
    const out = [...f.problems];
    if (f.cells !== 10) out.push(`${f.cells} cells`);
    const manque = /remplir/.test(e.say);
    if (manque && (f.tokens === 0 || f.tokens === 10)) out.push(`${f.tokens} tokens: nothing to fill`);
    const want = manque ? 10 - f.tokens : f.tokens;
    if (String(e.answers[0]) !== String(want))
      out.push(`${f.tokens} tokens: answer is ${want}, declared ${e.answers[0]}`);
    return out.length ? out.join('; ') : null;
  },
  jeuOie: (e) => {
    const d = readDie(e.body);
    const frogs = e.tiles.map((t, i) => (t.includes('🐸') ? i : -1)).filter((i) => i >= 0);
    if (frogs.length !== 1) return `${frogs.length} frogs on the track`;
    const out = [];
    if (d < 1 || d > 6) out.push(`a die with ${d} pips`);
    const want = frogs[0] + d;
    if (want >= e.tiles.length) out.push(`lands on cell ${want}, the track has ${e.tiles.length}`);
    if (e.tiles.some((t, i) => i !== frogs[0] && /<text\b/.test(t))) out.push('a cell is not blank');
    if (String(e.tileAnswers) !== String([want]))
      out.push(`frog ${frogs[0]} + ${d} = ${want}, declared [${e.tileAnswers}]`);
    if (!e.positional) out.push('blank cells need positional');
    return out.length ? out.join('; ') : null;
  },
  balanceGS: (e, params = {}) => {
    const b = readBalance(e.body);
    if (!b) return 'body is not a balance with one object on each pan';
    if (!b.lower) return 'the balance is level';
    const out = [];
    if (e.tiles[0] !== b.left.o || e.tiles[1] !== b.right.o)
      out.push(`tiles ${e.tiles} vs pans ${b.left.o} ${b.right.o}`);
    const leger = /léger/.test(e.say);
    if (!leger && !/lourd/.test(e.say)) out.push(`no « lourd / léger » in « ${e.say} »`);
    const heavy = b.lower === 'left' ? 0 : 1;
    const want = leger ? 1 - heavy : heavy;
    if (String(e.tileAnswers) !== String([want])) out.push(`answer is tile ${want}, declared [${e.tileAnswers}]`);
    const [h, l] = heavy === 0 ? [b.left, b.right] : [b.right, b.left];
    if (params.trap && l.size <= h.size) out.push('trap: the lighter object is not drawn bigger');
    return out.length ? out.join('; ') : null;
  },
  romanNumeralsReverse: (e) => {
    const r = toRoman(num(e.operation));
    return r === String(e.answers[0]).trim() ? null : `${e.operation} = ${r}, declared ${e.answers[0]}`;
  },
};

module.exports = { GEN_CHECKS, toRoman, fromRoman, vennRule, wordsToNumber, countSymbols };
