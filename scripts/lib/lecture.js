/**
 * Oracle for the reading generators (src/assets/js/generators/lecture.js): every check reads the sentences,
 * choices and drawings as the pupil sees them and works the story out again — who has how many, what the
 * text order hides, what each sentence tells, which calculation fits — never the generator's own data.
 * Builds on the story readers of lib/histoires.js (solve, world). (item) → null | error; Unparseable when a
 * text cannot be read.
 */
const { Unparseable, clean, tokenize, evaluate, num, same } = require('./arith.js');
const { sentencesOf, sound, world, workedSteps, apply, NOT_NAMES, GAIN, LOSS, trapsWrong } = require('./histoires.js');

const txt = (html) =>
  clean(html)
    .replace(/\s+/g, ' ')
    .replace(/ ([.,])/g, '$1')
    .trim();
const NOT = new Set([...NOT_NAMES, 'Demain', 'Il', 'Elle', 'Dimanche', 'Lundi', 'Mardi', 'Quel', 'Quelle', 'Étape']);
const namesIn = (t) => (t.match(/\p{Lu}[\p{Ll}ë]+/gu) || []).filter((w) => !NOT.has(w));
const paragraphs = (html) => [...String(html).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
// the first number in a <strong>, or in the text
const firstNumber = (html) => {
  const m = String(html).match(/<strong>\s*(\d[\d\s\u00a0]*)/) || clean(html).match(/(\d[\d ]*)/);
  return m ? num(m[1].replace(/[\s\u00a0]/g, '')) : undefined;
};
const sorted = (xs) =>
  xs
    .slice()
    .sort((a, b) => a - b)
    .join('|');
const opOf = (t) => ({ '+': '+', '-': '−', '*': '×', '/': '÷' })[t];
const OPS = ['+', '−', '×', '÷'];

// « Tom a 4 billes de plus que Léa. » / « Tom a 3 fois moins d’argent que Léa. » → { who, k, dir, of, mult }
function relOf(t) {
  let m = t.match(/^(\S+) a (\d[\d ]*?) fois (plus|moins) (?:de |d’)\S+ (?:que |qu’)(\S+?)\.$/);
  if (m) return { who: m[1], k: num(m[2]), dir: m[3], of: m[4], mult: true };
  m = t.match(/^(\S+) a (\d[\d ]*?) (?:\S+ )?de (plus|moins) (?:que |qu’)(\S+?)\.$/);
  if (m) return { who: m[1], k: num(m[2]), dir: m[3], of: m[4], mult: false };
  return null;
}
const sameRel = (a, b) =>
  a && b && a.who === b.who && a.of === b.of && a.dir === b.dir && a.mult === b.mult && same(a.k, b.k);

// The sentences of a story with « Il / Elle » (and « …, il ») replaced by the child last named
function resolved(html) {
  let last = null;
  return sentencesOf(html).map((s) => {
    let t = s.text;
    if (/^(Il|Elle) (?!lui )/.test(t)) t = t.replace(/^(Il|Elle) /, `${last} `);
    else if (/^[^,]+, (il|elle) /.test(t)) t = t.replace(/, (il|elle) /, `, ${last} `);
    else if (s.names.length) last = s.names[0];
    return { ...s, text: t, who: namesIn(t)[0] || last };
  });
}

// What one- or two-child stories say: every child's quantity, or one child's start, change and end
function readFacts(html) {
  const ss = resolved(html);
  const have = {};
  const rels = [];
  const names = new Set();
  let pair = null;
  let change = null;
  let end = null;
  for (const s of ss) {
    const t = s.text;
    namesIn(t).forEach((n) => names.add(n));
    let m;
    if ((m = t.match(/^(\S+) a .* et (\S+) a /)) && s.values.length === 2) {
      have[m[1]] = s.values[0];
      have[m[2]] = s.values[1];
    } else if ((m = t.match(/^(\S+) et (\S+) ont .* à (eux|elles) deux\.$/)))
      pair = { names: [m[1], m[2]], total: s.values[0] };
    else if (relOf(t)) rels.push(relOf(t));
    else if (/^Maintenant, /.test(t)) end = { who: s.who, v: s.values[0] };
    else if (/^[^,]+, /.test(t) && (GAIN.test(t) || LOSS.test(t)))
      change = { who: s.who, d: GAIN.test(t) ? 1 : -1, v: s.values[0] };
    else if (/^\S+ a [^,]*\.$/.test(t) && s.values.length === 1) have[s.who] = s.values[0];
    else throw new Unparseable(`« ${t} »`);
  }
  if (pair)
    for (const [a, b] of [pair.names, [...pair.names].reverse()])
      if (!(a in have) && b in have) have[a] = pair.total - have[b];
  for (let k = 0; k < 3; k++)
    for (const r of rels) {
      const up = (v) => (r.mult ? v * r.k : v + r.k);
      const down = (v) => (r.mult ? v / r.k : v - r.k);
      if (!(r.who in have) && r.of in have) have[r.who] = r.dir === 'plus' ? up(have[r.of]) : down(have[r.of]);
      if (!(r.of in have) && r.who in have) have[r.of] = r.dir === 'plus' ? down(have[r.who]) : up(have[r.who]);
    }
  let start;
  let last;
  if (change) {
    const P = change.who;
    if (P in have) {
      start = have[P];
      last = start + change.d * change.v;
    } else if (end) {
      last = end.v;
      start = last - change.d * change.v;
    }
  }
  return { have, names, change, start, end: last };
}

// A sentence about the story: true, false, or the story does not say (nsp)
function judge(html, K) {
  const t = txt(html);
  if (namesIn(t).some((w) => !K.names.has(w))) return 'nsp';
  if (/ \d+ ans\.$/.test(t) || /^Demain, /.test(t)) return 'nsp';
  const v = firstNumber(html);
  const of = (w) => K.have[w];
  const tf = (b) => (b ? 'vrai' : 'faux');
  const known = (...xs) => {
    if (xs.some((x) => x === undefined || Number.isNaN(x)))
      throw new Unparseable(`« ${t} »: the story does not give it`);
  };
  let m;
  if ((m = t.match(/^(\S+) a (plus|moins) (?:de |d’)\S+ (?:que |qu’)(\S+?)\.$/))) {
    known(of(m[1]), of(m[3]));
    return tf(m[2] === 'plus' ? of(m[1]) > of(m[3]) : of(m[1]) < of(m[3]));
  }
  if ((m = t.match(/^À (?:eux|elles) deux, (\S+) et (\S+) ont plus de /))) {
    known(of(m[1]), of(m[2]));
    return tf(of(m[1]) + of(m[2]) > v);
  }
  if ((m = t.match(/^(\S+) a .* de plus (?:que |qu’)(\S+?)\.$/))) {
    known(of(m[1]), of(m[2]));
    return tf(same(of(m[1]) - of(m[2]), v));
  }
  if (/^Au début, \S+ avait plus .* qu’à la fin\.$/.test(t)) return (known(K.start, K.end), tf(K.start > K.end));
  if (/^À la fin, \S+ a plus .* qu’au début\.$/.test(t)) return (known(K.start, K.end), tf(K.end > K.start));
  if (/^À la fin, \S+ a /.test(t)) return (known(K.end), tf(same(K.end, v)));
  if (/^Au début, \S+ avait /.test(t)) return (known(K.start), tf(same(K.start, v)));
  if ((m = t.match(/^\S+ a (gagné|reçu|acheté|marqué|perdu|donné|dépensé) /))) {
    if (!K.change) throw new Unparseable(`« ${t} »: no change in the story`);
    const d = /gagné|reçu|acheté|marqué/.test(m[1]) ? 1 : -1;
    return tf(d === K.change.d && same(v, K.change.v));
  }
  if ((m = t.match(/^(\S+) a [^,]*\.$/))) return (known(of(m[1])), tf(same(of(m[1]), v)));
  throw new Unparseable(`statement « ${t} »`);
}

// The answer of a story (facts html + question html): one-step (solve) or two-step (world); null if none
function answerOf(facts, q) {
  try {
    return sound(`<p>${facts}</p><p>${q}</p>`).value;
  } catch (err) {
    if (!(err instanceof Unparseable) && !/ gives /.test(err.message)) throw err;
  }
  try {
    const r = world(facts).ask(q);
    return r ? r.value : null;
  } catch (err) {
    if (err instanceof Unparseable) return null;
    throw err;
  }
}

// ── ordreHistoire: moments and events ─────────────────────────────────────
const RANK = {
  'ce matin': 0,
  'à midi': 1,
  'ce soir': 2,
  'au début de la partie': 0,
  'au milieu de la partie': 1,
  'à la fin de la partie': 2,
  'dimanche soir': 0,
  lundi: 1,
  mardi: 2,
  'mardi soir': 3,
};
const PP = /^(gagné|reçu|acheté|marqué|perdu|donné|dépensé) /;
// « Ce soir, Léo a 23 billes. » / « À midi, il a gagné 8 billes. » / « Ce matin, Léo avait ? billes. »
function eventOf(t) {
  const m = t.match(/^([^,]+), \S+ (avait|a) (.+)\.$/);
  if (!m) throw new Unparseable(`event « ${t} »`);
  const rank = RANK[m[1].toLowerCase()];
  if (rank === undefined) throw new Unparseable(`moment « ${m[1]} »`);
  const rest = m[3];
  const p = rest.match(PP);
  const body = p ? rest.slice(p[0].length) : rest;
  const n = body.match(/^(\?|\d[\d ]*)/);
  if (!n) throw new Unparseable(`no number in « ${t} »`);
  const v = n[1] === '?' ? '?' : num(n[1].trim());
  return p
    ? { rank, kind: 'change', d: /gagné|reçu|acheté|marqué/.test(p[1]) ? 1 : -1, v }
    : { rank, kind: 'state', v };
}
const evKey = (e) => `${e.rank}:${e.kind}:${e.d || ''}:${e.v}`;
// The question's event, its value '?': « avait-il ce matin ? », « a-t-il ce soir ? », « gagnées à midi ? »
function askedEvent(q) {
  let m = q.match(/ avait-(?:il|elle) (.+) \?$/);
  if (m) return { rank: RANK[m[1]], kind: 'state', v: '?' };
  m = q.match(/ a-t-(?:il|elle) (\S+) (.+) \?$/);
  if (m && /^(gagn|reçu|achet|marqu|perdu|donn|dépens)/.test(m[1]))
    return { rank: RANK[m[2]], kind: 'change', d: /^(gagn|reçu|achet|marqu)/.test(m[1]) ? 1 : -1, v: '?' };
  m = q.match(/ a-t-(?:il|elle) (.+) \?$/);
  if (m) return { rank: RANK[m[1]], kind: 'state', v: '?' };
  throw new Unparseable(`question « ${q} »`);
}
// The time line: states and changes in order, the unknown worked out; also the state after the first change
function timeline(events) {
  const ev = events.slice().sort((a, b) => a.rank - b.rank);
  const kinds = ev.map((e) => e.kind).join(' ');
  if (!/^state( change)+ state$/.test(kinds)) throw new Unparseable(`time line ${kinds}`);
  if (new Set(ev.map((e) => e.rank)).size !== ev.length) throw new Unparseable('two events at one moment');
  const changes = ev.slice(1, -1);
  const [s0, s1] = [ev[0], ev.at(-1)];
  const u = ev.findIndex((e) => e.v === '?');
  const sum = (list) => list.reduce((a, c) => a + c.d * c.v, 0);
  let value;
  if (u === 0) value = s1.v - sum(changes);
  else if (u === ev.length - 1) value = s0.v + sum(changes);
  else {
    const others = changes.filter((c) => c.v !== '?');
    value = ev[u].d * (s1.v - s0.v - sum(others));
  }
  const filled = ev.map((e, i) => (i === u ? { ...e, v: value } : e));
  const middle = filled.length === 4 ? filled[0].v + filled[1].d * filled[1].v : null;
  return { ev, value, u, middle };
}

// ── queDitLaPhrase: what a sentence / a question / a label tells ─────────
function storyRole(sentences) {
  const texts = sentences.map((s) => s.text);
  const changes = texts.some((t) => (/^[^,]+, /.test(t) && (GAIN.test(t) || LOSS.test(t))) || / avait /.test(t));
  const groups = texts.some((t) => / achète \d+ /.test(t));
  const fact = (s) => {
    const t = s.text;
    const r = relOf(t);
    if (/ à (eux|elles) deux\.$/.test(t)) return 'whole';
    if (changes && /^[^,]+, /.test(t) && GAIN.test(t)) return 'change+';
    if (changes && /^[^,]+, /.test(t) && LOSS.test(t)) return 'change−';
    if (/^Maintenant, /.test(t) || (changes && /^(Ce soir|À la fin), /.test(t))) return 'end';
    if (/ avait /.test(t)) return 'start';
    if (r) {
      const [big, small] = r.dir === 'plus' ? [r.who, r.of] : [r.of, r.who];
      return `${r.mult ? 'ratio' : 'gap'}:${big}>${small}`;
    }
    if (/ achète \d+ /.test(t)) return 'groups';
    if (/^Dans chaque /.test(t) || / coûte /.test(t)) return 'each';
    if (/^\S+ a [^,]*\.$/.test(t) && s.values.length === 1) return changes ? 'start' : `have:${s.who}`;
    throw new Unparseable(`sentence « ${t} »`);
  };
  const question = (t) => {
    const names = namesIn(t);
    let m;
    if (/ en tout \?$/.test(t)) return groups ? 'total' : 'whole';
    if (/ paie-t-(il|elle) \?$/.test(t)) return 'total';
    if (/ maintenant \?$/.test(t)) return 'end';
    if (/ avant \?$/.test(t)) return 'start';
    if ((m = t.match(/ a-t-(?:il|elle) (\S+) (?:dans la journée|pendant la partie) \?$/)))
      return /^(gagn|reçu|achet|marqu)/.test(m[1]) ? 'change+' : 'change−';
    if (/^Combien de fois plus /.test(t)) {
      const y = (t.match(/ (?:que |qu’)(\S+) \?$/) || [])[1];
      return `ratio:${names[0]}>${y}`;
    }
    if ((m = t.match(/ de (plus|moins) (?:que |qu’)(\S+) \?$/)))
      return m[1] === 'plus' ? `gap:${names[0]}>${m[2]}` : `gap:${m[2]}>${names[0]}`;
    if (/ peut-(il|elle) acheter /.test(t)) return 'groups';
    if (/^Combien .* a-t-(il|elle) \?$/.test(t) && names.length === 1) return `have:${names[0]}`;
    throw new Unparseable(`question « ${t} »`);
  };
  return { fact, question };
}
function labelRole(label) {
  const t = txt(label);
  let m;
  if ((m = t.match(/^Ce que (\S+) a$/))) return `have:${m[1]}`;
  if (/^Ce qu’(ils|elles) ont ensemble$/.test(t)) return 'whole';
  if (/^Ce que \S+ avait au début$/.test(t)) return 'start';
  if (/^Ce que \S+ a à la fin$/.test(t)) return 'end';
  if (/^Ce que \S+ (gagne|reçoit|achète|marque)$/.test(t)) return 'change+';
  if (/^Ce que \S+ (perd|donne|dépense)$/.test(t)) return 'change−';
  if ((m = t.match(/^Combien (\S+) a de plus (?:que |qu’)(\S+)$/))) return `gap:${m[1]}>${m[2]}`;
  if ((m = t.match(/^Combien de fois plus (\S+) a (?:que |qu’)(\S+)$/))) return `ratio:${m[1]}>${m[2]}`;
  if (/^Le nombre de /.test(t)) return 'groups';
  if (/^Combien il y a dans /.test(t) || /^Le prix d’/.test(t)) return 'each';
  if (/^Combien il y a en tout$/.test(t) || /^Ce que \S+ paie$/.test(t)) return 'total';
  throw new Unparseable(`label « ${t} »`);
}

// ── calculHistoire: equations with a hole ──────────────────────────────────
function eqOf(text) {
  const t = clean(text).replace(/\s+/g, ' ').trim();
  const [l, r, extra] = t.split('=');
  if (r === undefined || extra !== undefined) throw new Unparseable(`equation « ${t} »`);
  const L = tokenize(l);
  const R = tokenize(r);
  const qs = [...L, ...R].filter((x) => x.t === '?').length;
  if (qs !== 1) throw new Unparseable(`« ${t} »: not one ?`);
  const side = L.some((x) => x.t === '?') ? L : R;
  const ops = side.filter((x) => x.t === 'o').map((x) => opOf(x.v));
  return {
    text: t,
    holds: (v) => {
      const h = (toks) => (toks.some((x) => x.t === '?') ? [v] : []);
      return same(evaluate(L, h(L)), evaluate(R, h(R)));
    },
    op: ops.length === 1 ? ops[0] : null,
    alone: R.length === 1 && R[0].t === '?',
    numbers: [...L, ...R].filter((x) => x.t === 'n').map((x) => x.v),
  };
}
// The operation the story tells (not the one that finds the answer): the change's sign, the relation's word
function storyOp(r, t) {
  if (/^A1/.test(r.cls)) return '+';
  if (/^A2/.test(r.cls)) return r.states.sign;
  if (r.cls === 'A3.1') return '+';
  if (/^A3/.test(r.cls)) return / de plus /.test(t) ? '+' : '−';
  if (/^M1/.test(r.cls) || r.cls === 'M2.2') return '×';
  return / fois plus /.test(t) ? '×' : '÷';
}

// ── barresUnites: the unit-bar schema a story tells ───────────────────────
function unitStory(html) {
  const ss = resolved(html);
  const q = ss.at(-1).text;
  const facts = ss.slice(0, -1).map((s) => s.text);
  const asked = namesIn(q)[0];
  const total = facts.map((t) => t.match(/^À (?:eux|elles) deux, (?:ils|elles) ont (\d[\d ]*)/)).find(Boolean);
  const pair = facts.map((t) => t.match(/^(\S+) et (\S+) ont (\d[\d ]*) .* à (?:eux|elles) deux\.$/)).find(Boolean);
  const rel = facts.map(relOf).find(Boolean);
  const frac = facts.map((t) => t.match(/ les (\d+)\/(\d+) /)).find(Boolean);
  const rest = facts.map((t) => t.match(/^Il lui reste (\d[\d ]*)/)).find(Boolean);
  if (rel && rel.mult && total && rel.dir === 'plus') {
    const T = num(total[1].trim());
    const schema = { kind: 'rows', rows: { [rel.of]: [1, 0], [rel.who]: [rel.k, 0] }, total: T };
    const u = T / (rel.k + 1);
    return { schema, unit: u, answer: asked === rel.of ? u : rel.k * u };
  }
  if (rel && !rel.mult && pair && rel.dir === 'plus') {
    const T = num(pair[3].trim());
    const schema = { kind: 'rows', rows: { [rel.of]: [1, 0], [rel.who]: [1, rel.k] }, total: T };
    const u = (T - rel.k) / 2;
    return { schema, unit: u, answer: asked === rel.of ? u : u + rel.k };
  }
  if (frac && rest && / au début \?$/.test(q)) {
    const [a, b] = [Number(frac[1]), Number(frac[2])];
    const V = num(rest[1].trim());
    const u = V / (b - a);
    return { schema: { kind: 'frac', parts: b, marked: a, known: 'rest', value: V }, unit: u, answer: b * u };
  }
  throw new Unparseable(`no unit-bar story in « ${txt(html)} »`);
}
// rows: { name: [units, extra] } (the story) or [{ name, units, extra }] (a drawing's data-units)
const schemaKey = (sc) => {
  if (sc.kind !== 'rows') return `frac:${sc.parts}:${sc.marked}:${sc.known}:${sc.value}`;
  const rows = Array.isArray(sc.rows) ? Object.fromEntries(sc.rows.map((r) => [r.name, [r.units, r.extra]])) : sc.rows;
  const parts = Object.entries(rows)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([n, [u, x]]) => `${n}=${u}+${x}`);
  return `rows:${sc.total}:${parts.join(',')}`;
};
const unitsOf = (svg) => {
  const m = String(svg).match(/data-units='([^']*)'/);
  if (!m) throw new Unparseable('a drawing without its data-units');
  return JSON.parse(m[1].replace(/&#39;/g, "'"));
};

// ── worked solutions ──────────────────────────────────────────────────────
const calcLine = (t) => {
  const m = clean(t)
    .replace(/\s/g, '')
    .match(/^(\d+)([+−×÷])(\d+)=(\d+)$/);
  if (!m) throw new Unparseable(`calculation « ${clean(t)} »`);
  return { a: Number(m[1]), op: m[2], b: Number(m[3]), v: Number(m[4]) };
};
// v made with one operation from the numbers known so far (or as the sum of three of them: « en tout »)
function oneStep(v, pool) {
  for (const x of pool)
    for (const y of pool)
      for (const op of OPS) if (Number.isInteger(apply(x, op, y)) && same(apply(x, op, y), v)) return true;
  for (let i = 0; i < pool.length; i++)
    for (let j = i + 1; j < pool.length; j++)
      for (let k = j + 1; k < pool.length; k++) if (same(pool[i] + pool[j] + pool[k], v)) return true;
  return false;
}
// The questions in this order can each be answered from the story and the answers before
function planWorks(W, qs) {
  const pool = [...W.values];
  for (const q of qs) {
    const r = W.ask(q);
    if (!r || r.given || !oneStep(r.value, pool)) return false;
    pool.push(r.value);
  }
  return true;
}
const permutations = (xs) =>
  xs.length <= 1
    ? [xs]
    : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));

