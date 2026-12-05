/**
 * Oracle for the generated word problems (generator histoireProbleme, src/assets/js/generators/problemes.js).
 * Reads the statement as the pupil sees it — never the `story` the generator ships — and solves it:
 * who has how many (« Léa a 12 billes »), comparisons (« Elle a 4 billes de plus que Tom », « 3 fois plus »),
 * changes (« elle perd 7 billes », « Maintenant… », « avant ? »), parts of a whole (« en tout »),
 * groups (« Dans chaque sachet », « partage équitablement », « dans des sachets de 6 », « coûte »).
 * A statement it cannot read is Unparseable, a wrong answer is an error.
 */
const { Unparseable, clean, num, same } = require('./arith.js');
const { checkTrace } = require('./word-problems.js');

// Capitalised words that are not people
const NOT_NAMES = new Set(
  'Ce Ces Ses Son Sa Elle Il Au Aux À Pour Pendant Maintenant Dans Chaque Tous Toutes Un Une Combien France Ensuite Le La Les'.split(
    ' '
  )
);
const GAIN = /\b(gagne|gagnée?s?|reçoit|reçue?s?|achète|achetée?s?|marque|marquée?s?)\b/;
const LOSS = /\b(perd|perdue?s?|dépense|dépensée?s?|donne|donnée?s?)\b/;

function sentencesOf(html) {
  return String(html || '')
    .replace(/<\/?p>/g, ' ')
    .split(/(?<=[.?!])\s+/)
    .map((h) => h.trim())
    .filter(Boolean)
    .map((h) => {
      const text = clean(h).replace(/\s+/g, ' ').trim();
      const values = [...h.matchAll(/<strong>([^<]+)<\/strong>/g)].map((m) => {
        const n = clean(m[1]).match(/^\d[\d ]*/);
        if (!n) throw new Unparseable(`no number in « ${clean(m[1])} »`);
        return num(n[0].trim());
      });
      const names = (text.match(/\p{Lu}[\p{Ll}ë]+/gu) || []).filter((w) => !NOT_NAMES.has(w));
      return { text, values, names };
    });
}

function solve(body) {
  let all = sentencesOf(body);
  // the question may come first (histoireProbleme questionFirst): read it last
  if (all.length > 1 && all[0].text.endsWith('?') && !all.at(-1).text.endsWith('?')) all = [...all.slice(1), all[0]];
  const q = all.at(-1);
  if (!q || !q.text.endsWith('?')) throw new Unparseable('no question');
  const facts = all.slice(0, -1);
  const values = facts.flatMap((s) => s.values);
  if (values.length !== 2 || q.values.length) throw new Unparseable(`${values.length} numbers in the facts`);
  const text = facts.map((s) => s.text).join(' ');
  // value: the answer; cls: the Vergnaud class the statement reads as; op: the operation that solves it
  // more: who has the most (a comparison); grows: the quantity is bigger at the end than at the start (a change)
  const R = (value, cls, op, extra = {}) => ({ value, cls, op, ...extra });

  // Who is each sentence about: the first name, or « Il / Elle » = the last one named
  let last = null;
  const subject = (s) => {
    if (/^(Il|Elle) /.test(s.text)) return last;
    if (s.names.length) last = s.names[0];
    else return null;
    return last;
  };
  const after = (s, re) => {
    const m = s.text.match(re);
    if (!m) throw new Unparseable(`no « ${re} » in « ${s.text} »`);
    const name = s.names.find((w) => s.text.indexOf(w) > m.index);
    if (!name) throw new Unparseable(`no name after the comparison in « ${s.text} »`);
    return name;
  };

  // Comparisons, additive (« de plus que ») or multiplicative (« fois plus … que »)
  const compare = (mult) => {
    const have = {};
    let rel = null;
    for (const s of facts) {
      const who = subject(s);
      if (!who) throw new Unparseable(`no subject in « ${s.text} »`);
      const cmp = mult ? / fois (plus|moins) / : / de (plus|moins) qu/;
      const m = s.text.match(cmp);
      if (m) rel = { who, k: s.values[0], dir: m[1], of: after(s, / qu[e’]/) };
      else have[who] = s.values[0];
    }
    if (/^Combien de fois plus/.test(q.text)) {
      const [x, y] = [q.names[0], after(q, / qu[e’]/)];
      if (!(x in have) || !(y in have)) throw new Unparseable('ratio of unknown people');
      return R(have[x] / have[y], 'M2.2', '÷');
    }
    if (/ de (plus|moins) qu/.test(q.text)) {
      const [x, y] = [q.names[0], after(q, / qu[e’]/)];
      if (!(x in have) || !(y in have)) throw new Unparseable('gap of unknown people');
      return R(/ de plus /.test(q.text) ? have[x] - have[y] : have[y] - have[x], 'A3.1', '−');
    }
    if (!rel) throw new Unparseable('no comparison');
    const target = q.names[0];
    const other = target === rel.who ? rel.of : rel.who;
    const more = (x) => ({ more: x > have[other] ? target : other });
    const up = (v, cls) => {
      const x = mult ? v * rel.k : v + rel.k;
      return R(x, cls, mult ? '×' : '+', more(x));
    };
    const down = (v, cls) => {
      const x = mult ? v / rel.k : v - rel.k;
      return R(x, cls, mult ? '÷' : '−', more(x));
    };
    // who = of (+ / ×) k when « plus », (− / ÷) k when « moins »; asking for « of » is the inverse (A3.3 / M2.3)
    const [direct, inverse] = mult ? ['M2.1', 'M2.3'] : ['A3.2', 'A3.3'];
    if (target === rel.who && rel.of in have)
      return rel.dir === 'plus' ? up(have[rel.of], direct) : down(have[rel.of], direct);
    if (target === rel.of && rel.who in have)
      return rel.dir === 'plus' ? down(have[rel.who], inverse) : up(have[rel.who], inverse);
    throw new Unparseable(`cannot find ${target}`);
  };

  if (/ fois (plus|moins) /.test(text) || /^Combien de fois/.test(q.text)) return compare(true);
  if (/ de (plus|moins) qu/.test(`${text} ${q.text}`)) return compare(false);

  // Groups
  const [a, b] = values;
  if (/Dans chaque /.test(text) || (/ coûte /.test(text) && / paie/.test(q.text))) return R(a * b, 'M1.1', '×');
  if (/ partage /.test(text)) return R(a / b, 'M1.2', '÷');
  if (/ dans des \S+ de /.test(text) || (/ coûte /.test(text) && / peut-/.test(q.text))) return R(a / b, 'M1.3', '÷');

  // Changes
  const sign = (s) => (GAIN.test(s) ? 1 : LOSS.test(s) ? -1 : 0);
  if (/ avant ?\?$/.test(q.text)) {
    const change = facts.find((s) => sign(s.text) && s.values.length);
    const end = facts.find((s) => /^Maintenant/.test(s.text));
    if (!change || !end || change === end) throw new Unparseable('change or end missing');
    const d = sign(change.text);
    const start = end.values[0] - d * change.values[0];
    // states: the before / change / after diagram, « ? » where the question is
    const states = { start: '?', change: change.values[0], end: end.values[0], sign: d > 0 ? '+' : '−' };
    return R(start, 'A2.4', d > 0 ? '−' : '+', { grows: d > 0, states });
  }
  if (/ maintenant ?\?$/.test(q.text)) {
    const change = facts.find((s) => sign(s.text));
    if (!change || change === facts[0]) throw new Unparseable('no change');
    const d = sign(change.text);
    const states = { start: facts[0].values[0], change: change.values[0], end: '?', sign: d > 0 ? '+' : '−' };
    return R(facts[0].values[0] + d * change.values[0], d > 0 ? 'A2.1' : 'A2.2', d > 0 ? '+' : '−', {
      grows: d > 0,
      states,
    });
  }
  if (/ avait /.test(text)) {
    const d = sign(q.text);
    if (!d) throw new Unparseable('no gain or loss in the question');
    return R(d * (b - a), 'A2.3', '−', { states: { start: a, change: '?', end: b, sign: d > 0 ? '+' : '−' } });
  }

  // Parts of a whole
  const whole = facts.find((s) => / en tout| à (eux|elles) deux/.test(s.text));
  if (whole) return R(whole.values[0] - values.find((v, i) => i !== values.indexOf(whole.values[0])), 'A1.2', '−');
  if (/ en tout ?\?$/.test(q.text)) return R(a + b, 'A1.1', '+');
  throw new Unparseable(`no known structure in « ${text} »`);
}

