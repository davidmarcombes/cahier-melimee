/**
 * Generators — Fractions et décimaux — représenter, comparer, décomposer, calculer.
 * Browser: registers into window.AppGenerators (needs generators/_core.js first) · Node: module.exports
 */
(function (root) {
  const { rand, randItem, shuffle } =
    typeof module !== 'undefined' && module.exports ? require('./_core.js') : root.GenCore;

  // ── Fraction stories: a pizza, a chocolate bar, a walk — the drawing is the thing being shared ────
  // [name, emoji, model, « de la pizza », kids' verbs (eat / walk), what is left]
  const FRAC_STORIES = {
    pizza: { emoji: '🍕', model: 'disque', of: 'de la pizza', did: 'mange', done: 'mangée' },
    chocolat: { emoji: '🍫', model: 'bande', of: 'de la tablette de chocolat', did: 'mange', done: 'mangée' },
    chemin: { emoji: '🥾', model: 'droite', of: 'du chemin', did: 'parcourt', done: 'parcourue' },
  };
  const FRAC_KIDS = [
    ['Léa', 'elle'],
    ['Tom', 'il'],
    ['Inès', 'elle'],
    ['Hugo', 'il'],
    ['Zoé', 'elle'],
    ['Malo', 'il'],
  ];
  const fracHtml = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;

  const generators = {
    // Compare deux fractions dessinées (même forme de chaque côté) : < > ou =.
    // mode `same-d` (même dénominateur : on compte les parts) ou `same-n` (même numérateur : la part la plus
    // grande gagne — disques et carrés seulement, pour que les parts se voient). `count` comparaisons par écran.
    // a ± b dans le tableau de numération décimal (decimal-blocks) : `op` '+' | '-', `intDigits` (2),
    // `decimals` (3), `exchange` (true : au moins une colonne avec échange / retenue, au plus deux).
    tableauDecimauxOp: {
      generate: (params = {}) => {
        const op = params.op === '-' ? '-' : '+';
        const intDigits = params.intDigits ?? 2,
          decimals = params.decimals ?? 3;
        const n = intDigits + decimals;
        const fmt = (digits) => {
          const s = digits.join('');
          const int = String(Number(s.slice(0, intDigits)));
          return decimals ? `${int},${s.slice(intDigits)}` : int;
        };
        for (let tries = 0; tries < 200; tries++) {
          const a = Array.from({ length: n }, (_, i) => (i === 0 ? rand(1, op === '+' ? 6 : 9) : rand(0, 9)));
          const b = Array.from({ length: n }, (_, i) =>
            i === 0 ? rand(1, op === '+' ? 3 : Math.max(1, a[0] - 1)) : rand(0, 9)
          );
          if (op === '-' && Number(b.join('')) >= Number(a.join(''))) continue;
          // last decimal not 0 for both, so every column is used
          if (decimals && (!a[n - 1] || !b[n - 1])) continue;
          let carry = 0,
            exchanges = 0;
          for (let i = n - 1; i >= 0; i--) {
            const v = op === '+' ? a[i] + b[i] + carry : a[i] - b[i] - carry;
            carry = op === '+' ? (v >= 10 ? 1 : 0) : v < 0 ? 1 : 0;
            exchanges += carry;
          }
          if (params.exchange !== false && (exchanges < 1 || exchanges > 2)) continue;
          if (params.exchange === false && exchanges) continue;
          return {
            type: 'decimal-blocks',
            title: op === '+' ? 'Ajoute avec le tableau' : 'Soustrais avec le tableau',
            dbk: { a: fmt(a), b: fmt(b), op },
          };
        }
        throw new Error('tableauDecimauxOp: no draw found');
      },
    },

    comparerFractionsDessin: {
      generate: (params = {}) => {
        const mode = params.mode === 'same-n' ? 'same-n' : 'same-d';
        const count = params.count ?? 3;
        const grids = { 6: [2, 3], 8: [2, 4], 9: [3, 3], 10: [2, 5], 12: [3, 4], 15: [3, 5] };
        // shape → denominators it cuts into equal parts
        const kinds =
          mode === 'same-n'
            ? { circle: [2, 3, 4, 5, 6, 8, 10], square: [2, 3, 4, 5, 6] }
            : {
                polygon: [5, 6, 8, 9, 10],
                flower: [5, 6, 7, 8],
                star: [8],
                triangles: [8, 12],
                circle: [6, 8, 10, 12],
                square: [6, 8, 9, 10, 12, 15],
              };
        const comparisons = [];
        const used = new Set();
        for (let tries = 0; comparisons.length < count && tries < 100; tries++) {
          const fresh = Object.keys(kinds).filter((k) => !used.has(k));
          const shape = randItem(fresh.length ? fresh : Object.keys(kinds));
          let left, right, answer;
          if (mode === 'same-d') {
            const d = randItem(kinds[shape]);
            const a = rand(1, d - 1);
            let b = rand(1, d - 1);
            if (b === a && rand(0, 3)) b = a === 1 ? 2 : a - 1; // « = » now and then
            [left, right] = [`${a}/${d}`, `${b}/${d}`];
            answer = a < b ? '<' : a > b ? '>' : '=';
          } else {
            const ds = shuffle(kinds[shape]).slice(0, 2);
            const n = rand(1, Math.min(...ds) - 1);
            [left, right] = [`${n}/${ds[0]}`, `${n}/${ds[1]}`];
            answer = ds[0] > ds[1] ? '<' : '>';
          }
          const d = Number(left.split('/')[1]),
            d2 = Number(right.split('/')[1]);
          // A grid square needs the same rows × cols on both sides
          if (shape === 'square' && (d !== d2 || !grids[d]) && mode === 'same-d') continue;
          used.add(shape);
          const c = { left, right, answer, shape };
          if (shape === 'square' && mode === 'same-d') [c.rows, c.cols] = grids[d];
          comparisons.push(c);
        }
        return { type: 'compare', title: 'Compare les fractions coloriées', comparisons };
      },
    },

    egalitesFractions: {
      generate: (params = {}) => {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        // a=1..8, b=1..8 so a+1 and b+1 stay ≤ 9
        const a = rand(params.minInt ?? 1, params.maxInt ?? 8);
        const b = rand(params.minTenth ?? 1, params.maxTenth ?? 8);
        const num = a * 10 + b; // e.g. 72 for a=7, b=2

        // Always 2 correct tiles: fraction form + mixed form
        const correct = [
          frac(num, 10), // 72/10
          `${a} + ${frac(b, 10)}`, // 7 + 2/10
        ];

        // Wrong tiles: wrong integer OR wrong tenths
        const wrongs = [
          `${a + 1} + ${frac(b, 10)}`, // (a+1) + b/10
          `${a} + ${frac(b + 1, 10)}`, // a + (b+1)/10
        ];

        // 3 or 4 tiles total (1 or 2 wrong)
        const numWrong = Math.random() > 0.5 ? 2 : 1;
        const selectedWrong = wrongs.slice(0, numWrong);

        // Shuffle all tiles, track correct indices
        const pool = [...correct.map((t) => ({ t, ok: true })), ...selectedWrong.map((t) => ({ t, ok: false }))].sort(
          () => Math.random() - 0.5
        );

        return {
          type: 'tile-select',
          title: `Coche toutes les expressions qui valent ${frac(num, 10)}`,
          tiles: pool.map((p) => p.t),
          tileAnswers: pool.map((p, i) => (p.ok ? i : -1)).filter((i) => i !== -1),
        };
      },
    },

    plusGrandeFraction: {
      generate(params = {}) {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        // a ≥ 2 so we can always find a mixed number strictly below N/10
        const a = rand(params.minA ?? 2, params.maxA ?? 6);
        const t = rand(1, 9);
        const N = a * 10 + t; // anchor two-digit number, e.g. 37

        // Three candidates (values stored as integer hundredths for exact comparison):
        //   A: N/100  — always the smallest (0.NN < 1)
        //   B: N/10   — the anchor fraction with /10
        //   C: c + d/10 — a mixed number, randomly above or below B
        const cAbove = Math.random() < 0.5;
        const c = cAbove ? rand(a + 1, Math.min(a + 3, 9)) : rand(1, a - 1);
        const d = rand(1, 9);

        const vA = N; // hundredths for N/100
        const vB = N * 10; // hundredths for N/10
        const vC = c * 100 + d * 10; // hundredths for c + d/10

        const tiles = [
          { v: vA, html: frac(N, 100) },
          { v: vB, html: frac(N, 10) },
          { v: vC, html: `${c}&nbsp;+&nbsp;${frac(d, 10)}` },
        ].sort(() => Math.random() - 0.5);

        const maxV = Math.max(vA, vB, vC);
        const correctIdx = tiles.findIndex((tile) => tile.v === maxV);

        return {
          type: 'tile-select',
          title: 'Clique sur le plus grand nombre',
          tiles: tiles.map((tile) => tile.html),
          tileAnswers: [correctIdx],
        };
      },
    },

    // 5 tiles, 2 or 3 correct — find the ones that are equal (no target shown)
    // Representations of a + b/10: N/10, N*10/100, a+b/10, a+b*10/100
    fractionsEgales5: {
      generate(params = {}) {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        const a = rand(params.minA ?? 1, params.maxA ?? 8);
        const b = rand(1, 9);
        const N = a * 10 + b; // e.g. 42 for a=4, b=2

        // All 4 correct representations of a + b/10
        const allCorrect = [
          frac(N, 10), // 42/10
          frac(N * 10, 100), // 420/100
          `${a}&nbsp;+&nbsp;${frac(b, 10)}`, // 4 + 2/10
          `${a}&nbsp;+&nbsp;${frac(b * 10, 100)}`, // 4 + 20/100
        ];

        // Pick k correct (2 or 3)
        const k = rand(2, 3);
        const chosen = [...allCorrect].sort(() => Math.random() - 0.5).slice(0, k);

        // Distractors — different values that look plausible
        const dPool = [];
        if (b !== a) dPool.push(frac(b * 10 + a, 10)); // swap digits: ba/10
        if (a > 1) dPool.push(frac((a - 1) * 10 + b, 10)); // (a-1).b
        if (a < 9) dPool.push(frac((a + 1) * 10 + b, 10)); // (a+1).b
        if (b !== a) dPool.push(`${b}&nbsp;+&nbsp;${frac(a, 10)}`); // b + a/10
        dPool.push(frac(N * 10 + 1, 100)); // N*10+1 /100 (≠ N*10/100)
        dPool.push(frac(a * 10, 10)); // a.0
        dPool.push(frac(N, 100)); // 0.N (wrong denominator)
        dPool.push(`${a}&nbsp;+&nbsp;${frac(b, 100)}`); // a + b/100 (= a.0b)

        const distractors = [...new Set(dPool)]
          .filter((d) => !chosen.includes(d))
          .sort(() => Math.random() - 0.5)
          .slice(0, 5 - k);

        const pool = [...chosen, ...distractors].sort(() => Math.random() - 0.5);
        const tileAnswers = chosen.map((c) => pool.indexOf(c));
        const kLabel = k === 2 ? 'les 2 nombres égaux' : 'les 3 nombres égaux';

        return {
          type: 'tile-select',
          title: `Clique sur ${kLabel}`,
          tiles: pool,
          tileAnswers,
        };
      },
    },

    recomposerFractions: {
      generate: (params = {}) => {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        const level = params.level ?? 'mixed';
        // patterns: 1=a+b/10, 2=a+b/10+c/100, 3=b/10+c/100
        const pool = level === 'tenths' ? [1] : level === 'hundredths' ? [2, 3] : [1, 2, 3];
        const pattern = randItem(pool);

        if (pattern === 1) {
          const a = rand(1, 9);
          const b = rand(1, 9);
          return {
            type: 'fraction-check',
            title: 'Recompose la fraction',
            operation: `${a} + ${frac(b, 10)}`,
            answers: [`${a * 10 + b}/10`],
          };
        }
        if (pattern === 2) {
          const a = rand(1, 5);
          const b = rand(0, 9);
          const c = rand(1, 9);
          const parts = [String(a)];
          if (b > 0) parts.push(`+ ${frac(b, 10)}`);
          parts.push(`+ ${frac(c, 100)}`);
          return {
            type: 'fraction-check',
            title: 'Recompose la fraction',
            operation: parts.join(' '),
            answers: [`${a * 100 + b * 10 + c}/100`],
          };
        }
        // pattern === 3
        const b = rand(1, 9);
        const c = rand(1, 9);
        return {
          type: 'fraction-check',
          title: 'Recompose la fraction',
          operation: `${frac(b, 10)} + ${frac(c, 100)}`,
          answers: [`${b * 10 + c}/100`],
        };
      },
    },

    additionDecimaux: {
      generate: (params = {}) => {
        const decimals = params.decimals ?? 1;
        const max = params.max ?? 9;
        const scale = Math.pow(10, decimals);
        const a = rand(1, max * scale) / scale;
        const b = rand(1, max * scale) / scale;
        const result = Math.round((a + b) * scale) / scale;
        const fmt = (n) => String(n).replace('.', ',');
        return { type: 'number-check', operation: `${fmt(a)} + ${fmt(b)}`, answers: [fmt(result)] };
      },
    },

    soustractionDecimaux: {
      generate: (params = {}) => {
        const decimals = params.decimals ?? 1;
        const max = params.max ?? 9;
        const scale = Math.pow(10, decimals);
        let a = rand(2, max * scale) / scale;
        let b = rand(1, Math.round(a * scale) - 1) / scale;
        const result = Math.round((a - b) * scale) / scale;
        const fmt = (n) => String(n).replace('.', ',');
        return { type: 'number-check', operation: `${fmt(a)} - ${fmt(b)}`, answers: [fmt(result)] };
      },
    },

    comparerDecimaux: {
      generate: (params = {}) => {
        const decimals = params.decimals ?? 1;
        const max = params.max ?? 9;
        const count = params.count ?? 4;
        const scale = Math.pow(10, decimals);
        const fmt = (n) => String(n).replace('.', ',');
        const comparisons = [];
        for (let i = 0; i < count; i++) {
          let a = rand(1, max * scale) / scale;
          let b = rand(1, max * scale) / scale;
          while (a === b) b = rand(1, max * scale) / scale;
          comparisons.push({ left: fmt(a), right: fmt(b), answer: a < b ? '<' : '>' });
        }
        return { type: 'compare', comparisons };
      },
    },

    // checkbox: find all valid decompositions of a hundredths fraction (N/100)
    // params: withZeros (false) — allow 0 in tenths/hundredths digit
    decompoFraction: {
      generate(params = {}) {
        const a = rand(1, 9);
        const b = params.withZeros ? rand(0, 9) : rand(1, 9); // tenths digit
        const c = rand(1, 9); // hundredths digit (always ≥1)
        const N = a * 100 + b * 10 + c;

        // Stacked fraction, centred on the line like the « + » around it (site-wide .frac)
        const F = (n, d) =>
          `<span class="frac" style="font-size:1.05em;margin:0 0.15em"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;

        const P = ' + ';
        // --- Valid decompositions ---
        const valid = [
          ...(b > 0 ? [`${a}${P}${F(b, 10)}${P}${F(c, 100)}`] : []), // a + b/10 + c/100
          `${a}${P}${F(b * 10 + c, 100)}`, // a + (10b+c)/100
          `${F(a * 100 + b * 10, 100)}${P}${F(c, 100)}`, // (100a+10b)/100 + c/100
          `${F(a * 10 + b, 10)}${P}${F(c, 100)}`, // (10a+b)/10 + c/100
          ...(b > 0 ? [`${F(a * 100, 100)}${P}${F(b * 10, 100)}${P}${F(c, 100)}`] : []), // 100a/100 + 10b/100 + c/100
        ];

        // --- Invalid distractors (look similar, compute to wrong value) ---
        const invalid = [
          ...(b > 0 && b !== c ? [`${a}${P}${F(c, 10)}${P}${F(b, 100)}`] : []), // swap b↔c
          ...(b > 0 ? [`${a}${P}${F(b, 10)}${P}${F(c, 10)}`] : [`${a}${P}${F(c, 10)}`]), // c/10 not c/100
          ...(b > 0 ? [`${F(a * 100, 100)}${P}${F(b * 10, 10)}${P}${F(c, 100)}`] : []), // 10b/10 = integer b
          `${a}${P}${F(b * 10 + c, 1000)}`, // wrong power (/1000)
        ];

        // Pick 3 valid + 3 invalid, shuffle together
        const picked = shuffle([
          ...shuffle(valid)
            .slice(0, 3)
            .map((s) => ({ s, ok: true })),
          ...shuffle(invalid)
            .slice(0, 3)
            .map((s) => ({ s, ok: false })),
        ]);

        return {
          type: 'checkbox',
          title: `Coche toutes les décompositions correctes de ${F(N, 100)}`,
          statements: picked.map((x) => x.s),
          checkedAnswers: picked.reduce((acc, x, i) => {
            if (x.ok) acc.push(i);
            return acc;
          }, []),
        };
      },
    },

    // Tile-select: decompose a decimal number into place-value tiles
    // params: firstPV (3=ones), lastPV (4=tenths), minComponents (1), distractors (auto)
    // PV index: 0=1000, 1=100, 2=10, 3=1, 4=0.1, 5=0.01, 6=0.001
    // facile: firstPV=3, lastPV=4  →  X,X   (e.g. 3,7)
    // moyen:  firstPV=3, lastPV=5  →  X,XX  (e.g. 4,35)
    // difficile: firstPV=2, lastPV=6 → XX,XXX (e.g. 13,035)
    // precedentSuivantDecimal: « ? < 33,47 < ? » — the numbers just before and after, with as many
    // decimals (33,46 and 33,48). mask: each box shows the digits to write (□□,□□).
    // params: decimals (1 | 2 | 3 | [list]), maxInt (99), traps (the last digit 9 or 1 — 175,999 < 176,000,
    // 33,401 > 33,400 — or a 0 just after the comma — 0,025), mask (true)
    precedentSuivantDecimal: {
      generate(params = {}) {
        const decs = [].concat(params.decimals ?? [1, 2]);
        const k = randItem(decs);
        const p = 10 ** k;
        const maxInt = params.maxInt ?? 99;
        let u; // the number in units of 1/p
        if (params.traps) {
          const trap = randItem(k > 1 ? ['neuf', 'un', 'zero'] : ['neuf', 'un']);
          const int = rand(trap === 'zero' ? 0 : 1, maxInt);
          const tens = p / 10; // choices for the digits before the last one
          if (trap === 'zero')
            u = int * p + rand(1, tens - 1); // 0,025 · 4,07
          else if (trap === 'neuf' && Math.random() < 0.5)
            u = int * p + p - 1; // 4,999 → 5,000
          else u = int * p + rand(0, tens - 1) * 10 + (trap === 'neuf' ? 9 : 1); // 4,39 → 4,40 · 4,31 → 4,30
          if (u % 10 === 0) u += 1;
        } else {
          do u = rand(2, (maxInt + 1) * p - 1);
          while (u % 10 === 0); // the last decimal is never 0: 4,70 is written 4,7
        }
        const fmt = (v) => (v / p).toFixed(k).replace('.', ',');
        const answers = [fmt(u - 1), fmt(u + 1)];
        const out = {
          type: 'bounding',
          title: 'Écris le nombre qui précède et celui qui suit',
          bounding: { number: fmt(u), answers },
        };
        if (params.mask !== false) out.bounding.mask = answers.map((a) => a.replace(/\d/g, '□'));
        else out.body = `Garde ${k === 1 ? '1 chiffre' : `${k} chiffres`} après la virgule.`;
        return out;
      },
    },

    // arrondirDecimal: « 12,7 ≈ ? » rounded to the whole number, or « Partie entière de 12,7 = ? »
    // (CM1–CM2). The tenths digit is never 5 when rounding (no halfway case).
    // params: mode ('arrondi' | 'entiere' | 'mix'), maxDec (2), wholeMax (99)
    arrondirDecimal: {
      generate(params = {}) {
        const maxDec = params.maxDec ?? 2;
        const wholeMax = params.wholeMax ?? 99;
        const mode = params.mode === 'mix' || !params.mode ? randItem(['arrondi', 'entiere']) : params.mode;
        const whole = rand(0, wholeMax);
        const dec = rand(1, maxDec);
        const digits = [];
        for (let i = 0; i < dec; i++) {
          // last digit ≠ 0 (no trailing zero); tenths ≠ 5 when rounding — both rules at once for « 12,7 »
          const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
            (d) => !(i === dec - 1 && d === 0) && !(i === 0 && mode === 'arrondi' && d === 5)
          );
          digits.push(randItem(pool));
        }
        const x = `${whole},${digits.join('')}`;
        if (mode === 'entiere')
          return {
            type: 'number-check',
            title: 'Donne la partie entière.',
            operation: `Partie entière de ${x} = ?`,
            answers: [String(whole)],
          };
        return {
          type: 'number-check',
          title: 'Arrondis à l’unité.',
          operation: `${x}&ensp;≈&ensp;?`,
          answers: [String(digits[0] > 5 ? whole + 1 : whole)],
        };
      },
    },

    decomposerDecimal: {
      generate(params = {}) {
        const PV = [1000, 100, 10, 1, 0.1, 0.01, 0.001];
        const firstPV = params.firstPV ?? 3;
        const lastPV = params.lastPV ?? 4;
        const pvCount = lastPV - firstPV + 1;
        const decPlaces = Math.max(0, lastPV - 3);
        const scale = Math.pow(10, decPlaces);
        const minComponents = params.minComponents ?? 1;

        // Format a place-value tile: coef × PV[pvIdx]
        const fmtTile = (coef, pvIdx) => {
          const val = coef * PV[pvIdx];
          if (Number.isInteger(val)) return String(val);
          return val.toFixed(pvIdx - 3).replace('.', ',');
        };

        // Generate digits, retrying until enough non-zero components
        let digits;
        do {
          digits = [];
          for (let k = 0; k < pvCount; k++) {
            digits.push(k === 0 || k === pvCount - 1 ? rand(1, 9) : rand(0, 9));
          }
        } while (digits.filter(Boolean).length < minComponents);

        // Collect non-zero place-value components
        const correctTiles = [];
        for (let k = 0; k < pvCount; k++) {
          if (digits[k] > 0) correctTiles.push({ coef: digits[k], pvIdx: firstPV + k });
        }

        // Compute number string using integer arithmetic (avoids float drift)
        let numInt = 0;
        for (const { coef, pvIdx } of correctTiles) {
          numInt += coef * Math.round(PV[pvIdx] * scale);
        }
        const numStr = (numInt / scale).toFixed(decPlaces).replace('.', ',');

        // Build distractor pool: same coef shifted ±1 place, or adjacent coef same place
        const used = new Set(correctTiles.map((c) => fmtTile(c.coef, c.pvIdx)));
        const distractorPool = [];
        for (const { coef, pvIdx } of correctTiles) {
          if (pvIdx > 0) {
            const t = fmtTile(coef, pvIdx - 1);
            if (!used.has(t)) {
              distractorPool.push(t);
              used.add(t);
            }
          }
          if (pvIdx < 6) {
            const t = fmtTile(coef, pvIdx + 1);
            if (!used.has(t)) {
              distractorPool.push(t);
              used.add(t);
            }
          }
          const alt = coef < 9 ? coef + 1 : coef - 1;
          const t = fmtTile(alt, pvIdx);
          if (!used.has(t)) {
            distractorPool.push(t);
            used.add(t);
          }
        }

        const numDist = params.distractors ?? Math.max(3, correctTiles.length);
        const selected = distractorPool.sort(() => Math.random() - 0.5).slice(0, numDist);

        const pool = [
          ...correctTiles.map((c) => ({ t: fmtTile(c.coef, c.pvIdx), ok: true })),
          ...selected.map((t) => ({ t, ok: false })),
        ].sort(() => Math.random() - 0.5);

        return {
          type: 'tile-select',
          title: `Coche les tuiles qui composent ${numStr}`,
          tiles: pool.map((p) => p.t),
          tileAnswers: pool.map((p, i) => (p.ok ? i : -1)).filter((i) => i !== -1),
        };
      },
    },

    trierFractions: {
      generate(params = {}) {
        const count = params.count ?? 4;
        const direction = params.direction ?? 'asc';
        const sameDen = params.sameDenominator ?? true;

        let fracs;
        if (sameDen) {
          const denChoices = params.denominator
            ? [params.denominator]
            : [4, 6, 8, 10, 12].filter((d) => d - 1 >= count);
          const den = denChoices[rand(0, denChoices.length - 1)];
          const nums = new Set();
          while (nums.size < count) nums.add(rand(1, den - 1));
          fracs = [...nums].map((n) => ({ n, d: den, v: n / den }));
        } else {
          const pool = [
            { n: 1, d: 2 },
            { n: 1, d: 3 },
            { n: 2, d: 3 },
            { n: 1, d: 4 },
            { n: 3, d: 4 },
            { n: 1, d: 6 },
            { n: 5, d: 6 },
            { n: 1, d: 8 },
            { n: 3, d: 8 },
            { n: 5, d: 8 },
            { n: 7, d: 8 },
            { n: 1, d: 10 },
            { n: 3, d: 10 },
            { n: 7, d: 10 },
            { n: 9, d: 10 },
          ].map((f) => ({ ...f, v: f.n / f.d }));
          fracs = pool
            .slice()
            .sort(() => Math.random() - 0.5)
            .slice(0, count);
        }

        fracs.sort((a, b) => (direction === 'asc' ? a.v - b.v : b.v - a.v));
        const items = fracs.map((f) => `${f.n}/${f.d}`);
        const title = direction === 'asc' ? 'Ordre croissant' : 'Ordre décroissant';
        return { type: 'sort', title, items, direction };
      },
    },

    // fractionDuNombre: calcul de moitié / tiers / quart d'un nombre
    // params: denominators ([2,4]), min (4), max (20), numerator (1), notation ('words'|'fraction')
    //   notation 'words'    — "moitié de 12", "tiers de 18" (CE2 style)
    //   notation 'fraction' — stacked 1/4 de 12 (CM1 style, default when numerator > 1 or denom > 4)
    fractionDuNombre: {
      generate(params = {}) {
        const NAMES = { 2: 'moitié', 3: 'tiers', 4: 'quart' };
        const denominators = params.denominators ?? [2, 4];
        const d = randItem(denominators);
        const numParam = params.numerator ?? 1;
        const num = numParam === 'mix' ? rand(1, d - 1) : numParam;
        const minVal = params.min ?? d * 2;
        const maxVal = params.max ?? d * 10;
        const first = Math.ceil(minVal / d) * d;
        const last = Math.floor(maxVal / d) * d;
        const n = first + Math.floor(Math.random() * ((last - first) / d + 1)) * d;
        const answer = (n / d) * num;

        // Choose notation
        const useWords =
          (params.notation ?? 'auto') === 'words' || (num === 1 && d <= 4 && params.notation !== 'fraction');
        const op = useWords ? `${NAMES[d] || `${num}/${d}`} de ${n} = ?` : `&frac(${num},${d}) de ${n} = ?`;

        return {
          type: 'number-check',
          operation: op,
          answers: [String(answer)],
        };
      },
    },

    /* ── Fractions décimales ↔ écriture décimale ───────────────────── */
    fractionDecimale: {
      generate(params = {}) {
        const mode = params.mode || 'frac-to-dec'; // 'frac-to-dec' | 'dec-to-frac' | 'mixed'

        const actualMode = mode === 'mixed' ? (Math.random() < 0.5 ? 'frac-to-dec' : 'dec-to-frac') : mode;

        // Pool: [numerator, denominator] — denominators 10 or 100 only
        // Avoid trivial cases (0) and ensure no leading zeros confusion beyond CM1 scope
        const pool10 = Array.from({ length: 9 }, (_, i) => [i + 1, 10]); // 1/10 … 9/10
        const pool100 = [
          // multiples of 10 in hundredths (= tenths written differently) — good for confusion
          [10, 100],
          [20, 100],
          [30, 100],
          [40, 100],
          [50, 100],
          [60, 100],
          [70, 100],
          [80, 100],
          [90, 100],
          // non-round hundredths
          [1, 100],
          [2, 100],
          [3, 100],
          [4, 100],
          [5, 100],
          [6, 100],
          [7, 100],
          [8, 100],
          [9, 100],
          [11, 100],
          [12, 100],
          [15, 100],
          [20, 100],
          [25, 100],
          [34, 100],
          [47, 100],
          [63, 100],
          [75, 100],
          [99, 100],
        ];
        const level = params.level || 'dixiemes'; // 'dixiemes' | 'centiemes' | 'mixed'
        let pair;
        if (level === 'dixiemes') {
          pair = randItem(pool10);
        } else if (level === 'centiemes') {
          pair = randItem(pool100);
        } else {
          pair = Math.random() < 0.5 ? randItem(pool10) : randItem(pool100);
        }
        const [num, den] = pair;

        // Format decimal: 3/10 → "0,3" | 7/100 → "0,07" (keep leading zeros, strip trailing)
        const decVal = num / den;
        const decimals = den === 10 ? 1 : 2;
        // Always use fixed precision to preserve leading zeros (e.g. 0,07), then strip trailing zeros
        // but keep at least one decimal digit to avoid "0," edge case
        const decFixed = decVal.toFixed(decimals).replace('.', ',');
        // Strip trailing zeros only after a comma, keeping at least one decimal digit
        const decStr = decFixed.replace(/,(\d*[1-9])0+$/, ',$1').replace(/,0+$/, ',0');

        const denLabel = den === 10 ? 'dixièmes' : 'centièmes';

        if (actualMode === 'frac-to-dec') {
          return {
            type: 'number-check',
            operation: `&frac(${num},${den})`,
            body: `<p class="text-base text-content-subtle">Écris cette fraction en écriture décimale (utilise une virgule).</p>`,
            answers: [decStr],
          };
        } else {
          // dec-to-frac: give decimal, ask for numerator over fixed denominator
          return {
            type: 'number-check',
            operation: `${decStr} = ? / ${den}`,
            body: `<p class="text-base text-content-subtle">Complète : ${decStr} = <strong>?</strong> ${denLabel}</p>`,
            answers: [String(num)],
          };
        }
      },
    },

    /* ── Fraction d'une quantité ─────────────────────────────────────── */
    fractionQuantite: {
      generate(params = {}) {
        const mode = params.mode || 'find-part'; // 'find-part' | 'find-total' | 'mixed'

        const contexts = [
          { noun: 'élèves', verb: 'portent des lunettes', question: "d'élèves portent des lunettes" },
          { noun: 'élèves', verb: 'ont un animal de compagnie', question: "d'élèves ont un animal" },
          { noun: 'bonbons', verb: 'sont rouges', question: 'de bonbons sont rouges' },
          { noun: 'billes', verb: 'sont bleues', question: 'de billes sont bleues' },
          { noun: 'livres', verb: 'sont illustrés', question: 'de livres sont illustrés' },
          { noun: 'fleurs', verb: 'sont jaunes', question: 'de fleurs sont jaunes' },
          { noun: 'gâteaux', verb: 'sont au chocolat', question: 'de gâteaux sont au chocolat' },
          { noun: 'stylos', verb: 'sont rouges', question: 'de stylos sont rouges' },
          { noun: 'fruits', verb: 'sont des pommes', question: 'de fruits sont des pommes' },
          { noun: 'élèves', verb: 'aiment les maths', question: "d'élèves aiment les maths" },
        ];

        // [num, den, possible totals]
        const fracs = [
          [1, 2, [10, 12, 14, 16, 18, 20, 24]],
          [1, 3, [9, 12, 15, 18, 21, 24]],
          [1, 4, [8, 12, 16, 20, 24, 28]],
          [1, 5, [10, 15, 20, 25, 30]],
          [3, 4, [8, 12, 16, 20, 24]],
          [2, 3, [9, 12, 15, 18, 21, 24]],
          [2, 5, [10, 15, 20, 25]],
          [3, 5, [10, 15, 20, 25]],
        ];

        const [num, den, totals] = randItem(fracs);
        const total = randItem(totals);
        const part = (total / den) * num;
        const ctx = randItem(contexts);

        const actualMode = mode === 'mixed' ? (Math.random() < 0.5 ? 'find-part' : 'find-total') : mode;

        // Inline fraction HTML using the global .frac/.fn/.fd CSS classes
        const fracSpan =
          `<span class="frac font-bold" style="font-size:1.4em;vertical-align:middle">` +
          `<span class="fn">${num}</span><span class="fd">${den}</span></span>`;

        if (actualMode === 'find-part') {
          const body =
            `<p>Dans un groupe de <strong>${total} ${ctx.noun}</strong>, ` +
            `${fracSpan} ${ctx.verb}.</p>` +
            `<p class="mt-2">Combien ${ctx.question} ?</p>`;
          return {
            type: 'number-check',
            body,
            operation: `&frac(${num},${den}) de ${total}`,
            answers: [String(part)],
          };
        } else {
          const body =
            `<p>${fracSpan} des <strong>${ctx.noun}</strong> ${ctx.verb}. Il y en a <strong>${part}</strong>.</p>` +
            `<p class="mt-2">Combien y a-t-il de ${ctx.noun} en tout ?</p>`;
          return {
            type: 'number-check',
            body,
            answers: [String(total)],
          };
        }
      },
    },

    // classerFractions: classify fractions as < 1, = 1, or > 1
    // params: count (6–8), level ('facile'|'moyen'|'mix')
    //   facile — denominators 2–6, nice numbers
    //   moyen  — denominators up to 12, larger numerators
    classerFractions: {
      generate(params = {}) {
        const count = Math.max(4, Math.min(params.count ?? 6, 10));
        const level = params.level ?? 'mix';
        const resolved = level === 'mix' ? randItem(['facile', 'moyen']) : level;

        const maxDenom = resolved === 'facile' ? 6 : 12;

        const frac = (n, d) =>
          `<span class="frac font-bold" style="font-size:1.4em;vertical-align:middle"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;

        const seen = new Set();
        const items = [];
        const cats = ['lt', 'eq', 'gt'];
        // Ensure at least 1 of each category
        const guaranteed = shuffle([...cats]);

        for (let attempt = 0; items.length < count && attempt < count * 20; attempt++) {
          const cat = items.length < 3 ? guaranteed[items.length] : randItem(cats);
          const d = rand(2, maxDenom);
          let n;
          if (cat === 'lt') n = rand(1, d - 1);
          else if (cat === 'eq') n = d;
          else n = rand(d + 1, d + (resolved === 'facile' ? d : d * 2));

          const key = `${n}/${d}`;
          if (seen.has(key)) continue;
          seen.add(key);
          items.push({ html: frac(n, d), cat });
        }

        return {
          type: 'classify',
          categories: [
            { id: 'lt', label: 'fractions inférieures à 1' },
            { id: 'eq', label: 'fractions égales à 1' },
            { id: 'gt', label: 'fractions supérieures à 1' },
          ],
          items: shuffle(items),
        };
      },
    },

    // fractionEnLettres: read a fraction written in words, type the numeric form
    // params: level ('facile'|'moyen'|'difficile'|'mix'), count (6)
    // facile  — halves, thirds, quarters, fifths, tenths (small numerators)
    // moyen   — up to twentieths, larger numerators, includes centièmes
    // difficile — any denominator up to 1000, composite numerators, millièmes
    fractionEnLettres: {
      generate(params = {}) {
        const level = params.level ?? 'mix';

        // Denominator word → number mapping (singular forms; generator adds 's' for plural check not needed here)
        const DENOM_WORDS = [
          { word: 'demi', words: ['demi', 'demis'], d: 2 },
          { word: 'tiers', words: ['tiers'], d: 3 },
          { word: 'quart', words: ['quart', 'quarts'], d: 4 },
          { word: 'cinquième', words: ['cinquième', 'cinquièmes'], d: 5 },
          { word: 'sixième', words: ['sixième', 'sixièmes'], d: 6 },
          { word: 'septième', words: ['septième', 'septièmes'], d: 7 },
          { word: 'huitième', words: ['huitième', 'huitièmes'], d: 8 },
          { word: 'neuvième', words: ['neuvième', 'neuvièmes'], d: 9 },
          { word: 'dixième', words: ['dixième', 'dixièmes'], d: 10 },
          { word: 'onzième', words: ['onzième', 'onzièmes'], d: 11 },
          { word: 'douzième', words: ['douzième', 'douzièmes'], d: 12 },
          { word: 'treizième', words: ['treizième', 'treizièmes'], d: 13 },
          { word: 'quatorzième', words: ['quatorzième', 'quatorzièmes'], d: 14 },
          { word: 'quinzième', words: ['quinzième', 'quinzièmes'], d: 15 },
          { word: 'seizième', words: ['seizième', 'seizièmes'], d: 16 },
          { word: 'dix-septième', words: ['dix-septième', 'dix-septièmes'], d: 17 },
          { word: 'dix-huitième', words: ['dix-huitième', 'dix-huitièmes'], d: 18 },
          { word: 'dix-neuvième', words: ['dix-neuvième', 'dix-neuvièmes'], d: 19 },
          { word: 'vingtième', words: ['vingtième', 'vingtièmes'], d: 20 },
          { word: 'centième', words: ['centième', 'centièmes'], d: 100 },
          { word: 'millième', words: ['millième', 'millièmes'], d: 1000 },
        ];

        const POOLS = {
          facile: DENOM_WORDS.filter((e) => [2, 3, 4, 5, 10].includes(e.d)),
          moyen: DENOM_WORDS.filter((e) => e.d <= 20 || e.d === 100),
          difficile: DENOM_WORDS,
        };
        const resolvedLevel = level === 'mix' ? randItem(['facile', 'moyen', 'difficile']) : level;
        const pool = POOLS[resolvedLevel] || POOLS.moyen;

        // Numerator words, indexed by n − 1 (n ≤ 24, see maxN). Was 1–19 + « vingt, trente… »: 21 read « trente »
        const NUM_WORDS = [
          'un',
          'deux',
          'trois',
          'quatre',
          'cinq',
          'six',
          'sept',
          'huit',
          'neuf',
          'dix',
          'onze',
          'douze',
          'treize',
          'quatorze',
          'quinze',
          'seize',
          'dix-sept',
          'dix-huit',
          'dix-neuf',
          'vingt',
          'vingt et un',
          'vingt-deux',
          'vingt-trois',
          'vingt-quatre',
        ];

        const count = params.count ?? 6;
        const items = [];
        const usedKeys = new Set();

        for (let attempt = 0; attempt < count * 10 && items.length < count; attempt++) {
          const denomEntry = randItem(pool);
          const d = denomEntry.d;
          // Numerator: 1 to d-1 for proper fractions; for facile keep small
          const maxN = resolvedLevel === 'facile' ? Math.min(d - 1, 9) : Math.min(d - 1, 24);
          if (maxN < 1) continue;
          const n = rand(1, maxN);
          const key = `${n}/${d}`;
          if (usedKeys.has(key)) continue;
          usedKeys.add(key);

          const nWord = NUM_WORDS[n - 1];
          if (!nWord) continue; // no word for this n
          const dWord = n > 1 ? denomEntry.words[denomEntry.words.length - 1] : denomEntry.words[0];
          // Special case: "demi" → "deux demis" not "deux demi"
          const text = `${nWord} ${dWord}`;
          items.push({ text, answer: key });
        }

        // Shuffle and pick one for this round
        const item = randItem(items.length ? items : [{ text: 'cinq dixièmes', answer: '5/10' }]);

        return {
          type: 'fraction-check',
          operation: item.text,
          answers: [item.answer],
        };
      },
    },

    // conversionDenominateur: Vrai ou Faux — is this fraction equivalence correct?
    // Shows a/b = (a*k)/(b*k) or a deliberate wrong version.
    // params: level ('simple'|'medium'|'hard'), count (5)
    // fractionDessin: a ± b with a drawing (type fraction-op — strips, pies or a number line)
    // params: mode (same | multiple: one denominator a multiple of the other | coprime: both change, 1/2 + 1/3),
    // op (add | sub | mixed), model (bande | disque | droite | mixte), maxDen, overOne (a sum may pass 1),
    // askDen (step 1 asks the common denominator too), cut (false: no dashed re-cut lines on the drawing)
    fractionDessin: {
      generate(params = {}) {
        const mode = params.mode ?? 'same';
        const maxDen = params.maxDen ?? { same: 10, multiple: 12, coprime: 15 }[mode];
        const gcd = (x, y) => (y ? gcd(y, x % y) : x);
        const pairs = [];
        for (let x = 2; x <= maxDen; x++)
          for (let y = 2; y <= maxDen; y++)
            if (
              mode === 'same'
                ? x === y
                : mode === 'multiple'
                  ? y > x && y % x === 0
                  : x < y && gcd(x, y) === 1 && x * y <= maxDen
            )
              pairs.push([x, y]);
        let fo;
        for (let tries = 0; !fo && tries < 500; tries++) {
          const sub = params.op === 'sub' || (params.op === 'mixed' && Math.random() < 0.5);
          const [x, y] = shuffle(randItem(pairs));
          const D = (x * y) / gcd(x, y);
          const an = rand(1, x - 1),
            bn = rand(1, y - 1);
          // a fraction to convert as pupils meet it: 1/4, not 3/12
          if (mode !== 'same' && (gcd(an, x) > 1 || gcd(bn, y) > 1)) continue;
          const A = (an * D) / x,
            B = (bn * D) / y;
          const R = sub ? A - B : A + B;
          if (R < 1 || (!sub && R > (params.overOne ? 2 * D - 1 : D))) continue;
          fo = { a: `${an}/${x}`, b: `${bn}/${y}`, op: sub ? '−' : '+' };
        }
        fo.model = params.model === 'mixte' ? randItem(['bande', 'disque', 'droite']) : params.model || 'bande';
        if (params.cut === false) fo.cut = false;
        if (params.askDen) fo.askDen = true;
        const sub = fo.op === '−';
        const body = [
          mode === 'same' && 'Les parts ont la même taille.',
          sub ? 'Retire la deuxième fraction de la première.' : 'Assemble les deux fractions.',
          params.cut === false && 'Le dessin ne montre pas les nouvelles parts : trouve-les par le calcul.',
        ]
          .filter(Boolean)
          .join(' ');
        return {
          type: 'fraction-op',
          title: sub ? 'Soustrais les fractions' : 'Additionne les fractions',
          body,
          fo,
        };
      },
    },

    // fractionsEquivalentes: « 1/2 = ?/4 » — fraction-check with one box of the answer given
    // params: ask (agrandir: 1/2 = ?/4 | simplifier: 2/4 = ?/2 | denominateur: 1/2 = 2/? | mixte),
    // visual (compte: both drawings shaded | coupe: the second one only cut — not for denominateur,
    // its cuts are the answer | aucun), model (disque | bande | mixte), maxDen (12, 30 without drawing)
    fractionsEquivalentes: {
      generate(params = {}) {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        const gcd = (x, y) => (y ? gcd(y, x % y) : x);
        const visual = params.visual ?? 'compte';
        const maxDen = params.maxDen ?? (visual === 'aucun' ? 30 : 12);
        const asks = visual === 'coupe' ? ['agrandir', 'simplifier'] : ['agrandir', 'simplifier', 'denominateur'];
        const ask = !params.ask || params.ask === 'mixte' ? randItem(asks) : params.ask;
        // n/d in lowest terms, k ≥ 2 so that the other fraction n·k / d·k really changes
        const pool = [];
        for (let d = 2; d * 2 <= maxDen; d++)
          for (let n = 1; n < d; n++)
            if (gcd(n, d) === 1) for (let k = 2; d * k <= maxDen && k <= 10; k++) pool.push([n, d, k]);
        const [n, d, k] = randItem(pool);
        const [[ln, ld], [rn, rd]] =
          ask === 'simplifier'
            ? [
                [n * k, d * k],
                [n, d],
              ]
            : [
                [n, d],
                [n * k, d * k],
              ];
        const out = {
          type: 'fraction-check',
          title: 'Complète la fraction égale',
          operation: frac(ln, ld),
          given: ask === 'denominateur' ? [String(rn), null] : [null, String(rd)],
          answers: [`${rn}/${rd}`],
        };
        if (visual !== 'aucun') {
          const model = params.model === 'mixte' ? randItem(['disque', 'bande']) : params.model || 'disque';
          const shade = visual === 'coupe' && ask !== 'denominateur' ? 0 : rn;
          out.svg = { gen: 'fractionEquivSvg', par: { n: ln, d: ld, N: shade, D: rd, model } };
          out.body = shade ? 'Les deux dessins sont coloriés pareil.' : 'Colorie dans ta tête la même part.';
        }
        return out;
      },
    },

    // murFractions: fraction-wall — fill the track under a target bar n/d (drawn to scale) with unit pieces
    //   1/den (each drawn at its true length) until it is exactly as long. mode une: with one kind of piece
    //   (« avec des quarts »), then write n/d = ?/D; libre: any pieces of the tray; deux: exactly two kinds
    //   of pieces (3/4 = 1/2 + 1/4); moins: the target written big (6/8), the fewest pieces possible.
    //   params: mode, dens ([2, 4, 8]: the pieces that exist at this level)
    murFractions: {
      generate(params = {}) {
        const mode = params.mode || randItem(['une', 'libre', 'deux', 'moins']);
        const dens = params.dens || [2, 4, 8];
        const gcd = (x, y) => (y ? gcd(y, x % y) : x);
        const lcm = (a, b) => (a * b) / gcd(a, b);
        const L = dens.reduce(lcm, 1);
        const NAMES = {
          2: 'demis',
          3: 'tiers',
          4: 'quarts',
          5: 'cinquièmes',
          6: 'sixièmes',
          8: 'huitièmes',
          10: 'dixièmes',
          12: 'douzièmes',
        };
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        // fewest pieces of the tray making `t` L-ths, and one such list (coin change)
        const fewest = (t, tray) => {
          const best = new Array(t + 1).fill(null);
          best[0] = [];
          for (let x = 1; x <= t; x++)
            for (const den of tray) {
              const v = L / den;
              if (v <= x && best[x - v] && (!best[x] || best[x - v].length + 1 < best[x].length))
                best[x] = [...best[x - v], den];
            }
          return best[t];
        };
        for (let tries = 0; tries < 500; tries++) {
          const d = randItem(dens.filter((x) => x < L || dens.length === 1));
          const n = rand(1, d - 1);
          if (gcd(n, d) !== 1) continue;
          const t = (n * L) / d; // the target in L-ths
          if (mode === 'une') {
            const D = randItem(dens.filter((x) => x > d && x % d === 0));
            if (!D) continue;
            const others = shuffle(dens.filter((x) => x !== D && t % (L / x) !== 0));
            const tray = shuffle([
              D,
              ...others.slice(0, 1),
              ...shuffle(dens.filter((x) => x !== D && !others.includes(x))).slice(0, 1),
            ]);
            return {
              type: 'fraction-wall',
              title: `Fais ${frac(n, d)} avec des ${NAMES[D]}`,
              body: '<p>Pose des pièces <strong>pareilles</strong> jusqu’à ce que ta barre soit aussi longue.</p>',
              fw: { target: `${n}/${d}`, pieces: tray, use: [D], askDen: D, solution: Array((n * D) / d).fill(D) },
            };
          }
          if (mode === 'libre') {
            const tray = shuffle(dens).slice(0, Math.min(4, dens.length));
            const sol = fewest(t, tray);
            if (!sol || sol.length < 2) continue;
            return {
              type: 'fraction-wall',
              title: `Fais ${frac(n, d)} avec les pièces que tu veux`,
              body: '<p>Ta barre doit être <strong>exactement</strong> aussi longue.</p>',
              fw: { target: `${n}/${d}`, pieces: tray, solution: sol },
            };
          }
          if (mode === 'deux') {
            // a solution with exactly two kinds: a pieces of x and b pieces of y
            const tray = shuffle(dens).slice(0, Math.min(4, dens.length));
            const sols = [];
            for (const x of tray)
              for (const y of tray)
                if (x < y)
                  for (let a = 1; a * (L / x) < t; a++) {
                    const rest = t - a * (L / x);
                    if (rest % (L / y) === 0) sols.push([...Array(a).fill(x), ...Array(rest / (L / y)).fill(y)]);
                  }
            if (!sols.length) continue;
            return {
              type: 'fraction-wall',
              title: `Fais ${frac(n, d)} avec <strong>deux sortes</strong> de pièces`,
              body: '<p>Utilise deux sortes de pièces, pas plus, pas moins.</p>',
              fw: { target: `${n}/${d}`, pieces: tray, kinds: 2, solution: randItem(sols) },
            };
          }
          // moins: the target written with a big denominator, the fewest pieces of the tray
          const k = randItem(dens.filter((x) => x > d && x % d === 0).map((x) => x / d));
          if (!k) continue;
          const tray = shuffle(dens).slice(0, Math.min(4, dens.length));
          if (!tray.includes(d * k)) continue;
          const sol = fewest(t, tray);
          if (!sol || sol.length >= n * k) continue; // fewer than with the pieces of its own name
          return {
            type: 'fraction-wall',
            title: `Fais ${frac(n * k, d * k)} avec le <strong>moins de pièces</strong> possible`,
            body: `<p>Tu peux le faire en <strong>${sol.length}</strong> pièce${sol.length > 1 ? 's' : ''}.</p>`,
            fw: { target: `${n * k}/${d * k}`, pieces: tray, fewest: sol.length, solution: sol },
          };
        }
        throw new Error('murFractions: no target for these pieces');
      },
    },

    // longueurFraction: fraction-check (CE2 « partager une unité de longueur », CM2 « exprimer une longueur à l'aide
    //   d'une fraction ») — the unit u drawn as a strip cut in d equal parts, a segment AB drawn under a scale of
    //   d-ths from 0: how long is AB, in u? The denominator is given (the parts of u). params: dens ([2, 3, 4, 5, 6,
    //   8, 10]), max (3: AB ≤ 3 u), whole (false: never a whole number of u)
    longueurFraction: {
      generate(params = {}) {
        const d = randItem(params.dens || [2, 3, 4, 5, 6, 8, 10]);
        const maxU = params.max ?? 3;
        let n;
        do n = rand(1, d * maxU - 1);
        while (!params.whole && n % d === 0);
        const units = Math.ceil(n / d);
        const S = Math.max(6, Math.round(96 / d)); // one part, in px
        const U = S * d;
        const X0 = 14;
        const W = X0 + Math.max(units, 1) * U + 16;
        let svg = '';
        // the unit, cut in d parts
        svg += `<g data-unit data-w="${U}" data-d="${d}">`;
        for (let i = 0; i < d; i++)
          svg += `<rect x="${X0 + i * S}" y="6" width="${S}" height="12" fill="${i % 2 ? '#fde68a' : '#facc15'}" stroke="var(--ct)" stroke-width="1"/>`;
        svg += `</g><text x="${X0 + U + 6}" y="16" font-size="11" fill="var(--ct)" font-style="italic">u</text>`;
        // the scale: a tick every part, a long one and a number every unit
        const y0 = 52;
        svg += `<line x1="${X0}" y1="${y0}" x2="${X0 + units * U}" y2="${y0}" stroke="var(--ct)" stroke-width="1"/>`;
        for (let i = 0; i <= units * d; i++) {
          const x = X0 + i * S;
          const big = i % d === 0;
          svg += `<line x1="${x}" y1="${y0 - (big ? 6 : 3)}" x2="${x}" y2="${y0 + (big ? 6 : 3)}" stroke="var(--ct)" stroke-width="${big ? 1.4 : 0.8}"/>`;
          if (big)
            svg += `<text x="${x}" y="${y0 + 17}" font-size="10" text-anchor="middle" fill="var(--ct)">${i / d}</text>`;
        }
        // AB
        const xB = X0 + n * S;
        svg +=
          `<line data-seg data-w="${n * S}" x1="${X0}" y1="${y0 - 14}" x2="${xB}" y2="${y0 - 14}" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>` +
          `<text x="${X0}" y="${y0 - 20}" font-size="10" text-anchor="middle" fill="#2563eb" font-weight="700">A</text>` +
          `<text x="${xB}" y="${y0 - 20}" font-size="10" text-anchor="middle" fill="#2563eb" font-weight="700">B</text>`;
        const H = y0 + 24;
        return {
          type: 'fraction-check',
          title: 'Quelle est la longueur de AB, avec l’unité u ?',
          body:
            `<div style="display:flex;justify-content:center"><svg viewBox="0 0 ${W} ${H}" width="${Math.round(W * 1.8)}" height="${Math.round(H * 1.8)}" style="max-width:100%;height:auto" role="img" aria-label="L’unité u partagée en ${d} parts égales et le segment AB">${svg}</svg></div>` +
            `<p style="text-align:center">L’unité u est partagée en <strong>${d}</strong> parts égales.</p>`,
          operation: 'AB',
          given: [null, String(d)],
          answers: [`${n}/${d}`],
        };
      },
    },

    // decimauxEgaux: tile-select (CM1–CM2 « nombres décimaux égaux ») — tap every writing equal to a decimal:
    //   zeros added at the end, a decimal fraction, « entier + fractions » — among the usual traps: a zero slipped
    //   after the comma (2,05), the comma moved (25, 0,25), the digits swapped, the wrong power of ten (25/100).
    //   params: decimals (2: the target has 1 or 2 decimals; 3 → up to 3), maxInt (9), count (6)
    decimauxEgaux: {
      generate(params = {}) {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        const maxDec = params.decimals ?? 2;
        const count = params.count ?? 6;
        const fr = (str) => str.replace('.', ',');
        for (let tries = 0; tries < 200; tries++) {
          const k = rand(1, Math.max(1, maxDec - 1)); // decimals of the target, room left for one more zero
          const a = rand(0, params.maxInt ?? 9);
          let digits = Array.from({ length: k }, () => rand(0, 9));
          digits[k - 1] = rand(1, 9);
          if (k > 1 && digits.every((d) => d === digits[0])) continue;
          const dec = digits.join('');
          const target = `${a},${dec}`;
          const whole = Number(`${a}${dec}`);
          const P = 10 ** k;
          const parts = digits.map((d, i) => (d ? frac(d, 10 ** (i + 1)) : null)).filter(Boolean);
          const right = [
            `${target}0`,
            ...(k + 2 <= maxDec + 1 ? [`${target}00`] : []),
            frac(whole, P),
            frac(whole * 10, P * 10),
            ...(a ? [`${a} + ${parts.join(' + ')}`] : []),
          ];
          const wrong = [
            `${a},0${dec}`,
            fr(String(whole)),
            frac(whole, P * 10),
            ...(a ? [`${a} + ${frac(Number(dec), P * 10)}`] : []),
            ...(k > 1 ? [`${a},${[...dec].reverse().join('')}`] : [`0,${a}${dec}`]),
          ];
          const nRight = Math.min(right.length, rand(2, 3));
          const pick = [
            ...shuffle(right)
              .slice(0, nRight)
              .map((t) => ({ t, ok: true })),
            ...shuffle(wrong)
              .slice(0, count - nRight)
              .map((t) => ({ t, ok: false })),
          ];
          if (new Set(pick.map((p) => p.t)).size !== pick.length || pick.length < 4) continue;
          const order = shuffle(pick);
          return {
            type: 'tile-select',
            title: `Clique sur tous les nombres égaux à <strong>${target}</strong>.`,
            tiles: order.map((p) => p.t),
            tileAnswers: order.map((p, i) => (p.ok ? i : -1)).filter((i) => i >= 0),
          };
        }
        throw new Error('decimauxEgaux: no draw');
      },
    },

    // placerFractionEgale: number-line (place) — the line is cut in d-ths, the fraction to place is written
    //   with another denominator: équivalente « Place 6/8 » on a line in quarts (it lands on 3/4), entier
    //   « Place 12/4 » on a line in quarts from 0 to max (it lands on the whole number 3). Placing it is
    //   seeing the equality. écrire (fraction-check): « 3 = ?/4 ». params: kind ('équivalente' | 'entier' |
    //   'écrire'; random among the first two), dens ([2, 3, 4, 5, 6]: the
    //   line's cuts), max (2: wholes on the line; entier: 3–4)
    placerFractionEgale: {
      generate(params = {}) {
        const kind = params.kind || randItem(['équivalente', 'entier']);
        const d = randItem(params.dens || [2, 3, 4, 5, 6]);
        // écrire: « 3 = ?/4 » (fraction-check), one whole is d/d
        if (kind === 'écrire') {
          const w = rand(2, params.max ?? 5);
          return {
            type: 'fraction-check',
            title: 'Écris le nombre entier en fraction',
            operation: String(w),
            given: [null, String(d)],
            body: `<p>Rappel\u00a0: 1 = <span class="frac"><span class="fn">${d}</span><span class="fd">${d}</span></span>.</p>`,
            answers: [`${w * d}/${d}`],
          };
        }
        const PARTS = {
          2: 'demis',
          3: 'tiers',
          4: 'quarts',
          5: 'cinquièmes',
          6: 'sixièmes',
          8: 'huitièmes',
          10: 'dixièmes',
        };
        const max = params.max ?? (kind === 'entier' ? rand(3, 4) : 2);
        const k = rand(2, kind === 'entier' ? 3 : 4);
        let n;
        if (kind === 'entier')
          n = d * rand(1, max); // a whole number of wholes
        else
          do n = rand(1, d * max - 1);
          while (n % d === 0);
        return {
          type: 'number-line',
          title: `La droite est graduée en ${PARTS[d] || `${d}es`}.`,
          body:
            kind === 'entier'
              ? '<p>Sur quel nombre entier tombe la fraction\u00a0?</p>'
              : `<p>La fraction n’est pas écrite en ${PARTS[d] || `${d}es`}\u00a0: trouve la fraction égale.</p>`,
          nl: { mode: 'place', min: 0, max, step: 1, subdivisions: d, value: null, label: 'A' },
          answers: [`${n * k}/${d * k}`],
        };
      },
    },

    // trouverFractionsEgales: « Clique sur les fractions égales à 1/2 » — 6 tiles, 2 or 3 of them n·k / d·k,
    // the others common mistakes: the same number added to both (2/3), only one term multiplied (1/4, 2/2),
    // one term off by 1 (3/4 for 2/4). params: maxDen (24)
    trouverFractionsEgales: {
      generate(params = {}) {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        const gcd = (x, y) => (y ? gcd(y, x % y) : x);
        const maxDen = params.maxDen ?? 24;
        const targets = [];
        for (let d = 2; d * 4 <= maxDen; d++) for (let n = 1; n < d; n++) if (gcd(n, d) === 1) targets.push([n, d]);
        const [n, d] = randItem(targets);
        const ks = shuffle(Array.from({ length: Math.floor(maxDen / d) - 1 }, (_, i) => i + 2));
        const good = ks.slice(0, rand(2, 3)).map((k) => [n * k, d * k]);
        const wrong = [];
        for (let j = 1; j <= 3; j++) wrong.push([n + j, d + j]);
        for (const [gn, gd] of good) wrong.push([gn + 1, gd], [gn, gd + 1], [gn - 1, gd], [n, gd], [gn, d]);
        const seen = new Set(good.map(String));
        const bad = shuffle(wrong).filter(([a, b]) => {
          if (a < 1 || a * d === b * n || seen.has(String([a, b]))) return false;
          seen.add(String([a, b]));
          return true;
        });
        const tiles = shuffle([
          ...good.map((f) => ({ f, ok: true })),
          ...bad.slice(0, 6 - good.length).map((f) => ({ f, ok: false })),
        ]);
        return {
          type: 'tile-select',
          title: `Clique sur les fractions égales à ${n}/${d}`,
          tiles: tiles.map((t) => frac(...t.f)),
          tileAnswers: tiles.map((t, i) => (t.ok ? i : -1)).filter((i) => i >= 0),
        };
      },
    },

    // fractionVersDecimal: a fraction that is not a whole number, as a decimal — 3/2 = 1,5, 7/4 = 1,75
    // params: mode (direct: 3/2 = ? | etape: 3/4 = ?/100 = ? | inverse: 1,5 = ?/2 | mixte),
    // dens ([2, 4, 5]), maxInt (2: the value stays under 2), hint (body « 1/4 = 0,25 »)
    fractionVersDecimal: {
      generate(params = {}) {
        const frac = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        const dec = (v) => String(+v.toFixed(3)).replace('.', ',');
        const mode = !params.mode || params.mode === 'mixte' ? randItem(['direct', 'etape', 'inverse']) : params.mode;
        const d = randItem(params.dens ?? [2, 4, 5]);
        let n;
        do n = rand(1, (params.maxInt ?? 2) * d - 1);
        while (n % d === 0);
        const v = dec(n / d);
        if (mode === 'inverse')
          return {
            type: 'number-check',
            title: 'Retrouve la fraction',
            operation: `${v} = ?/${d}`,
            answers: [String(n)],
          };
        const out = { type: 'number-check', title: 'Écris en nombre décimal', answers: [v] };
        if (mode === 'etape') {
          const D = [10, 100, 1000].find((p) => (n * p) % d === 0);
          out.operation = `&frac(${n},${d}) = ?/${D} = ?`;
          out.answers = [String((n * D) / d), v];
        } else out.operation = `&frac(${n},${d}) = ?`;
        if (params.hint) out.body = `${frac(1, d)} = ${dec(1 / d)}`;
        return out;
      },
    },

    // fractionAdditionMatching: match addition of fractions to their result
    // params: mode ('same'|'different'|'mixed'), pairs (4)
    fractionAdditionMatching: {
      generate(params = {}) {
        const mode = params.mode ?? 'same';
        const pairCount = params.pairs ?? 4;
        const op = params.op ?? 'add'; // 'add' | 'mixed' (add+sub)

        const frac = (n, d) =>
          `<span class="frac" style="font-size:1rem"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;

        const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
        const simplify = (n, d) => {
          const g = gcd(Math.abs(n), d);
          return [n / g, d / g];
        };

        const generated = [];
        let attempts = 0;

        while (generated.length < pairCount && attempts < pairCount * 30) {
          attempts++;
          let left, result;
          const useOp = op === 'mixed' ? (Math.random() < 0.5 ? '+' : '−') : '+';

          if (mode === 'same') {
            // Same denominator: a/d ± b/d = (a±b)/d
            const d = rand(2, 8);
            const a = rand(1, d - 1);
            const b = rand(1, d - 1);
            const rn = useOp === '+' ? a + b : a - b;
            if (rn <= 0 || rn > d * 2) continue;
            const [sn, sd] = simplify(rn, d);
            left = `${frac(a, d)} ${useOp} ${frac(b, d)}`;
            result = sd === 1 ? `${sn}` : frac(sn, sd);
          } else {
            // Different denominators: a/d1 ± b/d2 — d2 is a multiple of d1
            const d1 = rand(2, 5);
            const mult = rand(2, 4);
            const d2 = d1 * mult;
            const a = rand(1, d1 - 1);
            const b = rand(1, d2 - 1);
            const lcm = d2; // d2 is already the common denom
            const an = a * mult;
            const rn = useOp === '+' ? an + b : an - b;
            if (rn <= 0) continue;
            const [sn, sd] = simplify(rn, lcm);
            left = `${frac(a, d1)} ${useOp} ${frac(b, d2)}`;
            result = sd === 1 ? `${sn}` : frac(sn, sd);
          }

          // Avoid duplicates
          if (generated.some((g) => g.left === left)) continue;
          generated.push({ left, result });
        }

        if (generated.length < pairCount) return null; // retry

        const rightOrder = shuffle(Array.from({ length: pairCount }, (_, i) => i));
        const answers = generated.map((_, li) => rightOrder.indexOf(li));

        return {
          type: 'matching',
          pairs: {
            left: generated.map((g) => g.left),
            right: rightOrder.map((ri) => generated[ri].result),
            answers,
          },
        };
      },
    },

    conversionDenominateur: {
      generate(params = {}) {
        const frac = (n, d) =>
          `<span class="frac" style="font-size:1.1rem"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
        const level = params.level ?? 'simple';
        const count = params.count ?? 5;

        // Denominator pairs per level: [from, to] — always multiples
        const pairs = {
          simple: [
            [2, 4],
            [2, 6],
            [2, 8],
            [3, 6],
            [3, 9],
            [4, 8],
            [5, 10],
            [2, 10],
          ],
          medium: [
            [3, 12],
            [4, 12],
            [5, 15],
            [5, 20],
            [6, 12],
            [4, 16],
            [3, 15],
            [6, 18],
          ],
          hard: [
            [4, 20],
            [6, 24],
            [7, 14],
            [8, 24],
            [9, 27],
            [5, 25],
            [6, 30],
            [8, 32],
          ],
        };
        pairs.mix = [...pairs.simple, ...pairs.medium, ...pairs.hard];
        const pool = pairs[level] ?? pairs.simple;

        const statements = [];
        let attempts = 0;
        while (statements.length < count && attempts < count * 15) {
          attempts++;
          const [d1, d2] = pool[Math.floor(Math.random() * pool.length)];
          const k = d2 / d1;
          const a = rand(1, d1 - 1); // numerator < denominator (proper fraction)
          const isTrue = Math.random() < 0.5;

          let n2;
          if (isTrue) {
            n2 = a * k; // correct conversion
          } else {
            // Wrong: off by 1 in numerator, or multiply denominator but not numerator
            const mistake = Math.random() < 0.5 ? 1 : -1;
            n2 = a * k + mistake;
            if (n2 <= 0 || n2 === a * k) n2 = a * k + 1;
          }

          // Avoid duplicates
          const text = `${frac(a, d1)} = ${frac(n2, d2)}`;
          if (statements.some((s) => s.text === text)) continue;

          statements.push({ text, answer: isTrue });
        }

        return { type: 'true-false', statements };
      },
    },

    // fractionHistoire: a ± b told as a story (type fraction-op): two children eat a pizza / a chocolate bar
    //   or walk a path, the drawing is that pizza, bar or path. kind ensemble (two parts: how much
    //   together? a + b), reste (one part eaten or walked: how much is left? the whole d/d − a),
    //   encore (a part left, someone eats some more: how much is still left? a − b).
    //   params: kinds (['ensemble', 'reste', 'encore']), contexts (['pizza', 'chocolat', 'chemin']),
    //   mode (same | multiple: one denominator a multiple of the other, not for reste), maxDen (10)
    fractionHistoire: {
      generate(params = {}) {
        const kind = randItem(params.kinds || ['ensemble', 'reste', 'encore']);
        const ctx = randItem(params.contexts || Object.keys(FRAC_STORIES));
        const S = FRAC_STORIES[ctx];
        const mode = kind === 'reste' ? 'same' : params.mode || 'same';
        const maxDen = params.maxDen ?? 10;
        const [[k1, p1], [k2]] = shuffle(FRAC_KIDS).slice(0, 2);
        const gcd = (x, y) => (y ? gcd(y, x % y) : x);
        for (let tries = 0; tries < 500; tries++) {
          const d = rand(3, maxDen);
          // multiple: the second denominator divides the first (1/4 and 3/8), the first fraction irreducible
          const e = mode === 'multiple' ? randItem([2, 3, 4, 5].filter((q) => q < d && d % q === 0)) : d;
          if (!e) continue;
          const an = rand(1, d - 1);
          const bn = rand(1, e - 1);
          if (mode === 'multiple' && gcd(bn, e) > 1) continue;
          const B = (bn * d) / e;
          const W = (x) => `<strong>${x}</strong>`;
          let story, question, fo;
          if (kind === 'ensemble') {
            if (an + B > d) continue;
            // one walker on a path (morning, afternoon); two children share a pizza or a bar
            story =
              ctx === 'chemin'
                ? `Le matin, ${k1} ${S.did} ${W(fracHtml(an, d))} ${S.of}. L’après-midi, ${p1} ${S.did} ${W(fracHtml(bn, e))} ${S.of}.`
                : `${k1} ${S.did} ${W(fracHtml(an, d))} ${S.of}. ${k2} ${S.did} ${W(fracHtml(bn, e))} ${S.of}.`;
            question =
              ctx === 'chemin'
                ? `Quelle part du chemin ${k1} a-t-${p1} ${S.done} dans la journée\u00a0?`
                : `Quelle part ${S.of} ont-ils ${S.done} à eux deux\u00a0?`;
            fo = { a: `${an}/${d}`, b: `${bn}/${e}`, op: '+' };
          } else if (kind === 'reste') {
            story = `${k1} ${S.did} ${W(fracHtml(an, d))} ${S.of}.`;
            question =
              ctx === 'chemin'
                ? `Quelle part du chemin lui reste-t-il à parcourir\u00a0?`
                : `Quelle part ${S.of} reste-t-il\u00a0?`;
            fo = { a: `${d}/${d}`, b: `${an}/${d}`, op: '−' };
          } else {
            if (an - B < 1) continue;
            story =
              ctx === 'chemin'
                ? `Il reste à ${k1} ${W(fracHtml(an, d))} du chemin à parcourir. ${p1 === 'elle' ? 'Elle' : 'Il'} ${S.did} encore ${W(fracHtml(bn, e))} du chemin.`
                : `Il reste ${W(fracHtml(an, d))} ${S.of}. ${k2} en ${S.did} ${W(fracHtml(bn, e))}.`;
            question =
              ctx === 'chemin'
                ? 'Quelle part du chemin lui reste-t-il à parcourir\u00a0?'
                : `Quelle part ${S.of} reste-t-il maintenant\u00a0?`;
            fo = { a: `${an}/${d}`, b: `${bn}/${e}`, op: '−' };
          }
          fo.model = S.model;
          return {
            type: 'fraction-op',
            title: question,
            // the story is the statement: read at full size (the type shows its body small and grey)
            body:
              '<div class="text-lg text-content-default">' +
              `<p><span aria-hidden="true">${S.emoji}</span> ${story}</p>` +
              (kind === 'reste' ? `<p>Le tout, c’est ${fracHtml(d, d)} ${S.of}.</p>` : '') +
              '</div>',
            fo,
          };
        }
        throw new Error('fractionHistoire: no story');
      },
    },
  };

  // encadrerFraction (CM2, bounding): « ? < 17/5 < ? » between two consecutive whole numbers; the fraction
  // is never whole. params: dens ([2, 3, 4, 5, 6, 8, 10]), maxWhole (9)
  generators.encadrerFraction = {
    generate(params = {}) {
      const d = randItem([].concat(params.dens ?? [2, 3, 4, 5, 6, 8, 10]));
      const whole = rand(1, params.maxWhole ?? 9);
      const n = whole * d + rand(1, d - 1);
      return {
        type: 'bounding',
        title: 'Entre quels nombres entiers\u00a0?',
        body: `Combien d’unités entières dans ${n}/${d}\u00a0? Pense à ${d}/${d} = 1.`,
        bounding: { number: `${n}/${d}`, answers: [String(whole), String(whole + 1)] },
      };
    },
  };

  // placerFractionDroite (CM2, number-line place): a fraction above 1 — written n/d or « entier + fraction »
  // (« 2 + 1/3 ») — on a line from 0 to `max` cut in d-ths. params: dens ([2, 3, 4, 5, 6]), max (4), mixed
  // (0.5: how often it is written entier + fraction)
  generators.placerFractionDroite = {
    generate(params = {}) {
      const d = randItem([].concat(params.dens ?? [2, 3, 4, 5, 6]));
      const max = params.max ?? 4;
      let n;
      do n = rand(d + 1, max * d - 1);
      while (n % d === 0);
      const mixed = Math.random() < (params.mixed ?? 0.5);
      const shown = mixed ? `${Math.floor(n / d)} + ${n % d}/${d}` : `${n}/${d}`;
      return {
        type: 'number-line',
        title: `Place ${shown} sur la droite graduée.`,
        body: `<p>Chaque unité est partagée en ${d} parts égales.</p>`,
        nl: { mode: 'place', min: 0, max, step: 1, subdivisions: d, value: null, label: 'A' },
        answers: [`${n}/${d}`],
      };
    },
  };

  // droiteDecimaux (CM2, number-line): decimals on a line. precision dixiemes: a line from k to k + 2, only
  // the whole numbers written, each unit cut in 10; centiemes: a zoom from 2,3 to 2,4 cut in 10; milliemes:
  // from 1,25 to 1,26 cut in 10. mode read (the number at point A), place (tap where it goes), estimate (a
  // line with its two ends only, from 0 to 1 or 0 to 10: tap roughly). params: precision, mode (or lists)
  const dec = (v, k) => String(Math.round(v * 10 ** k) / 10 ** k).replace('.', ',');
  generators.droiteDecimaux = {
    generate(params = {}) {
      const mode = randItem([].concat(params.mode ?? ['read', 'place']));
      if (mode === 'estimate') {
        const big = Math.random() < 0.5;
        const max = big ? 10 : 1;
        const value = big ? randItem([2.5, 7.5, 5, 1.5, 8.5, 3.5]) : randItem([0.5, 0.25, 0.75, 0.1, 0.9, 0.2, 0.8]);
        const shown = dec(value, 2);
        return {
          type: 'number-line',
          title: `Place ${shown} à peu près.`,
          body: '<p>Seuls les deux bouts sont écrits\u00a0: pense au milieu, au quart…</p>',
          nl: {
            mode: 'estimate',
            min: 0,
            max,
            step: max,
            subdivisions: 0,
            value: null,
            label: 'A',
            tolerance: max * 0.05,
          },
          answers: [shown],
        };
      }
      const precision = randItem([].concat(params.precision ?? ['dixiemes', 'centiemes', 'milliemes']));
      let min;
      let max;
      let step;
      let value;
      let k;
      if (precision === 'dixiemes') {
        min = rand(0, 8);
        max = min + 2;
        step = 1;
        k = 1;
        do value = min + rand(1, 19) / 10;
        while (Number.isInteger(Math.round(value * 10) / 10));
      } else if (precision === 'centiemes') {
        min = rand(0, 99) / 10;
        max = min + 0.1;
        step = 0.1;
        k = 2;
        value = min + rand(1, 9) / 100;
      } else {
        min = rand(0, 999) / 100;
        max = min + 0.01;
        step = 0.01;
        k = 3;
        value = min + rand(1, 9) / 1000;
      }
      const r = (x) => Math.round(x * 1e6) / 1e6;
      const shown = dec(value, k);
      return {
        type: 'number-line',
        title: mode === 'read' ? 'Quel nombre le point A indique-t-il\u00a0?' : `Place ${shown} sur la droite graduée.`,
        body:
          precision === 'dixiemes'
            ? '<p>Chaque unité est partagée en 10 parts égales.</p>'
            : `<p>Entre ${dec(min, k - 1)} et ${dec(max, k - 1)}, la droite est partagée en 10 parts égales.</p>`,
        nl: {
          mode,
          min: r(min),
          max: r(max),
          step,
          subdivisions: 10,
          value: mode === 'read' ? r(value) : null,
          label: 'A',
        },
        answers: [shown],
      };
    },
  };

  // droiteFractionsLire (CM2, number-line read): which fraction is point A? A line from 0 to `max`, each
  // unit cut in d; the answer in d-ths (« 7/4 »), below or above 1. params: dens ([2, 3, 4, 5, 6, 8, 10]), max (3)
  const NAMES = { 2: 'demis', 3: 'tiers', 4: 'quarts', 5: 'cinquièmes', 6: 'sixièmes', 8: 'huitièmes', 10: 'dixièmes' };
  generators.droiteFractionsLire = {
    generate(params = {}) {
      const d = randItem([].concat(params.dens ?? [2, 3, 4, 5, 6, 8, 10]));
      const max = params.max ?? 3;
      let n;
      do n = rand(1, max * d - 1);
      while (n % d === 0);
      return {
        type: 'number-line',
        title: 'Quelle fraction est au point A\u00a0?',
        body: `<p>Chaque unité est partagée en ${d} parts égales\u00a0: écris la fraction en ${NAMES[d] || `${d}es`}.</p>`,
        nl: { mode: 'read', min: 0, max, step: 1, subdivisions: d, value: n / d, label: 'A' },
        answers: [`${n}/${d}`],
      };
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = generators;
  else Object.assign((root.AppGenerators = root.AppGenerators || {}), generators);
})(typeof window !== 'undefined' ? window : globalThis);