// past participles of a change (« Léa a perdu 4 billes », « ce que Léa a reçu »)
const PP_GAIN = /(gagné|reçu|acheté|marqué)/;
const PP_LOSS = /(perdu|donné|dépensé)/;
// ── good and weak solvers: a story's facts (the question may come first), what they say, its answer ──
const numsIn = (html) => sentencesOf(html).flatMap((x) => x.values);
function storyOf(html) {
  const ps = paragraphs(html).filter((p) => !/<svg/.test(p));
  const facts = ps.filter((p) => !txt(p).endsWith('?')).join(' ');
  const question = ps.find((p) => txt(p).endsWith('?'));
  if (!question) throw new Unparseable('no question');
  const r = sound(`<p>${facts}</p><p>${question}</p>`);
  let K;
  try {
    K = readFacts(facts);
  } catch (err) {
    // « Ce matin, Malik avait 73 points. Ce soir, il a 83 points. »: a start and an end
    const ss = sentencesOf(facts);
    const m = ss.length === 2 && ss[0].text.match(/^[^,]+, (\S+) avait /) && /^[^,]+, (il|elle) a /.test(ss[1].text);
    if (!m) throw err;
    K = { have: {}, names: new Set([m[1]]), start: ss[0].values[0], end: ss[1].values[0], change: null };
  }
  return { r, K, facts, asked: namesIn(txt(question))[0] };
}