// What each sorting box holds, read from its label (what the pupil sees)
const BOX_CLASSES = {
  'Deux parties et le tout': /^A1\./,
  'Quelque chose change': /^A2\./,
  'On compare deux enfants': /^A3\./,
  'On cherche ce qu’il y a à la fin': /^A2\.[12]$/,
  'On cherche ce qui a changé': /^A2\.3$/,
  'On cherche ce qu’il y avait au début': /^A2\.4$/,
  'On cherche l’écart entre les deux': /^A3\.1$/,
  'On cherche la quantité de l’enfant comparé': /^A3\.2$/,
  'On cherche la quantité de l’autre enfant': /^A3\.3$/,
  'On cherche le total de groupes égaux': /^M1\.1$/,
  'On cherche la part de chacun': /^M1\.2$/,
  'On cherche combien de groupes': /^M1\.3$/,
  'Des groupes égaux': /^M1\./,
};

// A story that makes sense: a whole, positive answer
const sound = (html) => {
  const r = solve(html);
  if (!Number.isInteger(r.value) || r.value < 1) throw new Error(`« ${clean(html)} » gives ${r.value}`);
  return r;
};

// The key-word traps of a one-step story (problemes.js trapsOf): each is the story's two numbers with the
// opposite of the operation that solves it, not the answer, with a hint to show → null or what is wrong
const OPPOSITE = { '+': '−', '−': '+', '×': '÷', '÷': '×' };
function trapsWrong(html, traps) {
  if (!traps || !traps.length) return null;
  const r = solve(html);
  const [a, b] = sentencesOf(html)
    .filter((x) => !x.text.endsWith('?'))
    .flatMap((x) => x.values);
  for (const t of traps) {
    const v = num(t.answer);
    if (!String(t.hint || '').trim()) return `the trap ${t.answer} has no hint`;
    if (same(v, r.value)) return `the trap ${t.answer} is the answer`;
    if (t.kind) {
      const bad = otherTrapWrong(t, [a, b]);
      if (bad) return bad;
      continue;
    }
    const op = OPPOSITE[r.op];
    if (!same(apply(a, op, b), v) && !same(apply(b, op, a), v))
      return `the trap ${t.answer} is not ${a} ${op} ${b} (the story is solved by ${r.op})`;
  }
  return null;
}

// A copy / sum / step trap: a number of the story, the sum of them all, one operation on two of them (the
// first step of a two-step story) — the caller has checked it is not the answer
function otherTrapWrong(t, nums, answer) {
  const v = num(t.answer);
  if (answer !== undefined && same(v, answer)) return `the trap ${t.answer} is the answer`;
  if (t.kind === 'copy') return nums.some((x) => same(x, v)) ? null : `the copy trap ${v} is not in the story`;
  if (t.kind === 'sum')
    return same(
      nums.reduce((x, y) => x + y, 0),
      v
    )
      ? null
      : `the sum trap ${v} is not the sum of ${nums.join(', ')}`;
  if (t.kind === 'step') {
    for (const x of nums)
      for (const y of nums) for (const op of ['+', '−', '×', '÷']) if (same(apply(x, op, y), v)) return null;
    return `the step trap ${v} is not one operation on the story's numbers`;
  }
  return `unknown trap kind ${t.kind}`;
}

// A question the facts cannot answer, and why — read from the text: a child the story does not name,
// a moment it does not tell (« demain »), an age or a price it never gives
function unanswerable(facts, q) {
  const t = clean(q);
  const named = new Set(sentencesOf(facts).flatMap((x) => x.names));
  const who = (t.match(/\p{Lu}[\p{Ll}ë]+/gu) || []).filter((w) => !NOT_NAMES.has(w) && w !== 'Quel');
  if (who.some((w) => !named.has(w))) return 'a child not in the story';
  const f = clean(facts);
  if (/ demain /.test(t) && !/demain/.test(f)) return 'tomorrow';
  if (/^Quel âge /.test(t) && !/ ans\b/.test(f)) return 'an age';
  if (/ coûte /.test(t) && !/ coûte | € /.test(f)) return 'a price';
  return null;
}

