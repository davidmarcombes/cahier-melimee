/**
 * Generators — Problèmes — énoncés générés par structure (typologie de Vergnaud, docs/maths_classification_vergnaud.md).
 * One situation engine: a class (A1.1 … M2.3), a context (billes, euros, points…), two people, the numbers →
 * a structured `story` plus its statement. Other tools (énoncé progressif, choisir la question, trier par
 * structure, schéma en barres) read the same `story`.
 * Browser: registers into window.AppGenerators (needs generators/_core.js first) · Node: module.exports
 */
(function (root) {
  const { rand, randItem, shuffle } =
    typeof module !== 'undefined' && module.exports ? require('./_core.js') : root.GenCore;

  // ── People ───────────────────────────────────────────────────────────────
  const PEOPLE = [
    ['Léa', 'f'],
    ['Inès', 'f'],
    ['Nora', 'f'],
    ['Chloé', 'f'],
    ['Jade', 'f'],
    ['Lina', 'f'],
    ['Zoé', 'f'],
    ['Emma', 'f'],
    ['Sofia', 'f'],
    ['Maëlle', 'f'],
    ['Aya', 'f'],
    ['Rose', 'f'],
    ['Tom', 'm'],
    ['Hugo', 'm'],
    ['Yanis', 'm'],
    ['Malik', 'm'],
    ['Lucas', 'm'],
    ['Noah', 'm'],
    ['Adam', 'm'],
    ['Théo', 'm'],
    ['Nathan', 'm'],
    ['Karim', 'm'],
    ['Jules', 'm'],
    ['Sami', 'm'],
  ].map(([name, g]) => ({ name, g, pr: g === 'f' ? 'elle' : 'il' }));

  // ── Contexts ─────────────────────────────────────────────────────────────
  // s / p: the thing (singular / plural), f: feminine, money: amounts in €, mass: « plus de billes »;
  // kinds: two sorts of the thing (A1), prep: the sort goes after the verb (« a-t-elle en billets »),
  // intro(pr): the sentence saying every thing is of one sort or the other;
  // gain / loss: the change verbs (inf, pres, pp, when: the moment, to: who it goes to);
  // t0 / t1 / during: the moments of a « find the change » story;
  // box: the containers of a multiplication (M1), none for points; cap: the largest believable quantity
  // (a story never goes past it, whatever `max` says)
  const CONTEXTS = {
    billes: {
      cap: 200,
      title: 'Les billes',
      s: 'bille',
      p: 'billes',
      f: true,
      kinds: [
        ['rouges', 'bleues'],
        ['vertes', 'jaunes'],
      ],
      intro: (k) => `Ses billes sont ${k[0]} ou ${k[1]}.`,
      gain: { inf: 'gagner', pres: 'gagne', pp: 'gagné', when: 'À la récréation' },
      loss: { inf: 'perdre', pres: 'perd', pp: 'perdu', when: 'À la récréation' },
      box: { s: 'sachet', p: 'sachets' },
    },
    cartes: {
      cap: 300,
      title: 'Les cartes',
      s: 'carte',
      p: 'cartes',
      f: true,
      kinds: [
        ['d’animaux', 'de foot'],
        ['de dinosaures', 'de voitures'],
      ],
      intro: (k) => `Ce sont des cartes ${k[0]} ou ${k[1]}.`,
      gain: { inf: 'gagner', pres: 'gagne', pp: 'gagné', when: 'Pendant une partie' },
      loss: { inf: 'perdre', pres: 'perd', pp: 'perdu', when: 'Pendant une partie' },
      box: { s: 'paquet', p: 'paquets' },
    },
    autocollants: {
      cap: 300,
      title: 'Les autocollants',
      s: 'autocollant',
      p: 'autocollants',
      f: false,
      kinds: [
        ['d’étoiles', 'de fleurs'],
        ['de chats', 'de chiens'],
      ],
      intro: (k) => `Ce sont des autocollants ${k[0]} ou ${k[1]}.`,
      gain: { inf: 'recevoir', pres: 'reçoit', pp: 'reçu', when: 'Pour son anniversaire' },
      loss: { inf: 'donner', pres: 'donne', pp: 'donné', when: 'Ce matin', to: ' à son frère' },
      box: { s: 'pochette', p: 'pochettes', f: true },
    },
    timbres: {
      cap: 2000,
      title: 'La collection de timbres',
      s: 'timbre',
      p: 'timbres',
      f: false,
      kinds: [['de France', 'd’autres pays']],
      intro: (k) => `Ce sont des timbres ${k[0]} ou ${k[1]}.`,
      gain: { inf: 'acheter', pres: 'achète', pp: 'acheté', when: 'Au marché' },
      loss: { inf: 'donner', pres: 'donne', pp: 'donné', when: 'Ce matin', to: ' à sa cousine' },
      box: { s: 'enveloppe', p: 'enveloppes', f: true },
    },
    points: {
      cap: 10000,
      title: 'Le jeu',
      s: 'point',
      p: 'points',
      f: false,
      prep: true,
      kinds: [['au premier tour', 'au deuxième tour']],
      intro: (k, pr) => `${cap(pr)} a joué deux tours.`,
      gain: { inf: 'marquer', pres: 'marque', pp: 'marqué', when: 'Au tour suivant' },
      loss: { inf: 'perdre', pres: 'perd', pp: 'perdu', when: 'Au tour suivant' },
      t0: 'Au début de la partie',
      t1: 'À la fin',
      during: 'pendant la partie',
    },
    euros: {
      cap: 1000,
      title: 'L’argent de poche',
      s: 'euro',
      p: 'euros',
      f: false,
      money: true,
      mass: 'd’argent',
      prep: true,
      kinds: [['en pièces', 'en billets']],
      intro: (k, pr) => `${cap(pr)} a des pièces et des billets.`,
      gain: { inf: 'recevoir', pres: 'reçoit', pp: 'reçu', when: 'Pour son anniversaire' },
      loss: { inf: 'dépenser', pres: 'dépense', pp: 'dépensé', when: 'Au marché' },
      items: [
        ['cahier', 'cahiers', 'Un'],
        ['stylo', 'stylos', 'Un'],
        ['livre', 'livres', 'Un'],
        ['gâteau', 'gâteaux', 'Un'],
        ['ballon', 'ballons', 'Un'],
        ['place de cinéma', 'places de cinéma', 'Une'],
      ],
    },
  };

  const CLASSES = [
    'A1.1',
    'A1.2',
    'A2.1',
    'A2.2',
    'A2.3',
    'A2.4',
    'A3.1',
    'A3.2',
    'A3.3',
    'M1.1',
    'M1.2',
    'M1.3',
    'M2.1',
    'M2.2',
    'M2.3',
  ];

  // ── Text helpers ─────────────────────────────────────────────────────────
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const nb = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const S = (x) => `<strong>${x}</strong>`;
  const vowel = (w) => /^[aeéèêiîoôuûœh]/i.test(w); // « que Yanis », « qu’Hugo »
  const de = (w) => (vowel(w) ? `d’${w}` : `de ${w}`);
  const que = (w) => (vowel(w) ? `qu’${w}` : `que ${w}`);
  // A past participle placed after « combien de … »: it agrees (« combien de billes a-t-elle gagnées »)
  const agree = (pp, c) => `${pp}${c.f ? 'e' : ''}${pp.endsWith('s') ? '' : 's'}`;
  // « 12 billes », « 25 € »
  const qty = (c, v) => (c.money ? `${nb(v)}\u00a0€` : `${nb(v)} ${v > 1 ? c.p : c.s}`);
  // « ils / elles » for two people
  const they = (a, b) => (a.g === 'f' && b.g === 'f' ? 'elles' : 'ils');

  const pickTwo = () => {
    const a = randItem(PEOPLE);
    let b;
    do b = randItem(PEOPLE);
    while (b.name === a.name);
    return [a, b];
  };

  // A one-person story's child, and a second one for the stories that need two
  const withSecond = ([P, Q]) => {
    if (Q) return [P, Q];
    let R;
    do R = randItem(PEOPLE);
    while (R.name === P.name);
    return [P, R];
  };

  // ── Numbers per class ────────────────────────────────────────────────────
  // Every quantity of the story (given or asked) lies in [min, max]; multiplicative factors in [2, maxFactor]
  function numbers(cls, o) {
    const { min, max, maxFactor } = o;
    const r = (lo, hi) => rand(Math.max(min, lo), Math.min(max, hi));
    for (let k = 0; k < 200; k++) {
      let v;
      switch (cls) {
        case 'A1.1':
        case 'A1.2': {
          const a = r(min, max - min);
          const b = r(min, max - a);
          v = { a, b, t: a + b };
          break;
        }
        case 'A2.1':
        case 'A2.4': {
          // a + t = c (gain); A2.4 may be a loss too: picked later
          const a = r(min, max - min);
          const t = r(min, max - a);
          v = { a, t, c: a + t };
          break;
        }
        case 'A2.2': {
          const a = r(2 * min, max);
          const t = r(min, a - min);
          v = { a, t, c: a - t };
          break;
        }
        case 'A2.3':
        case 'A3.1':
        case 'A3.2':
        case 'A3.3': {
          // two values and their gap: small = big − gap
          const big = r(2 * min, max);
          const small = r(min, big - min);
          v = { big, small, gap: big - small };
          break;
        }
        case 'M1.1':
        case 'M1.2':
        case 'M1.3': {
          const g = rand(2, Math.min(o.maxGroups, Math.floor(max / min)));
          const each = r(min, Math.min(o.maxEach, Math.floor(max / g)));
          v = { g, each, t: g * each };
          break;
        }
        default: {
          // M2: big = k × small
          const kk = rand(2, maxFactor);
          const small = r(min, Math.floor(max / kk));
          v = { k: kk, small, big: kk * small };
        }
      }
      const vals = Object.values(v).filter((x, i) => !(cls.startsWith('M') && i === 0));
      if (vals.every((x) => Number.isInteger(x) && x >= 2) && !Object.values(v).some((x) => x > max)) return v;
    }
    throw new Error(`histoireProbleme: no numbers for ${cls} within [${min}, ${max}]`);
  }

  // ── Statements ───────────────────────────────────────────────────────────
  // Each returns { facts: [html sentences], question, answer, operation, unknown }
  function write(cls, c, v, o) {
    const [P, Q] = o.people || pickTwo();
    const n = P.name;
    const m = Q.name;
    const X = (x, extra = '') => S(qty(c, x)) + (extra ? ` ${extra}` : '');
    const combien = c.money ? 'Combien d’euros' : `Combien ${de(c.p)}`;
    const all = c.money ? 'Tout l’argent' : `${c.f ? 'Toutes' : 'Tous'} les ${c.p}`;
    const people = [P, Q];
    const plus = randItem([].concat(o.compare ?? ['plus', 'moins']));

    switch (cls) {
      case 'A1.1': {
        if (rand(0, 1)) {
          const k = randItem(c.kinds);
          return {
            people: [P],
            facts: [`${n} a ${X(v.a, k[0])} et ${X(v.b, k[1])}.`],
            question: `${combien} a-t-${P.pr} en tout\u00a0?`,
            answer: v.t,
            bm: { mode: 'part-whole', whole: '?', parts: [nb(v.a), nb(v.b)], partLabels: k, wholeLabel: all },
            operation: `${nb(v.a)} + ${nb(v.b)} = ${nb(v.t)}`,
          };
        }
        return {
          people,
          facts: [`${n} a ${X(v.a)} et ${m} a ${X(v.b)}.`],
          question: `${combien} ont-${they(P, Q)} en tout\u00a0?`,
          answer: v.t,
          bm: {
            mode: 'part-whole',
            whole: '?',
            parts: [nb(v.a), nb(v.b)],
            partLabels: [n, m],
            wholeLabel: `${n} et ${m}`,
          },
          operation: `${nb(v.a)} + ${nb(v.b)} = ${nb(v.t)}`,
        };
      }
      case 'A1.2': {
        if (rand(0, 1)) {
          const k = randItem(c.kinds);
          const ask = c.prep ? `${combien} a-t-${P.pr} ${k[1]}\u00a0?` : `${combien} ${k[1]} a-t-${P.pr}\u00a0?`;
          return {
            people: [P],
            facts: [`${n} a ${X(v.t)} en tout.`, c.intro(k, P.pr), `${cap(P.pr)} a ${X(v.a, k[0])}.`],
            question: ask,
            answer: v.b,
            bm: { mode: 'part-whole', whole: nb(v.t), parts: [nb(v.a), '?'], partLabels: k, wholeLabel: all },
            operation: `${nb(v.t)} − ${nb(v.a)} = ${nb(v.b)}`,
          };
        }
        const both = they(P, Q) === 'elles' ? 'à elles deux' : 'à eux deux';
        return {
          people,
          facts: [`${n} et ${m} ont ${X(v.t)} ${both}.`, `${n} a ${X(v.a)}.`],
          question: `${combien} ${m} a-t-${Q.pr}\u00a0?`,
          answer: v.b,
          bm: {
            mode: 'part-whole',
            whole: nb(v.t),
            parts: [nb(v.a), '?'],
            partLabels: [n, m],
            wholeLabel: `${n} et ${m}`,
          },
          operation: `${nb(v.t)} − ${nb(v.a)} = ${nb(v.b)}`,
        };
      }
      case 'A2.1':
      case 'A2.2': {
        const ch = cls === 'A2.1' ? c.gain : c.loss;
        return {
          people: [P],
          facts: [`${n} a ${X(v.a)}.`, `${ch.when}, ${P.pr} ${ch.pres} ${X(v.t)}${ch.to || ''}.`],
          question: `${combien} a-t-${P.pr} maintenant\u00a0?`,
          answer: v.c,
          operation: `${nb(v.a)} ${cls === 'A2.1' ? '+' : '−'} ${nb(v.t)} = ${nb(v.c)}`,
        };
      }
      case 'A2.3': {
        const up = rand(0, 1) === 1;
        const [a, b] = up ? [v.small, v.big] : [v.big, v.small];
        const ch = up ? c.gain : c.loss;
        return {
          people: [P],
          facts: [`${c.t0 || 'Ce matin'}, ${n} avait ${X(a)}.`, `${c.t1 || 'Ce soir'}, ${P.pr} a ${X(b)}.`],
          question: `${combien} a-t-${P.pr} ${agree(ch.pp, c)} ${c.during || 'dans la journée'}\u00a0?`,
          answer: v.gap,
          operation: `${nb(v.big)} − ${nb(v.small)} = ${nb(v.gap)}`,
          sign: up ? '+' : '−',
        };
      }
      case 'A2.4': {
        // a gain: start = end − gain; a loss: start = end + loss (the same three numbers, read the other way)
        const up = rand(0, 1) === 1;
        const ch = up ? c.gain : c.loss;
        const [start, t, end] = up ? [v.a, v.t, v.c] : [v.c, v.t, v.a];
        return {
          people: [P],
          facts: [`${ch.when}, ${n} ${ch.pres} ${X(t)}${ch.to || ''}.`, `Maintenant, ${P.pr} a ${X(end)}.`],
          question: `${combien} avait-${P.pr} avant\u00a0?`,
          answer: start,
          operation: up ? `${nb(end)} − ${nb(t)} = ${nb(start)}` : `${nb(end)} + ${nb(t)} = ${nb(start)}`,
          sign: up ? '+' : '−',
        };
      }
      case 'A3.1': {
        // Q has more; asked « de plus » about Q or « de moins » about P
        const facts = [`${n} a ${X(v.small)}.`, `${m} a ${X(v.big)}.`];
        const question =
          plus === 'plus'
            ? `${combien} ${m} a-t-${Q.pr} de plus ${que(n)}\u00a0?`
            : `${combien} ${n} a-t-${P.pr} de moins ${que(m)}\u00a0?`;
        return {
          people,
          facts,
          question,
          answer: v.gap,
          bm: { mode: 'comparison', ref: nb(v.small), compared: nb(v.big), diff: '?', refLabel: n, compLabel: m },
          operation: `${nb(v.big)} − ${nb(v.small)} = ${nb(v.gap)}`,
        };
      }
      case 'A3.2': {
        // P is known, Q is compared to P
        const known = plus === 'plus' ? v.small : v.big;
        const ans = plus === 'plus' ? v.big : v.small;
        return {
          people,
          facts: [`${n} a ${X(known)}.`, `${m} a ${X(v.gap)} de ${plus} ${que(n)}.`],
          question: `${combien} ${m} a-t-${Q.pr}\u00a0?`,
          answer: ans,
          more: ans > known ? Q.name : P.name,
          operation: `${nb(known)} ${plus === 'plus' ? '+' : '−'} ${nb(v.gap)} = ${nb(ans)}`,
          bm: { mode: 'comparison', ref: nb(known), compared: '?', diff: nb(v.gap), refLabel: n, compLabel: m },
        };
      }
      case 'A3.3': {
        // P is known and compared to Q: « de plus » → Q has fewer (a subtraction)
        const known = plus === 'plus' ? v.big : v.small;
        const ans = plus === 'plus' ? v.small : v.big;
        return {
          people,
          facts: [`${n} a ${X(known)}.`, `${cap(P.pr)} a ${X(v.gap)} de ${plus} ${que(m)}.`],
          question: `${combien} ${m} a-t-${Q.pr}\u00a0?`,
          answer: ans,
          more: ans > known ? Q.name : P.name,
          operation: `${nb(known)} ${plus === 'plus' ? '−' : '+'} ${nb(v.gap)} = ${nb(ans)}`,
          bm: { mode: 'comparison', ref: nb(known), compared: '?', diff: nb(v.gap), refLabel: n, compLabel: m },
        };
      }
      case 'M1.1': {
        if (c.money) {
          const [s, p] = randItem(c.items);
          return {
            people: [P],
            facts: [`${n} achète ${S(`${v.g} ${p}`)}.`, `Chaque ${s} coûte ${X(v.each)}.`],
            question: `Combien ${n} paie-t-${P.pr}\u00a0?`,
            answer: v.t,
            operation: `${v.g} × ${nb(v.each)} = ${nb(v.t)}`,
          };
        }
        return {
          people: [P],
          facts: [`${n} achète ${S(`${v.g} ${c.box.p}`)} ${de(c.p)}.`, `Dans chaque ${c.box.s}, il y a ${X(v.each)}.`],
          question: `${combien} cela fait-il en tout\u00a0?`,
          answer: v.t,
          operation: `${v.g} × ${nb(v.each)} = ${nb(v.t)}`,
        };
      }
      case 'M1.2':
        return {
          people: [P],
          facts: [`${n} partage équitablement ${X(v.t)} entre ${S(`${v.g} amis`)}.`],
          question: `${combien} chaque ami reçoit-il\u00a0?`,
          answer: v.each,
          operation: `${nb(v.t)} ÷ ${v.g} = ${nb(v.each)}`,
        };
      case 'M1.3': {
        if (c.money) {
          const [s, p, un] = randItem(c.items);
          return {
            people: [P],
            facts: [`${n} a ${X(v.t)}.`, `${un} ${s} coûte ${X(v.each)}.`],
            question: `Combien ${de(p)} peut-${P.pr} acheter avec tout son argent\u00a0?`,
            answer: v.g,
            operation: `${nb(v.t)} ÷ ${nb(v.each)} = ${v.g}`,
          };
        }
        return {
          people: [P],
          facts: [
            `${n} range ${X(v.t)} dans des ${c.box.p} de ${S(nb(v.each))}.`,
            `${c.box.f ? 'Toutes' : 'Tous'} les ${c.box.p} sont ${c.box.f ? 'pleines' : 'pleins'}.`,
          ],
          question: `Combien ${de(c.box.p)} remplit-${P.pr}\u00a0?`,
          answer: v.g,
          operation: `${nb(v.t)} ÷ ${nb(v.each)} = ${v.g}`,
        };
      }
      case 'M2.1': {
        const mass = c.mass || de(c.p);
        const known = plus === 'plus' ? v.small : v.big;
        const ans = plus === 'plus' ? v.big : v.small;
        return {
          people,
          facts: [`${n} a ${X(known)}.`, `${m} a ${S(`${v.k} fois`)} ${plus} ${mass} ${que(n)}.`],
          question: `${combien} ${m} a-t-${Q.pr}\u00a0?`,
          answer: ans,
          more: ans > known ? Q.name : P.name,
          operation: `${nb(known)} ${plus === 'plus' ? '×' : '÷'} ${v.k} = ${nb(ans)}`,
        };
      }
      case 'M2.2': {
        const mass = c.mass || de(c.p);
        return {
          people,
          facts: [`${n} a ${X(v.small)}.`, `${m} a ${X(v.big)}.`],
          question: `Combien de fois plus ${mass} ${m} a-t-${Q.pr} ${que(n)}\u00a0?`,
          answer: v.k,
          operation: `${nb(v.big)} ÷ ${nb(v.small)} = ${v.k}`,
        };
      }
      default: {
        // M2.3: P is known and compared to Q: « fois plus » → Q has k times fewer (a division)
        const mass = c.mass || de(c.p);
        const known = plus === 'plus' ? v.big : v.small;
        const ans = plus === 'plus' ? v.small : v.big;
        return {
          people,
          facts: [`${n} a ${X(known)}.`, `${cap(P.pr)} a ${S(`${v.k} fois`)} ${plus} ${mass} ${que(m)}.`],
          question: `${combien} ${m} a-t-${Q.pr}\u00a0?`,
          answer: ans,
          more: ans > known ? Q.name : P.name,
          operation: `${nb(known)} ${plus === 'plus' ? '÷' : '×'} ${v.k} = ${nb(ans)}`,
        };
      }
    }
  }

  // The key-word trap of a one-step story: the same two numbers with the opposite operation (« de moins »
  // read as a subtraction, « il a gagné » as an addition when the start is asked…). A pupil who types it
  // translated the words instead of picturing the situation (Hegarty, Mayer & Monk 1995): the hint says
  // what the story means, never the calculation. → [{ answer, hint }], empty when the opposite operation
  // gives no whole positive number or the answer itself
  const OPPOSITE = { '+': '−', '−': '+', '×': '÷', '÷': '×' };
  function trapsOf(cls, w) {
    const m = String(w.operation)
      .replace(/\u00a0/g, '')
      .match(/^(\d+) ([+−×÷]) (\d+) = (\d+)$/);
    if (!m) return [];
    const [a, op, b, r] = [Number(m[1]), m[2], Number(m[3]), Number(m[4])];
    const t = { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[OPPOSITE[op]];
    if (!Number.isInteger(t) || t <= 0 || t === r) return [];
    const [P, Q] = w.people;
    const n = P.name;
    const said = (w.facts.join(' ').match(/ (plus|moins) (?:de |d’)?/) || [])[1];
    const more = w.more || (r > a ? Q && Q.name : n);
    const asked = Q && Q.name;
    const hint = {
      'A1.2':
        'Le total est déjà dans l’histoire : on cherche une des parties. Une partie est plus petite que le total.',
      'A2.1': `Relis l’histoire : est-ce que ${n} en gagne ou en perd\u00a0?`,
      'A2.2': `Relis l’histoire : est-ce que ${n} en gagne ou en perd\u00a0?`,
      'A2.3': 'On cherche ce qui a changé entre les deux moments : l’écart entre les deux nombres, pas le total.',
      'A2.4':
        w.sign === '+'
          ? `Attention : on cherche ce ${que(n)} avait avant. ${cap(P.pr)} en a eu en plus, donc avant, ${P.pr} en avait moins que maintenant.`
          : `Attention : on cherche ce ${que(n)} avait avant. ${cap(P.pr)} en a perdu, donc avant, ${P.pr} en avait plus que maintenant.`,
      'A3.1': 'On cherche l’écart : combien l’un en a de plus que l’autre. Ce n’est pas le total.',
      'A3.2': `Relis la phrase : c’est ${more} qui en a le plus.`,
      'M2.1': `Relis la phrase : c’est ${more} qui en a le plus.`,
      'A3.3': `Attention au mot « ${said} » : la phrase parle ${de(n)}. C’est ${more} qui en a le plus, donc ${asked} en a ${more === asked ? 'plus' : 'moins'} ${que(n)}.`,
      'M2.3': `Attention au mot « ${said} » : la phrase parle ${de(n)}. C’est ${more} qui en a le plus, donc ${asked} en a ${more === asked ? 'plus' : 'moins'} ${que(n)}.`,
    }[cls];
    return hint ? [{ answer: String(t), hint }] : [];
  }
  // More wrong answers with a hint (kind: what the oracle checks): a number of the story typed back (copy),
  // all the story's numbers added (sum), the first step's answer of a two-step story (step)
  const COPY_HINT = 'Ce nombre est déjà dans l’histoire : la question cherche autre chose.';
  const SUM_HINT = 'Tu as additionné tous les nombres de l’histoire. Relis ce que dit chaque nombre.';
  const STEP_HINT = 'C’est la réponse de la première étape. La question de l’histoire demande autre chose : continue !';
  function moreTraps(have, answer, { nums = [], sum = false, step } = {}) {
    const out = [...have];
    const add = (v, hint, kind) => {
      if (!(v > 0) || v === answer || out.some((t) => Number(t.answer) === v)) return;
      out.push({ answer: String(v), hint, kind });
    };
    if (step !== undefined) add(step, STEP_HINT, 'step');
    if (sum && nums.length > 2)
      add(
        nums.reduce((a, b) => a + b, 0),
        SUM_HINT,
        'sum'
      );
    for (const n of nums) add(n, COPY_HINT, 'copy');
    return out;
  }
  // the numbers of a story's sentences (in its <strong>)
  const storyNums = (facts) =>
    [...facts.join(' ').matchAll(/<strong>(\d[\d\u00a0 ]*)/g)].map((m) => Number(m[1].replace(/\D/g, '')));

  // The situation: class, context, people, numbers, statement — what every problem tool reads
  // points have no containers (no M1 story); money has its own multiplication stories
  const fits = (cls, k) => Boolean(CONTEXTS[k]) && !(cls.startsWith('M1') && k === 'points');

  function situation(params = {}) {
    const names = [].concat(params.contexts ?? Object.keys(CONTEXTS));
    const classes = [].concat(params.classes ?? CLASSES);
    for (const c of classes) if (!CLASSES.includes(c)) throw new Error(`histoireProbleme: unknown class ${c}`);
    const possible = classes.filter((c) => names.some((k) => fits(c, k)));
    if (!possible.length)
      throw new Error(`histoireProbleme: no context for ${classes.join(', ')} in ${names.join(', ')}`);
    const cls = randItem(possible);
    const ctx = randItem(names.filter((k) => fits(cls, k)));
    const c = CONTEXTS[ctx];
    const o = {
      min: Math.min(params.min ?? 2, Math.floor(c.cap / 4)),
      max: Math.min(params.max ?? 100, c.cap),
      // a price stays a price: « Chaque livre coûte 140 € » is not a story
      maxEach: c.money && cls.startsWith('M1') ? 50 : Infinity,
      maxFactor: params.maxFactor ?? 5,
      maxGroups: params.maxGroups ?? 10,
      compare: params.compare,
      // the same two children as another story (histoireJumelle's look-alikes)
      people: params.people && withSecond(params.people.map((n) => PEOPLE.find((p) => p.name === n))),
    };
    const v = numbers(cls, o);
    const w = write(cls, c, v, o);
    return {
      cls,
      ctx,
      title: c.title,
      ...w,
      traps: moreTraps(trapsOf(cls, w), w.answer, { nums: storyNums(w.facts) }),
    };
  }

  // A story as one paragraph (a card to sort, a choice to tap)
  const card = (s) => `${s.facts.join(' ')} ${s.question}`;
  const opOf = (s) => (s.operation.match(/[+−×÷]/) || [])[0];

  // trierHistoires: the ways to sort, each box = the classes it holds (labels say what we look for, never
  // which operation to do)
  const SORTS = {
    famille: [
      { id: 'reunir', label: 'Deux parties et le tout', classes: ['A1.1', 'A1.2'] },
      { id: 'changer', label: 'Quelque chose change', classes: ['A2.1', 'A2.2', 'A2.3', 'A2.4'] },
      { id: 'comparer', label: 'On compare deux enfants', classes: ['A3.1', 'A3.2', 'A3.3'] },
    ],
    changement: [
      { id: 'fin', label: 'On cherche ce qu’il y a à la fin', classes: ['A2.1', 'A2.2'] },
      { id: 'change', label: 'On cherche ce qui a changé', classes: ['A2.3'] },
      { id: 'debut', label: 'On cherche ce qu’il y avait au début', classes: ['A2.4'] },
    ],
    comparaison: [
      { id: 'ecart', label: 'On cherche l’écart entre les deux', classes: ['A3.1'] },
      { id: 'grand', label: 'On cherche la quantité de l’enfant comparé', classes: ['A3.2'] },
      { id: 'ref', label: 'On cherche la quantité de l’autre enfant', classes: ['A3.3'] },
    ],
    groupes: [
      { id: 'total', label: 'On cherche le total de groupes égaux', classes: ['M1.1'] },
      { id: 'part', label: 'On cherche la part de chacun', classes: ['M1.2'] },
      { id: 'nombre', label: 'On cherche combien de groupes', classes: ['M1.3'] },
    ],
    operations: [
      { id: 'reunir', label: 'Deux parties et le tout', classes: ['A1.1', 'A1.2'] },
      { id: 'changer', label: 'Quelque chose change', classes: ['A2.1', 'A2.2', 'A2.4'] },
      { id: 'comparer', label: 'On compare deux enfants', classes: ['A3.2', 'A3.3'] },
      { id: 'groupes', label: 'Des groupes égaux', classes: ['M1.1', 'M1.2', 'M1.3'] },
    ],
  };

  // A story told without its numbers: « 12 billes » → « des billes », « 4 billes de plus » → « quelques
  // billes de plus », « 3 fois plus » → « plusieurs fois plus »
  const vague = (c, html) =>
    html.replace(/<strong>([^<]*)<\/strong>( de (?:plus|moins))?/g, (all, q, cmp) => {
      if (/ fois$/.test(q)) return 'plusieurs fois';
      if (cmp) return `${c.money ? 'quelques euros' : `quelques ${c.p}`}${cmp}`;
      return c.money ? 'de l’argent' : `des ${c.p}`;
    });
  const NUMBERLESS = ['A2.1', 'A2.2', 'A2.4', 'A3.2', 'A3.3', 'M2.1', 'M2.3'];

  const generators = {
    // histoireProbleme (CE1–CM2): a word problem of a given Vergnaud structure, with fresh people,
    // context and numbers on every draw. params: classes (list of A1.1 … A3.3, M1.1 … M2.3; default all),
    // contexts (billes, cartes, autocollants, timbres, points, euros; default all), min (2), max (100):
    // every quantity of the story, maxFactor (5: « fois plus », M2), maxGroups (10: M1),
    // compare (plus / moins or both: the comparison word in A3 / M2), questionFirst (the question above the
    // story). `traps`: the key-word answer and its hint (see trapsOf).
    // Returns a `problem` (hidden operation trace) and `story` = the structured situation.
    histoireProbleme: {
      generate(params = {}) {
        const s = situation(params);
        const facts = `<p>${s.facts.join(' ')}</p>`;
        return {
          type: 'problem',
          title: s.title,
          // questionFirst: the question above the story, so the pupil knows what to look for while reading
          // (Thevenot et al.)
          body: params.questionFirst
            ? `<p class="font-semibold">${s.question}</p>${facts}`
            : `${facts}<p>${s.question}</p>`,
          operation: s.operation,
          answers: [String(s.answer)],
          ...(s.traps.length && { traps: s.traps }),
          story: {
            cls: s.cls,
            ctx: s.ctx,
            people: s.people.map((p) => p.name),
            facts: s.facts,
            question: s.question,
            answer: s.answer,
          },
        };
      },
    },

    // trierHistoires (CE1–CM2): sort 4–6 short stories into boxes by their structure — what is looked
    // for, not the operation (classify, stacked boxes). params: sort (famille / changement / comparaison /
    // groupes / operations, or a list), count (6), min, max, maxFactor, maxGroups, compare. Each box gets
    // at least one story; no two stories in the same context when there are enough contexts.
    trierHistoires: {
      generate(params = {}) {
        const sort = SORTS[randItem([].concat(params.sort ?? 'famille'))];
        if (!sort) throw new Error(`trierHistoires: unknown sort ${params.sort}`);
        const count = Math.max(sort.length, params.count ?? 6);
        const boxes = shuffle([
          ...sort.map((b) => b),
          ...Array.from({ length: count - sort.length }, () => randItem(sort)),
        ]);
        const used = [];
        const items = boxes.map((b) => {
          const fresh = Object.keys(CONTEXTS).filter((k) => !used.includes(k) && b.classes.some((c) => fits(c, k)));
          const s = situation({ ...params, classes: b.classes, contexts: fresh.length ? fresh : undefined });
          used.push(s.ctx);
          return { html: card(s), cat: b.id };
        });
        return {
          type: 'classify',
          title: 'Range les histoires',
          classifyStack: true,
          body: `<p>Ne calcule pas\u00a0: lis chaque histoire et cherche ce qu’on demande.</p>`,
          categories: sort.map(({ id, label }) => ({ id, label })),
          items,
        };
      },
    },

    // histoireJumelle (CE2–CM2): one story, three others — which is solved the same way? The twin has
    // the same structure and operation in another context with other children; the two look-alikes keep
    // the story's context and children but need another operation (mcq). params: classes (the story's),
    // pool (the look-alikes' classes, default all), min, max, maxFactor, maxGroups, compare
    histoireJumelle: {
      generate(params = {}) {
        for (let k = 0; k < 100; k++) {
          const s = situation(params);
          const op = opOf(s);
          const others = Object.keys(CONTEXTS).filter((c) => c !== s.ctx);
          const twin = situation({
            ...params,
            classes: [s.cls],
            contexts: others,
            people: undefined,
          });
          if (opOf(twin) !== op || twin.people.some((p) => s.people.some((q) => q.name === p.name))) continue;
          const pool = [].concat(params.pool ?? CLASSES).filter((c) => c !== s.cls);
          const looks = [];
          for (let j = 0; j < 40 && looks.length < 2; j++) {
            const l = situation({
              ...params,
              classes: pool,
              contexts: [s.ctx],
              people: s.people.map((p) => p.name),
            });
            const lop = opOf(l);
            if (lop !== op && !looks.some((x) => x.cls === l.cls)) looks.push(l);
          }
          if (looks.length < 2) continue;
          const choices = shuffle([twin, ...looks]);
          return {
            type: 'mcq',
            title: 'L’histoire jumelle',
            body: `<blockquote style="font-style: normal; font-size: 1.125rem; color: var(--ct)">${card(s)}</blockquote><p><strong>Quelle histoire se résout de la même façon\u00a0?</strong></p>`,
            mcqChoices: choices.map(card),
            mcqAnswer: choices.indexOf(twin),
          };
        }
        throw new Error('histoireJumelle: no twin and look-alikes found');
      },
    },
  };

  // histoireSansNombres: see generators.histoireSansNombres
  generators.histoireSansNombres = {
    // histoireSansNombres (CE1–CM2): the story first told without its numbers — « Qui a le plus de
    // billes ? », « Maintenant, plus ou moins qu’au début ? » — then with its numbers and its question
    // (story-steps). params: classes (among A2.1, A2.2, A2.4, A3.2, A3.3, M2.1, M2.3: the ones whose
    // story says who has more without numbers; default all), number params of histoireProbleme
    generate(params = {}) {
      const classes = [].concat(params.classes ?? NUMBERLESS).filter((c) => NUMBERLESS.includes(c));
      if (!classes.length) throw new Error('histoireSansNombres: no class tells who has more without numbers');
      const s = situation({ ...params, classes });
      const c = CONTEXTS[s.ctx];
      const [P] = s.people;
      const mass = c.mass || de(c.p);
      let ask;
      if (s.cls === 'A2.1' || s.cls === 'A2.2')
        ask = {
          text: `Maintenant, ${P.name} a-t-${P.pr} plus ou moins ${mass} qu’au début\u00a0?`,
          choices: ['Plus qu’au début', 'Moins qu’au début'],
          answer: s.cls === 'A2.1' ? 0 : 1,
          done: '{}',
        };
      else if (s.cls === 'A2.4')
        ask = {
          text: `Avant, ${P.name} avait-${P.pr} plus ou moins ${mass} que maintenant\u00a0?`,
          choices: ['Plus que maintenant', 'Moins que maintenant'],
          answer: s.sign === '+' ? 1 : 0,
          done: '{}',
        };
      else {
        const names = shuffle(s.people.map((p) => p.name));
        ask = {
          text: `Qui a le plus ${mass}\u00a0?`,
          choices: names,
          answer: names.indexOf(s.more),
          done: '{} en a le plus.',
        };
      }
      const facts = s.facts.join(' ');
      return {
        type: 'story-steps',
        title: 'L’histoire sans nombres',
        ss: {
          stages: [
            { html: `<p>${vague(c, facts)}</p>`, ask: { kind: 'choice', ...ask } },
            {
              html: `<p>${facts}</p><p>${s.question}</p>`,
              ask: { kind: 'number', text: 'Voici les nombres. Réponds à la question.', answer: String(s.answer) },
            },
          ],
        },
      };
    },
  };

  // trouveLaQuestion: see below
  generators.trouveLaQuestion = {
    // trouveLaQuestion (CE1–CM2): the facts of a story without its question; pick the one question they
    // answer — the others ask about a child who is not in the story, tomorrow, or an age — then answer it
    // (story-steps). params: classes, number params of histoireProbleme
    generate(params = {}) {
      const s = situation(params);
      const c = CONTEXTS[s.ctx];
      const [P] = s.people;
      const combien = c.money ? 'Combien d’euros' : `Combien ${de(c.p)}`;
      let Z;
      do Z = randItem(PEOPLE);
      while (s.people.some((p) => p.name === Z.name));
      const wrong = shuffle([
        `${combien} ${Z.name} a-t-${Z.pr}\u00a0?`,
        `${combien} ${P.name} aura-t-${P.pr} demain\u00a0?`,
        `Quel âge a ${P.name}\u00a0?`,
        ...(c.money ? [] : [`Combien coûte ${c.f ? 'une' : 'un'} ${c.s}\u00a0?`]),
      ]).slice(0, 3);
      const choices = shuffle([s.question, ...wrong]);
      const facts = s.facts.join(' ');
      return {
        type: 'story-steps',
        title: 'Trouve la question',
        ss: {
          stages: [
            {
              html: `<p>${facts}</p>`,
              ask: {
                kind: 'choice',
                text: 'Quelle question peut-on résoudre avec cette histoire\u00a0?',
                choices,
                answer: choices.indexOf(s.question),
                done: 'La question\u00a0: {}',
              },
            },
            {
              html: `<p>${facts}</p><p>${s.question}</p>`,
              ask: { kind: 'number', text: 'Maintenant, réponds à la question.', answer: String(s.answer) },
            },
          ],
        },
      };
    },
  };

  // The before → change → after diagram, filled (shown once the pupil has built it). Same look as the
  // diagram the pupil fills in types/story-steps.njk
  const arrow =
    '<svg viewBox="0 0 100 12" preserveAspectRatio="none" class="w-full h-3" aria-hidden="true"><line x1="0" y1="6" x2="90" y2="6" stroke="currentColor" stroke-width="2"/><path d="M89 1 L100 6 L89 11 Z" fill="currentColor"/></svg>';
  const box = (v) =>
    `<span class="inline-flex items-center justify-center min-w-[4.5rem] h-12 px-2 rounded-lg border-2 text-lg font-extrabold ${v === '?' ? 'border-dashed border-slate-400 text-content-subtle' : 'border-primary-500 text-content-default'}">${v}</span>`;
  const diagramHtml = ({ start, change, end, sign }, labels) =>
    `<div class="not-prose flex items-end justify-center gap-1 sm:gap-2 my-3" role="img" aria-label="${labels[0]} ${start}, ${sign}${change}, ${labels[1]} ${end}">` +
    `<div class="text-center"><div class="text-xs text-content-subtle mb-1">${labels[0]}</div>${box(start)}</div>` +
    `<div class="flex flex-col items-center flex-1 max-w-[9rem] text-primary-600 dark:text-primary-400">${box(change === '?' ? '?' : `${sign}${change}`)}${arrow}</div>` +
    `<div class="text-center"><div class="text-xs text-content-subtle mb-1">${labels[1]}</div>${box(end)}</div></div>`;

  generators.schemaAvantApres = {
    // schemaAvantApres (CE1–CM2): a story that changes (A2.1 … A2.4); the pupil first builds the
    // before → change → after diagram (the numbers and the « ? » in their boxes, + or − on the arrow), then
    // answers with the filled diagram in view (story-steps, ask kind diagram). params: classes (among
    // A2.1, A2.2, A2.3, A2.4; default all), number params of histoireProbleme
    generate(params = {}) {
      const A2 = ['A2.1', 'A2.2', 'A2.3', 'A2.4'];
      const classes = [].concat(params.classes ?? A2).filter((c) => A2.includes(c));
      if (!classes.length) throw new Error('schemaAvantApres: classes among A2.1 … A2.4');
      const s = situation({ ...params, classes });
      const nums = [...s.facts.join(' ').matchAll(/<strong>(\d[\d\u00a0]*)/g)].map((m) => m[1]);
      const [x, y] = nums;
      const ans = nb(s.answer);
      // the three boxes, read the story's way (A2.4: the change comes first in the story)
      const gain = s.cls === 'A2.1' || ((s.cls === 'A2.3' || s.cls === 'A2.4') && s.sign === '+');
      const slots =
        s.cls === 'A2.4'
          ? { start: '?', change: x, end: y }
          : s.cls === 'A2.3'
            ? { start: x, change: '?', end: y }
            : { start: x, change: y, end: '?' };
      const sign = gain ? '+' : '−';
      const labels = ['Au début', 'À la fin'];
      const filled = diagramHtml({ ...slots, sign }, labels);
      const story = `<p>${s.facts.join(' ')}</p><p>${s.question}</p>`;
      return {
        type: 'story-steps',
        title: 'Avant, après',
        ss: {
          stages: [
            {
              html: story,
              ask: {
                kind: 'diagram',
                text: 'Construis le schéma\u00a0: touche un nombre, puis sa case. Choisis + ou − pour la flèche.',
                slots,
                sign,
                labels,
                chips: shuffle(['?', x, y]),
                done: 'Ton schéma est juste.',
              },
            },
            {
              html: story + filled,
              ask: { kind: 'number', text: 'Calcule ce que cache le ?.', answer: ans.replace(/\u00a0/g, '') },
            },
          ],
        },
      };
    },
  };

  // ── « Quel schéma ? »: pick the drawing of the story before calculating ─────────────────────────
  // A schema: part-whole { kind: 'pw', whole, parts } or comparison { kind: 'cmp', a: { name, v }, b: { name, v },
  // diff, longer: 'a' | 'b' } — numbers or '?'. What a schema says the '?' is (its own calculation):
  const numOf = (x) => Number(String(x).replace(/\s/g, ''));
  function schemaValue(sc) {
    if (sc.kind === 'pw') {
      const known = sc.parts.filter((p) => p !== '?').map(numOf);
      if (sc.whole === '?') return known.reduce((x, y) => x + y, 0);
      return numOf(sc.whole) - known.reduce((x, y) => x + y, 0);
    }
    if (sc.diff === '?') return Math.abs(numOf(sc.a.v) - numOf(sc.b.v));
    const [unk, other] = sc.a.v === '?' ? ['a', sc.b.v] : ['b', sc.a.v];
    return sc.longer === unk ? numOf(other) + numOf(sc.diff) : numOf(other) - numOf(sc.diff);
  }
  // A compact drawing for a choice: big numbers, bars to scale (the '?' drawn at the value the schema
  // gives), the names for a comparison. data-schema: the schema, for the oracle
  function miniSchemaSvg(sc) {
    const val = schemaValue(sc);
    const v = (x) => (x === '?' ? val : numOf(x));
    const W = 300;
    const X0 = sc.kind === 'cmp' ? 70 : 10;
    const H = 34;
    const F = 'font-family="system-ui,sans-serif" font-weight="700"';
    const box = (x, y, w, label, unk, col) =>
      `<rect x="${x}" y="${y}" width="${Math.max(18, w)}" height="${H}" rx="4" fill="${unk ? 'var(--sc)' : col}" fill-opacity="${unk ? 1 : 0.25}" stroke="${unk ? 'var(--cs)' : col}" stroke-width="2"${unk ? ' stroke-dasharray="5,4"' : ''}/>` +
      `<text x="${x + Math.max(18, w) / 2}" y="${y + H / 2 + 8}" text-anchor="middle" font-size="22" fill="var(--ct)" ${F}>${label}</text>`;
    let body;
    let h;
    if (sc.kind === 'pw') {
      const whole = v(sc.whole);
      const k = (W - X0 - 10) / whole;
      let x = X0;
      body = box(X0, 6, whole * k, sc.whole, sc.whole === '?', 'var(--p)');
      const cols = ['var(--a)', 'var(--green)', 'var(--purple)'];
      sc.parts.forEach((p, i) => {
        body += box(x, 6 + H + 8, v(p) * k - 3, p, p === '?', cols[i % 3]);
        // names: whose each part is (histoireDuSchema), under its bar
        if (sc.names)
          body += `<text x="${x + (v(p) * k - 3) / 2}" y="${6 + 2 * H + 26}" text-anchor="middle" font-size="15" fill="var(--cs)" font-family="system-ui,sans-serif">${sc.names[i]}</text>`;
        x += v(p) * k;
      });
      h = 6 + 2 * H + (sc.names ? 32 : 14);
    } else {
      const top = Math.max(v(sc.a.v), v(sc.b.v));
      const k = (W - X0 - 10) / top;
      const row = (b, y) =>
        `<text x="${X0 - 6}" y="${y + H / 2 + 6}" text-anchor="end" font-size="15" fill="var(--cs)" font-family="system-ui,sans-serif">${b.name}</text>` +
        box(X0, y, v(b.v) * k, b.v, b.v === '?', 'var(--p)');
      body = row(sc.a, 6) + row(sc.b, 6 + H + 8);
      const [lo, hi] = [Math.min(v(sc.a.v), v(sc.b.v)), top].map((x) => X0 + x * k);
      const y = 6 + 2 * H + 16;
      body +=
        `<path d="M${lo},${y - 4} V${y} H${hi} V${y - 4}" fill="none" stroke="var(--cs)" stroke-width="1.5"/>` +
        `<text x="${(lo + hi) / 2}" y="${y + 19}" text-anchor="middle" font-size="18" fill="var(--ct)" ${F}>${sc.diff}</text>`;
      h = y + 24;
    }
    return `<svg viewBox="0 0 ${W} ${h}" width="100%" class="max-h-[4.5rem] sm:max-h-24" style="max-width:${W}px" xmlns="http://www.w3.org/2000/svg" data-schema='${JSON.stringify(sc).replace(/'/g, '&#39;')}' role="img" aria-label="Un schéma en barres">${body}</svg>`;
  }
  // The story's schema (from its bar model) and the look-alikes: the other operation drawn the same way
  function schemasOf(s) {
    const bm = s.bm;
    const ans = s.answer;
    let right;
    if (bm.mode === 'part-whole') right = { kind: 'pw', whole: bm.whole, parts: [...bm.parts] };
    else {
      const rv = bm.ref === '?' ? ans : numOf(bm.ref);
      const cv = bm.compared === '?' ? ans : numOf(bm.compared);
      right = {
        kind: 'cmp',
        a: { name: bm.refLabel, v: bm.ref },
        b: { name: bm.compLabel, v: bm.compared },
        diff: bm.diff,
        longer: rv > cv ? 'a' : 'b',
      };
    }
    const nums = (s.operation.match(/\d[\d\s]*(?=\s[+−×÷=])/g) || []).map(numOf);
    const [x, y] = nums;
    const wrong = [];
    if (right.kind === 'pw')
      wrong.push(
        right.whole === '?'
          ? { kind: 'pw', whole: nb(Math.max(x, y)), parts: [nb(Math.min(x, y)), '?'] }
          : { kind: 'pw', whole: '?', parts: [nb(x), nb(y)] }
      );
    else if (right.diff === '?') wrong.push({ kind: 'pw', whole: '?', parts: [nb(x), nb(y)] });
    else wrong.push({ ...right, longer: right.longer === 'a' ? 'b' : 'a' });
    // a third: the sum or the difference drawn as two parts, when it says something else again
    wrong.push(
      { kind: 'pw', whole: '?', parts: [nb(x), nb(y)] },
      { kind: 'pw', whole: nb(Math.max(x, y)), parts: [nb(Math.min(x, y)), '?'] }
    );
    const seen = new Set([schemaValue(right)]);
    const out = [];
    for (const w of wrong) {
      const val = schemaValue(w);
      if (val <= 0 || seen.has(val)) continue;
      seen.add(val);
      out.push(w);
    }
    return { right, wrong: out };
  }

  generators.quelSchema = {
    // quelSchema (CE1–CM2): story-steps — first pick the bar schema that tells the story (among 2–3: the
    //   others draw the other operation: the sum for a difference, the comparison the wrong way round for
    //   a « de plus que » that asks a subtraction), then calculate with it. params: classes (among A1.1,
    //   A1.2, A3.1, A3.2, A3.3), number params of histoireProbleme
    generate(params = {}) {
      const SCHEMA_CLASSES = ['A1.1', 'A1.2', 'A3.1', 'A3.2', 'A3.3'];
      const classes = [].concat(params.classes ?? SCHEMA_CLASSES).filter((c) => SCHEMA_CLASSES.includes(c));
      for (let tries = 0; tries < 100; tries++) {
        const s = situation({ ...params, classes });
        if (!s.bm) continue;
        const { right, wrong } = schemasOf(s);
        if (!wrong.length || schemaValue(right) !== s.answer) continue;
        const choices = shuffle([right, ...wrong.slice(0, 2)]);
        const story = `<p>${s.facts.join(' ')}</p><p>${s.question}</p>`;
        return {
          type: 'story-steps',
          title: 'Quel schéma\u00a0?',
          ss: {
            stages: [
              {
                html: story,
                ask: {
                  kind: 'choice',
                  pictures: true,
                  text: 'Quel schéma raconte cette histoire\u00a0? Ne calcule pas encore.',
                  choices: choices.map(miniSchemaSvg),
                  answer: choices.indexOf(right),
                  done: 'Le bon schéma.',
                },
              },
              {
                html: story + `<div class="not-prose flex justify-center">${miniSchemaSvg(right)}</div>`,
                ask: {
                  kind: 'number',
                  text: 'Calcule ce que cache le ?.',
                  answer: String(s.answer),
                  ...(s.traps.length && { traps: s.traps }),
                },
              },
            ],
          },
        };
      }
      throw new Error('quelSchema: no story with a schema');
    },
  };

  // The bar models (generators/_bar.js): drawn and built in the page like a static bar-model exercise
  const BarModel = typeof module !== 'undefined' && module.exports ? require('./_bar.js') : root.BarModel;
  const BARS = ['A1.1', 'A1.2', 'A3.1', 'A3.2', 'A3.3'];

  generators.histoireBarres = {
    // histoireBarres (CE1–CM2): a story of two parts and a whole (A1) or of a comparison (A3, with the
    // « de plus que » that asks for a subtraction, A3.3); the pupil builds its bar model (the numbers and
    // the « ? » in the boxes drawn to scale), then answers (bar-model, build). params: classes (among
    // A1.1, A1.2, A3.1, A3.2, A3.3; default all), number params of histoireProbleme
    generate(params = {}) {
      const classes = [].concat(params.classes ?? BARS).filter((c) => BARS.includes(c));
      if (!classes.length) throw new Error('histoireBarres: classes among A1.1, A1.2, A3.1, A3.2, A3.3');
      const s = situation({ ...params, classes });
      const answer = String(s.answer);
      const bm = { ...s.bm, build: true, answer };
      return {
        type: 'bar-model',
        title: s.title,
        body: `<p>${s.facts.join(' ')}</p><p>${s.question}</p>`,
        answers: [answer],
        answer,
        bm,
        bmSvg: BarModel.genBarModelSvg(bm),
        bmBuild: BarModel.barModelBuild(bm),
      };
    },
  };

  // ── Two-step problems ────────────────────────────────────────────────────
  // Each structure = a first question (its answer is not in the story) whose answer the story's question
  // needs, plus a question the story answers directly (a look-alike first question)
  const ETAPES = [
    'comparer-total', // A3.2 → A1.1: « Tom a 5 billes de plus que Léa » → « en tout »
    'deux-changements', // A2 → A2: dimanche soir, lundi, mardi
    'acheter-retirer', // M1.1 → A2.2: buy packets (or things at a price), then lose (or pay)
    'reunir-partager', // A1.1 → M1.2: put together, then share
    'fois-total', // M2.1 → A1.1: « 3 fois plus » → « en tout »
    'partie-comparer', // A1.2 → A3.1: « à eux deux » → « de plus que »
    'valeur-unitaire', // M1.4: « 5 cahiers coûtent 15 € » → the price of one → of 8 (money only)
  ];
  const fitsEtape = (st, k) =>
    Boolean(CONTEXTS[k]) &&
    !((st === 'acheter-retirer' || st === 'reunir-partager') && k === 'points') &&
    !(st === 'valeur-unitaire' && !CONTEXTS[k].money);

  function writeTwo(st, c, o) {
    const [P, Q] = pickTwo();
    const n = P.name;
    const m = Q.name;
    const X = (x) => S(qty(c, x));
    const combien = c.money ? 'Combien d’euros' : `Combien ${de(c.p)}`;
    const has = (R) => `${combien} ${R.name} a-t-${R.pr}\u00a0?`;
    const all = `${combien} ont-${they(P, Q)} en tout\u00a0?`;
    // a random whole number in [lo, hi], NaN when there is none (the draw is then refused)
    const r = (lo, hi) => (hi < lo ? NaN : rand(lo, hi));
    const { min, max } = o;
    const plus = rand(0, 1) ? 'plus' : 'moins';
    switch (st) {
      case 'comparer-total': {
        const s = r(min, Math.floor(max / 2) - min);
        const g = r(min, max - 2 * s);
        const big = s + g;
        const [known, other] = plus === 'plus' ? [s, big] : [big, s];
        return {
          people: [P, Q],
          facts: [`${n} a ${X(known)}.`, `${m} a ${X(g)} de ${plus} ${que(n)}.`],
          interm: { q: has(Q), v: other, calc: `${nb(known)} ${plus === 'plus' ? '+' : '−'} ${nb(g)} = ${nb(other)}` },
          final: { q: all, v: s + big, calc: `${nb(known)} + ${nb(other)} = ${nb(s + big)}` },
          given: { q: has(P), v: known },
        };
      }
      case 'deux-changements': {
        const a = r(min, max - min);
        const up1 = rand(0, 1) === 1;
        const up2 = rand(0, 1) === 1;
        const t1 = up1 ? r(min, max - a) : r(min, a - min);
        const b = a + (up1 ? t1 : -t1);
        const t2 = up2 ? r(min, max - b) : r(min, b - min);
        const f = b + (up2 ? t2 : -t2);
        const ch = (up) => (up ? c.gain : c.loss);
        const at = (day) => `${combien} ${n} a-t-${P.pr} ${day} soir\u00a0?`;
        return {
          people: [P],
          facts: [
            `Dimanche soir, ${n} a ${X(a)}.`,
            `Lundi, ${P.pr} ${ch(up1).pres} ${X(t1)}${ch(up1).to || ''}.`,
            `Mardi, ${P.pr} ${ch(up2).pres} ${X(t2)}${ch(up2).to || ''}.`,
          ],
          interm: { q: at('lundi'), v: b, calc: `${nb(a)} ${up1 ? '+' : '−'} ${nb(t1)} = ${nb(b)}` },
          final: { q: at('mardi'), v: f, calc: `${nb(b)} ${up2 ? '+' : '−'} ${nb(t2)} = ${nb(f)}` },
          given: { q: at('dimanche'), v: a },
        };
      }
      case 'acheter-retirer': {
        if (c.money) {
          const [s, p, un] = randItem(c.items);
          const g = rand(2, Math.min(o.maxGroups, 6));
          const each = r(min, Math.min(50, Math.floor((max - min) / g)));
          const cost = g * each;
          const rest = r(min, max - cost);
          const have = cost + rest;
          return {
            people: [P],
            facts: [`${n} a ${X(have)}.`, `${cap(P.pr)} achète ${S(`${g} ${p}`)}.`, `Chaque ${s} coûte ${X(each)}.`],
            interm: { q: `Combien coûtent les ${g} ${p}\u00a0?`, v: cost, calc: `${g} × ${nb(each)} = ${nb(cost)}` },
            final: {
              q: `Combien d’euros reste-t-il à ${n}\u00a0?`,
              v: rest,
              calc: `${nb(have)} − ${nb(cost)} = ${nb(rest)}`,
            },
            given: { q: `Combien coûte ${un.toLowerCase()} ${s}\u00a0?`, v: each },
          };
        }
        const g = rand(2, o.maxGroups);
        const each = r(min, Math.floor(max / g));
        const bought = g * each;
        const t = r(min, bought - min);
        const rest = bought - t;
        return {
          people: [P],
          facts: [
            `${n} achète ${S(`${g} ${c.box.p}`)} ${de(c.p)}.`,
            `Dans chaque ${c.box.s}, il y a ${X(each)}.`,
            `${c.loss.when}, ${P.pr} ${c.loss.pres} ${X(t)}${c.loss.to || ''}.`,
          ],
          interm: {
            q: `${combien} ${n} a-t-${P.pr} ${agree('acheté', c)}\u00a0?`,
            v: bought,
            calc: `${g} × ${nb(each)} = ${nb(bought)}`,
          },
          final: { q: `${combien} reste-t-il à ${n}\u00a0?`, v: rest, calc: `${nb(bought)} − ${nb(t)} = ${nb(rest)}` },
          given: { q: `${combien} y a-t-il dans ${c.box.f ? 'une' : 'un'} ${c.box.s}\u00a0?`, v: each },
        };
      }
      case 'reunir-partager': {
        const g = rand(2, o.maxGroups);
        const share = r(min, Math.floor(max / g));
        const sum = g * share;
        const a = r(min, sum - min);
        const b = sum - a;
        const what = c.money ? 'leur argent ensemble et le' : `leurs ${c.p} ensemble et les`;
        return {
          people: [P, Q],
          facts: [
            `${n} a ${X(a)} et ${m} a ${X(b)}.`,
            `${cap(they(P, Q))} mettent ${what} partagent équitablement entre ${S(`${g} amis`)}.`,
          ],
          interm: { q: all, v: sum, calc: `${nb(a)} + ${nb(b)} = ${nb(sum)}` },
          final: { q: `${combien} chaque ami reçoit-il\u00a0?`, v: share, calc: `${nb(sum)} ÷ ${g} = ${nb(share)}` },
          given: { q: has(Q), v: b },
        };
      }
      case 'fois-total': {
        const k = rand(2, o.maxFactor);
        const s = r(min, Math.floor(max / (k + 1)));
        const big = k * s;
        const [known, other] = plus === 'plus' ? [s, big] : [big, s];
        return {
          people: [P, Q],
          facts: [`${n} a ${X(known)}.`, `${m} a ${S(`${k} fois`)} ${plus} ${c.mass || de(c.p)} ${que(n)}.`],
          interm: { q: has(Q), v: other, calc: `${nb(known)} ${plus === 'plus' ? '×' : '÷'} ${k} = ${nb(other)}` },
          final: { q: all, v: s + big, calc: `${nb(known)} + ${nb(other)} = ${nb(s + big)}` },
          given: { q: has(P), v: known },
        };
      }
      case 'valeur-unitaire': {
        const [s, p, un] = randItem(c.items);
        const g = rand(2, o.maxGroups);
        let h;
        do h = rand(2, o.maxGroups);
        while (h === g);
        const unit = r(2, Math.min(50, Math.floor(max / Math.max(g, h))));
        return {
          people: [P],
          facts: [`Au magasin, ${S(`${g} ${p}`)} coûtent ${X(g * unit)}.`, `${n} veut acheter ${S(`${h} ${p}`)}.`],
          interm: {
            q: `Combien coûte ${un.toLowerCase()} ${s}\u00a0?`,
            v: unit,
            calc: `${nb(g * unit)} ÷ ${g} = ${nb(unit)}`,
          },
          final: {
            q: `Combien ${n} va-t-${P.pr} payer\u00a0?`,
            v: h * unit,
            calc: `${h} × ${nb(unit)} = ${nb(h * unit)}`,
          },
          given: { q: `Combien coûtent les ${g} ${p}\u00a0?`, v: g * unit },
        };
      }
      default: {
        // partie-comparer
        const a = r(min, max - min);
        const b = r(min, max - a);
        if (a === b) return null;
        const both = they(P, Q) === 'elles' ? 'à elles deux' : 'à eux deux';
        const [hi, lo] = b > a ? [Q, P] : [P, Q];
        return {
          people: [P, Q],
          facts: [`${n} et ${m} ont ${X(a + b)} ${both}.`, `${n} a ${X(a)}.`],
          interm: { q: has(Q), v: b, calc: `${nb(a + b)} − ${nb(a)} = ${nb(b)}` },
          final: {
            q: `${combien} ${hi.name} a-t-${hi.pr} de plus ${que(lo.name)}\u00a0?`,
            v: Math.abs(a - b),
            calc: `${nb(Math.max(a, b))} − ${nb(Math.min(a, b))} = ${nb(Math.abs(a - b))}`,
          },
          given: { q: has(P), v: a },
        };
      }
    }
  }

  function twoStep(params = {}) {
    const names = [].concat(params.contexts ?? Object.keys(CONTEXTS));
    const sts = [].concat(params.structures ?? ETAPES);
    for (const st of sts) if (!ETAPES.includes(st)) throw new Error(`problemeEtapes: unknown structure ${st}`);
    const possible = sts.filter((st) => names.some((k) => fitsEtape(st, k)));
    if (!possible.length) throw new Error(`problemeEtapes: no context for ${sts.join(', ')} in ${names.join(', ')}`);
    for (let k = 0; k < 300; k++) {
      const st = randItem(possible);
      const ctx = randItem(names.filter((x) => fitsEtape(st, x)));
      const c = CONTEXTS[ctx];
      const max = Math.min(params.max ?? 100, c.cap);
      const o = {
        min: Math.min(params.min ?? 2, Math.floor(max / 8)),
        max,
        maxFactor: params.maxFactor ?? 5,
        maxGroups: params.maxGroups ?? 10,
      };
      const w = writeTwo(st, c, o);
      if (!w) continue;
      // three different numbers: the first answer, the last one, the one the story already gives
      const vals = [w.interm.v, w.final.v, w.given.v];
      if (vals.some((x) => !Number.isInteger(x) || x < 2 || x > max) || new Set(vals).size < 3) continue;
      if (/NaN/.test(w.facts.join(' '))) continue;
      return { st, ctx, c, ...w };
    }
    throw new Error(`problemeEtapes: no numbers for ${sts.join(', ')}`);
  }

  // A worked step: its question (hidden in a full worked example), its calculation
  const workedStep = (k, q, calc) =>
    `<div data-step="${k}" class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2"><span class="font-bold text-primary-700 dark:text-primary-300">Étape ${k}</span>${q ? ` · <span data-q>${q}</span>` : ''}<br><span data-calc class="font-bold">${calc}</span></div>`;
  const worked = (steps) => `<div data-worked class="not-prose mt-4 space-y-2 text-base">${steps.join('')}</div>`;
  const TITLES = {
    exemple: 'Regarde l’exemple',
    moitie: 'Termine le problème',
    guide: 'Étape par étape',
    question: 'Que faut-il chercher d’abord\u00a0?',
    seul: 'Un problème en deux étapes',
  };
  const AIDES = Object.keys(TITLES);

  generators.problemeEtapes = {
    // problemeEtapes (CE1–CM2): a two-step problem (story-steps). The help fades with `aide`:
    //   exemple — both steps worked out, their question hidden: which question did step 1 answer?
    //   moitie  — step 1 worked out (question and calculation), the pupil does step 2
    //   guide   — the first question is given, the pupil answers it, then the story's question
    //   question — the pupil picks the first question (among the story's question, one the story already
    //              answers, one it cannot), answers it, then the story's question
    //   seul    — the story's question alone
    // params: aide (one or a list; default question), structures (comparer-total, deux-changements,
    // acheter-retirer, reunir-partager, fois-total, partie-comparer, valeur-unitaire; default all), contexts, min, max,
    // maxFactor, maxGroups
    generate(params = {}) {
      const aide = randItem([].concat(params.aide ?? 'question'));
      if (!AIDES.includes(aide)) throw new Error(`problemeEtapes: unknown aide ${aide}`);
      const s = twoStep(params);
      const unit = s.c.money ? '€' : s.c.p;
      const story = `<p>${s.facts.join(' ')}</p><p>${s.final.q}</p>`;
      let Z;
      do Z = randItem(PEOPLE);
      while (s.people.some((p) => p.name === Z.name));
      const combien = s.c.money ? 'Combien d’euros' : `Combien ${de(s.c.p)}`;
      const elsewhere = `${combien} ${Z.name} a-t-${Z.pr}\u00a0?`;
      const step1 = { kind: 'number', text: `Étape 1\u00a0: ${s.interm.q}`, answer: String(s.interm.v), unit };
      const traps = moreTraps([], s.final.v, { nums: storyNums(s.facts), sum: true, step: s.interm.v });
      const step2 = {
        kind: 'number',
        text: 'Étape 2\u00a0: maintenant, réponds à la question de l’histoire.',
        answer: String(s.final.v),
        unit,
        ...(traps.length && { traps }),
      };
      step1.done = `Étape 1\u00a0: {}\u00a0${unit}`;
      let stages;
      if (aide === 'exemple') {
        const choices = shuffle([s.interm.q, s.final.q, s.given.q, elsewhere]);
        stages = [
          {
            html: story + worked([workedStep(1, '', s.interm.calc), workedStep(2, '', s.final.calc)]),
            ask: {
              kind: 'choice',
              text: 'Voici comment on a résolu ce problème. À quelle question répond l’étape 1\u00a0?',
              choices,
              answer: choices.indexOf(s.interm.q),
              done: 'L’étape 1 répond à\u00a0: {}',
            },
          },
        ];
      } else if (aide === 'moitie')
        stages = [{ html: story + worked([workedStep(1, s.interm.q, s.interm.calc)]), ask: step2 }];
      else if (aide === 'guide')
        stages = [
          { html: story, ask: step1 },
          { html: story, ask: step2 },
        ];
      else if (aide === 'question') {
        const choices = shuffle([s.interm.q, s.final.q, s.given.q, elsewhere]);
        stages = [
          {
            html: story,
            ask: {
              kind: 'choice',
              text: 'Ce problème se résout en deux étapes. Que faut-il chercher d’abord\u00a0?',
              choices,
              answer: choices.indexOf(s.interm.q),
              done: 'D’abord\u00a0: {}',
            },
          },
          { html: story, ask: step1 },
          { html: story, ask: step2 },
        ];
      } else stages = [{ html: story, ask: { ...step2, text: 'Réponds à la question de l’histoire.' } }];
      return { type: 'story-steps', title: TITLES[aide], ss: { stages } };
    },
  };

  // ── Checking a result makes sense ────────────────────────────────────────
  // The classes whose answer lies on a known side of a number of the story (more than the start after a
  // gain, less than the whole for a part…): the other operation lands on the wrong side
  const SENSE = ['A1.1', 'A1.2', 'A2.1', 'A2.2', 'A2.4', 'A3.2', 'A3.3', 'M1.1', 'M1.2', 'M2.1', 'M2.3'];
  const numsOf = (s) =>
    [...s.facts.join(' ').matchAll(/<strong>(\d[\d\u00a0]*)/g)].map((m) => Number(m[1].replace(/\D/g, '')));
  // a number of the story with the right answer on one side, the other one on the other side
  const across = (nums, right, wrong) => nums.some((x) => (right - x) * (wrong - x) < 0);

  generators.resultatPossible = {
    // resultatPossible (CE1–CM2): a story and the result another child found; without calculating, can
    // it be right? It is either right, or the other operation's result, on the wrong side of a number of
    // the story (« she lost some, and has more than at the start? »). Then the pupil calculates
    // (story-steps). params: classes (among A1.1, A1.2, A2.1, A2.2, A2.4, A3.2, A3.3, M1.1, M1.2, M2.1,
    // M2.3; default all), wrong (share of wrong results, default 0.7), number params of histoireProbleme
    generate(params = {}) {
      const classes = [].concat(params.classes ?? SENSE).filter((c) => SENSE.includes(c));
      if (!classes.length) throw new Error('resultatPossible: no class with a side to check');
      for (let k = 0; k < 200; k++) {
        const s = situation({ ...params, classes });
        const nums = numsOf(s);
        const [x, y] = nums;
        const op = opOf(s);
        const [hi, lo] = x > y ? [x, y] : [y, x];
        const other = op === '+' ? hi - lo : op === '−' ? x + y : op === '×' ? hi / lo : x * y;
        const wrongOne = Math.random() < (params.wrong ?? 0.7);
        if (wrongOne && (!Number.isInteger(other) || other < 2 || other === s.answer || !across(nums, s.answer, other)))
          continue;
        const shown = wrongOne ? other : s.answer;
        const c = CONTEXTS[s.ctx];
        let Z;
        do Z = randItem(PEOPLE);
        while (s.people.some((p) => p.name === Z.name));
        const story = `<p>${s.facts.join(' ')}</p><p>${s.question}</p>`;
        const yes = `Oui, ${Z.pr} a peut-être raison`;
        const no = 'Non, c’est impossible';
        return {
          type: 'story-steps',
          title: 'Est-ce possible\u00a0?',
          ss: {
            stages: [
              {
                html: story,
                ask: {
                  kind: 'choice',
                  text: `${Z.name} a trouvé ${S(qty(c, shown))}. Sans calculer, son résultat peut-il être juste\u00a0?`,
                  choices: [yes, no],
                  answer: wrongOne ? 1 : 0,
                  done: '{}',
                },
              },
              {
                html: story,
                ask: {
                  kind: 'number',
                  text: wrongOne ? 'Calcule la bonne réponse.' : 'Vérifie en calculant.',
                  answer: String(s.answer),
                  unit: c.money ? '€' : '',
                },
              },
            ],
          },
        };
      }
      throw new Error('resultatPossible: no result to show');
    },
  };

  // One significant digit: 287 → 300, 1 450 → 1 000
  const roughly = (v) => {
    const p = 10 ** Math.floor(Math.log10(v));
    return Math.round(v / p) * p;
  };

  generators.ordreDeGrandeur = {
    // ordreDeGrandeur (CE2–CM2): before calculating, round the story's numbers (one digit that is not
    // 0: 387 → 400) and pick the answer's size among three round numbers ten times apart (« environ 100 /
    // 1 000 / 10 000 »); then the exact answer (story-steps). Only stories whose rounded calculation lands
    // within × 1.5 of the exact answer. params: classes (among the ones of resultatPossible), number params
    // of histoireProbleme (use large numbers: min 100)
    generate(params = {}) {
      const classes = [].concat(params.classes ?? SENSE).filter((c) => SENSE.includes(c));
      if (!classes.length) throw new Error('ordreDeGrandeur: no class');
      for (let k = 0; k < 300; k++) {
        const s = situation({ ...params, classes });
        if (s.answer < 20) continue;
        const [x, y] = numsOf(s).map(roughly);
        const [hi, lo] = x > y ? [x, y] : [y, x];
        const op = opOf(s);
        const est = op === '+' ? x + y : op === '−' ? hi - lo : op === '×' ? x * y : hi / lo;
        if (!Number.isInteger(est) || est < 2 || est / s.answer > 1.5 || s.answer / est > 1.5) continue;
        // three sizes ten times apart, the estimate anywhere among them (all whole numbers)
        const near = randItem(
          [
            [est / 100, est / 10, est],
            [est / 10, est, est * 10],
            [est, est * 10, est * 100],
          ].filter((t) => t.every((v) => Number.isInteger(v) && v >= 1))
        );
        const c = CONTEXTS[s.ctx];
        const say = (v) => `environ ${c.money ? `${nb(v)}\u00a0€` : `${nb(v)} ${c.p}`}`;
        const story = `<p>${s.facts.join(' ')}</p><p>${s.question}</p>`;
        return {
          type: 'story-steps',
          title: 'Environ combien\u00a0?',
          ss: {
            stages: [
              {
                html: story,
                ask: {
                  kind: 'choice',
                  text: 'Avant de calculer, arrondis les nombres de l’histoire. La réponse est…',
                  choices: near.map(say),
                  answer: near.indexOf(est),
                  done: 'La réponse est {}.',
                },
              },
              {
                html: story,
                ask: {
                  kind: 'number',
                  text: 'Maintenant, calcule la réponse exacte.',
                  answer: String(s.answer),
                  unit: c.money ? '€' : '',
                },
              },
            ],
          },
        };
      }
      throw new Error('ordreDeGrandeur: no story to estimate');
    },
  };

  // ── The answer sentence ──────────────────────────────────────────────────
  // The sentence that answers a story's question, read from the question: « en tout », « de plus que »,
  // « maintenant », « avant », « chaque ami », or « Combien de billes Tom a-t-il ? » → « Tom a … »
  function sentenceFor(s, q, v) {
    const c = CONTEXTS[s.ctx];
    const X = S(qty(c, v));
    const [P, Q] = s.people;
    const named = s.people.filter((p) => new RegExp(`\\b${p.name}\\b`).test(q));
    if (/ en tout/.test(q) && / ont-/.test(q) && Q) return `${P.name} et ${Q.name} ont ${X} en tout.`;
    if (/ de (plus|moins) /.test(q) && named.length === 2) {
      const [A, B] = q.indexOf(named[0].name) < q.indexOf(named[1].name) ? named : [named[1], named[0]];
      return `${A.name} a ${X} de ${q.match(/ de (plus|moins) /)[1]} ${que(B.name)}.`;
    }
    if (/ maintenant/.test(q)) return `Maintenant, ${P.name} a ${X}.`;
    if (/ avant/.test(q)) return `Avant, ${P.name} avait ${X}.`;
    if (/ chaque ami /.test(q)) return `Chaque ami reçoit ${X}.`;
    if (/ a-t-(il|elle)\u00a0\?$/.test(q) && named.length === 1 && !/ de (plus|moins) |fois/.test(q))
      return `${named[0].name} a ${X}.`;
    return null;
  }

  generators.phraseReponse = {
    // phraseReponse (CE1–CM2): calculate, then pick the sentence that answers the question — the others
    // have the same number but say something else (another child, « de plus que », « avant » instead of
    // « maintenant », « en tout »), or the right words with another number of the story (story-steps).
    // params: classes (default all whose question has an answer sentence: A1.1, A1.2, A2.1, A2.2, A2.4,
    // A3.1, A3.2, A3.3, M1.2, M2.1, M2.3), build (write the sentence with word pills instead of picking
    // it), number params of histoireProbleme
    generate(params = {}) {
      const OK = ['A1.1', 'A1.2', 'A2.1', 'A2.2', 'A2.4', 'A3.1', 'A3.2', 'A3.3', 'M1.2', 'M2.1', 'M2.3'];
      const classes = [].concat(params.classes ?? OK).filter((c) => OK.includes(c));
      if (!classes.length) throw new Error('phraseReponse: no class');
      for (let k = 0; k < 200; k++) {
        const s = situation({ ...params, classes });
        const right = sentenceFor(s, s.question, s.answer);
        if (!right) continue;
        const c = CONTEXTS[s.ctx];
        const X = S(qty(c, s.answer));
        const [P, Q] = s.people;
        let Z;
        do Z = randItem(PEOPLE);
        while (s.people.some((p) => p.name === Z.name));
        const other = Q || Z;
        const asked = s.people.find((p) => right.includes(`${p.name} a `)) || P;
        const notAsked = s.people.find((p) => p !== asked) || Z;
        const pool = [
          `${notAsked.name} a ${X}.`,
          `${asked.name} a ${X} de plus ${que(notAsked.name)}.`,
          `${notAsked.name} a ${X} de moins ${que(asked.name)}.`,
          `Avant, ${P.name} avait ${X}.`,
          `Maintenant, ${P.name} a ${X}.`,
          Q ? `${P.name} et ${Q.name} ont ${X} en tout.` : `${P.name} et ${other.name} ont ${X} en tout.`,
          `Chaque ami reçoit ${X}.`,
        ].filter((x) => x !== right && !(x.startsWith('Chaque') && !/ chaque ami /.test(s.question)));
        const story = numsOf(s).filter((x) => x !== s.answer);
        const wrongNumber = right.replace(/<strong>[^<]*<\/strong>/, S(qty(c, randItem(story))));
        const choices = shuffle([right, wrongNumber, ...shuffle(pool).slice(0, 2)]);
        const html = `<p>${s.facts.join(' ')}</p><p>${s.question}</p>`;
        // build: the sentence written with word pills (look-alikes: another number of the story, the other
        // child, the other moment, « en tout »…) — only the sentence in the question's own words
        const pillsFor = () => {
          const t = right.replace(/<[^>]+>/g, '').replace(/\.$/, '');
          const wrongX = qty(c, randItem(story));
          let m;
          if ((m = t.match(/^(Maintenant|Avant), (\S+) (a|avait) (.+)$/)))
            return [
              `${m[1]},`,
              m[2],
              m[3],
              m[4],
              m[1] === 'Avant' ? 'Maintenant,' : 'Avant,',
              m[3] === 'a' ? 'avait' : 'a',
              wrongX,
            ];
          if ((m = t.match(/^(\S+) et (\S+) ont (.+) en tout$/)))
            return [`${m[1]} et ${m[2]}`, 'ont', m[3], 'en tout', 'a', wrongX];
          if ((m = t.match(/^(\S+) a (.+?) de (plus|moins) (?:que |qu’)(\S+)$/)))
            return [m[1], 'a', m[2], `de ${m[3]} que`, m[4], wrongX, 'en tout'];
          if ((m = t.match(/^Chaque ami reçoit (.+)$/))) return ['Chaque ami', 'reçoit', m[1], wrongX, 'en tout'];
          if ((m = t.match(/^(\S+) a (.+)$/))) return [m[1], 'a', m[2], notAsked.name, wrongX, 'de plus que'];
          return null;
        };
        const pills = params.build && pillsFor();
        if (params.build && (!pills || !story.length)) continue;
        const answerStage = pills
          ? {
              html,
              ask: {
                kind: 'build',
                text: 'Écris la phrase qui répond à la question : touche les étiquettes dans l’ordre.',
                pills: shuffle(pills),
                answers: [
                  right
                    .replace(/<[^>]+>/g, '')
                    .replace(/\.$/, '')
                    .replace(/\bque ([AEIOUÉÈÊÎÔÛŒHaeiouéèêîôûœh])/g, 'qu’$1')
                    .replace(/\s+/g, ' '),
                ], // as the player joins pills
                end: '.',
                hint: 'Reprends les mots de la question, avec le nombre que tu as trouvé.',
                done: '{}',
              },
            }
          : null;
        return {
          type: 'story-steps',
          title: 'La phrase réponse',
          ss: {
            stages: [
              {
                html,
                ask: {
                  kind: 'number',
                  text: 'Calcule.',
                  answer: String(s.answer),
                  unit: c.money ? '€' : '',
                  done: 'Tu as trouvé {}.',
                },
              },
              answerStage || {
                html,
                ask: {
                  kind: 'choice',
                  text: 'Quelle phrase répond à la question\u00a0?',
                  choices,
                  answer: choices.indexOf(right),
                },
              },
            ],
          },
        };
      }
      throw new Error('phraseReponse: no story with an answer sentence');
    },
  };

  // ── Two changes in a row (A4) ────────────────────────────────────────────
  // Monday's change, Tuesday's change, the whole: never what the child has
  const chainHtml = (cells) => {
    const word = (w) =>
      `<span class="self-end h-12 flex items-center text-lg font-bold text-content-subtle" aria-hidden="true">${w}</span>`;
    return (
      `<div class="not-prose flex flex-nowrap items-end justify-center gap-1 sm:gap-2 my-3" role="img" aria-label="${cells.map(([l, v]) => `${l} ${v}`).join(', ')}">` +
      cells
        .map(
          ([l, v], i) =>
            `${i === 1 ? word('puis') : i === 2 ? word('=') : ''}<div class="text-center"><div class="text-xs leading-tight text-content-subtle mb-1 max-w-[5rem] mx-auto">${l}</div>${box(v)}</div>`
        )
        .join('') +
      '</div>'
    );
  };

  generators.histoireBilan = {
    // histoireBilan (CM1–CM2): two changes in a row, nothing said about what the child has (A4).
    // bilan (A4.1, A4.2): Monday's and Tuesday's changes → over the two days, won or lost, and how many;
    // mardi (A4.3): Monday's change and the whole → what happened on Tuesday, and how many.
    // Stage 1: won or lost? Stage 2: the chain drawn (+12 puis −17 = ?), how many (story-steps).
    // params: ask (bilan / mardi, or both; default both), contexts, min (2), max (100)
    generate(params = {}) {
      const ask = randItem([].concat(params.ask ?? ['bilan', 'mardi']));
      const names = [].concat(params.contexts ?? Object.keys(CONTEXTS));
      for (let k = 0; k < 300; k++) {
        const ctx = randItem(names);
        const c = CONTEXTS[ctx];
        const max = Math.min(params.max ?? 100, c.cap);
        const min = Math.min(params.min ?? 2, Math.floor(max / 4));
        const d1 = (rand(0, 1) ? 1 : -1) * rand(min, max);
        const d2 = (rand(0, 1) ? 1 : -1) * rand(min, max);
        const net = d1 + d2;
        if (Math.abs(net) < 2 || Math.abs(net) > max) continue;
        const [P] = pickTwo();
        const X = (v) => S(qty(c, Math.abs(v)));
        const ch = (d) => (d > 0 ? c.gain : c.loss);
        const sg = (d) => `${d > 0 ? '+' : '−'}${nb(Math.abs(d))}`;
        const thing = c.money ? 'de l’argent' : `des ${c.p}`;
        const combien = c.money ? 'Combien d’euros' : `Combien ${de(c.p)}`;
        const day1 = `Lundi, ${P.name} ${ch(d1).pres} ${X(d1)}${ch(d1).to || ''}.`;
        let html, choice, number, cells;
        if (ask === 'bilan') {
          html = `<p>${day1} Mardi, ${P.pr} ${ch(d2).pres} ${X(d2)}${ch(d2).to || ''}.</p><p>Sur les deux jours, ${P.name} a-t-${P.pr} gagné ou perdu ${thing}\u00a0? Combien\u00a0?</p>`;
          choice = {
            text: `Sur les deux jours, ${P.name} a-t-${P.pr} gagné ou perdu ${thing}\u00a0?`,
            choices: [`${cap(P.pr)} a gagné ${thing}`, `${cap(P.pr)} a perdu ${thing}`],
            answer: net > 0 ? 0 : 1,
          };
          number = `${combien} a-t-${P.pr} ${agree(net > 0 ? 'gagné' : 'perdu', c)} sur les deux jours\u00a0?`;
          cells = [
            ['Lundi', sg(d1)],
            ['Mardi', sg(d2)],
            ['Sur les deux jours', '?'],
          ];
        } else {
          html = `<p>${day1} Mardi, ${P.pr} en gagne ou en perd encore. Sur les deux jours, ${P.pr} a ${net > 0 ? 'gagné' : 'perdu'} ${X(net)}.</p><p>Qu’est-il arrivé mardi\u00a0?</p>`;
          choice = {
            text: `Mardi, ${P.name} a-t-${P.pr} gagné ou perdu ${thing}\u00a0?`,
            choices: [`Mardi, ${P.pr} a gagné ${thing}`, `Mardi, ${P.pr} a perdu ${thing}`],
            answer: d2 > 0 ? 0 : 1,
          };
          number = `${combien} a-t-${P.pr} ${agree(d2 > 0 ? 'gagné' : 'perdu', c)} mardi\u00a0?`;
          cells = [
            ['Lundi', sg(d1)],
            ['Mardi', '?'],
            ['Sur les deux jours', sg(net)],
          ];
        }
        // the gain / loss verbs of the context (« reçoit », « dépense »…) say the same: the choices keep
        // « gagné / perdu » so that the child reads them as + / −
        return {
          type: 'story-steps',
          title: ask === 'bilan' ? 'Sur les deux jours' : 'Qu’est-il arrivé mardi\u00a0?',
          ss: {
            stages: [
              { html, ask: { kind: 'choice', ...choice, done: '{}.' } },
              {
                html: html + chainHtml(cells),
                ask: {
                  kind: 'number',
                  text: number,
                  answer: String(Math.abs(ask === 'bilan' ? net : d2)),
                  unit: c.money ? '€' : c.p,
                },
              },
            ],
          },
        };
      }
      throw new Error('histoireBilan: no numbers');
    },
  };

  // ── Products of measures (M3) ────────────────────────────────────────────
  // Two quantities of different kinds make a third: rows × chairs, length × width, t-shirts × shorts,
  // speed × time, flow × time. sens: direct (the product) or inverse (one factor, from the product)
  const M3 = ['M3.1', 'M3.2', 'M3.3', 'M3.4'];
  // The combinations table (M3.2), for the canteen menus only: every entrée and every dessert has its own
  // emoji; one line per entrée, one column per dessert, and every box shows its menu as its two emojis
  // (🥕 🍎): one box, one menu; lines × columns counts them (6 × 6 at most)
  const GRID_ITEMS = {
    entrée: [
      ['🥗', 'salade'],
      ['🥕', 'carottes'],
      ['🍅', 'tomates'],
      ['🥚', 'œuf'],
      ['🍈', 'melon'],
      ['🥒', 'concombre'],
    ],
    dessert: [
      ['🍎', 'pomme'],
      ['🍌', 'banane'],
      ['🍰', 'gâteau'],
      ['🍦', 'glace'],
      ['🍓', 'fraises'],
      ['🍐', 'poire'],
    ],
  };
  const gridItems = (kind, n) => (n > GRID_ITEMS[kind].length ? null : shuffle(GRID_ITEMS[kind].slice()).slice(0, n));
  const gridHtml = ({ rows, cols, cell }) => {
    if (!rows || !cols) return '';
    // the house table look (.prose table), squeezed to the card's width (no sideways scroll): fixed
    // columns, the menu's two emojis on a diagonal in a fixed box (entrée top left, dessert bottom right);
    // on phones, the column names are left to screen readers
    const th = '!px-0.5 !py-1 leading-tight text-center align-middle';
    const td = '!px-0.5 !py-1 text-center align-middle overflow-hidden border-l border-slate-200 dark:border-slate-700';
    const item = ([e, name], small = '') =>
      `<span data-e class="text-xl sm:text-2xl" aria-hidden="true">${e}</span><span class="${small} block text-[10px] sm:text-xs font-semibold">${name}</span>`;
    const head = cols.map((c) => `<th scope="col" class="${th}">${item(c, 'sr-only sm:not-sr-only')}</th>`).join('');
    const body = rows
      .map(
        (r) =>
          `<tr><th scope="row" class="${th}">${item(r)}</th>` +
          cols
            .map(
              (c) =>
                `<td class="${td}"><span class="relative inline-block align-middle w-8 h-9 sm:w-14 sm:h-14 text-sm sm:text-xl leading-none" role="img" aria-label="${r[1]} et ${c[1]}"><span class="absolute top-0 left-0">${r[0]}</span><span class="absolute bottom-0 right-0">${c[0]}</span></span></td>`
            )
            .join('') +
          '</tr>'
      )
      .join('');
    return (
      `<div data-grid class="not-prose my-3"><table class="!my-0 w-full table-fixed" style="max-width: ${5 + 6 * cols.length}rem" aria-label="${cell}">` +
      `<colgroup><col class="w-[4.5rem] sm:w-20"></colgroup>` +
      `<thead><tr><td></td>${head}</tr></thead><tbody>${body}</tbody></table></div>`
    );
  };

  function produit(cls, sens, o) {
    const [P] = pickTwo();
    const r = (lo, hi) => (hi < lo ? NaN : rand(lo, hi));
    const a = r(2, o.maxFactor);
    const b = r(2, Math.min(o.maxEach, Math.floor(o.max / a)));
    const t = a * b;
    const T = (x) => S(nb(x));
    const direct = sens === 'direct';
    const op = direct ? `${a} × ${nb(b)} = ${nb(t)}` : `${nb(t)} ÷ ${a} = ${nb(b)}`;
    const out = (facts, question, answer, grid) => ({ facts, question, answer, operation: op, grid });
    switch (cls) {
      case 'M3.1': {
        if (rand(0, 1) || o.max < 100) {
          if (b > 30) return null; // a row of chairs
          return direct
            ? out(
                [`Dans la salle, les chaises sont rangées en ${T(`${a} rangées`)} de ${T(`${nb(b)} chaises`)}.`],
                'Combien y a-t-il de chaises dans la salle\u00a0?',
                t
              )
            : out(
                [`Dans la salle, il y a ${T(`${nb(t)} chaises`)}, rangées en ${T(`${a} rangées`)} égales.`],
                'Combien de chaises y a-t-il dans chaque rangée\u00a0?',
                b
              );
        }
        return direct
          ? out(
              [`Un jardin rectangulaire mesure ${T(`${nb(b)}\u00a0m`)} de long et ${T(`${a}\u00a0m`)} de large.`],
              'Quelle est son aire, en mètres carrés\u00a0?',
              t
            )
          : out(
              [
                `Un jardin rectangulaire a une aire de ${T(`${nb(t)}\u00a0m²`)}.`,
                `Sa largeur est de ${T(`${a}\u00a0m`)}.`,
              ],
              'Quelle est sa longueur, en mètres\u00a0?',
              b
            );
      }
      case 'M3.2': {
        if (b > 12) return null;
        // the combinations table is drawn for the menus only
        if (!(o.tableau && direct) && rand(0, 1))
          return direct
            ? out(
                [
                  `${P.name} a ${T(`${a} t-shirts`)} et ${T(`${b} shorts`)}.`,
                  'Une tenue, c’est un t-shirt et un short.',
                ],
                `Combien de tenues différentes ${P.name} peut-${P.pr} faire\u00a0?`,
                t
              )
            : out(
                [
                  `${P.name} a ${T(`${a} shorts`)} et des t-shirts.`,
                  `Avec un t-shirt et un short, ${P.pr} peut faire ${T(`${t} tenues`)} différentes.`,
                ],
                `Combien de t-shirts ${P.name} a-t-${P.pr}\u00a0?`,
                b
              );
        return direct
          ? out(
              [
                `À la cantine, il y a ${T(`${a} entrées`)} et ${T(`${b} desserts`)}.`,
                'Un menu, c’est une entrée et un dessert.',
              ],
              'Combien de menus différents peut-on composer\u00a0?',
              t,
              {
                rows: gridItems('entrée', a),
                cols: gridItems('dessert', b),
                cell: 'Une entrée par ligne, un dessert par colonne\u00a0: chaque case est un menu',
              }
            )
          : out(
              [
                `À la cantine, il y a ${T(`${a} entrées`)} et des desserts.`,
                `Avec une entrée et un dessert, on peut composer ${T(`${t} menus`)} différents.`,
              ],
              'Combien de desserts y a-t-il\u00a0?',
              b
            );
      }
      case 'M3.3': {
        // believable speeds: a bike 8–25 km/h, a car 30–130, a train 40 or more
        if (direct && (b < 8 || b > 25)) return null;
        if (!direct && b < 30) return null;
        return direct
          ? out(
              [`Un cycliste roule à ${T(`${b}\u00a0km`)} par heure.`, `Il roule pendant ${T(`${a} heures`)}.`],
              'Combien de kilomètres parcourt-il\u00a0?',
              t
            )
          : rand(0, 1) || b > 130
            ? out(
                [
                  `Un train roule toujours à la même vitesse.`,
                  `Il parcourt ${T(`${nb(t)}\u00a0km`)} en ${T(`${a} heures`)}.`,
                ],
                'Combien de kilomètres parcourt-il en une heure\u00a0?',
                b
              )
            : // the time: distance ÷ speed (the operation then divides by the speed)
              {
                facts: [
                  `Une voiture roule à ${T(`${nb(b)}\u00a0km`)} par heure.`,
                  `Elle doit parcourir ${T(`${nb(t)}\u00a0km`)}.`,
                ],
                question: 'Combien d’heures lui faut-il\u00a0?',
                answer: a,
                operation: `${nb(t)} ÷ ${nb(b)} = ${a}`,
              };
      }
      default: {
        // M3.4 — a tap gives at most 20 litres a minute
        if (b > 20) return null;
        return direct
          ? out(
              [
                `Un robinet verse ${T(`${b} litres`)} d’eau par minute.`,
                `On le laisse ouvert pendant ${T(`${a} minutes`)}.`,
              ],
              'Combien de litres d’eau a-t-il versés\u00a0?',
              t
            )
          : out(
              [`Un robinet remplit une baignoire de ${T(`${nb(t)} litres`)} en ${T(`${a} minutes`)}.`],
              'Combien de litres verse-t-il par minute\u00a0?',
              b
            );
      }
    }
  }

  generators.histoireProduit = {
    // histoireProduit (CE2–CM2): products of measures (M3) — M3.1 rows of chairs, a rectangle's area;
    // M3.2 outfits and menus (a t-shirt and a short); M3.3 speed × time; M3.4 flow × time. sens: direct
    // (the product), inverse (a factor, from the product), or both (problem, hidden operation).
    // params: classes (among M3.1 … M3.4; default all), sens, max (100: the product), maxFactor (9),
    // maxEach (99: the other factor), tableau (M3.2 asking the number of menus: the canteen menus, drawn as
    // the combinations table of emojis; with only M3.2 and sens direct, every draw has it)
    generate(params = {}) {
      const classes = [].concat(params.classes ?? M3).filter((c) => M3.includes(c));
      if (!classes.length) throw new Error('histoireProduit: classes among M3.1 … M3.4');
      const o = {
        max: params.max ?? 100,
        maxFactor: params.maxFactor ?? 9,
        maxEach: params.maxEach ?? 99,
        tableau: Boolean(params.tableau),
      };
      for (let k = 0; k < 300; k++) {
        const cls = randItem(classes);
        const sens = randItem([].concat(params.sens ?? ['direct', 'inverse']));
        const w = produit(cls, sens, o);
        if (!w || /NaN/.test(w.facts.join(' ') + w.operation)) continue;
        const grid = params.tableau && w.grid ? gridHtml(w.grid) : '';
        if (params.tableau && !grid && classes.every((c) => c === 'M3.2')) continue;
        return {
          type: 'problem',
          title: {
            'M3.1': 'Rangées et rectangles',
            'M3.2': 'Combien de façons\u00a0?',
            'M3.3': 'La vitesse',
            'M3.4': 'Le robinet',
          }[cls],
          body: `<p>${w.facts.join(' ')}</p>${grid}<p>${w.question}</p>`,
          operation: w.operation,
          answers: [String(w.answer)],
        };
      }
      throw new Error('histoireProduit: no numbers');
    },
  };

  // ── The price of one (M1.4) with decimals: « 6 croissants coûtent 5,70 € » ──────────────────────────
  // Each article: [emoji, singular, plural, unit price range in cents (multiples of 5), feminine]
  const ARTICLES = [
    ['🥐', 'croissant', 'croissants', [85, 140], false],
    ['✏️', 'crayon', 'crayons', [45, 95], false],
    ['📒', 'cahier', 'cahiers', [120, 290], false],
    ['🧃', 'brique de jus', 'briques de jus', [55, 120], true],
    ['🍦', 'glace', 'glaces', [150, 260], true],
    ['🎈', 'ballon', 'ballons', [25, 70], false],
  ];
  const euros = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
  const rowOf = (emoji, n, price) =>
    `<div data-row="${n}" style="display:flex;align-items:center;justify-content:center;gap:.6rem;margin:.3rem 0">` +
    `<span aria-hidden="true" style="font-size:1.6rem;letter-spacing:.15rem">${emoji.repeat(n)}</span>` +
    `<span style="font-weight:800;padding:.15rem .6rem;border-radius:.5rem;border:2px ${price === '?' ? 'dashed #94a3b8' : 'solid #f59e0b'};background:${price === '?' ? 'transparent' : '#fef3c7'};color:#1e293b">${price === '?' ? '?' : price + '\u00a0€'}</span></div>`;

  generators.prixUnitaire = {
    // prixUnitaire (CM1–CM2): story-steps — « 6 croissants coûtent 5,70 €. Léa veut en acheter 4. »
    //   The rows of emojis with their price tags illustrate it. aide guide: first the price of one, then
    //   the price asked; seul: the price asked directly. params: aide ('guide' | 'seul'), maxItems (9)
    generate(params = {}) {
      const aide = params.aide || 'guide';
      const maxItems = params.maxItems || 9;
      const [P] = pickTwo();
      for (let tries = 0; tries < 300; tries++) {
        const [emoji, one, many, [lo, hi], fem] = randItem(ARTICLES);
        const u = 5 * rand(lo / 5, hi / 5);
        if (u % 100 === 0) continue; // a decimal price
        const g = rand(3, maxItems);
        const h = rand(2, maxItems);
        if (h === g) continue;
        const story =
          `<p>Au magasin, ${S(`${g} ${many}`)} coûtent ${S(`${euros(g * u)}\u00a0€`)}. ` +
          `${P.name} veut acheter ${S(`${h} ${many}`)}.</p>` +
          rowOf(emoji, g, euros(g * u)) +
          rowOf(emoji, h, '?');
        const final = {
          kind: 'number',
          text: `Combien ${P.name} va-t-${P.pr} payer pour ${h} ${many}\u00a0?`,
          answer: euros(h * u),
          unit: '€',
        };
        const stages =
          aide === 'seul'
            ? [{ html: story, ask: final }]
            : [
                {
                  html: story,
                  ask: {
                    kind: 'number',
                    text: `Étape 1\u00a0: combien coûte ${fem ? 'une' : 'un'} ${one}\u00a0?`,
                    answer: euros(u),
                    unit: '€',
                    done: `${fem ? 'Une' : 'Un'} ${one} coûte {}\u00a0€.`,
                  },
                },
                { html: story, ask: { ...final, text: `Étape 2\u00a0: ${final.text.replace(/^C/, 'c')}` } },
              ];
        return { type: 'story-steps', title: 'Le prix d’un seul', ss: { stages } };
      }
      throw new Error('prixUnitaire: no price');
    },
  };

  // the drawings, for the reference problems page (.eleventy.js filters); not a generator
  Object.defineProperty(generators, 'drawings', { value: { chainHtml, gridHtml }, enumerable: false });
  // the story engine, for the reading generators (lecture.js); not a generator
  const engine = {
    CONTEXTS,
    PEOPLE,
    CLASSES,
    ETAPES,
    situation,
    twoStep,
    fits,
    fitsEtape,
    miniSchemaSvg,
    diagramHtml,
    workedStep,
    worked,
    text: { cap, nb, S, vowel, de, que, agree, qty, they },
  };
  Object.defineProperty(generators, 'engine', { value: engine, enumerable: false });
  if (typeof window !== 'undefined') root.StoryEngine = engine;

  if (typeof module !== 'undefined' && module.exports) module.exports = generators;
  else Object.assign((root.AppGenerators = root.AppGenerators || {}), generators);
})(typeof window !== 'undefined' ? window : globalThis);