// ── histoireDuSchema: the sentences a set of pills can make, read against the schema ──
const PEOPLE_G = Object.fromEntries(
  require('../../src/assets/js/generators/problemes.js').engine.PEOPLE.map((x) => [x.name, x.g])
);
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
// a sentence → { fact: true | false } or { asks: value }, or null (not a sentence of these stories)
function sayOf(t, have, unit) {
  const n = (x) => num(x.replace(/[\s\u00a0]/g, ''));
  const known = (...xs) => xs.every((x) => x in have) && new Set(xs).size === xs.length;
  const G = (x) => PEOPLE_G[x];
  const U = []
    .concat(unit)
    .map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  const Q = `Combien (?:de |d’)\\S+`;
  let m = t.match(new RegExp(`^(\\S+) a (\\d[\\d\\s\\u00a0]*)[\\s\\u00a0](?:${U})$`));
  if (m && known(m[1])) return { fact: same(have[m[1]], n(m[2])) };
  m = t.match(new RegExp(`^(\\S+) et (\\S+) ont (\\d[\\d\\s\\u00a0]*)[\\s\\u00a0](?:${U})( à (eux|elles) deux)?$`));
  if (m && known(m[1], m[2])) {
    if (m[4] && m[5] !== (G(m[1]) === 'f' && G(m[2]) === 'f' ? 'elles' : 'eux')) return null;
    return { fact: same(have[m[1]] + have[m[2]], n(m[3])) };
  }
  m = t.match(new RegExp(`^(\\S+) a (\\d[\\d\\s\\u00a0]*)[\\s\\u00a0](?:${U}) de (plus|moins) (?:que |qu’)(\\S+)$`));
  if (m && known(m[1], m[4])) return { fact: same((m[3] === 'plus' ? 1 : -1) * (have[m[1]] - have[m[4]]), n(m[2])) };
  m = t.match(new RegExp(`^${Q} (\\S+) a-t-(il|elle) \\?$`));
  if (m && known(m[1])) return m[2] === (G(m[1]) === 'f' ? 'elle' : 'il') ? { asks: have[m[1]] } : null;
  m = t.match(new RegExp(`^${Q} (\\S+) et (\\S+) ont-(ils|elles) en tout \\?$`));
  if (m && known(m[1], m[2]))
    return m[3] === (G(m[1]) === 'f' && G(m[2]) === 'f' ? 'elles' : 'ils') ? { asks: have[m[1]] + have[m[2]] } : null;
  m = t.match(new RegExp(`^${Q} (\\S+) a-t-(il|elle) de (plus|moins) (?:que |qu’)(\\S+) \\?$`));
  if (m && known(m[1], m[4]))
    return m[2] === (G(m[1]) === 'f' ? 'elle' : 'il')
      ? { asks: (m[3] === 'plus' ? 1 : -1) * (have[m[1]] - have[m[4]]) }
      : null;
  return null;
}
// the children's quantities a bar schema shows (its « ? » worked out), and that value
function schemaWorld(html) {
  const m = String(html).match(/data-schema='([^']*)'/);
  if (!m) throw new Unparseable('no schema');
  const sc = JSON.parse(m[1].replace(/&#39;/g, "'"));
  const v = (x) => (x === '?' ? null : num(String(x).replace(/[\s\u00a0]/g, '')));
  const have = {};
  let unknown;
  if (sc.kind === 'pw') {
    if (!sc.names) throw new Unparseable('a part-whole schema without names');
    const [a, b] = sc.parts.map(v);
    const w = v(sc.whole);
    have[sc.names[0]] = a ?? w - b;
    have[sc.names[1]] = b ?? w - a;
    unknown = w === null ? have[sc.names[0]] + have[sc.names[1]] : a === null ? have[sc.names[0]] : have[sc.names[1]];
  } else {
    const [a, b, d] = [v(sc.a.v), v(sc.b.v), v(sc.diff)];
    if (d === null) {
      have[sc.a.name] = a;
      have[sc.b.name] = b;
      unknown = Math.abs(a - b);
    } else if (a === null) {
      have[sc.b.name] = b;
      have[sc.a.name] = sc.longer === 'a' ? b + d : b - d;
      unknown = have[sc.a.name];
    } else {
      have[sc.a.name] = a;
      have[sc.b.name] = sc.longer === 'b' ? a + d : a - d;
      unknown = have[sc.b.name];
    }
  }
  return { have, unknown };
}

// ── one-line calculations written with pills: every well-formed one using all the number pills ──
// value with priorities and brackets; null when a step is not a whole positive number or a bracket holds
// a lone number (strict), any value otherwise
function lineValue(toks, strict = true) {
  const out = [];
  const ops = [];
  const prec = { '+': 1, '−': 1, '×': 2, '÷': 2 };
  let bad = false;
  const reduce = () => {
    const op = ops.pop();
    const b = out.pop();
    const a = out.pop();
    const v = op === '+' ? a.v + b.v : op === '−' ? a.v - b.v : op === '×' ? a.v * b.v : a.v / b.v;
    if (strict && !(Number.isInteger(v) && v > 0)) bad = true;
    out.push({ v, lone: false });
  };
  for (const t of toks) {
    if (/^\d/.test(t)) out.push({ v: num(t.replace(/[\s\u00a0]/g, '')), lone: true });
    else if (t === '(') ops.push(t);
    else if (t === ')') {
      while (ops.length && ops.at(-1) !== '(') reduce();
      ops.pop();
      if (strict && out.at(-1).lone) bad = true;
      out.at(-1).lone = false;
    } else {
      while (ops.length && ops.at(-1) !== '(' && prec[ops.at(-1)] >= prec[t]) reduce();
      ops.push(t);
    }
  }
  while (ops.length) reduce();
  return bad || out.length !== 1 ? null : out[0].v;
}
// the arrangements of the pills that are a calculation (operand, sign, operand…; one level of brackets),
// with every number pill once
function lineArrangements(pills) {
  const isNum = (t) => /^\d/.test(t);
  const need = pills.filter(isNum).length;
  const found = new Map();
  const go = (seq, used, wantOperand, open, nums) => {
    if (!wantOperand && !open && nums === need) {
      const toks = seq.map((i) => pills[i]);
      found.set(glue(toks), toks);
    }
    for (let i = 0; i < pills.length; i++) {
      if (used.has(i)) continue;
      const t = pills[i];
      const fits = wantOperand
        ? isNum(t) || (t === '(' && !open)
        : ['+', '−', '×', '÷'].includes(t) || (t === ')' && open);
      if (!fits) continue;
      used.add(i);
      go(
        [...seq, i],
        used,
        wantOperand ? t === '(' : t !== ')',
        t === '(' ? true : t === ')' ? false : open,
        nums + (isNum(t) ? 1 : 0)
      );
      used.delete(i);
    }
  };
  go([], new Set(), true, false, 0);
  return found;
}
// null when a build ask of a one-line calculation accepts exactly the calculations worth `target`, and its
// traps are the calculations it does not accept, worth something else
function lineAskWrong(ask, target, storyNums) {
  for (const t of ask.pills.filter((x) => /^\d/.test(x)))
    if (!storyNums.includes(num(t.replace(/[\s\u00a0]/g, '')))) return `the pill ${t} is not a number of the story`;
  const good = new Set();
  for (const [text, toks] of lineArrangements(ask.pills)) if (same(lineValue(toks), target)) good.add(text);
  const said = new Set(ask.answers);
  const missing = [...good].filter((t) => !said.has(t));
  const extra = [...said].filter((t) => !good.has(t));
  if (missing.length || extra.length)
    return `accepted ${[...said].join(' / ')}; worth ${target}: ${[...good].join(' / ')}`;
  for (const tr of ask.traps || []) {
    if (said.has(tr.answer)) return `the trap ${tr.answer} is accepted`;
    const v = lineValue(tr.answer.split(' '), false);
    if (v === null || same(v, target)) return `the trap ${tr.answer} is worth ${v}`;
  }
  return good.size ? null : 'no calculation accepted';
}

// ── peutOnRepondre: the sentences tied to the question (sharing a child with it, or with a sentence that
// does), and what each sentence or label gives ──
function linkedTo(html) {
  const ss = resolved(html);
  const q = ss.find((x) => x.text.endsWith('?'));
  if (!q) throw new Unparseable('no question');
  const facts = ss.filter((x) => x !== q);
  // « Combien de billes a-t-elle ? »: the child last named
  const names = new Set(namesIn(q.text).length ? namesIn(q.text) : [q.who]);
  const tied = new Set();
  for (let grew = true; grew;) {
    grew = false;
    for (const f of facts)
      if (!tied.has(f) && namesIn(f.text).some((w) => names.has(w))) {
        tied.add(f);
        namesIn(f.text).forEach((w) => names.add(w));
        grew = true;
      }
  }
  return { q, facts, tied: facts.filter((f) => tied.has(f)) };
}
// what a sentence gives: { kind: have | start | end | change | rel | pair, names }
function givesOf(t, changeStory) {
  let m;
  const r = relOf(t);
  if (r) return { kind: 'rel', names: [r.who, r.of].sort().join('|') };
  if ((m = t.match(/^(\S+) et (\S+) ont .* à (?:eux|elles) deux\.$/)))
    return { kind: 'pair', names: [m[1], m[2]].sort().join('|') };
  if ((m = t.match(/^[^,]+, (\S+) avait /))) return { kind: 'start', names: m[1] };
  if ((m = t.match(/^(?:Ce soir|Maintenant|À la fin), (\S+) a /))) return { kind: 'end', names: m[1] };
  if ((m = t.match(/^[^,]+, (\S+) (?:gagne|reçoit|perd|dépense|donne|achète|marque) /)))
    return { kind: 'change', names: m[1] };
  if ((m = t.match(/^(\S+) a [^,]*\.$/))) return { kind: changeStory ? 'start' : 'have', names: m[1] };
  throw new Unparseable(`sentence « ${t} »`);
}
function labelGives(label) {
  const t = txt(label);
  let m;
  if ((m = t.match(/^La différence entre (\S+) et (\S+)$/)))
    return { kind: 'rel', names: [m[1], m[2]].sort().join('|') };
  if ((m = t.match(/^Ce qu(?:e |’)(\S+) et (\S+) ont à (?:eux|elles) deux$/)))
    return { kind: 'pair', names: [m[1], m[2]].sort().join('|') };
  if ((m = t.match(/^Ce qu(?:e |’)(\S+) avait au début$/))) return { kind: 'start', names: m[1] };
  if ((m = t.match(/^Ce qu(?:e |’)(\S+) a à la fin$/))) return { kind: 'end', names: m[1] };
  if ((m = t.match(/^Ce qu(?:e |’)(\S+) a \S+$/))) return { kind: 'change', names: m[1] };
  if ((m = t.match(/^(?:Les \S+|L’argent) (?:de |d’)(\S+)$/))) return { kind: 'have', names: m[1] };
  throw new Unparseable(`label « ${t} »`);
}
const sameGives = (a, b) => a.kind === b.kind && a.names === b.names;

// ── resteEnContexte: what the question does with the remainder ──
function restKind(question) {
  const t = txt(question);
  if (/reste|restera|restent|pas de place|^Quelle longueur/.test(t)) return 'reste';
  if (/faut-il|au moins/.test(t)) return 'up';
  if (/complets|complètes|pleines|au plus|peut-(?:il|elle|on) (?:couper|former|remplir)/.test(t)) return 'down';
  throw new Unparseable(`question « ${t} »`);
}
const MEANS_RE = {
  up: /^Il faut .* de plus\.$/,
  down: /^On ne compte que |^Pas assez pour /,
  reste: /^C’est la réponse/,
};

const LECTURE_CHECKS = {
  // The sentence picked says the comparison the other way round (the other child first, the other word, the
  // same number, « fois » kept); who has more follows from it; the story tells that comparison and its answer
  autreSens: (e) => {
    const [one, two, three] = e.ss.stages;
    const rel = relOf(txt(one.html));
    if (!rel) throw new Unparseable(`relation « ${txt(one.html)} »`);
    const fits = one.ask.choices.map((c) => {
      const r = relOf(txt(c));
      return Boolean(
        r && r.mult === rel.mult && same(r.k, rel.k) && r.who === rel.of && r.of === rel.who && r.dir !== rel.dir
      );
    });
    if (fits.filter(Boolean).length !== 1 || !fits[one.ask.answer])
      return `sentences saying « ${txt(one.html)} » the other way: ${fits}`;
    const more = rel.dir === 'plus' ? rel.who : rel.of;
    if (two.ask.choices[two.ask.answer] !== more)
      return `${more} has more, the answer says ${two.ask.choices[two.ask.answer]}`;
    if (!resolved(three.html).some((s) => sameRel(relOf(s.text), rel)))
      return 'the story does not tell the sentence of stage 1';
    const r = sound(three.html);
    if (!same(num(three.ask.answer), r.value)) return `the story gives ${r.value}, declared ${three.ask.answer}`;
    return trapsWrong(three.html, three.ask.traps);
  },
  // Every sentence goes in the box the story decides: true, false, or not said; each box gets one
  vraiFauxHistoire: (e) => {
    const m = String(e.body).match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/);
    if (!m) throw new Unparseable('no story');
    const K = readFacts(m[1]);
    for (const it of e.items) {
      const want = judge(it.html, K);
      if (want !== it.cat) return `« ${txt(it.html)} » is ${want}, filed as ${it.cat}`;
    }
    const cats = new Set(e.items.map((x) => x.cat));
    return ['vrai', 'faux', 'nsp'].every((c) => cats.has(c)) ? null : 'a box with nothing in it';
  },
  // Without the sentences tapped the story still gives its answer, and every sentence left is needed;
  // stage 2 tells all the sentences and the same question
  phrasesInutiles: (e) => {
    const [one, two] = e.ss.stages;
    const { choices, answer: useless } = one.ask;
    const [facts, q] = paragraphs(two.html);
    if (txt(facts) !== txt(choices.join(' '))) return 'stage 2 does not tell the sentences of stage 1';
    if (!txt(one.html).includes(txt(q))) return 'stage 1 and stage 2 ask different questions';
    const keep = choices.map((_, i) => i).filter((i) => !useless.includes(i));
    if (!useless.length || !keep.length) return 'nothing to tap, or everything';
    const value = (idx) => answerOf(idx.map((i) => choices[i]).join(' '), q);
    const v = value(keep);
    if (v === null || !Number.isInteger(v) || v < 1) return `without the useless sentences the story gives ${v}`;
    for (const k of keep) {
      const w = value(keep.filter((x) => x !== k));
      if (w !== null && same(w, v)) return `« ${txt(choices[k])} » is not needed either`;
    }
    return same(num(two.ask.answer), v) ? null : `the story gives ${v}, declared ${two.ask.answer}`;
  },
  // The story is told out of time order; the cards are its events plus the one asked (« ? »), tapped in
  // time order; the diagram (one change) or the middle day (two) and the answer come from the time line
  ordreHistoire: (e) => {
    const [one, ...rest] = e.ss.stages;
    const [factsHtml, qHtml] = paragraphs(one.html);
    const facts = resolved(factsHtml).map((s) => eventOf(s.text));
    if (facts.every((x, i) => i === 0 || x.rank > facts[i - 1].rank)) return 'the story is told in time order';
    const asked = askedEvent(txt(qHtml));
    const T = timeline([...facts, asked]);
    if (!Number.isInteger(T.value) || T.value < 1) return `the story gives ${T.value}`;
    const cards = one.ask.choices.map((c) => eventOf(txt(c)));
    if (cards.map(evKey).sort().join('|') !== T.ev.map(evKey).sort().join('|'))
      return `cards ${cards.map(evKey)} are not the story's events`;
    const tapped = one.ask.answer.map((i) => cards[i].rank);
    if (!tapped.every((r, i) => i === 0 || r > tapped[i - 1])) return `the order taps ${tapped}`;
    const last = rest.at(-1).ask;
    if (!same(num(last.answer), T.value)) return `the time line gives ${T.value}, declared ${last.answer}`;
    for (const st of rest.slice(0, -1)) {
      const a = st.ask;
      if (a.kind === 'diagram') {
        if (T.ev.length !== 3) return 'a diagram for two changes';
        const n = (v) => String(v).replace(/\s/g, '');
        const want = { start: T.ev[0].v, change: T.ev[1].v, end: T.ev[2].v };
        for (const k of ['start', 'change', 'end'])
          if (n(a.slots[k]) !== n(want[k])) return `${k}: ${a.slots[k]}, the story ${want[k]}`;
        if (a.sign !== (T.ev[1].d > 0 ? '+' : '−')) return `the arrow ${a.sign}`;
      } else if (a.kind === 'number') {
        if (!/ lundi soir/.test(txt(a.text)) || T.middle === null) throw new Unparseable(`step « ${txt(a.text)} »`);
        if (!same(num(a.answer), T.middle)) return `lundi soir is ${T.middle}, declared ${a.answer}`;
      } else throw new Unparseable(`ask ${a.kind}`);
    }
    return null;
  },
  // Each highlighted sentence's role (what it tells) is the label picked, the question's too; no two labels
  // tell the same thing; the answer is the story's
  queDitLaPhrase: (e) => {
    const stages = e.ss.stages;
    const unmarked = (h) => String(h).replace(/<\/?mark[^>]*>/g, '');
    const base = unmarked(stages[0].html);
    const [factsHtml, qHtml] = paragraphs(base);
    const ss = resolved(factsHtml);
    const raw = sentencesOf(factsHtml);
    const R = storyRole(ss);
    for (const st of stages) {
      if (unmarked(st.html) !== base) return 'the story changes between stages';
      if (st.ask.kind !== 'choice') continue;
      const roles = st.ask.choices.map(labelRole);
      if (new Set(roles).size !== roles.length) return `two labels say the same: ${roles}`;
      const marked = (String(st.html).match(/<mark[^>]*>([\s\S]*?)<\/mark>/) || [])[1];
      if (!marked) throw new Unparseable('nothing highlighted');
      let want;
      if (txt(marked) === txt(qHtml)) want = R.question(txt(qHtml));
      else {
        const k = raw.findIndex((x) => txt(x.text) === txt(marked));
        if (k < 0) throw new Unparseable(`highlighted « ${txt(marked)} »`);
        want = R.fact(ss[k]);
      }
      if (roles[st.ask.answer] !== want)
        return `« ${txt(marked)} » tells ${want}, the answer says ${roles[st.ask.answer]}`;
    }
    const r = sound(base);
    const last = stages.at(-1).ask;
    return same(num(last.answer), r.value) ? null : `the story gives ${r.value}, declared ${last.answer}`;
  },
  // Stage 1: the one equation true for the answer, the « ? » not alone, the story's operation, the story's
  // numbers; stage 2: the one true equation that finds the « ? »; stage 3: the answer
  calculHistoire: (e) => {
    const [one, two, three] = e.ss.stages;
    const r = sound(one.html);
    const t = txt(one.html);
    const nums = sentencesOf(one.html).flatMap((s) => s.values);
    const pick = (ask) => {
      const eqs = ask.choices.map(eqOf);
      const ok = eqs.map((q) => q.holds(r.value));
      if (ok.filter(Boolean).length !== 1 || !ok[ask.answer]) return { err: `true for ${r.value}: ${ok}` };
      return { eq: eqs[ask.answer] };
    };
    const a = pick(one.ask);
    if (a.err) return `stage 1: ${a.err}`;
    if (a.eq.alone) return `« ${a.eq.text} » finds the answer, it does not tell the story`;
    const op = storyOp(r, t);
    if (a.eq.op !== op) return `the story tells ${op}, « ${a.eq.text} » ${a.eq.op}`;
    if (sorted(a.eq.numbers) !== sorted(nums)) return `« ${a.eq.text} » does not use the story's numbers`;
    const b = pick(two.ask);
    if (b.err) return `stage 2: ${b.err}`;
    if (!b.eq.alone) return `« ${b.eq.text} » does not find the ?`;
    return same(num(three.ask.answer), r.value) ? null : `the story gives ${r.value}, declared ${three.ask.answer}`;
  },
  // The schema picked is the one the story tells (rows of units and extras, or the fraction bar), the
  // only one; one unit and the answer follow from it; the schema drawn next is that one
  barresUnites: (e) => {
    const [one, two, three] = e.ss.stages;
    const W = unitStory(one.html);
    const key = schemaKey(W.schema);
    const keys = one.ask.choices.map((c) => schemaKey(unitsOf(c)));
    const fit = keys.map((k, i) => (k === key ? i : -1)).filter((i) => i >= 0);
    if (fit.length !== 1 || fit[0] !== one.ask.answer) return `the story is ${key}; choices ${keys.join(' / ')}`;
    for (const st of [two, three])
      if (schemaKey(unitsOf(st.html)) !== key) return 'the schema drawn is not the story’s';
    if (!Number.isInteger(W.unit) || W.unit < 1) return `one unit is ${W.unit}`;
    if (!same(num(two.ask.answer), W.unit)) return `one unit is ${W.unit}, declared ${two.ask.answer}`;
    return same(num(three.ask.answer), W.answer) ? null : `the story gives ${W.answer}, declared ${three.ask.answer}`;
  },
  // The sentences tapped answer step 1's question, each is needed, they are not all the story; then step 1
  // and the story's answer
  decoupeProbleme: (e) => {
    const [one, two, three] = e.ss.stages;
    const [factsHtml, finalQ] = paragraphs(one.html);
    const { choices, answer: need } = one.ask;
    if (txt(factsHtml) !== txt(choices.join(' '))) return 'the choices are not the story’s sentences';
    const q1 = (txt(one.ask.text).match(/^Étape 1 : (Combien[^?]*\?)/) || [])[1];
    if (!q1) throw new Unparseable(`step 1 « ${txt(one.ask.text)} »`);
    const ask = (idx, q) => {
      try {
        const r = world(idx.map((i) => choices[i]).join(' ')).ask(q);
        return r && !r.given ? r.value : null;
      } catch (err) {
        if (err instanceof Unparseable) return null;
        throw err;
      }
    };
    const v1 = ask(need, q1);
    if (v1 === null) return `« ${q1} » cannot be answered with the sentences tapped`;
    if (need.length >= choices.length) return 'every sentence is needed';
    for (const k of need) {
      const w = ask(
        need.filter((x) => x !== k),
        q1
      );
      if (w !== null && same(w, v1)) return `« ${txt(choices[k])} » is not needed for step 1`;
    }
    const all = choices.map((_, i) => i);
    if (!same(ask(all, q1), v1)) return 'step 1 reads differently in the whole story';
    if (!txt(two.ask.text).includes(q1) || !same(num(two.ask.answer), v1))
      return `step 1 gives ${v1}, declared ${two.ask.answer}`;
    const fin = ask(all, finalQ);
    return fin !== null && same(num(three.ask.answer), fin)
      ? null
      : `the story gives ${fin}, declared ${three.ask.answer}`;
  },
  // Every solution's calculations are right and use the story's numbers (or results before them, or 1);
  // the ones tapped are exactly those whose last result is the story's answer
  plusieursFacons: (e) => {
    const [one, two] = e.ss.stages;
    const [factsHtml, finalQ] = paragraphs(one.html);
    const W = world(factsHtml);
    const fin = W.ask(finalQ);
    if (!fin) return 'the story cannot answer its question';
    const right = [];
    for (const [i, c] of one.ask.choices.entries()) {
      const steps = [...String(c).matchAll(/<span data-calc[^>]*>([\s\S]*?)<\/span>/g)].map((m) => calcLine(m[1]));
      if (!steps.length) throw new Unparseable('a solution without calculations');
      const pool = [...W.values, 1];
      for (const s of steps) {
        if (!same(apply(s.a, s.op, s.b), s.v)) return `${s.a} ${s.op} ${s.b} ≠ ${s.v}`;
        if (!pool.includes(s.a) || !pool.includes(s.b)) return `${s.a} ${s.op} ${s.b}: a number from nowhere`;
        pool.push(s.v);
      }
      if (same(steps.at(-1).v, fin.value)) right.push(i);
    }
    if (sorted(right) !== sorted(one.ask.answer)) return `right solutions ${right}, declared ${one.ask.answer}`;
    if (right.length < 2 || right.length === one.ask.choices.length) return `${right.length} right solutions`;
    return same(num(two.ask.answer), fin.value) ? null : `the story gives ${fin.value}, declared ${two.ask.answer}`;
  },
  // At most one step is miscalculated and the choice names it (or « pas d’erreur »); corrected, the steps
  // answer their questions and give the story's answer
  trouveErreur: (e) => {
    const [one, two] = e.ss.stages;
    const story = String(one.html).replace(/<div data-worked[\s\S]*$/, '');
    const [factsHtml, finalQ] = paragraphs(story);
    const W = world(factsHtml);
    const fin = W.ask(finalQ);
    if (!fin) return 'the story cannot answer its question';
    const steps = workedSteps(one.html);
    if (steps.length !== 2) throw new Unparseable(`${steps.length} worked steps`);
    const bad = steps.filter((s) => !same(apply(s.a, s.op, s.b), s.result)).map((s) => s.k);
    if (bad.length > 1) return `steps ${bad} are wrong`;
    const said = clean(one.ask.choices[one.ask.answer]);
    const m = said.match(/étape (\d)/i);
    if (bad.length ? !m || Number(m[1]) !== bad[0] : !/pas d’erreur/i.test(said))
      return `wrong steps ${bad}, the choice says « ${said} »`;
    const [s1, s2] = steps;
    const r1 = apply(s1.a, s1.op, s1.b);
    const q1 = W.ask(s1.q);
    if (!q1 || !same(q1.value, r1)) return `step 1 « ${clean(s1.q)} » is ${q1 && q1.value}, it calculates ${r1}`;
    const [a2, b2] = [s2.a === s1.result ? r1 : s2.a, s2.b === s1.result && s2.a !== s1.result ? r1 : s2.b];
    if (s2.a !== s1.result && s2.b !== s1.result) return 'step 2 does not use step 1';
    if (!same(apply(a2, s2.op, b2), fin.value))
      return `corrected, the steps give ${apply(a2, s2.op, b2)}, the story ${fin.value}`;
    return same(num(two.ask.answer), fin.value) ? null : `the story gives ${fin.value}, declared ${two.ask.answer}`;
  },
  // The order tapped is the only one where each question can be answered (one operation) from the story
  // and the answers before; each step's number; the one-line expression, the only one worth the answer
  lePlan: (e) => {
    const [one, ...rest] = e.ss.stages;
    const [factsHtml, finalQ] = paragraphs(one.html);
    const W = world(factsHtml);
    const qs = one.ask.choices;
    const order = one.ask.answer.map((i) => qs[i]);
    if (!planWorks(W, order)) return `the plan ${order.map(txt).join(' → ')} does not work`;
    const others = permutations(qs).filter((p) => p.some((q, i) => q !== order[i]) && planWorks(W, p));
    if (others.length) return `another plan works too: ${others[0].map(txt).join(' → ')}`;
    if (txt(order.at(-1)) !== txt(finalQ)) return 'the plan does not end with the story’s question';
    const steps = rest.filter((s) => s.ask.kind === 'number');
    if (steps.length !== order.length) return `${steps.length} steps for ${order.length} questions`;
    for (const [k, st] of steps.entries()) {
      if (!txt(st.ask.text).includes(txt(order[k]))) return `step ${k + 1} does not ask « ${txt(order[k])} »`;
      const v = W.ask(order[k]).value;
      if (!same(num(st.ask.answer), v)) return `step ${k + 1} is ${v}, declared ${st.ask.answer}`;
    }
    const fin = W.ask(finalQ).value;
    const line = rest.find((s) => s.ask.kind === 'build');
    if (line) {
      const bad = lineAskWrong(line.ask, fin, W.values);
      if (bad) return bad;
    }
    const ex = rest.find((s) => s.ask.kind === 'choice');
    if (ex) {
      const vals = ex.ask.choices.map((c) => evaluate(tokenize(c)));
      const fit = vals.map((v, i) => (same(v, fin) ? i : -1)).filter((i) => i >= 0);
      if (fit.length !== 1 || fit[0] !== ex.ask.answer) return `expressions worth ${vals}, the answer ${fin}`;
      for (const c of ex.ask.choices)
        for (const x of tokenize(c).filter((x) => x.t === 'n'))
          if (!W.values.includes(x.v)) return `« ${clean(c)} » uses ${x.v}`;
    }
    return null;
  },
  // The calculation answers exactly one of the questions (not one the story says), the declared one; then
  // the story's question
  inventeQuestion: (e) => {
    const [one, two] = e.ss.stages;
    const [factsHtml, calcHtml] = paragraphs(one.html);
    const W = world(factsHtml);
    const shown = (String(calcHtml).match(/<strong>([^<]+)<\/strong>/) || [])[1];
    if (!shown) throw new Unparseable('no calculation shown');
    const toks = tokenize(shown);
    for (const x of toks.filter((x) => x.t === 'n')) if (!W.values.includes(x.v)) return `the calculation uses ${x.v}`;
    const v = evaluate(toks);
    const fit = one.ask.choices
      .map((q, i) => {
        const r = W.ask(q);
        return r && !r.given && same(r.value, v) ? i : -1;
      })
      .filter((i) => i >= 0);
    if (fit.length !== 1 || fit[0] !== one.ask.answer)
      return `« ${clean(shown)} » = ${v} answers ${fit}, declared ${one.ask.answer}`;
    const q = paragraphs(two.html)[1];
    const fin = W.ask(q);
    return fin && same(num(two.ask.answer), fin.value)
      ? null
      : `the story gives ${fin && fin.value}, declared ${two.ask.answer}`;
  },
  // The same three numbers in every version; the first answered, each next one's calculation the only one
  // (with that story's numbers) giving its answer
  histoireQuiChange: (e) => {
    const stages = e.ss.stages;
    let numbers = null;
    for (const [k, st] of stages.entries()) {
      const r = sound(st.html);
      const nums = sentencesOf(st.html).flatMap((s) => s.values);
      const all = sorted([...nums, r.value]);
      if (numbers && all !== numbers) return `version ${k + 1} has the numbers ${all}, not ${numbers}`;
      numbers = all;
      if (st.ask.kind === 'number') {
        if (!same(num(st.ask.answer), r.value)) return `version ${k + 1} gives ${r.value}, declared ${st.ask.answer}`;
        continue;
      }
      const vals = st.ask.choices.map((c) => {
        const toks = tokenize(c);
        for (const x of toks.filter((x) => x.t === 'n'))
          if (!nums.includes(x.v)) throw new Unparseable(`« ${c} » uses ${x.v}`);
        return evaluate(toks);
      });
      const fit = vals.map((v, i) => (same(v, r.value) ? i : -1)).filter((i) => i >= 0);
      if (fit.length !== 1 || fit[0] !== st.ask.answer)
        return `version ${k + 1} gives ${r.value}; calculations ${vals}`;
    }
    return stages.length >= 2 ? null : 'one version only';
  },
  // Every arrangement of each stage's pills that says something true (facts) / asks the schema's « ? »
  // (question) is accepted, and only those; the story built that way solves to the « ? » and the answer
  histoireDuSchema: (e) => {
    const stages = e.ss.stages;
    const last = stages.at(-1);
    const { have, unknown } = schemaWorld(stages[0].html);
    const builds = stages.filter((st) => st.ask.kind === 'build');
    if (builds.length < 2) return 'fewer than two sentences to build';
    const unitPill = builds[0].ask.pills.find((x) => /^\d/.test(x));
    if (!unitPill) throw new Unparseable('no number pill');
    const unit = unitPill.replace(/^\d[\d\s\u00a0]*[\s\u00a0]/, '');
    const plural = unit === '€' ? ['€'] : [unit, unit.replace(/s$/, '')];
    const told = [];
    for (const [k, st] of builds.entries()) {
      const isQ = k === builds.length - 1;
      const good = new Set();
      for (const seq of orders(st.ask.pills.length)) {
        const t = glue(seq.map((i) => st.ask.pills[i]));
        const r = sayOf(t, have, plural);
        if (r && (isQ ? r.asks !== undefined && same(r.asks, unknown) : r.fact === true)) good.add(t);
      }
      const said = new Set(st.ask.answers);
      const missing = [...good].filter((t) => !said.has(t));
      const extra = [...said].filter((t) => !good.has(t));
      if (missing.length || extra.length)
        return `stage ${k + 1}: accepted ${[...said].join(' / ')}; true ${[...good].join(' / ')}`;
      // the fullest wording (« … à eux deux »), as the stories write it
      told.push([...st.ask.answers].sort((a, b) => b.length - a.length)[0] + (st.ask.end || ''));
    }
    const units = new RegExp(`(\\d[\\d\\s\\u00a0]*[\\s\\u00a0](?:${plural.join('|')}))(?!\\p{L})`, 'gu');
    const bold = (t) => t.replace(units, '<strong>$1</strong>');
    const q = told.pop();
    const r = sound(`<p>${told.map(bold).join(' ')}</p><p>${q}</p>`);
    if (!same(r.value, unknown)) return `the story built gives ${r.value}, the schema ${unknown}`;
    return same(num(last.ask.answer), unknown) ? null : `the schema gives ${unknown}, declared ${last.ask.answer}`;
  },
  // the calculation in one line: every arrangement of the pills worth the story's answer accepted, the
  // traps (brackets left out) worth something else; then the answer
  calculEnLigne: (e) => {
    const [one, two] = e.ss.stages;
    const [facts, q] = paragraphs(one.html);
    const target = answerOf(facts, q);
    if (target === null) throw new Unparseable('the story has no answer');
    const bad = lineAskWrong(one.ask, target, numsIn(facts));
    if (bad) return bad;
    return same(num(two.ask.answer), target) ? null : `the story gives ${target}, declared ${two.ask.answer}`;
  },
  // ── good and weak solvers ──
  // Who has more, the line with the other child on the side where it belongs (numbers grow to the right),
  // the one calculation that gives the answer, the answer and its key-word trap
  motsQuiTrompent: (e) => {
    const [one, two, three, four] = e.ss.stages;
    const { r, K, asked } = storyOf(four.html);
    const other = [...K.names].find((x) => x !== asked);
    const have = { [other]: K.have[other], [asked]: r.value };
    if (!same(K.have[asked], r.value)) return `the facts give ${asked} ${K.have[asked]}, the story ${r.value}`;
    const more = have[asked] > have[other] ? asked : other;
    if (one.ask.choices[one.ask.answer] !== more)
      return `${more} has more, declared ${one.ask.choices[one.ask.answer]}`;
    // Lewis's line (the asked child right of the other when it has more) or « fois » bars (the parts in the
    // ratio of what each child has)
    const pics = two.ask.choices.map((c) => {
      const m = String(c).match(/data-(line|bars)='([^']*)'/);
      if (!m) throw new Unparseable('a drawing without its data');
      return { kind: m[1], ...JSON.parse(m[2]) };
    });
    const tells = (l) =>
      l.known === other &&
      l.other === asked &&
      (l.kind === 'line' ? l.right === (more === asked) : same(have[asked] * l.knownParts, have[other] * l.otherParts));
    const fit = pics.map((l, i) => (tells(l) ? i : -1));
    if (fit.filter((i) => i >= 0).length !== 1 || !fit.includes(two.ask.answer))
      return `the line with ${asked} where it belongs: ${fit}, declared ${two.ask.answer}`;
    const vals = three.ask.choices.map((c) => evaluate(tokenize(clean(c).replace(/\s/g, ''))));
    const ok = vals.map((v, i) => (same(v, r.value) ? i : -1)).filter((i) => i >= 0);
    if (ok.length !== 1 || ok[0] !== three.ask.answer) return `calculations ${vals}, the story gives ${r.value}`;
    if (!same(num(four.ask.answer), r.value)) return `the story gives ${r.value}, declared ${four.ask.answer}`;
    return trapsWrong(four.html, four.ask.traps);
  },
  // Hidden stages: who has more / more or less at the end, the one sentence that means the story (never its
  // own sentence), what is looked for; the last stage tells the story again and is solved
  lisPuisCache: (e) => {
    const stages = e.ss.stages;
    const last = stages.at(-1);
    const { r, K, facts } = storyOf(last.html);
    if (stages[0].ask.choices.length !== 1) return 'the first stage is not « J’ai lu »';
    if (stages.slice(1, -1).some((st) => numsIn(st.html).length)) return 'a hidden stage shows the story';
    const one = (st, value, what) => {
      const vals = st.ask.choices.map(value);
      const fit = vals.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      return fit.length === 1 && fit[0] === st.ask.answer ? null : `${what}: ${vals}, declared ${st.ask.answer}`;
    };
    const rel = resolved(facts)
      .map((x) => relOf(x.text))
      .find(Boolean);
    let errs;
    if (rel) {
      const [a, b] = [...K.names];
      const more = K.have[a] > K.have[b] ? a : b;
      const means = (c) => {
        const q = relOf(txt(c));
        if (!q) throw new Unparseable(`« ${txt(c)} »`);
        const d = K.have[q.who] - K.have[q.of];
        return same(q.dir === 'plus' ? d : -d, q.k) && !sameRel(q, rel);
      };
      const valueOf = (c) => {
        const t = txt(c);
        let m;
        if ((m = t.match(/^Combien (\S+) a /))) return K.have[m[1]];
        if (/^Combien (ils|elles) ont /.test(t)) return K.have[a] + K.have[b];
        throw new Unparseable(`« ${t} »`);
      };
      errs = [
        one(stages[1], (c) => c === more, 'who has more'),
        one(stages[2], means, 'the sentence that means the story'),
        one(stages[3], (c) => same(valueOf(c), r.value), 'what is looked for'),
      ];
    } else {
      if (!K.change || K.start === undefined) throw new Unparseable('not a change');
      const grows = K.end > K.start;
      const happened = (c) => {
        const t = txt(c);
        const d = PP_GAIN.test(t) ? 1 : PP_LOSS.test(t) ? -1 : 0;
        return d === K.change.d && same(firstNumber(c), K.change.v);
      };
      const valueOf = (c) => {
        const t = txt(c);
        if (/avait au début\.$/.test(t)) return K.start;
        if (/a à la fin\.$/.test(t)) return K.end;
        if (PP_GAIN.test(t) || PP_LOSS.test(t)) return K.change.v;
        throw new Unparseable(`« ${t} »`);
      };
      errs = [
        one(stages[1], (c) => /plus qu’au début/.test(txt(c)) === grows, 'more or less at the end'),
        one(stages[2], happened, 'what happened'),
        one(stages[3], (c) => same(valueOf(c), r.value), 'what is looked for'),
      ];
    }
    const bad = errs.filter(Boolean);
    if (bad.length) return bad.join('; ');
    if (!same(num(last.ask.answer), r.value)) return `the story gives ${r.value}, declared ${last.ask.answer}`;
    return trapsWrong(last.html, last.ask.traps);
  },
  // Each number of the story counts exactly one of the labels offered (the one declared); the question
  // looks for exactly one; the answer and its key-word trap
  aQuoiSertCeNombre: (e) => {
    const stages = e.ss.stages;
    const last = stages.at(-1);
    const { r, K, facts } = storyOf(last.html);
    const valueOf = (label) => {
      const t = txt(label);
      let m;
      if (/avait au début$/.test(t)) return K.start;
      if (/ a à la fin$/.test(t)) return K.end;
      if ((m = t.match(/^La différence entre (\S+) et (\S+)$/))) return Math.abs(K.have[m[1]] - K.have[m[2]]);
      if ((m = t.match(/^Ce qu(?:e |’)(\S+) et (\S+) ont à (?:eux|elles) deux$/))) return K.have[m[1]] + K.have[m[2]];
      if ((m = t.match(/^(?:Les \S+|L’argent) (?:de |d’)(\S+)$/))) return K.have[m[1]];
      if (/^Ce qu(?:e |’)\S+ a \S+$/.test(t)) {
        const d = PP_GAIN.test(t) ? 1 : PP_LOSS.test(t) ? -1 : 0;
        return d === Math.sign(K.end - K.start) ? Math.abs(K.end - K.start) : NaN;
      }
      throw new Unparseable(`label « ${t} »`);
    };
    const nums = numsIn(facts);
    const asks = stages.slice(0, -2);
    if (asks.length !== nums.length) return `${nums.length} numbers in the story, ${asks.length} asked`;
    for (const st of asks) {
      const v = firstNumber(st.ask.text);
      const fit = st.ask.choices.map((c, i) => (same(valueOf(c), v) ? i : -1)).filter((i) => i >= 0);
      if (fit.length !== 1 || fit[0] !== st.ask.answer)
        return `${v}: labels ${st.ask.choices.map(valueOf)}, declared ${st.ask.answer}`;
    }
    const q = stages.at(-2);
    const fit = q.ask.choices.map((c, i) => (same(valueOf(c), r.value) ? i : -1)).filter((i) => i >= 0);
    if (fit.length !== 1 || fit[0] !== q.ask.answer)
      return `the question looks for ${r.value}: labels ${q.ask.choices.map(valueOf)}`;
    if (!same(num(last.ask.answer), r.value)) return `the story gives ${r.value}, declared ${last.ask.answer}`;
    return trapsWrong(last.html, last.ask.traps);
  },
  peutOnRepondre: (e) => {
    const stages = e.ss.stages;
    const first = stages[0];
    const yes = first.ask.choices.map((c) => /^✅ Oui/.test(c));
    if (yes.filter(Boolean).length !== 1) return 'one « Oui » choice';
    const L = linkedTo(first.html);
    const n = L.tied.flatMap((f) => f.values).length;
    const able = n >= 2;
    if (yes[first.ask.answer] !== able)
      return `${n} numbers tied to the question, declared ${first.ask.choices[first.ask.answer]}`;
    const last = stages.at(-1);
    const story = (fs, q) =>
      `<p>${fs.map((f) => f.text.replace(/(\d[\d\s]*)/g, '<strong>$1</strong>')).join(' ')}</p><p>${q.text}</p>`;
    if (able) {
      if (stages.length !== 2) return `${stages.length} stages for an answerable story`;
      const h = story(L.tied, L.q);
      const r = sound(h);
      if (!same(num(last.ask.answer), r.value)) return `the story gives ${r.value}, declared ${last.ask.answer}`;
      return trapsWrong(h, last.ask.traps);
    }
    if (stages.length !== 3) return `${stages.length} stages for a story that cannot be answered`;
    const full = last.html.replace(/<p[^>]*data-note[^>]*>[\s\S]*?<\/p>/, '');
    const F = linkedTo(full);
    const added = F.facts.filter((f) => !L.facts.some((g) => g.text === f.text));
    const lost = L.tied.filter((g) => !F.facts.some((f) => f.text === g.text));
    // only the sentence said about another child (one who is not in the full story) goes
    const inFull = new Set(F.facts.flatMap((f) => namesIn(f.text)));
    const gone = lost.filter((g) => namesIn(g.text).every((w) => inFull.has(w)));
    if (added.length !== 1 || gone.length) return `the full story adds ${added.length} sentences, drops ${gone.length}`;
    const changeStory = F.facts.some((f) =>
      /^[^,]+, \S+ (?:gagne|reçoit|perd|dépense|donne|achète|marque) /.test(f.text)
    );
    const missing = givesOf(added[0].text, changeStory);
    const ask = stages[1].ask;
    const fit = ask.choices.map((c, i) => (sameGives(labelGives(c), missing) ? i : -1)).filter((i) => i >= 0);
    if (fit.length !== 1 || fit[0] !== ask.answer)
      return `missing « ${added[0].text} »: labels ${ask.choices}, declared ${ask.answer}`;
    const h = story(F.tied, F.q);
    const r = sound(h);
    if (!same(num(last.ask.answer), r.value)) return `the full story gives ${r.value}, declared ${last.ask.answer}`;
    return trapsWrong(h, last.ask.traps);
  },
  resteEnContexte: (e) => {
    const stages = e.ss.stages;
    const last = stages.at(-1);
    const ps = paragraphs(last.html.replace(/<div[\s\S]*<\/div>/, ''));
    const question = ps.find((p) => txt(p).endsWith('?'));
    const setup = ps.find((p) => p !== question);
    const nums = [...String(setup).matchAll(/<strong>\s*(\d[\d\s\u00a0]*)/g)].map((m) =>
      num(m[1].replace(/[\s\u00a0]/g, ''))
    );
    if (nums.length !== 2) return `${nums.length} numbers in the story`;
    const [N, b] = nums;
    const q = Math.floor(N / b);
    const r = N % b;
    const kind = restKind(question);
    const answer = kind === 'up' ? q + (r ? 1 : 0) : kind === 'down' ? q : r;
    if (!same(num(last.ask.answer), answer))
      return `${N} ÷ ${b} = ${q} r ${r}, ${kind}: ${answer}, declared ${last.ask.answer}`;
    const allowed = new Set([q, q + 1, r].map(String));
    if (r && (N * 100) % b === 0) allowed.add(String(N / b).replace('.', ','));
    for (const t of last.ask.traps || []) {
      if (t.answer === String(answer)) return `the trap ${t.answer} is the answer`;
      if (!allowed.has(t.answer)) return `the trap ${t.answer} is none of ${[...allowed]}`;
      if (!String(t.hint || '').trim()) return `the trap ${t.answer} has no hint`;
    }
    if (stages.length === 1) return null;
    if (!same(num(stages[0].ask.answer), q))
      return `how many times ${b} in ${N}: ${q}, declared ${stages[0].ask.answer}`;
    if (!same(num(stages[1].ask.answer), r)) return `the remainder is ${r}, declared ${stages[1].ask.answer}`;
    const svg = (last.html.match(/<svg[\s\S]*?<\/svg>/) || [])[0];
    if (!svg) return 'no drawing';
    const boxes = (svg.match(/data-box="(\d+)"/g) || []).map((x) => num(x.match(/\d+/)[0]));
    if (boxes.some((x) => x !== b) || boxes.length !== Math.min(q, 6))
      return `${boxes.length} boxes of ${boxes} drawn for ${q} × ${b}`;
    const texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => clean(m[1]).trim());
    if (!texts.some((t) => new RegExp(`^${q} \\S+ de ${b}$`).test(t.replace(/\s/g, ' ').replace(/(\d) (\d)/g, '$1$2'))))
      return `no « ${q} … de ${b} » label`;
    if (r) {
      const loose = (svg.match(/data-loose/g) || []).length;
      if (r <= 6 ? loose !== r : !texts.some((t) => t.replace(/\s/g, '') === `reste${r}`))
        return `the remainder ${r} drawn as ${loose}`;
      const ch = stages.at(-2).ask;
      const kinds = ch.choices.map((c) => Object.keys(MEANS_RE).filter((k) => MEANS_RE[k].test(c)));
      if (kinds.some((k) => k.length !== 1) || new Set(kinds.flat()).size !== 3) return `choices ${ch.choices}`;
      if (kinds[ch.answer][0] !== kind) return `the question is ${kind}, declared « ${ch.choices[ch.answer]} »`;
    }
    return null;
  },
  // A two-step story with one number blurred, or none: can it be answered, can step 1 be done without that
  // number — found by changing the number in the full story and asking world() again: a question whose
  // answer moves needs it
  peutOnRepondreEtapes: (e) => {
    const stages = e.ss.stages;
    const last = stages.at(-1);
    const split = (html) => {
      const ps = paragraphs(html.replace(/<p[^>]*data-note[^>]*>[\s\S]*?<\/p>/g, ''));
      const q = ps.find((p) => txt(p).endsWith('?'));
      return { facts: ps.filter((p) => p !== q).join(' '), q };
    };
    const full = split(last.html);
    const W = world(full.facts);
    const fin = W.ask(full.q);
    if (!fin || !same(num(last.ask.answer), fin.value))
      return `the story gives ${fin && fin.value}, declared ${last.ask.answer}`;
    const step1 = (st) => {
      const m = txt(st.ask.text).match(/^(?:Fais l’étape 1|Étape 1) ?: (.+\?)$/);
      return m && m[1];
    };
    const first = stages[0];
    const yes = /^✅/.test(first.ask.choices[first.ask.answer]);
    const shown = split(first.html);
    const trapsOk = (value1) => {
      for (const t of last.ask.traps || []) {
        if (!same(num(t.answer), value1)) return `the trap ${t.answer} is not step 1 (${value1})`;
        if (same(num(t.answer), fin.value)) return `the trap ${t.answer} is the answer`;
      }
      return null;
    };
    if (yes) {
      if (txt(shown.facts) !== txt(full.facts)) return 'an answerable story differs from the full one';
      const q1 = step1(stages[1]);
      const r1 = q1 && W.ask(q1);
      if (!r1 || !same(num(stages[1].ask.answer), r1.value)) return `step 1 « ${q1} » gives ${r1 && r1.value}`;
      return trapsOk(r1.value);
    }
    // which number is blurred: the full story's numbers, one of them missing in the story shown
    const all = numsIn(full.facts);
    const seen = numsIn(shown.facts);
    if (seen.length !== all.length - 1) return `${all.length} numbers in the full story, ${seen.length} shown`;
    let k = 0;
    while (k < seen.length && same(seen[k], all[k])) k++;
    if (!seen.every((v, i) => same(v, all[i < k ? i : i + 1]))) return 'the numbers shown are not the full story’s';
    if (!/plusieurs|quelques|de l’argent/.test(txt(shown.facts))) return 'no blurred number';
    // the full story with its k-th number changed
    const changed = (v) => {
      let i = -1;
      return full.facts.replace(/<strong>(\d[\d\s\u00a0]*)/g, (m) => (++i === k ? `<strong>${v}` : m));
    };
    const needs = (q) =>
      [all[k] + 1, all[k] * 2].some((v) => {
        try {
          const r = world(changed(v)).ask(q);
          return !r || !same(r.value, W.ask(q).value);
        } catch (err) {
          if (err instanceof Unparseable) return true;
          throw err;
        }
      });
    if (!needs(full.q)) return 'the question can be answered without the blurred number';
    const q1 = (txt(stages[1].ask.text).match(/«\s?(.+\?)\s?»/) || [])[1];
    if (!q1) return 'no step 1 question';
    const can = !needs(q1);
    if ((stages[1].ask.answer === 0) !== can)
      return `step 1 ${can ? 'can' : 'cannot'} be done, declared ${stages[1].ask.answer}`;
    if (can) {
      if (stages.length !== 4) return `${stages.length} stages`;
      if (!same(num(stages[2].ask.answer), W.ask(q1).value)) return `step 1 gives ${W.ask(q1).value}`;
    } else if (stages.length !== 3) return `${stages.length} stages`;
    return trapsOk(W.ask(q1).value);
  },
};

module.exports = { LECTURE_CHECKS, readFacts, judge, relOf, timeline, eventOf };