// ── Two-step stories (problemeEtapes) ────────────────────────────────────
// The facts are read in order into a small world — who has how many, what changed on which day, what was
// bought and at what price, what was shared — then any question is asked of it: ask(q) → { value, given }
// (given: the story says it in so many words), null when the facts cannot answer it.
const STEP_NOT_NAMES = new Set([...NOT_NAMES, 'Dimanche', 'Lundi', 'Mardi', 'Ils', 'Elles', 'Étape']);
function world(factsHtml) {
  const facts = sentencesOf(factsHtml);
  const namesOf = (s) => s.names.filter((w) => !STEP_NOT_NAMES.has(w));
  const have = {};
  const given = {};
  const days = {};
  const asked = { people: [] };
  let last = null;
  let buying = null;
  for (const s of facts) {
    const t = s.text;
    const named = namesOf(s);
    for (const w of named) if (!asked.people.includes(w)) asked.people.push(w);
    // the subject: the first name, or « il / elle » (after a day) = the last one named
    const who = /^((Lundi|Mardi), )?(il|elle|Il|Elle) /.test(t) ? last : named[0] || last;
    if (named.length) last = named[0];
    const [x, y] = s.values;
    let m;
    if (
      (m = t.match(/^(Lundi|Mardi), /)) ||
      /^(Ce matin|À la récréation|Pendant une partie|Au tour suivant|Au marché|Pour son anniversaire), /.test(t)
    ) {
      const d = GAIN.test(t) ? 1 : LOSS.test(t) ? -1 : 0;
      if (!d || !(who in have)) throw new Unparseable(`change « ${t} »`);
      have[who] += d * x;
      given[who] = false;
      if (m) days[m[1].toLowerCase()] = have[who];
    } else if (/^Dimanche soir, \S+ a /.test(t)) {
      have[who] = x;
      given[who] = true;
      days.dimanche = x;
    } else if (/ ont .* à (eux|elles) deux\.$/.test(t)) asked.pair = { names: named, total: x };
    else if (/^\S+ a .* et \S+ a .*\.$/.test(t) && s.values.length === 2) {
      have[named[0]] = x;
      have[named[1]] = y;
      given[named[0]] = given[named[1]] = true;
    } else if ((m = t.match(/ a .* de (plus|moins) (?:que |qu’)(\S+)\.$/))) {
      if (!(m[2] in have)) throw new Unparseable(`compared to an unknown child: « ${t} »`);
      have[who] = have[m[2]] + (m[1] === 'plus' ? x : -x);
      given[who] = false;
    } else if ((m = t.match(/ a .* fois (plus|moins) .* (?:que |qu’)(\S+)\.$/))) {
      if (!(m[2] in have)) throw new Unparseable(`compared to an unknown child: « ${t} »`);
      have[who] = m[1] === 'plus' ? have[m[2]] * x : have[m[2]] / x;
      given[who] = false;
    } else if ((m = t.match(/^Au magasin, \d+ (.+?) coûtent /))) asked.lot = { count: x, thing: m[1], v: y };
    else if (/ veut acheter /.test(t)) asked.want = x;
    else if ((m = t.match(/ achète (\d+) (.+?) à \d+ € chacune? et (?:un|une) (.+) à \d+ € ?\.$/))) {
      // « Elle achète 3 cahiers à 4 € chacun et un stylo à 9 €. »: so much for the lot, so much in all
      const [g, each, one] = s.values;
      asked.cost = { count: g, things: m[2], v: g * each };
      asked.spent = g * each + one;
      if (!(who in have)) throw new Unparseable(`« ${t} »: no money`);
      have[who] -= asked.spent;
      given[who] = false;
    } else if ((m = t.match(/ achète (\d+) (\S+)/))) buying = { who, count: x, thing: m[2], line: t };
    else if ((m = t.match(/^Dans chaque (\S+), il y a /))) {
      if (!buying) throw new Unparseable(`« ${t} »: nothing bought`);
      asked.each = { box: m[1], v: x };
      asked.bought = buying.count * x;
      have[buying.who] = (have[buying.who] || 0) + asked.bought;
      given[buying.who] = false;
    } else if ((m = t.match(/^Chaque (.+) coûte /))) {
      if (!buying) throw new Unparseable(`« ${t} »: nothing bought`);
      asked.price = { thing: m[1], v: x };
      asked.cost = { count: buying.count, things: buying.thing, v: buying.count * x };
      // without the money the child had (a part of the story), only the cost is known
      if (buying.who in have) {
        have[buying.who] -= asked.cost.v;
        given[buying.who] = false;
      }
    } else if (/ partagent équitablement entre /.test(t)) {
      asked.share = Object.values(have).reduce((a, b) => a + b, 0) / x;
    } else if (/ partage équitablement ce qui reste entre /.test(t)) {
      if (!(who in have)) throw new Unparseable(`« ${t} »: nothing to share`);
      asked.share = have[who] / x;
    } else if (/^\S+ a [^,]*\.$/.test(t) && s.values.length === 1) {
      have[who] = x;
      given[who] = true;
    } else throw new Unparseable(`« ${t} »`);
  }
  const values = facts.flatMap((s) => s.values);
  const ask = (qHtml) => {
    const q = clean(qHtml).replace(/\s+/g, ' ').trim();
    if (unanswerable(factsHtml, qHtml)) return null;
    const names = (q.match(/\p{Lu}[\p{Ll}ë]+/gu) || []).filter((w) => !STEP_NOT_NAMES.has(w));
    const R = (value, isGiven = false) => ({ value, given: isGiven });
    // a child's quantity: said, or the rest of the pair's total
    const of = (w) => {
      if (w in have) return have[w];
      const other = asked.pair && asked.pair.names.includes(w) && asked.pair.names.find((x) => x !== w);
      return other && other in have ? asked.pair.total - have[other] : undefined;
    };
    let m;
    if (/ chaque ami reçoit/.test(q) && 'share' in asked) return R(asked.share);
    if (/ dépense-t-(il|elle) en tout \?$/.test(q) && 'spent' in asked) return R(asked.spent);
    // a lot at a price: « 5 cahiers coûtent 15 € » — one costs 15 ÷ 5, the lot is said
    const lotOf = (thing) => asked.lot && asked.lot.thing.split(' ')[0].replace(/[sx]$/, '') === thing.split(' ')[0];
    if ((m = q.match(/^Combien coûtent les (\d+) (.+) \?$/)) && asked.lot && num(m[1]) === asked.lot.count)
      return R(asked.lot.v, true);
    if ((m = q.match(/^Combien coûte (?:un|une) (.+) \?$/)) && lotOf(m[1])) return R(asked.lot.v / asked.lot.count);
    if (/ va-t-(il|elle) payer \?$/.test(q) && asked.lot && 'want' in asked)
      return R((asked.want * asked.lot.v) / asked.lot.count);
    if ((m = q.match(/^Combien coûtent les (\d+) (.+) \?$/)) && asked.cost) {
      if (num(m[1]) !== asked.cost.count || !asked.cost.things.startsWith(m[2].split(' ')[0]))
        throw new Unparseable(`« ${q} »: not what was bought`);
      return R(asked.cost.v);
    }
    if ((m = q.match(/^Combien coûte (?:un|une) (.+) \?$/)) && asked.price && m[1] === asked.price.thing)
      return R(asked.price.v, true);
    if ((m = q.match(/ y a-t-il dans (?:un|une) (\S+) \?$/)) && asked.each && m[1] === asked.each.box)
      return R(asked.each.v, true);
    if (/ achetée?s? \?$/.test(q) && 'bought' in asked) return R(asked.bought);
    if ((m = q.match(/ reste-t-il à (\S+) \?$/)) && m[1] in have) return R(have[m[1]]);
    if ((m = q.match(/ (dimanche|lundi|mardi) soir \?$/)) && m[1] in days) return R(days[m[1]], m[1] === 'dimanche');
    if ((m = q.match(/ de plus (?:que |qu’)(\S+) \?$/))) {
      const [a, b] = [of(names[0]), of(m[1])];
      return a === undefined || b === undefined ? null : R(a - b);
    }
    if (/ en tout \?$/.test(q)) {
      const who = asked.people;
      if (who.some((w) => of(w) === undefined)) return null;
      return R(who.reduce((a, w) => a + of(w), 0));
    }
    if (names.length === 1 && /^Combien .* a-t-(il|elle) \?$/.test(q)) {
      const w = names[0];
      return of(w) === undefined ? null : R(of(w), Boolean(given[w]));
    }
    throw new Unparseable(`question « ${q} »`);
  };
  return { ask, values };
}

