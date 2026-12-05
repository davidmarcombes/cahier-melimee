/**
 * Generators — manipulations: the hands-on types of assets/js/manipulations.js (glisse-nombre, partage, array-grid,
 * balance, prop-table) and picture-led mcqs (rounding on a number line, sequences as jumps, growing figures).
 * Every exercise is checked again from its payload and drawing by scripts/lib/manips.js (answer oracle).
 * Browser: registers into window.AppGenerators (needs generators/_core.js first) · Node: module.exports
 */
(function (root) {
  const { rand, randItem, shuffle } =
    typeof module !== 'undefined' && module.exports ? require('./_core.js') : root.GenCore;

  const NB = '\u00a0';
  // « 3450,25 » → « 3 450,25 »
  const show = (v) => {
    const [i, d] = String(v).replace('.', ',').split(',');
    return i.replace(/\B(?=(\d{3})+(?!\d))/g, NB) + (d ? ',' + d : '');
  };
  // Exact decimal arithmetic on strings: value × 10^p (p may be negative) → French string
  function shiftDec(s, p) {
    let [i, d = ''] = String(s).replace('.', ',').split(',');
    let digits = i + d;
    let point = i.length + p;
    if (point <= 0) {
      digits = '0'.repeat(1 - point) + digits;
      point = 1;
    }
    if (point > digits.length) digits = digits.padEnd(point, '0');
    let int = digits.slice(0, point).replace(/^0+(?=\d)/, '');
    let dec = digits.slice(point).replace(/0+$/, '');
    return dec ? `${int},${dec}` : int;
  }
  // Place value of the column 10^p: « 1 000 », « 1 », « 0,01 »
  const placeLabel = (p) => (p >= 0 ? show(String(10 ** p)) : `0,${'0'.repeat(-p - 1)}1`);
  // Digits of a decimal string and the power of its first one: « 34,5 » → { digits: [3,4,5], high: 1 }
  function digitsOf(s) {
    const [i, d = ''] = String(s).split(',');
    const int = i.replace(/^0+/, '');
    if (int) return { digits: (int + d).split(''), high: int.length - 1 };
    const lead = d.match(/^0*/)[0].length;
    return { digits: d.slice(lead).split(''), high: -lead - 1 };
  }

  const UNITS = {
    longueur: ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'],
    masse: ['kg', 'hg', 'dag', 'g', 'dg', 'cg', 'mg'],
    contenance: ['hL', 'daL', 'L', 'dL', 'cL', 'mL'],
  };
  // The conversions met in class, most often first (from, to)
  const PAIRS = {
    longueur: [
      ['m', 'cm'],
      ['cm', 'm'],
      ['km', 'm'],
      ['m', 'km'],
      ['m', 'mm'],
      ['cm', 'mm'],
      ['mm', 'cm'],
      ['dm', 'cm'],
      ['m', 'dm'],
      ['hm', 'm'],
    ],
    masse: [
      ['kg', 'g'],
      ['g', 'kg'],
      ['g', 'mg'],
      ['dag', 'g'],
      ['hg', 'g'],
      ['g', 'dg'],
      ['cg', 'g'],
    ],
    contenance: [
      ['L', 'cL'],
      ['cL', 'L'],
      ['L', 'mL'],
      ['mL', 'L'],
      ['dL', 'cL'],
      ['hL', 'L'],
      ['L', 'dL'],
      ['daL', 'L'],
    ],
  };

  const KIDS = ['Léa', 'Tom', 'Inès', 'Hugo', 'Zoé', 'Malo', 'Nina', 'Sami', 'Jade', 'Noé'];
  // partage: [emoji, plural noun]; groupes: [emoji, plural noun, container (plural), size]
  const SHARE = [
    ['🍓', 'fraises'],
    ['🍬', 'bonbons'],
    ['🍪', 'biscuits'],
    ['🌰', 'marrons'],
    ['🍒', 'cerises'],
    ['🖍️', 'crayons'],
    ['🎈', 'ballons'],
    ['🧩', 'pièces de puzzle'],
  ];
  const PACKS = [
    ['🥚', 'œufs', 'boîtes', 6],
    ['🍬', 'bonbons', 'sachets', 5],
    ['🌸', 'fleurs', 'bouquets', 4],
    ['🍪', 'biscuits', 'paquets', 8],
    ['🖍️', 'crayons', 'trousses', 10],
    ['🧦', 'chaussettes', 'paires', 2],
    ['🍩', 'beignets', 'boîtes', 3],
    ['🎾', 'balles', 'tubes', 3],
    ['🍋', 'citrons', 'filets', 4],
    ['🥐', 'croissants', 'sacs', 7],
    ['🍅', 'tomates', 'barquettes', 9],
  ];
  const ARRAY_EMOJI = ['🍓', '🧁', '🌷', '🍪', '⭐', '🚗', '🐟', '🍎', '🌻', '🎁'];
  // Objects to weigh: [emoji, name (with its article), lightest, heaviest] in g
  const WEIGH = [
    ['🍎', 'la pomme', 120, 260],
    ['🍐', 'la poire', 130, 250],
    ['🍌', 'la banane', 110, 220],
    ['🥕', 'la carotte', 60, 160],
    ['🧀', 'le fromage', 180, 520],
    ['📕', 'le livre', 250, 900],
    ['🍍', 'l’ananas', 800, 1600],
    ['🥥', 'la noix de coco', 400, 900],
    ['🍈', 'le melon', 700, 1500],
    ['🥔', 'la pomme de terre', 90, 320],
    ['🍫', 'la tablette de chocolat', 100, 200],
    ['🧸', 'l’ours en peluche', 200, 700],
    ['🍉', 'la pastèque', 1500, 2100],
  ];
  // a box of masses: every mass up to 2 110 g (1 g step), or every multiple of 10 up to 2 100 g without the small ones
  const KIT_FULL = [1000, 1000, 500, 200, 200, 100, 50, 20, 20, 10, 5, 2, 2, 1];
  const KIT_TENS = [1000, 1000, 500, 200, 200, 100, 50, 20, 20, 10];
  const massLabel = (w) => (w >= 1000 ? `${w / 1000}${NB}kg` : `${w}${NB}g`);
  // Some weights of a kit that add up to m (largest first), or null
  function kitFor(m, kit) {
    let left = m;
    const out = [];
    for (const w of [...kit].sort((a, b) => b - a))
      if (w <= left) {
        out.push(w);
        left -= w;
      }
    return left ? null : out;
  }

  // Proportionality contexts: two quantities, the base pair, the sentence, what changes
  // rows: [label, icon]; base: [top, bottom] numbers; mults: allowed whole factors for the top row
  const PROP = {
    recette: [
      {
        story: '🥞 La recette des crêpes',
        say: 'Pour {a} personnes, il faut {b} œufs.',
        rows: [
          ['Personnes', '👤'],
          ['Œufs', '🥚'],
        ],
        base: [
          [4, 3],
          [2, 1],
          [4, 6],
          [6, 4],
        ],
      },
      {
        story: '🍫 Le gâteau au chocolat',
        say: 'Pour {a} personnes, il faut {b} g de chocolat.',
        rows: [
          ['Personnes', '👤'],
          ['Chocolat (g)', '🍫'],
        ],
        base: [
          [4, 100],
          [6, 150],
          [8, 200],
          [4, 120],
        ],
      },
      {
        story: '🍋 La citronnade',
        say: 'Pour {a} verres, il faut {b} citrons.',
        rows: [
          ['Verres', '🥤'],
          ['Citrons', '🍋'],
        ],
        base: [
          [2, 1],
          [4, 3],
          [6, 2],
          [3, 2],
        ],
      },
      {
        story: '🍪 Les cookies',
        say: 'Pour {a} cookies, il faut {b} g de beurre.',
        rows: [
          ['Cookies', '🍪'],
          ['Beurre (g)', '🧈'],
        ],
        base: [
          [10, 50],
          [12, 60],
          [8, 40],
          [6, 45],
        ],
      },
      {
        story: '🍝 Les pâtes',
        say: 'Pour {a} personnes, il faut {b} g de pâtes.',
        rows: [
          ['Personnes', '👤'],
          ['Pâtes (g)', '🍝'],
        ],
        base: [
          [2, 250],
          [4, 500],
          [6, 750],
          [3, 300],
        ],
      },
      {
        story: '🥤 Le sirop',
        say: 'Pour {a} cL de sirop, on met {b} cL d’eau.',
        rows: [
          ['Sirop (cL)', '🍓'],
          ['Eau (cL)', '💧'],
        ],
        base: [
          [1, 7],
          [2, 14],
          [3, 21],
          [5, 35],
        ],
      },
    ],
    courses: [
      {
        story: '🍎 Au marché',
        say: '{a} kg de pommes coûtent {b} €.',
        rows: [
          ['Pommes (kg)', '🍎'],
          ['Prix (€)', '💶'],
        ],
        base: [
          [2, 5],
          [1, 3],
          [4, 10],
          [3, 6],
        ],
      },
      {
        story: '🥖 À la boulangerie',
        say: '{a} baguettes coûtent {b} €.',
        rows: [
          ['Baguettes', '🥖'],
          ['Prix (€)', '💶'],
        ],
        base: [
          [2, 3],
          [4, 6],
          [3, 3],
          [5, 6],
        ],
      },
      {
        story: '📓 À la papeterie',
        say: '{a} cahiers coûtent {b} €.',
        rows: [
          ['Cahiers', '📓'],
          ['Prix (€)', '💶'],
        ],
        base: [
          [3, 6],
          [2, 5],
          [5, 10],
          [4, 6],
        ],
      },
      {
        story: '🎟️ Les tickets de bus',
        say: '{a} tickets coûtent {b} €.',
        rows: [
          ['Tickets', '🎟️'],
          ['Prix (€)', '💶'],
        ],
        base: [
          [10, 15],
          [2, 3],
          [4, 6],
          [5, 8],
        ],
      },
      {
        story: '⛽ À la station',
        say: '{a} L d’essence coûtent {b} €.',
        rows: [
          ['Essence (L)', '⛽'],
          ['Prix (€)', '💶'],
        ],
        base: [
          [10, 18],
          [5, 9],
          [20, 36],
          [2, 4],
        ],
      },
      {
        story: '🥔 Les pommes de terre',
        say: '{a} kg de pommes de terre coûtent {b} €.',
        rows: [
          ['Pommes de terre (kg)', '🥔'],
          ['Prix (€)', '💶'],
        ],
        base: [
          [2, 3],
          [4, 6],
          [5, 8],
          [3, 4],
        ],
      },
      {
        story: '🧵 Le tissu',
        say: '{a} m de tissu coûtent {b} €.',
        rows: [
          ['Tissu (m)', '🧵'],
          ['Prix (€)', '💶'],
        ],
        base: [
          [2, 9],
          [3, 12],
          [4, 14],
          [1, 6],
        ],
      },
    ],
    autres: [
      {
        story: '🚲 À vélo, toujours à la même vitesse',
        say: 'En {a} h, on parcourt {b} km.',
        rows: [
          ['Heures', '⏱️'],
          ['Distance (km)', '🚲'],
        ],
        base: [
          [2, 30],
          [1, 12],
          [3, 45],
          [2, 24],
        ],
      },
      {
        story: '🚰 Le robinet coule toujours pareil',
        say: 'En {a} minutes, il coule {b} L.',
        rows: [
          ['Minutes', '⏱️'],
          ['Eau (L)', '🪣'],
        ],
        base: [
          [2, 15],
          [3, 12],
          [5, 40],
          [4, 18],
        ],
      },
      {
        story: '🗺️ Sur la carte',
        say: '{a} cm sur la carte, c’est {b} km en vrai.',
        rows: [
          ['Carte (cm)', '📏'],
          ['Réalité (km)', '🗺️'],
        ],
        base: [
          [1, 5],
          [2, 3],
          [4, 10],
          [1, 2],
        ],
      },
      {
        story: '🖨️ L’imprimante',
        say: 'En {a} minutes, elle imprime {b} pages.',
        rows: [
          ['Minutes', '⏱️'],
          ['Pages', '📄'],
        ],
        base: [
          [2, 30],
          [3, 36],
          [5, 100],
          [4, 50],
        ],
      },
      {
        story: '⚪ Des billes toutes pareilles',
        say: '{a} billes pèsent {b} g.',
        rows: [
          ['Billes', '⚪'],
          ['Masse (g)', '⚖️'],
        ],
        base: [
          [3, 51],
          [2, 34],
          [5, 85],
          [4, 60],
        ],
      },
      {
        story: '🚕 Le taxi roule toujours à la même vitesse',
        say: 'En {a} minutes, il fait {b} km.',
        rows: [
          ['Minutes', '⏱️'],
          ['Distance (km)', '🚕'],
        ],
        base: [
          [2, 1],
          [10, 5],
          [6, 4],
          [4, 3],
        ],
      },
      {
        story: '🎨 Le mélange de peinture',
        say: 'Pour {a} pots de bleu, on met {b} pots de jaune.',
        rows: [
          ['Pots de bleu', '🔵'],
          ['Pots de jaune', '🟡'],
        ],
        base: [
          [2, 3],
          [5, 20],
          [3, 2],
          [4, 6],
        ],
      },
    ],
  };
  const OPS = ['× 2', '× 3', '× 4', '× 5', '× 10', '÷ 2', '÷ 3', '÷ 4', '÷ 5'];
  const fmtN = (v) => String(Math.round(v * 100) / 100).replace('.', ',');

  const generators = {
    // glisseNombre: × ou ÷ 10, 100, 1 000 au glisse-nombre — the digits slide, the comma stays.
    //   params: op ('×' | '÷' | 'both'), pows ([1, 2, 3]), decimals (decimals of the start number, 0–2),
    //   intDigits (1–3), zeros (true: the result needs a 0 written in an empty cell)
    glisseNombre: {
      generate(params = {}) {
        for (let tries = 0; tries < 300; tries++) {
          const op = params.op === 'both' || !params.op ? randItem(['×', '÷']) : params.op;
          const p = randItem(params.pows || [1, 2, 3]);
          const dec = rand(0, params.decimals ?? 1);
          const intDigits = rand(1, params.intDigits ?? 2);
          const ds = Array.from({ length: intDigits + dec }, (_, k) => (k === 0 ? rand(1, 9) : rand(0, 9)));
          if (dec && ds[ds.length - 1] === 0) continue;
          const start = dec ? `${ds.slice(0, intDigits).join('')},${ds.slice(intDigits).join('')}` : ds.join('');
          const result = shiftDec(start, op === '×' ? p : -p);
          if ((result.split(',')[1] || '').length > 3) continue;
          const a = digitsOf(start),
            r = digitsOf(result);
          const lowA = a.high - a.digits.length + 1;
          // columns: both numbers' places, the units, one spare column each side while ≤ 8
          let hi = Math.max(a.high, r.high, 0),
            lo = Math.min(lowA, r.high - r.digits.length + 1, 0);
          if (hi - lo + 1 > 8) continue;
          if (hi - lo + 1 < 8) hi++;
          if (hi - lo + 1 < 8 && lo > -3) lo--;
          const pows = Array.from({ length: hi - lo + 1 }, (_, k) => hi - k);
          const needsZero = result.replace(',', '').length > a.digits.length; // a 0 to write in an empty cell
          if (params.zeros === true && !needsZero) continue;
          if (params.zeros === false && needsZero) continue;
          const k10 = show(String(10 ** p));
          return {
            type: 'glisse-nombre',
            title: 'Fais glisser les chiffres',
            body:
              params.aide === false
                ? ''
                : `<p>${op === '×' ? `Multiplier par ${k10}` : `Diviser par ${k10}`}, c’est glisser chaque chiffre de ${p} colonne${p > 1 ? 's' : ''} vers la ${op === '×' ? 'gauche' : 'droite'}. La virgule ne bouge pas.</p>`,
            gn: {
              mode: 'glisse',
              op: `${op} ${k10}`,
              prompt: `${show(start)} ${op} ${k10} = ?`,
              start,
              cols: pows.map(placeLabel),
              pows,
              digits: a.digits,
              first: pows.indexOf(a.high),
              comma: pows.indexOf(0),
              answer: result,
            },
          };
        }
        throw new Error('glisseNombre: no draw found');
      },
    },

    // tableauConversion: convert with the units table — tap the unit asked (the comma goes after its column),
    //   then write the missing 0s. params: grandeur ('longueur' | 'masse' | 'contenance', or grandeurs),
    //   pairs ([[from, to]]), decimals (0–2 in the start number), intDigits (1–3)
    tableauConversion: {
      generate(params = {}) {
        for (let tries = 0; tries < 400; tries++) {
          const g = params.grandeur || randItem(params.grandeurs || ['longueur', 'masse', 'contenance']);
          const units = UNITS[g];
          const [from, to] = randItem(params.pairs || PAIRS[g]);
          const iFrom = units.indexOf(from),
            iTo = units.indexOf(to);
          if (iFrom < 0 || iTo < 0 || iFrom === iTo) throw new Error(`tableauConversion: ${from} → ${to}`);
          const dec = rand(0, params.decimals ?? 1);
          const intDigits = rand(1, params.intDigits ?? 2);
          const ds = Array.from({ length: intDigits + dec }, (_, k) => (k === 0 ? rand(1, 9) : rand(0, 9)));
          if (dec && ds[ds.length - 1] === 0) continue;
          const start = dec ? `${ds.slice(0, intDigits).join('')},${ds.slice(intDigits).join('')}` : ds.join('');
          // to a smaller unit: × 10 per column; to a bigger one: ÷
          const answer = shiftDec(start, iTo - iFrom);
          if ((answer.split(',')[1] || '').length > 3) continue;
          const a = digitsOf(start);
          const first = iFrom - a.high;
          if (first < 0 || first + a.digits.length > units.length) continue;
          return {
            type: 'glisse-nombre',
            title: 'Convertis avec le tableau',
            body:
              params.aide === false
                ? ''
                : `<p>Touche la colonne des <strong>${to}</strong> : la virgule se place juste après. Complète avec des 0 si une case est vide.</p>`,
            gn: {
              mode: 'conversion',
              grandeur: g,
              prompt: `${show(start)}${NB}${from} = ?${NB}${to}`,
              start,
              from,
              to,
              cols: units,
              digits: a.digits,
              first,
              comma: iFrom,
              answer,
            },
          };
        }
        throw new Error('tableauConversion: no draw found');
      },
    },

    // partageObjets: share objects fairly (partage: deal onto plates, one each round) or pack them by k
    //   (groupes); write the quotient and the remainder. params: mode ('partage' | 'groupes', or modes),
    //   minN–maxN (plates), minQ–maxQ (quotient), reste (true: a remainder, false: none, omitted: either),
    //   maxTotal (40)
    partageObjets: {
      generate(params = {}) {
        const mode = params.mode || randItem(params.modes || ['partage', 'groupes']);
        const maxTotal = params.maxTotal ?? 40;
        for (let tries = 0; tries < 300; tries++) {
          if (mode === 'groupes') {
            const [emoji, noun, box, k] = randItem(PACKS);
            const q = rand(params.minQ ?? 2, params.maxQ ?? 6);
            const r = params.reste === false ? 0 : rand(params.reste ? 1 : 0, k - 1);
            const total = q * k + r;
            if (total > maxTotal || k > (params.maxK ?? 10)) continue;
            return {
              type: 'partage',
              title: `Combien de ${box}\u00a0?`,
              body: `<p>On range <strong>${total} ${noun}</strong> par <strong>${k}</strong> dans des ${box}. Fais les ${box}.</p>`,
              pa: { mode, emoji, total, k, equation: `${total} = ${q} × ${k} + ${r}` },
            };
          }
          const [emoji, noun] = randItem(SHARE);
          const n = rand(params.minN ?? 2, params.maxN ?? 4);
          const q = rand(params.minQ ?? 2, params.maxQ ?? 6);
          const r = params.reste === false ? 0 : rand(params.reste ? 1 : 0, n - 1);
          const total = n * q + r;
          if (total > maxTotal) continue;
          const names = shuffle(KIDS).slice(0, n);
          return {
            type: 'partage',
            title: 'Partage équitable',
            body: `<p>On partage <strong>${total} ${noun}</strong> entre <strong>${n} enfants</strong>, autant pour chacun. Touche une assiette pour donner.</p>`,
            pa: { mode: 'partage', emoji, total, n, names, equation: `${total} = ${n} × ${q} + ${r}` },
          };
        }
        throw new Error('partageObjets: no draw found');
      },
    },

    // rectangleObjets: objects in rows. build: « fais 3 rangées de 5 », then write 3 × 5; area: any rectangle of
    //   `area` objects; read: a rectangle drawn, how many? params: mode (or modes), minRows–maxRows,
    //   minCols–maxCols, areas (area mode)
    rectangleObjets: {
      generate(params = {}) {
        const mode = params.mode || randItem(params.modes || ['build', 'read']);
        const emoji = randItem(ARRAY_EMOJI);
        if (mode === 'area') {
          const area = randItem(params.areas || [6, 8, 10, 12, 15, 16, 18, 20, 24]);
          const R = 6,
            C = 8;
          return {
            type: 'array-grid',
            title: 'Fais un rectangle',
            body: `<p>Range <strong>${area}</strong> ${emoji} en rectangle : au moins 2 rangées, et autant dans chaque rangée.</p>`,
            ag: { mode, area, min: 2, emoji, R, C },
          };
        }
        let rows, cols;
        do {
          rows = rand(params.minRows ?? 2, params.maxRows ?? 5);
          cols = rand(params.minCols ?? 2, params.maxCols ?? 6);
        } while (rows === cols && params.square !== true);
        if (mode === 'read') {
          return {
            type: 'array-grid',
            title: 'Combien en tout\u00a0?',
            body: `<p>${rows} rangées de ${cols} ${emoji}.</p>`,
            ag: { mode, rows, cols, emoji, R: rows, C: cols },
          };
        }
        const R = Math.min(7, rows + rand(1, 2)),
          C = Math.min(9, cols + rand(1, 2));
        return {
          type: 'array-grid',
          title: `${rows} rangées de ${cols}`,
          body: `<p>Touche une case pour faire <strong>${rows} rangées de ${cols}</strong> ${emoji}, puis calcule.</p>`,
          ag: { mode: 'build', rows, cols, emoji, R, C },
        };
      },
    },

    // balanceMasses: weigh an object on a two-pan balance with a box of masses, then write its mass in g.
    //   params: kit ('dizaines': multiples of 10, no small masses | 'complet'), maxMass (2 100), objects (emojis)
    balanceMasses: {
      generate(params = {}) {
        const kit = params.kit === 'complet' ? KIT_FULL : KIT_TENS;
        const step = params.kit === 'complet' ? 1 : 10;
        for (let tries = 0; tries < 300; tries++) {
          const pool = params.objects ? WEIGH.filter((o) => params.objects.includes(o[0])) : WEIGH;
          const [emoji, name, lo, hi] = randItem(pool);
          if (lo > (params.maxMass ?? 2100)) continue;
          const mass = Math.round(rand(lo, Math.min(hi, params.maxMass ?? 2100)) / step) * step;
          // a round number would be found too fast: at least 3 masses
          const used = kitFor(mass, kit);
          if (!used || used.length < 3) continue;
          return {
            type: 'balance',
            title: 'Pèse avec la balance',
            body: '',
            bl: {
              emoji,
              name,
              mass,
              weights: kit,
              labels: kit.map(massLabel),
              ask: `${emoji} pèse`,
            },
          };
        }
        throw new Error('balanceMasses: no draw found');
      },
    },

    // tableauProportionImage: a proportionality table drawn with arrows. method fois (× k / ÷ k from the given
    //   column), unité (÷ to 1, then ×: « passage à l’unité »), coefficient (from the top row to the bottom one).
    //   arrows: 'données' (written), 'trouver' (the pupil picks each operator). params: contexts
    //   (recette / courses / autres), method (or methods), arrows, cols (3–4)
    tableauProportionImage: {
      generate(params = {}) {
        const method = params.method || randItem(params.methods || ['fois', 'unité']);
        const arrowsMode = params.arrows || 'donnees';
        for (let tries = 0; tries < 400; tries++) {
          const ctxKey = randItem(params.contexts || ['recette', 'courses']);
          const ctx = randItem(PROP[ctxKey]);
          const [a, b] = randItem(ctx.base);
          let cols, arrows, coef;
          if (method === 'fois') {
            const ks = shuffle([2, 3, 4, 5, 10]).slice(0, (params.cols ?? 3) - 1);
            if (a % 2 === 0 && b % 2 === 0 && Math.random() < 0.5) ks[ks.length - 1] = 0.5; // half: ÷ 2
            if (ks.some((k) => a * k > 100)) continue;
            cols = [[a, b], ...ks.map((k) => [a * k, null])];
            arrows = ks.map((k, i) => ({ from: 0, to: i + 1, op: k < 1 ? '÷ 2' : `× ${k}`, level: i % 2 }));
          } else if (method === 'somme') {
            // additive linearity: two columns given, the third is their sum (« 3 billes + 5 billes »)
            const [m1, m2] = shuffle([1, 2, 3, 4]).slice(0, 2);
            if (a * (m1 + m2) > 100) continue;
            cols = [
              [a * m1, b * m1],
              [a * m2, b * m2],
              [a * (m1 + m2), null],
            ];
            arrows = [
              { from: 0, to: 2, op: '+', level: 1 },
              { from: 1, to: 2, op: '+', level: 0 },
            ];
          } else if (method === 'unité') {
            if (a === 1 || b % a) continue;
            const u = b / a;
            const t = randItem([2, 3, 5, 6, 7].filter((x) => x !== a));
            cols = [
              [a, b],
              [1, null],
              [t, null],
            ];
            arrows = [
              { from: 0, to: 1, op: `÷ ${a}`, level: 0 },
              { from: 1, to: 2, op: `× ${t}`, level: 0 },
            ];
            if (u * t > 1000) continue;
          } else {
            // coef: whole coefficient from the top row to the bottom one
            if (b % a) continue;
            const c = b / a;
            if (c < 2 || c > 12) continue;
            const tops = shuffle([1, 2, 3, 4, 5, 6, 8, 10].filter((x) => x !== a)).slice(0, (params.cols ?? 4) - 1);
            cols = [[a, b], ...tops.sort((x, y) => x - y).map((x) => [x, null])];
            arrows = [];
            coef = { op: `× ${c}` };
          }
          const bottomOf = (top) => (b * top) / a;
          if (cols.some(([t]) => !Number.isInteger(bottomOf(t) * 100))) continue;
          const answers = {};
          cols.forEach(([t, v], c) => {
            if (v === null) answers[`${c},1`] = fmtN(bottomOf(t));
          });
          const find = arrowsMode === 'trouver' && method !== 'somme';
          if (find) {
            arrows = arrows.map((x) => ({ ...x, blank: true }));
            if (coef) coef.blank = true;
          }
          const needed = [...arrows.map((x) => x.op), ...(coef ? [coef.op] : [])];
          const opChoices = find
            ? [
                ...new Set([
                  ...needed,
                  ...shuffle(OPS.filter((o) => !needed.includes(o))).slice(0, Math.max(2, 5 - needed.length)),
                ]),
              ].sort((x, y) => OPS.indexOf(x) - OPS.indexOf(y) || x.localeCompare(y))
            : [];
          if (coef && !OPS.includes(coef.op) && find) opChoices.push(coef.op);
          const unit = ctx.rows[1][0].replace(/\s*\(.*\)/, '').toLowerCase();
          return {
            type: 'prop-table',
            title: 'Complète le tableau',
            body:
              `<p><strong>${ctx.story}</strong><br>${ctx.say.replace('{a}', fmtN(cols[0][0])).replace('{b}', fmtN(cols[0][1]))}</p>` +
              `<p>${
                method === 'unité'
                  ? 'Cherche d’abord pour 1, puis pour le nombre demandé.'
                  : method === 'coefficient'
                    ? `On passe de la ligne du haut à celle du bas toujours de la même façon.`
                    : method === 'somme'
                      ? `${fmtN(cols[2][0])}, c’est ${fmtN(cols[0][0])} + ${fmtN(cols[1][0])} : additionne aussi en bas.`
                      : 'Ce qu’on fait en haut, on le fait en bas.'
              }${find ? ' Choisis l’opération de chaque flèche.' : ''}</p>`,
            pr: {
              context: ctxKey,
              unit,
              rows: ctx.rows.map(([label, icon]) => ({ label, icon })),
              cols: cols.map(([t, v]) => [fmtN(t), v === null ? null : fmtN(v)]),
              arrows,
              coef: coef || null,
              answers,
              opChoices,
            },
          };
        }
        throw new Error('tableauProportionImage: no draw found');
      },
    },

    // arrondirDroite: round on a zoomed number line — the number between the two round ones around it, the
    //   middle marked; tap the round number it is closest to. params: to (10 | 100 | 1 000, or tos),
    //   min / max (the number), milieu (false: never exactly halfway)
    arrondirDroite: {
      generate(params = {}) {
        const to = params.to || randItem(params.tos || [10, 100]);
        const name = { 10: 'dizaine', 100: 'centaine', 1000: 'millier' }[to];
        for (let tries = 0; tries < 300; tries++) {
          const n = rand(params.min ?? to + 1, params.max ?? to * 10 - 1);
          const lo = Math.floor(n / to) * to,
            hi = lo + to,
            mid = lo + to / 2;
          if (n === lo || (n === mid && params.milieu !== true)) continue;
          const near = n >= mid ? hi : lo;
          // line: lo → hi over 280 px, a tick every to / 10, the middle one long
          const X = (v) => 20 + ((v - lo) / to) * 280;
          const ticks = Array.from({ length: 11 }, (_, k) => {
            const x = X(lo + (k * to) / 10);
            const h = k === 5 ? 10 : k % 10 === 0 ? 12 : 5;
            return `<line x1="${x}" y1="${50 - h}" x2="${x}" y2="${50 + h}" stroke="currentColor" stroke-width="${k % 5 === 0 ? 2 : 1}"/>`;
          }).join('');
          const svg =
            `<svg viewBox="0 0 320 86" width="100%" style="max-width:26rem;display:block;margin:0 auto" role="img" ` +
            `data-round="${to}" data-lo="${lo}" data-hi="${hi}" data-n="${n}" aria-label="Droite de ${show(lo)} à ${show(hi)}, le nombre ${show(n)}">` +
            `<line x1="14" y1="50" x2="306" y2="50" stroke="currentColor" stroke-width="2"/>${ticks}` +
            `<text x="${X(lo)}" y="78" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">${show(lo)}</text>` +
            `<text x="${X(hi)}" y="78" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">${show(hi)}</text>` +
            `<text x="${X(mid)}" y="78" text-anchor="middle" font-size="12" fill="currentColor" opacity="0.6">${show(mid)}</text>` +
            `<circle cx="${X(n)}" cy="50" r="6" fill="#ef4444"/>` +
            `<text x="${X(n)}" y="24" text-anchor="middle" font-size="16" font-weight="700" fill="#ef4444">${show(n)}</text></svg>`;
          const choices = [lo, mid, hi].map(show);
          return {
            type: 'mcq',
            title: `Arrondis ${show(n)} à la ${name}`,
            body: `<p>Sur la droite, ${show(n)} est entre ${show(lo)} et ${show(hi)}. De quelle ${name} est-il le plus près\u00a0?</p>${svg}`,
            mcqChoices: choices,
            mcqAnswer: choices.indexOf(show(near)),
            mcqCompact: true,
          };
        }
        throw new Error('arrondirDroite: no draw found');
      },
    },

    // suiteSauts: a sequence with a constant step drawn as equal jumps on a line (the step hidden), continue it.
    //   params: steps (list, may be decimal), start (min, max), terms (3 shown), ask (2–3), down (false)
    suiteSauts: {
      generate(params = {}) {
        for (let tries = 0; tries < 300; tries++) {
          const step = randItem(params.steps || [25, 50, 125, 250]);
          const down = params.down === true || (params.down === 'any' && Math.random() < 0.5);
          const shown = params.terms ?? 3,
            ask = params.ask ?? 2;
          const start = rand(params.minStart ?? 0, params.maxStart ?? 300);
          const terms = Array.from({ length: shown + ask }, (_, k) =>
            Number((start + (down ? -k : k) * step).toFixed(3))
          );
          if (terms.some((v) => v < 0)) continue;
          const f = (v) => show(String(v).replace('.', ','));
          // points spread evenly (the jumps are equal); the asked ones are « ? »
          const n = terms.length,
            X = (k) => 22 + (k * 276) / (n - 1);
          const parts = terms.map((v, k) => {
            const x = X(k),
              asked = k >= shown;
            return (
              `<circle cx="${x}" cy="56" r="5" fill="${asked ? 'none' : '#2563eb'}" stroke="#2563eb" stroke-width="2"/>` +
              `<text x="${x}" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">${asked ? '?' : f(v)}</text>` +
              (k
                ? `<path d="M${X(k - 1) + 4} 50 Q${(X(k - 1) + x) / 2} ${22} ${x - 4} 50" fill="none" stroke="#f59e0b" stroke-width="2" ${k >= shown ? 'stroke-dasharray="4 3"' : ''}/>`
                : '') +
              (k
                ? `<text x="${(X(k - 1) + x) / 2}" y="30" text-anchor="middle" font-size="12" font-weight="700" fill="#b45309">${down ? '−' : '+'}\u00a0?</text>`
                : '')
            );
          });
          const svg =
            `<svg viewBox="0 0 320 90" width="100%" style="max-width:28rem;display:block;margin:0 auto" role="img" data-sauts="${n}" ` +
            `aria-label="Suite : ${terms.slice(0, shown).map(f).join(', ')}, puis ${ask} nombres à trouver">` +
            `<line x1="10" y1="56" x2="310" y2="56" stroke="currentColor" stroke-width="1.5" opacity="0.5"/>${parts.join('')}</svg>`;
          return {
            type: 'sequence',
            title: 'Continue la suite',
            body: `<p>Tous les sauts sont pareils. Trouve le saut, puis continue.</p>${svg}`,
            sequence: { given: terms.slice(0, shown).map(f), answers: terms.slice(shown).map(f) },
          };
        }
        throw new Error('suiteSauts: no draw found');
      },
    },

    // suiteFigures: growing figures (matchstick squares or triangles in a row, tables put end to end with chairs):
    //   figures 1, 2, 3 drawn; how many for figure 4, and for figure `far` (10)? params: kinds, far (10 | list)
    suiteFigures: {
      generate(params = {}) {
        const kind = randItem(params.kinds || ['carres', 'triangles', 'tables']);
        const far = randItem([].concat(params.far ?? [10]));
        const count = { carres: (k) => 3 * k + 1, triangles: (k) => 2 * k + 1, tables: (k) => 2 * k + 2 }[kind];
        const what = { carres: 'allumettes', triangles: 'allumettes', tables: 'chaises' }[kind];
        const S = 18;
        const match = (x1, y1, x2, y2) =>
          `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b45309" stroke-width="3" stroke-linecap="round"/>`;
        let x0 = 20;
        const figs = [1, 2, 3].map((k) => {
          let g = '',
            w;
          const start = x0;
          if (kind === 'carres') {
            w = k * S;
            for (let i = 0; i <= k; i++) g += match(x0 + i * S, 20, x0 + i * S, 20 + S);
            for (let i = 0; i < k; i++)
              g += match(x0 + i * S, 20, x0 + (i + 1) * S, 20) + match(x0 + i * S, 20 + S, x0 + (i + 1) * S, 20 + S);
          } else if (kind === 'triangles') {
            // k triangles alternating up and down along a strip: 2k + 1 matches
            w = ((k + 1) * S) / 2;
            const pts = Array.from({ length: k + 2 }, (_, i) => [x0 + (i * S) / 2, i % 2 ? 20 : 20 + S]);
            for (let i = 0; i + 1 < pts.length; i++) g += match(...pts[i], ...pts[i + 1]); // the zigzag: k + 1
            for (let i = 0; i + 2 < pts.length; i += 1) if (i % 2 === 0) g += match(...pts[i], ...pts[i + 2]); // bottoms
            for (let i = 1; i + 2 < pts.length; i += 2) g += match(...pts[i], ...pts[i + 2]); // tops
          } else {
            w = k * S + 16;
            g += `<rect x="${x0 + 8}" y="22" width="${k * S}" height="14" rx="2" fill="#d6a76c" stroke="#92400e"/>`;
            const chair = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="5" fill="#2563eb" data-chaise="1"/>`;
            g += chair(x0 + 3, 29) + chair(x0 + 13 + k * S, 29);
            for (let i = 0; i < k; i++) g += chair(x0 + 8 + i * S + S / 2, 14) + chair(x0 + 8 + i * S + S / 2, 44);
          }
          // the figure keeps room for its label underneath
          const room = Math.max(w, 52);
          const label = `<text x="${start + w / 2}" y="${66}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">Figure ${k}</text>`;
          const out = `<g data-fig="${k}">${g}</g>${label}`;
          x0 += room + 22;
          return out;
        });
        const W = x0 - 18;
        const svg = `<svg viewBox="0 0 ${W} 72" width="100%" style="max-width:${Math.round(W * 1.6)}px;display:block;margin:0 auto" role="img" data-suite="${kind}" aria-label="Figures 1, 2 et 3 : ${[1, 2, 3].map(count).join(', ')} ${what}">${figs.join('')}</svg>`;
        return {
          type: 'multi-question',
          title: 'Des figures qui grandissent',
          body: `<p>Compte les ${what} de chaque figure, puis trouve la règle.</p>${svg}`,
          mqQuestions: [
            {
              text: `Figure 4 : combien ${/^[aeiou]/.test(what) ? 'd’' : 'de '}${what}\u00a0?`,
              answer: String(count(4)),
            },
            {
              text: `Figure ${far} : combien ${/^[aeiou]/.test(what) ? 'd’' : 'de '}${what}\u00a0?`,
              answer: String(count(far)),
            },
          ],
          suite: { kind, far, what },
        };
      },
    },

    // verserMesure: pour an amount written in another unit (« ¾ L », « 250 mL ») into a carafe graduated
    //   nowhere but its ends — slide the water level (number-line, look glass, in cL). params: caps
    //   ('1 L' | '2 L' | '50 cL'), fractions (true: ½ ¼ ¾ L), aide (true: « 1 L = 100 cL » written)
    verserMesure: {
      generate(params = {}) {
        const CAPS = {
          '1\u00a0L': [
            100,
            ['50 cL', 50],
            ['25 cL', 25],
            ['75 cL', 75],
            ['250 mL', 25],
            ['750 mL', 75],
            ['500 mL', 50],
            ['20 cL', 20],
            ['80 cL', 80],
            ['0,5 L', 50],
            ['0,25 L', 25],
            ['0,75 L', 75],
            ['½ L', 50, 'f'],
            ['¼ L', 25, 'f'],
            ['¾ L', 75, 'f'],
          ],
          '2\u00a0L': [
            200,
            ['1 L', 100],
            ['1,5 L', 150],
            ['1 L 50 cL', 150],
            ['150 cL', 150],
            ['500 mL', 50],
            ['1 L 25 cL', 125],
            ['1,75 L', 175],
            ['¾ L', 75, 'f'],
            ['1 L ½', 150, 'f'],
          ],
          '50\u00a0cL': [
            50,
            ['25 cL', 25],
            ['250 mL', 25],
            ['10 cL', 10],
            ['40 cL', 40],
            ['100 mL', 10],
            ['¼ L', 25, 'f'],
          ],
        };
        const caps = (params.caps || ['1 L', '2 L', '50 cL']).map((c) => c.replace(' ', '\u00a0'));
        const cap = randItem(caps);
        const [max, ...asks] = CAPS[cap];
        const pool = asks.filter((a) => params.fractions !== false || a[2] !== 'f');
        const [ask, cl] = randItem(pool);
        return {
          type: 'number-line',
          title: `Verse ${ask.replace(/ /g, '\u00a0')} dans la carafe de ${cap}.`,
          body:
            params.aide === false
              ? ''
              : '<p>1\u00a0L = 100\u00a0cL = 1\u00a0000\u00a0mL. Glisse le doigt pour régler l’eau.</p>',
          nl: {
            mode: 'estimate',
            look: 'glass',
            min: 0,
            max,
            step: max,
            subdivisions: 0,
            value: null,
            label: 'A',
            tolerance: max * 0.05,
            labels: ['0', cap],
          },
          answers: [String(cl)],
          verse: { cap, ask },
        };
      },
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = generators;
  else Object.assign((root.AppGenerators = root.AppGenerators || {}), generators);
})(typeof window !== 'undefined' ? window : globalThis);