// The worked steps shown: [{ q (or ''), a, op, b, result }] — read from <div data-step>
function workedSteps(html) {
  return [...String(html).matchAll(/<div data-step="(\d)"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => {
    const q = (m[2].match(/<span data-q>([\s\S]*?)<\/span>/) || [])[1] || '';
    const calc = clean((m[2].match(/<span data-calc[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '');
    const c = calc.replace(/\s/g, '').match(/^(\d+)([+−×÷])(\d+)=(\d+)$/);
    if (!c) throw new Unparseable(`calculation « ${calc} »`);
    return { k: Number(m[1]), q, a: num(c[1]), op: c[2], b: num(c[3]), result: num(c[4]) };
  });
}
const apply = (a, op, b) => (op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b);

// What a question asks / a sentence says: its form (en tout, de plus que, maintenant, avant, chaque ami,
// or « X a … ») and who it is about, in order
function answerForm(text, storyNames) {
  const t = clean(text).replace(/\s+/g, ' ');
  const names = (t.match(/\p{Lu}[\p{Ll}ë]+/gu) || []).filter(
    (w) => !NOT_NAMES.has(w) && !['Avant', 'Chaque', 'Quelle'].includes(w)
  );
  const cmp = t.match(/ de (plus|moins) /);
  const form = cmp
    ? `de ${cmp[1]}`
    : / en tout/.test(t)
      ? 'en tout'
      : /maintenant/i.test(t)
        ? 'maintenant'
        : /^Avant|avant ?\?$/.test(t)
          ? 'avant'
          : /chaque ami/i.test(t)
            ? 'chaque'
            : 'a';
  // « en tout » without names: all the story's children; « maintenant / avant » without a name: the story's one
  const who = names.length ? names : form === 'en tout' ? storyNames : form === 'chaque' ? [] : storyNames.slice(0, 1);
  return `${form}: ${who.join(', ')}`;
}

// Products of measures (M3): the statement gives two factors (→ their product) or a product and one factor
// (→ the other). A product is what the text calls a whole: « il y a 280 chaises, rangées en », « une aire
// de », « peut faire / composer 24 tenues / menus », « parcourt 320 km en », « doit parcourir », « remplit
// … de 100 litres en »
function solveProduct(body) {
  const all = sentencesOf(body);
  const q = all.at(-1);
  const facts = all.slice(0, -1);
  const text = facts.map((x) => x.text).join(' ');
  const values = facts.flatMap((x) => x.values);
  if (values.length !== 2) throw new Unparseable(`${values.length} numbers`);
  const WHOLE =
    / il y a (\d[\d ]*) chaises , rangées en | une aire de (\d[\d ]*) m² | (?:faire|composer) (\d[\d ]*) (?:tenues|menus) | parcourt (\d[\d ]*) km en | doit parcourir (\d[\d ]*) km | baignoire de (\d[\d ]*) litres en /;
  const m = ` ${text} `.match(WHOLE);
  if (!m) {
    // two factors: the question asks for the whole
    if (
      !/^Combien (y a-t-il de chaises|de tenues|de menus|de kilomètres parcourt|de litres d’eau a-t-il)|^Quelle est son aire/.test(
        q.text
      )
    )
      throw new Unparseable(`« ${q.text} » with two factors`);
    return values[0] * values[1];
  }
  const whole = num(m.slice(1).find(Boolean).replace(/\s/g, ''));
  const other = values.find((v, i) => i !== values.indexOf(whole));
  if (other === undefined || !values.includes(whole)) throw new Unparseable('the whole is not a number of the story');
  return whole / other;
}

// What a bar schema says its « ? » is, read from the schema alone: a part-whole adds its parts or takes
// them from the whole; a comparison's unknown bar is the other one plus or minus the gap, depending on
// which bar is drawn the longer
function schemaSays(sc) {
  const n = (x) => num(String(x).replace(/\s/g, ''));
  if (sc.kind === 'pw') {
    const known = sc.parts.filter((p) => p !== '?').map(n);
    const sum = known.reduce((x, y) => x + y, 0);
    return sc.whole === '?' ? sum : n(sc.whole) - sum;
  }
  if (sc.diff === '?') return Math.abs(n(sc.a.v) - n(sc.b.v));
  const unknown = sc.a.v === '?' ? 'a' : 'b';
  const other = n(sc[unknown === 'a' ? 'b' : 'a'].v);
  return sc.longer === unknown ? other + n(sc.diff) : other - n(sc.diff);
}

// phraseReponse build: every arrangement of the pills that is an answer sentence (one of the forms the
// stories use), says the answer and is in the question's form is accepted, and only those
const glue = (parts) =>
  parts
    .join(' ')
    .replace(/\bque ([AEIOUÉÈÊÎÔÛŒHaeiouéèêîôûœh])/g, 'qu’$1')
    .replace(/\s+/g, ' ')
    .trim();
function* orders(n, seq = []) {
  if (seq.length) yield seq;
  for (let i = 0; i < n; i++) if (!seq.includes(i)) yield* orders(n, [...seq, i]);
}
const N_RE = '(\\d[\\d\\s\\u00a0]*)[\\s\\u00a0](?:€|\\p{Ll}+)';
const ANSWER_SENTENCES = [
  new RegExp(`^Maintenant, \\p{Lu}[\\p{Ll}ë]+ a ${N_RE}$`, 'u'),
  new RegExp(`^Avant, \\p{Lu}[\\p{Ll}ë]+ avait ${N_RE}$`, 'u'),
  new RegExp(`^\\p{Lu}[\\p{Ll}ë]+ et \\p{Lu}[\\p{Ll}ë]+ ont ${N_RE} en tout$`, 'u'),
  new RegExp(`^\\p{Lu}[\\p{Ll}ë]+ a ${N_RE} de (?:plus|moins) (?:que |qu’)\\p{Lu}[\\p{Ll}ë]+$`, 'u'),
  new RegExp(`^Chaque ami reçoit ${N_RE}$`, 'u'),
  new RegExp(`^\\p{Lu}[\\p{Ll}ë]+ a ${N_RE}$`, 'u'),
];
function buildAnswerWrong(ask, value, want, storyNames) {
  const good = new Set();
  for (const seq of orders(ask.pills.length)) {
    const t = glue(seq.map((i) => ask.pills[i]));
    const m = ANSWER_SENTENCES.map((re) => t.match(re)).find(Boolean);
    if (!m || /^(Avant|Chaque|Maintenant) a /.test(t)) continue;
    if (same(num(m[1].replace(/[\s\u00a0]/g, '')), value) && answerForm(t, storyNames) === want) good.add(t);
  }
  const said = new Set(ask.answers);
  const missing = [...good].filter((t) => !said.has(t));
  const extra = [...said].filter((t) => !good.has(t));
  return missing.length || extra.length
    ? `accepted ${[...said].join(' / ')}; answering ${[...good].join(' / ')}`
    : null;
}

const HISTOIRE_CHECKS = {
  // « Quel schéma ? »: the story solved from its text; exactly one schema says that answer (its numbers
  // from the story, its names the story's children), it is the one declared, and the number asked next
  quelSchema: (e) => {
    const [one, two] = e.ss.stages;
    const r = sound(one.html);
    const schemas = one.ask.choices.map((c) => {
      const m = String(c).match(/data-schema='([^']*)'/);
      if (!m) throw new Unparseable('a choice without its schema');
      return JSON.parse(m[1].replace(/&#39;/g, "'"));
    });
    const storyNums = sentencesOf(one.html).flatMap((x) => x.values);
    const out = [];
    schemas.forEach((sc, i) => {
      const shown = sc.kind === 'pw' ? [sc.whole, ...sc.parts] : [sc.a.v, sc.b.v, sc.diff];
      for (const x of shown)
        if (x !== '?' && !storyNums.includes(num(String(x).replace(/\s/g, ''))))
          out.push(`schema ${i}: ${x} is not in the story`);
      if (shown.filter((x) => x === '?').length !== 1) out.push(`schema ${i}: not one « ? »`);
      if (sc.kind === 'cmp' && ![sc.a.name, sc.b.name].every((nm) => one.html.includes(nm)))
        out.push(`schema ${i}: names not in the story`);
    });
    const says = schemas.map(schemaSays);
    const fit = says.map((v, i) => (same(v, r.value) ? i : -1)).filter((i) => i >= 0);
    if (fit.length !== 1) out.push(`the story gives ${r.value}; schemas say ${says.join(', ')}`);
    else if (one.ask.answer !== fit[0]) out.push(`the right schema is ${fit[0]}, declared ${one.ask.answer}`);
    if (says.some((v) => v <= 0)) out.push(`a schema says ${says.join(', ')}`);
    if (!same(num(two.ask.answer), r.value)) out.push(`the story gives ${r.value}, declared ${two.ask.answer}`);
    const trap = trapsWrong(one.html, two.ask.traps);
    if (trap) out.push(trap);
    return out.length ? out.join('; ') : null;
  },
  histoireProduit: (e) => {
    // the combinations table: one line per item of the first kind, one column per item of the second
    const grid = (String(e.body).match(/<div data-grid[\s\S]*?<\/table><\/div>/) || [])[0];
    const body = grid ? e.body.replace(grid, '') : e.body;
    const want = solveProduct(body);
    if (grid) {
      const facts = sentencesOf(body).slice(0, -1);
      const [a, b] = facts.flatMap((x) => x.values);
      const lines = (grid.match(/<th scope="row"/g) || []).length;
      const cols = (grid.match(/<th scope="col"/g) || []).length;
      const boxes = (grid.match(/<td class/g) || []).length;
      if (!/^Combien de menus/.test(sentencesOf(body).at(-1).text))
        return 'a combinations table, but the question is not the number of menus';
      if (lines !== a || cols !== b || boxes !== a * b)
        return `the table is ${lines} × ${cols} (${boxes} boxes), the story says ${a} and ${b}`;
      // every box shows its line's entrée and its column's dessert, every item its own emoji
      const emoji = (h) => (h.match(/<span data-e[^>]*>([^<]*)<\/span>/) || [])[1];
      const heads = [...grid.matchAll(/<th scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => emoji(m[1]));
      const lineHeads = [];
      for (const tr of grid.match(/<tr><th scope="row"[\s\S]*?<\/tr>/g)) {
        const line = emoji(tr.match(/<th scope="row"[^>]*>([\s\S]*?)<\/th>/)[1]);
        lineHeads.push(line);
        const shown = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => clean(m[1]).replace(/\s+/g, ''));
        const want = heads.map((h) => `${line}${h}`);
        if (shown.join('|') !== want.join('|')) return `the line ${line} shows ${shown.join(', ')}`;
      }
      const items = [...heads, ...lineHeads];
      if (items.some((x) => !x) || new Set(items).size !== items.length) return 'two items share an emoji';
    }
    if (!Number.isInteger(want) || want < 1) return `the statement gives ${want}`;
    if (!same(num(e.answers[0]), want)) return `the statement gives ${want}, declared ${e.answers}`;
    return checkTrace(e.operation, e.answers, `${e.title} ${e.body}`);
  },
  // Two changes in a row: Monday's change, then Tuesday's or the whole (« Sur les deux jours, il a perdu… »);
  // the choice (gagné / perdu) and the number asked are the unknown change's sign and size; the chain
  // drawn says the story's changes
  histoireBilan: (e) => {
    const [one, two] = e.ss.stages;
    const facts = sentencesOf(one.html).filter((x) => !x.text.endsWith('?'));
    const signed = (x) => {
      const d = / (gagné|perdu) /.test(x.text)
        ? x.text.includes('gagné')
          ? 1
          : -1
        : GAIN.test(x.text)
          ? 1
          : LOSS.test(x.text)
            ? -1
            : 0;
      if (!d || x.values.length !== 1) throw new Unparseable(`« ${x.text} »`);
      return d * x.values[0];
    };
    const mon = facts.find((x) => /^Lundi, /.test(x.text));
    const tue = facts.find((x) => /^Mardi, /.test(x.text) && !/ en gagne ou en perd /.test(x.text));
    const all = facts.find((x) => /^Sur les deux jours, /.test(x.text));
    if (!mon || Boolean(tue) === Boolean(all)) throw new Unparseable('Monday, then Tuesday or the whole');
    const d1 = signed(mon);
    const [unknown, v] = tue ? ['bilan', d1 + signed(tue)] : ['mardi', signed(all) - d1];
    if (!v) return 'nothing won or lost';
    const said = clean(one.ask.choices[one.ask.answer]);
    if (/gagné/.test(said) !== v > 0) return `« ${said} » but the change is ${v}`;
    const t = clean(two.ask.text);
    if (!(unknown === 'bilan' ? / sur les deux jours/ : / mardi/).test(t))
      return `« ${t} » does not ask the ${unknown}`;
    if (/gagné/.test(t) !== v > 0 || /perdu/.test(t) !== v < 0) return `« ${t} » but the change is ${v}`;
    if (!same(num(two.ask.answer), Math.abs(v))) return `the change is ${v}, declared ${two.ask.answer}`;
    const sg = (d) => `${d > 0 ? '+' : '−'}${Math.abs(d)}`;
    const want = `Lundi ${sg(d1)}, Mardi ${tue ? sg(signed(tue)) : '?'}, Sur les deux jours ${all ? sg(signed(all)) : '?'}`;
    const drawn = (String(two.html).match(/role="img" aria-label="([^"]*)"/) || [])[1];
    if (!drawn || clean(drawn).replace(/\s(?=\d)/g, '') !== want)
      return `the chain shows « ${drawn} », not « ${want} »`;
    return null;
  },
  // The sentence picked says the story's answer, in the question's form, about the question's children;
  // every other one says another number, another form or another child
  phraseReponse: (e) => {
    const [one, two] = e.ss.stages;
    const r = sound(one.html);
    if (!same(num(one.ask.answer), r.value)) return `the story gives ${r.value}, declared ${one.ask.answer}`;
    const all = sentencesOf(one.html);
    const storyNames = [...new Set(all.slice(0, -1).flatMap((x) => x.names))];
    const want = answerForm(all.at(-1).text, storyNames);
    if (two.ask.kind === 'build') return buildAnswerWrong(two.ask, r.value, want, storyNames);
    const fits = two.ask.choices.map((c) => {
      const v = sentencesOf(c).flatMap((x) => x.values);
      return v.length === 1 && same(v[0], r.value) && answerForm(c, storyNames) === want;
    });
    if (fits.filter(Boolean).length !== 1 || !fits[two.ask.answer])
      return `sentences answering « ${want} » = ${r.value}: ${fits.map((f, i) => (f ? i : '')).join('')}, declared ${two.ask.answer}`;
    return null;
  },
  // Another child's result: « Oui » only when it is the story's answer; « Non » when it is not, and lies on
  // the wrong side of a number of the story (seen without calculating); then the story's answer
  resultatPossible: (e) => {
    const [one, two] = e.ss.stages;
    const r = sound(one.html);
    const m = String(one.ask.text).match(/a trouvé <strong>(\d[\d\s]*)/);
    if (!m) throw new Unparseable('no result shown');
    const shown = num(m[1].replace(/\s/g, ''));
    const said = clean(one.ask.choices[one.ask.answer]);
    const story = sentencesOf(one.html).flatMap((x) => x.values);
    if (same(shown, r.value)) {
      if (!/^Oui/.test(said)) return `${shown} is the answer, the choice says « ${said} »`;
    } else {
      if (!/^Non/.test(said)) return `${shown} is wrong (${r.value}), the choice says « ${said} »`;
      if (!story.some((x) => (r.value - x) * (shown - x) < 0))
        return `${shown} is wrong but on the same side of every number as ${r.value}: it takes a calculation`;
    }
    return same(num(two.ask.answer), r.value) ? null : `the story gives ${r.value}, declared ${two.ask.answer}`;
  },
  // The size picked: the story's numbers rounded to one digit, calculated with the story's operation; the
  // three sizes ten times apart; the exact answer within × 1.5 of it
  ordreDeGrandeur: (e) => {
    const [one, two] = e.ss.stages;
    const r = sound(one.html);
    const sizes = one.ask.choices.map((c) => {
      const m = clean(c).match(/^environ (\d[\d\s]*)/);
      if (!m) throw new Unparseable(`choice « ${clean(c)} »`);
      return num(m[1].replace(/\s/g, ''));
    });
    for (let i = 1; i < sizes.length; i++) if (sizes[i] !== sizes[i - 1] * 10) return `sizes ${sizes.join(', ')}`;
    const round = (v) => {
      const p = 10 ** Math.floor(Math.log10(v));
      return Math.round(v / p) * p;
    };
    const [x, y] = sentencesOf(one.html)
      .flatMap((s) => s.values)
      .map(round);
    const [hi, lo] = x > y ? [x, y] : [y, x];
    const est = { '+': x + y, '−': hi - lo, '×': x * y, '÷': hi / lo }[r.op];
    const pick = sizes[one.ask.answer];
    if (pick !== est) return `rounded, the calculation gives ${est}, the choice is ${pick}`;
    if (pick / r.value > 1.5 || r.value / pick > 1.5) return `${pick} is not close to ${r.value}`;
    return same(num(two.ask.answer), r.value) ? null : `the story gives ${r.value}, declared ${two.ask.answer}`;
  },
  // Two-step problems: the story (facts + its question) is the same at every stage; each number asked is the
  // answer of the question shown with it (« Étape 1 : Combien … ? », « la question de l’histoire »);
  // the first question picked answers something the story does not say, that the story's question needs
  // (one more operation with a number of the story gives its answer); every other choice is the story's
  // question itself, already said in the story, or not answerable; worked steps calculate right, step 1
  // answers the first question, step 2 uses its result and gives the story's answer
  problemeEtapes: (e) => {
    const stages = e.ss.stages;
    const storyOf = (html) => String(html).replace(/<div data-worked[\s\S]*$/, '');
    const story = storyOf(stages[0].html);
    if (stages.some((s) => storyOf(s.html) !== story)) return 'the story changes between stages';
    const ps = [...story.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    if (ps.length !== 2) throw new Unparseable('facts, then the question');
    const [factsHtml, finalQ] = ps;
    const W = world(factsHtml);
    const fin = W.ask(finalQ);
    if (!fin) return 'the story cannot answer its question';
    if (!Number.isInteger(fin.value) || fin.value < 1) return `the story gives ${fin.value}`;
    const isFinal = (q) => clean(q) === clean(finalQ);
    const nums = sentencesOf(factsHtml).flatMap((x) => x.values);
    for (const st of stages)
      for (const t of st.ask.traps || []) {
        if (!String(t.hint || '').trim()) return `the trap ${t.answer} has no hint`;
        const bad = otherTrapWrong(t, nums, fin.value);
        if (bad) return bad;
      }
    // the first question: not said, needed (one operation with a story number gives the story's answer)
    const firstOk = (q) => {
      const r = W.ask(q);
      if (!r || r.given || isFinal(q) || !Number.isInteger(r.value) || r.value < 1) return false;
      return W.values.some((x) =>
        ['+', '−', '×', '÷'].some(
          (op) => same(apply(r.value, op, x), fin.value) || same(apply(x, op, r.value), fin.value)
        )
      );
    };
    const worked = workedSteps(stages[0].html);
    for (const w of worked)
      if (!same(apply(w.a, w.op, w.b), w.result)) return `step ${w.k}: ${w.a} ${w.op} ${w.b} ≠ ${w.result}`;
    if (worked.length) {
      const [one, two] = worked;
      if (one.q && !firstOk(one.q)) return `step 1 « ${clean(one.q)} » is not a first question`;
      if (one.q && !same(W.ask(one.q).value, one.result))
        return `step 1 gives ${one.result}, its question ${W.ask(one.q).value}`;
      if (two) {
        if (two.a !== one.result && two.b !== one.result) return 'step 2 does not use step 1';
        if (!same(two.result, fin.value)) return `step 2 gives ${two.result}, the story ${fin.value}`;
      } else if (!one.q) throw new Unparseable('one worked step without its question');
    }
    for (const st of stages) {
      const a = st.ask;
      const t = clean(a.text);
      if (a.kind === 'choice') {
        const right = a.choices[a.answer];
        if (/À quelle question répond l’étape 1/.test(t)) {
          if (!worked.length) throw new Unparseable('no worked steps');
          const r = W.ask(right);
          if (!r || !same(r.value, worked[0].result) || !firstOk(right))
            return `« ${clean(right)} » is not what step 1 found`;
          for (const [i, q] of a.choices.entries()) {
            const x = i !== a.answer && W.ask(q);
            if (x && same(x.value, worked[0].result)) return `« ${clean(q)} » is answered by step 1 too`;
          }
        } else if (/Que faut-il chercher d’abord/.test(t)) {
          if (!firstOk(right)) return `« ${clean(right)} » is not a first question`;
          for (const [i, q] of a.choices.entries()) {
            if (i === a.answer) continue;
            const x = W.ask(q);
            if (x && !x.given && !isFinal(q)) return `« ${clean(q)} » could come first too`;
          }
        } else throw new Unparseable(`choice « ${t} »`);
      } else if (a.kind === 'number') {
        const m = String(a.text).match(/(Combien[^?]*\?)/);
        const r = m ? W.ask(m[1]) : / la question de l’histoire/.test(t) ? fin : null;
        if (!r) throw new Unparseable(`number « ${t} »`);
        if (m && !firstOk(m[1])) return `« ${clean(m[1])} » is not a first question`;
        if (!same(num(a.answer), r.value)) return `« ${t} » gives ${r.value}, declared ${a.answer}`;
      } else throw new Unparseable(`ask ${a.kind}`);
    }
    return null;
  },
  // The bar model to build is the story's: its boxes hold the statement's numbers and one « ? » where the
  // question is, they add up (parts = whole, the gap = the longer bar − the shorter), the longer bar is the
  // child who has more; the answer is the story's
  histoireBarres: (e) => {
    const r = sound(e.body);
    if (!same(num(e.answers[0]), r.value)) return `the story gives ${r.value}, declared ${e.answers[0]}`;
    const bm = e.bm;
    const v = (x) => (String(x) === '?' ? r.value : num(x));
    const boxes = bm.mode === 'part-whole' ? [bm.whole, ...bm.parts] : [bm.ref, bm.compared, bm.diff];
    if (boxes.filter((x) => String(x) === '?').length !== 1) return 'not one « ? »';
    const given = sentencesOf(e.body)
      .flatMap((x) => x.values)
      .sort((a, b) => a - b);
    const known = boxes
      .filter((x) => String(x) !== '?')
      .map(num)
      .sort((a, b) => a - b);
    if (known.join('|') !== given.join('|')) return `boxes ${known.join(', ')}, statement ${given.join(', ')}`;
    if (bm.mode === 'part-whole') {
      if (
        !same(
          bm.parts.reduce((a, x) => a + v(x), 0),
          v(bm.whole)
        )
      )
        return 'the parts do not make the whole';
      const where = String(bm.whole) === '?' ? 'A1.1' : 'A1.2';
      return where === r.cls ? null : `the « ? » is for ${where}, the story is ${r.cls}`;
    }
    if (!same(Math.abs(v(bm.ref) - v(bm.compared)), v(bm.diff))) return 'the gap is not the difference';
    const where = String(bm.diff) === '?' ? ['A3.1'] : ['A3.2', 'A3.3'];
    if (!where.includes(r.cls)) return `the « ? » is for ${where}, the story is ${r.cls}`;
    const longer = v(bm.ref) > v(bm.compared) ? bm.refLabel : bm.compLabel;
    if (r.more && longer !== r.more) return `the longer bar is ${longer}, ${r.more} has more`;
    if (!r.more) {
      // the gap asked: each bar is the child the statement gives that number to
      for (const [label, x] of [
        [bm.refLabel, bm.ref],
        [bm.compLabel, bm.compared],
      ])
        if (!new RegExp(`${label} a <strong>${String(x).replace(/\s/g, '\\s')}\\b`).test(e.body))
          return `the bar of ${label} is not the statement's ${x}`;
    }
    return null;
  },
  // The diagram the pupil must build is the story's (« ? » where the question is, + for a gain), the filled
  // one shown next says the same, the answer is the story's
  schemaAvantApres: (e) => {
    const [one, two] = e.ss.stages;
    const r = sound(one.html);
    if (!r.states) throw new Unparseable(`${r.cls}: not a change`);
    const n = (v) => String(v).replace(/\s/g, '');
    const { slots, sign } = one.ask;
    for (const k of ['start', 'change', 'end'])
      if (n(slots[k]) !== n(r.states[k])) return `${k}: the story says ${r.states[k]}, the diagram wants ${slots[k]}`;
    if (sign !== r.states.sign) return `the arrow: the story says ${r.states.sign}, the diagram wants ${sign}`;
    const chips = one.ask.chips.map(n).sort().join('|');
    if (
      chips !==
      ['start', 'change', 'end']
        .map((k) => n(slots[k]))
        .sort()
        .join('|')
    )
      return `chips ${chips}`;
    const boxes = [...two.html.matchAll(/<span class="inline-flex[^"]*">([^<]*)<\/span>/g)].map((m) => n(m[1]));
    const want = [slots.start, slots.change === '?' ? '?' : sign + slots.change, slots.end].map(n);
    if (boxes.join('|') !== want.join('|')) return `the filled diagram shows ${boxes.join(' ')}, not ${want.join(' ')}`;
    return same(num(two.ask.answer), r.value) ? null : `the story gives ${r.value}, declared ${two.ask.answer}`;
  },
  // Stage 1: the facts without numbers say who has more / whether it grows; stage 2: the full story's answer
  histoireSansNombres: (e) => {
    const [one, two] = e.ss.stages;
    if (/\d/.test(clean(one.html))) return 'numbers in the story told without numbers';
    const r = sound(two.html);
    if (!same(num(two.ask.answer), r.value)) return `the story gives ${r.value}, declared ${two.ask.answer}`;
    // the same story: the same sentences once the numbers are hidden
    const hidden = clean(one.html).replace(/\s+/g, ' ');
    const full = clean(two.html.replace(/<p>[^<]*\?<\/p>$|<p>(?:(?!<p>).)*\?<\/p>$/, ''));
    if (sentencesOf(one.html).length !== sentencesOf(two.html).length - 1)
      return `stage 1 « ${hidden} » is not the story « ${full} »`;
    const said = clean(one.ask.choices[one.ask.answer]);
    if ('more' in r) return said === r.more ? null : `${r.more} has more, the answer says ${said}`;
    if (!('grows' in r)) throw new Unparseable(`${r.cls}: nothing to predict`);
    const t = clean(one.ask.text);
    // « Maintenant … qu’au début ? » : more now when it grows; « Avant … que maintenant ? » : more before when it shrinks
    const wantMore = /^Maintenant/.test(t) ? r.grows : /^Avant/.test(t) ? !r.grows : null;
    if (wantMore === null) throw new Unparseable(`question « ${t} »`);
    return /^Plus /.test(said) === wantMore ? null : `« ${said} » but the quantity ${r.grows ? 'grows' : 'shrinks'}`;
  },
  // Stage 1: exactly one choice is a question the facts answer, every other one has a reason not to be;
  // stage 2: that question, its answer
  trouveLaQuestion: (e) => {
    const [one, two] = e.ss.stages;
    const facts = one.html;
    const right = one.ask.choices[one.ask.answer];
    for (const [i, q] of one.ask.choices.entries()) {
      if (i === one.ask.answer) continue;
      if (!unanswerable(facts, q)) return `« ${clean(q)} » could be answered too`;
    }
    if (unanswerable(facts, right)) return `« ${clean(right)} » cannot be answered: ${unanswerable(facts, right)}`;
    if (!clean(two.html).includes(clean(right))) return 'stage 2 does not ask the question found';
    const r = sound(`${facts}<p>${right}</p>`);
    return same(num(two.ask.answer), r.value) ? null : `the story gives ${r.value}, declared ${two.ask.answer}`;
  },
  // Every story goes in the one box whose label describes its structure
  trierHistoires: (e) => {
    const label = Object.fromEntries(e.categories.map((c) => [c.id, clean(c.label)]));
    for (const it of e.items) {
      let r;
      try {
        r = sound(it.html);
      } catch (err) {
        if (err instanceof Unparseable) throw err;
        return err.message;
      }
      const fits = e.categories.filter((c) => {
        const re = BOX_CLASSES[clean(c.label)];
        if (!re) throw new Unparseable(`box « ${clean(c.label)} »`);
        return re.test(r.cls);
      });
      if (fits.length !== 1) return `« ${clean(it.html)} » (${r.cls}) fits ${fits.length} boxes`;
      if (fits[0].id !== it.cat)
        return `« ${clean(it.html)} » (${r.cls}) belongs in « ${fits[0].label} », not « ${label[it.cat]} »`;
    }
    return null;
  },
  // The answer is the only choice with the story's structure and operation; the others need another operation
  histoireJumelle: (e) => {
    const m = String(e.body).match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/);
    if (!m) throw new Unparseable('no story');
    let target, choices;
    try {
      target = sound(m[1]);
      choices = e.mcqChoices.map(sound);
    } catch (err) {
      if (err instanceof Unparseable) throw err;
      return err.message;
    }
    const twins = choices.map((c, i) => (c.cls === target.cls && c.op === target.op ? i : -1)).filter((i) => i >= 0);
    if (twins.length !== 1 || twins[0] !== e.mcqAnswer) return `twins ${twins.join(', ')}, answer ${e.mcqAnswer}`;
    const same = choices.filter((c, i) => i !== e.mcqAnswer && c.op === target.op);
    return same.length ? `a look-alike is also solved by ${target.op}` : null;
  },

  histoireProbleme: (e) => {
    const bad = trapsWrong(e.body, e.traps);
    if (bad) return bad;
    const want = solve(e.body).value;
    if (!Number.isInteger(want) || want < 1) return `the statement gives ${want}, not a whole number of things`;
    const got = (e.answers || []).map(num);
    if (got.length !== 1 || !same(got[0], want)) return `the statement gives ${want}, declared ${e.answers}`;
    return checkTrace(e.operation, e.answers, `${e.title} ${e.body}`);
  },
};

module.exports = {
  HISTOIRE_CHECKS,
  solveStory: solve,
  trapsWrong,
  otherTrapWrong,
  // for the reading checks (lib/lecture.js)
  sentencesOf,
  sound,
  world,
  workedSteps,
  apply,
  NOT_NAMES,
  GAIN,
  LOSS,
};
