/**
 * Generators — Grandeurs et mesures — heure, durées, unités, lecture de tableaux, périmètres.
 * Browser: registers into window.AppGenerators (needs generators/_core.js first) · Node: module.exports
 */
(function (root) {
  const { rand, randItem, shuffle, TABLE_THEMES, tableHtml, tableValues } =
    typeof module !== 'undefined' && module.exports ? require('./_core.js') : root.GenCore;

  const generators = {
    // lireMesure: read a measuring jug (contenance), a scale dial (masse) or a thermometer — drawn by svg.js
    // (thermometerExerciseSvg, kind jug | dial | thermo). The value sits on a graduation; `between` keeps it
    // off the numbered ones so the pupil counts the small steps from the number below.
    // params: kind ('jug' | 'dial' | 'thermo'), scales [{ min (0), max, step, label, unit }], between (true),
    // body; thermo only: below (true: a temperature under 0 °C). A thermometer numbers itself (every 2 °C on
    // a range of 10 or less, every 5 °C otherwise, where a graduation falls), so its `label` is not used.
    lireMesure: {
      generate(params = {}) {
        const kind = ['dial', 'thermo'].includes(params.kind) ? params.kind : 'jug';
        const DEFAULT = {
          jug: { max: 1000, step: 50, label: 100, unit: 'mL' },
          dial: { max: 1000, step: 20, label: 100, unit: 'g' },
          thermo: { max: 30, step: 1, unit: '°C' },
        }[kind];
        const sc = { min: 0, ...(kind === 'thermo' && { unit: '°C' }), ...randItem(params.scales ?? [DEFAULT]) };
        if (kind === 'thermo') sc.label = sc.max - sc.min <= 10 ? 2 : 5;
        const k = (v) => Math.round(v * 1e6) / 1e6;
        const n = Math.round((sc.max - sc.min) / sc.step);
        // the thermometer numbers multiples of its label step, the jug and dial count from their min
        const onLabel = (v) => {
          const x = (kind === 'thermo' ? v : v - sc.min) / sc.label;
          return Math.abs(x - Math.round(x)) < 1e-6;
        };
        let all = Array.from({ length: n - 1 }, (_, i) => k(sc.min + (i + 1) * sc.step));
        if (kind === 'thermo' && params.below) all = all.filter((v) => v < 0);
        const off = all.filter((v) => !onLabel(v));
        const value = randItem((params.between ?? true) && off.length ? off : all);
        const step = `${String(sc.step).replace('.', ',')}\u00a0${sc.unit}`;
        const body =
          kind !== 'thermo'
            ? `<p>Regarde le nombre écrit juste avant, puis compte les petits traits : chacun vaut <strong>${step}</strong>.</p>`
            : value < 0
              ? `<p>Le liquide est sous le 0 : compte les traits <strong>en descendant depuis 0</strong>. Chacun vaut <strong>${step}</strong>. Écris le signe moins devant : -4 se lit « moins 4 ».</p>`
              : `<p>Regarde le nombre écrit juste en dessous, puis compte les petits traits : chacun vaut <strong>${step}</strong>.</p>`;
        return {
          type: 'thermometer',
          ...(params.title && { title: params.title }), // the series file names the instrument
          body: params.body ?? body,
          thermometer: {
            ...(kind !== 'thermo' && { kind }),
            min: sc.min,
            max: sc.max,
            step: sc.step,
            ...(kind !== 'thermo' && { label: sc.label }),
            unit: sc.unit,
            markers: [{ value }],
          },
          answers: [String(value).replace('.', ',')],
        };
      },
    },

    perimetreFormes: {
      generate: (params = {}) => {
        const shapes = ['square', 'rectangle', 'triangle'];
        const shape = shapes[rand(0, 2)];

        if (shape === 'square') {
          const side = rand(params.minSide ?? 3, params.maxSide ?? 12);
          return {
            type: 'number-check',
            title: 'Calcule le périmètre du carré (en cm)',
            svg: { gen: 'squareSvg', par: { size: 80, label: `${side} cm` } },
            answers: [String(4 * side)],
          };
        }

        if (shape === 'rectangle') {
          const w = rand(params.minW ?? 3, params.maxW ?? 14);
          let h = rand(params.minH ?? 2, params.maxH ?? 10);
          if (h === w) h = h < 10 ? h + 1 : h - 1;
          const maxSide = Math.max(w, h);
          const sc = 100 / maxSide;
          return {
            type: 'number-check',
            title: 'Calcule le périmètre du rectangle (en cm)',
            svg: {
              gen: 'rectangleSvg',
              par: { w: Math.round(w * sc), h: Math.round(h * sc), labelW: `${w} cm`, labelH: `${h} cm` },
            },
            answers: [String(2 * (w + h))],
          };
        }

        // Triangle: right triangle using Pythagorean triples
        const triples = [
          [3, 4, 5],
          [6, 8, 10],
          [5, 12, 13],
          [9, 12, 15],
        ];
        const [ta, tb, tc] = randItem(triples);
        const maxLeg = Math.max(ta, tb);
        const ps = 100 / maxLeg;
        return {
          type: 'number-check',
          title: 'Calcule le périmètre du triangle (en cm)',
          svg: {
            gen: 'triangleSvg',
            par: {
              pixA: Math.round(ta * ps),
              pixB: Math.round(tb * ps),
              labelA: `${ta} cm`,
              labelB: `${tb} cm`,
              labelC: `${tc} cm`,
            },
          },
          answers: [String(ta + tb + tc)],
        };
      },
    },

    // Clock: read analog clock
    // params: step (minute granularity: 60/30/15/5/1), minHour (1), maxHour (12)
    lireHeure: {
      generate(params = {}) {
        const step = params.step ?? 5;
        const minHour = params.minHour ?? 1;
        const maxHour = params.maxHour ?? 12;
        const hour = rand(minHour, maxHour);
        const totalSteps = Math.floor(60 / step);
        const minuteStep = rand(0, totalSteps - 1);
        const minute = minuteStep * step;
        const hStr = String(hour);
        const mStr = String(minute).padStart(2, '0');
        const hStr2 = String(hour).padStart(2, '0');
        return {
          type: 'clock',
          title: 'Quelle heure est-il ?',
          hour,
          minute,
          answers: [`${hStr}:${mStr}`, `${hStr2}:${mStr}`],
        };
      },
    },

    // heureEnMots (CP–CE2, story-steps build): an analog clock (numbers on the dial) → the time said in
    // words, built from pills: « Il est », « trois heures », « moins », « le quart ». Look-alikes: the hour
    // before or after (3:45 is « quatre heures moins le quart »), « et quart » / « le quart », « et demie » /
    // « et demi » (« midi et demi »). Midi or minuit: a ☀️ or a 🌙 beside the clock. params: step (60: o'clock
    // only, 30: and half past, 15: the quarters, 5), minutes (a list instead of step)
    heureEnMots: {
      generate(params = {}) {
        const step = params.step ?? 15;
        const minutes = [].concat(params.minutes ?? Array.from({ length: 60 / step }, (_, i) => i * step));
        const h = rand(1, 12);
        const m = randItem(minutes);
        const day = Math.random() < 0.5;
        const WORDS = [
          '',
          'une heure',
          'deux heures',
          'trois heures',
          'quatre heures',
          'cinq heures',
          'six heures',
          'sept heures',
          'huit heures',
          'neuf heures',
          'dix heures',
          'onze heures',
        ];
        const hourName = (k) => (k === 12 ? (day ? 'midi' : 'minuit') : WORDS[k]);
        const MIN = { 5: 'cinq', 10: 'dix', 20: 'vingt', 25: 'vingt-cinq' };
        const next = (h % 12) + 1;
        let said;
        let look;
        const prev = ((h + 10) % 12) + 1;
        // o'clock only (CP): the hours either side; otherwise the next hour and « et demie »
        if (m === 0)
          [said, look] = [
            [hourName(h)],
            minutes.length === 1 ? [hourName(next), hourName(prev)] : [hourName(next), 'et demie'],
          ];
        else if (m === 15)
          [said, look] = [
            [hourName(h), 'et quart'],
            [hourName(next), 'moins'],
          ];
        else if (m === 30) {
          const half = h === 12 ? 'et demi' : 'et demie';
          [said, look] = [
            [hourName(h), half],
            [hourName(next), half === 'et demi' ? 'et demie' : 'et demi'],
          ];
        } else if (m === 45)
          [said, look] = [
            [hourName(next), 'moins', 'le quart'],
            [hourName(h), 'et quart'],
          ];
        else if (m < 30)
          [said, look] = [
            [hourName(h), MIN[m]],
            [hourName(next), 'moins'],
          ];
        else
          [said, look] = [
            [hourName(next), 'moins', MIN[60 - m]],
            [hourName(h), 'et quart'],
          ];
        const pills = shuffle(['Il est', ...said, ...look.filter((x) => !said.includes(x))]);
        // the clock: numbers 1–12, the minute ticks, the hour hand short and thick, the minute hand long
        const C = 90;
        const at = (deg, r) => {
          const a = ((deg - 90) * Math.PI) / 180;
          return [Math.round((C + Math.cos(a) * r) * 10) / 10, Math.round((C + Math.sin(a) * r) * 10) / 10];
        };
        let svg = `<svg viewBox="0 0 180 180" width="180" height="180" class="max-w-[42vw] h-auto" role="img" aria-label="Une horloge"><circle cx="${C}" cy="${C}" r="86" fill="var(--sf, #fff)" stroke="var(--ct, #334155)" stroke-width="3"/>`;
        for (let k = 0; k < 60; k++) {
          const [x1, y1] = at(k * 6, k % 5 ? 80 : 76);
          const [x2, y2] = at(k * 6, 84);
          svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--cs, #64748b)" stroke-width="${k % 5 ? 1 : 2}"/>`;
        }
        for (let k = 1; k <= 12; k++) {
          const [x, y] = at(k * 30, 64);
          svg += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" font-family="system-ui,sans-serif" fill="var(--ct, #334155)">${k}</text>`;
        }
        const [hx, hy] = at(((h % 12) + m / 60) * 30, 42);
        const [mx, my] = at(m * 6, 70);
        svg += `<line data-hand="h" x1="${C}" y1="${C}" x2="${hx}" y2="${hy}" stroke="var(--ct, #334155)" stroke-width="7" stroke-linecap="round"/>`;
        svg += `<line data-hand="m" x1="${C}" y1="${C}" x2="${mx}" y2="${my}" stroke="var(--p, #2563eb)" stroke-width="4" stroke-linecap="round"/>`;
        svg += `<circle cx="${C}" cy="${C}" r="5" fill="var(--ct, #334155)"/></svg>`;
        const noon = h === 12 || next === 12 || (minutes.length === 1 && prev === 12);
        const sky = noon
          ? `<span class="text-4xl" role="img" aria-label="${day ? 'Le jour' : 'La nuit'}">${day ? '☀️' : '🌙'}</span>`
          : '';
        return {
          type: 'story-steps',
          title: 'Dis l’heure en mots',
          ss: {
            stages: [
              {
                html: `<div class="not-prose flex justify-center items-center gap-3">${svg}${sky}</div>`,
                ask: {
                  kind: 'build',
                  text: 'Quelle heure est-il ? Touche les étiquettes dans l’ordre.',
                  pills,
                  answers: [['Il est', ...said].join(' ')],
                  end: '.',
                  placeholder: 'Il est…',
                  hint: 'La petite aiguille montre l’heure, la grande les minutes. Après la demie, on dit « moins » avec l’heure suivante.',
                  done: '{}',
                },
              },
            ],
          },
        };
      },
    },

    // Matching: mini clock SVGs (left) ↔ French time labels (right)
    // params: step (5/15/30), pairs (default 4), clockSize (default 72)
    lireHeureMatching: {
      generate(params = {}) {
        const step = params.step ?? 5;
        const pairCount = params.pairs ?? 4;
        const size = params.clockSize ?? 72;

        const toFrench = (h, m) => {
          const h12 = h % 12 || 12;
          const hNext = (h12 % 12) + 1;
          const after = { 5: 'cinq', 10: 'dix', 15: 'et quart', 20: 'vingt', 25: 'vingt-cinq', 30: 'et demie' };
          const before = { 35: 'vingt-cinq', 40: 'vingt', 45: 'le quart', 50: 'dix', 55: 'cinq' };
          if (m === 0) return `${h12}h pile`;
          if (m <= 30) return `${h12}h ${after[m]}`;
          return `${hNext}h moins ${before[m]}`;
        };

        // Build pool of all (h, m) slots and pick pairCount unique ones
        const slotsPerHour = 60 / step;
        const total = 12 * slotsPerHour;
        const indices = shuffle(Array.from({ length: total }, (_, i) => i));
        const chosen = indices.slice(0, pairCount).map((idx) => ({
          h: Math.floor(idx / slotsPerHour) + 1,
          m: (idx % slotsPerHour) * step,
        }));

        // Shuffle right side independently
        const labels = chosen.map(({ h, m }) => toFrench(h, m));
        const rightOrder = shuffle(Array.from({ length: pairCount }, (_, i) => i));

        // answers[leftIdx] = rightIdx (position in shuffled right array)
        const answers = chosen.map((_, li) => rightOrder.indexOf(li));

        return {
          type: 'matching',
          pairs: {
            left: chosen.map(({ h, m }) => clockSvg(h, m, size)),
            right: rightOrder.map((ri) => labels[ri]),
            answers,
          },
        };
      },
    },

    // MCQ: compare two volumes expressed in different units
    // params: level ('moyen' | 'difficile'), equalProb (0.2)
    // moyen     — pairs among mL/cL/dL/L
    // difficile — adds hL
    comparerVolumes: {
      generate(params = {}) {
        const UNITS = {
          mL: { label: 'millilitre', plural: 'millilitres' },
          cL: { label: 'centilitre', plural: 'centilitres' },
          dL: { label: 'décilitre', plural: 'décilitres' },
          L: { label: 'litre', plural: 'litres' },
          hL: { label: 'hectolitre', plural: 'hectolitres' },
        };
        const PAIR_SETS = {
          moyen: [
            { u1: 'mL', u2: 'cL', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'cL', u2: 'dL', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'dL', u2: 'L', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'mL', u2: 'dL', factor: 100, v2Range: [1, 10], delta: 10 },
            { u1: 'cL', u2: 'L', factor: 100, v2Range: [1, 10], delta: 50 },
          ],
          difficile: [
            { u1: 'mL', u2: 'cL', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'cL', u2: 'dL', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'dL', u2: 'L', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'mL', u2: 'dL', factor: 100, v2Range: [1, 10], delta: 10 },
            { u1: 'cL', u2: 'L', factor: 100, v2Range: [1, 10], delta: 50 },
            { u1: 'mL', u2: 'L', factor: 1000, v2Range: [1, 5], delta: 100 },
            { u1: 'L', u2: 'hL', factor: 100, v2Range: [1, 10], delta: 50 },
            { u1: 'dL', u2: 'hL', factor: 1000, v2Range: [1, 3], delta: 100 },
          ],
        };

        const level = params.level ?? 'moyen';
        const pairs = PAIR_SETS[level] || PAIR_SETS.moyen;
        const pair = pairs[rand(0, pairs.length - 1)];
        const { u1, u2, factor, v2Range, delta } = pair;

        const v2 = rand(v2Range[0], v2Range[1]);
        const v1eq = v2 * factor;

        const isEqual = Math.random() < (params.equalProb ?? 0.2);
        let v1, answerIdx;
        if (isEqual) {
          v1 = v1eq;
          answerIdx = 2;
        } else if (Math.random() < 0.5) {
          v1 = v1eq + delta;
          answerIdx = 0;
        } else {
          v1 = v1eq - delta;
          if (v1 > 0) {
            answerIdx = 1;
          } else {
            v1 = v1eq + delta;
            answerIdx = 0;
          }
        }

        const fmt = (n, u) => `${n}\u202f${n === 1 ? UNITS[u].label : UNITS[u].plural}`;
        const A = fmt(v1, u1);
        const B = fmt(v2, u2);

        return {
          type: 'mcq',
          title: `Lequel est le plus grand, ${A} ou ${B}\u00a0?`,
          mcqChoices: [A, B, 'aucun\u00a0: les deux sont égaux'],
          mcqAnswer: answerIdx,
        };
      },
    },

    // mesurerObjets (CE1 « mesurer des longueurs à l'aide d'objets »): an object drawn above a row of units
    //   (cubes or paper clips), each unit drawn data-u with its x and width, the object data-obj with its own.
    //   mode 'compter' (number-check): the units are laid end to end from the object's start — how many?
    //   mode 'bien' (mcq): three rows measure the same object — one well, one starting after the end, one with
    //   gaps between the units: which row measures it well? params: mode ('compter' | 'bien', random), n ([3, 9]),
    //   units (['cubes', 'trombones'])
    mesurerObjets: {
      generate(params = {}) {
        const mode = params.mode || randItem(['compter', 'bien']);
        const [nMin, nMax] = params.n || [3, 9];
        const n = rand(nMin, nMax);
        const unit = randItem(params.units || ['cubes', 'trombones']);
        const OBJECTS = [
          ['le crayon', 'crayon'],
          ['le ruban', 'ruban'],
          ['la baguette', 'baguette'],
          ['le serpent', 'serpent'],
        ];
        const [name, kind] = randItem(OBJECTS);
        const U = 20;
        const X0 = 6;
        const len = n * U;
        const W = X0 + len + U + 10;
        // the object, from x to x + w, between y 4 and 22
        const object = (x, w) => {
          const g = (inner) => `<g data-obj data-x="${x}" data-w="${w}">${inner}</g>`;
          if (kind === 'crayon')
            return g(
              `<rect x="${x}" y="6" width="8" height="14" rx="2" fill="#f9a8d4" stroke="var(--ct)" stroke-width="1"/>` +
                `<rect x="${x + 8}" y="6" width="${w - 22}" height="14" fill="#facc15" stroke="var(--ct)" stroke-width="1"/>` +
                `<polygon points="${x + w - 14},6 ${x + w},13 ${x + w - 14},20" fill="#fde68a" stroke="var(--ct)" stroke-width="1" stroke-linejoin="round"/>`
            );
          if (kind === 'ruban')
            return g(
              `<rect x="${x}" y="8" width="${w}" height="10" fill="#c084fc" stroke="var(--ct)" stroke-width="1"/>`
            );
          if (kind === 'baguette')
            return g(
              `<rect x="${x}" y="9" width="${w}" height="8" rx="4" fill="#b45309" stroke="var(--ct)" stroke-width="1"/>`
            );
          return g(
            `<rect x="${x}" y="7" width="${w - 6}" height="12" rx="6" fill="#4ade80" stroke="var(--ct)" stroke-width="1"/>` +
              `<circle cx="${x + w - 8}" cy="11" r="1.6" fill="var(--ct)"/>`
          );
        };
        const one = (x) =>
          unit === 'cubes'
            ? `<rect data-u data-x="${x}" data-w="${U}" x="${x}" y="28" width="${U}" height="${U}" fill="${Math.round(x / U) % 2 ? '#60a5fa' : '#f87171'}" stroke="var(--ct)" stroke-width="1"/>`
            : `<g data-u data-x="${x}" data-w="${U}"><path d="M${x + 3} 31 h${U - 9} a5 5 0 0 1 0 10 h-${U - 11} a3 3 0 0 1 0 -6 h${U - 14}" fill="none" stroke="${Math.round(x / U) % 2 ? '#2563eb' : '#64748b'}" stroke-width="2" stroke-linecap="round"/></g>`;
        const row = (xs) => xs.map(one).join('');
        const svg = (inner, h, label) =>
          `<svg viewBox="0 0 ${W} ${h}" width="${Math.round(W * 2.4)}" height="${Math.round(h * 2.4)}" style="max-width:100%;height:auto" role="img" aria-label="${label}">${inner}</svg>`;
        const word = unit === 'cubes' ? 'cubes' : 'trombones';
        const starts = (k, gap = 0, from = X0) => Array.from({ length: k }, (_, i) => from + i * (U + gap));
        if (mode === 'compter') {
          return {
            type: 'number-check',
            bodyFirst: true,
            body: `<div style="display:flex;justify-content:center">${svg(object(X0, len) + row(starts(n)), U + 32, `${name} et des ${word} posés bout à bout`)}</div>`,
            operation: `${name[0].toUpperCase()}${name.slice(1).replace(/ /g, '__')}__mesure__?__${word}.`,
            answers: [String(n)],
          };
        }
        // bien: the right row, a row that starts half a unit late, a row with gaps (fewer units, reaching the end)
        const late = starts(n, 0, X0 + U / 2);
        const k = Math.max(2, n - Math.ceil(n / 3));
        const gap = Math.floor((len - k * U) / (k - 1));
        const rows = shuffle([
          { xs: starts(n), ok: true },
          { xs: late, ok: false },
          { xs: starts(k, gap), ok: false },
        ]);
        return {
          type: 'mcq',
          title: `Quelle rangée de ${word} mesure bien ${name} ?`,
          mcqChoices: rows.map(({ xs }) => svg(object(X0, len) + row(xs), U + 32, `${name} et une rangée de ${word}`)),
          mcqAnswer: rows.findIndex((r) => r.ok),
        };
      },
    },

    // MCQ: compare two lengths expressed in different units
    // params: level ('moyen' | 'difficile'), equalProb (0.2)
    // moyen  — pairs among cm/dm/m/km
    // difficile — adds mm, hm; more combinations
    comparerLongueurs: {
      generate(params = {}) {
        const UNITS = {
          mm: { label: 'millimètre', plural: 'millimètres' },
          cm: { label: 'centimètre', plural: 'centimètres' },
          dm: { label: 'décimètre', plural: 'décimètres' },
          m: { label: 'mètre', plural: 'mètres' },
          hm: { label: 'hectomètre', plural: 'hectomètres' },
          km: { label: 'kilomètre', plural: 'kilomètres' },
        };
        // Each pair: u1 is the "smaller" unit, u2 the "larger"; factor = how many u1 in 1 u2
        const PAIR_SETS = {
          moyen: [
            { u1: 'cm', u2: 'dm', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'dm', u2: 'm', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'cm', u2: 'm', factor: 100, v2Range: [1, 10], delta: 50 },
            { u1: 'm', u2: 'km', factor: 1000, v2Range: [1, 10], delta: 100 },
          ],
          difficile: [
            { u1: 'mm', u2: 'cm', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'mm', u2: 'dm', factor: 100, v2Range: [1, 10], delta: 10 },
            { u1: 'mm', u2: 'm', factor: 1000, v2Range: [1, 3], delta: 100 },
            { u1: 'cm', u2: 'dm', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'dm', u2: 'm', factor: 10, v2Range: [1, 20], delta: 5 },
            { u1: 'cm', u2: 'm', factor: 100, v2Range: [1, 10], delta: 50 },
            { u1: 'm', u2: 'hm', factor: 100, v2Range: [1, 10], delta: 50 },
            { u1: 'hm', u2: 'km', factor: 10, v2Range: [1, 10], delta: 5 },
            { u1: 'm', u2: 'km', factor: 1000, v2Range: [1, 10], delta: 100 },
          ],
        };

        const level = params.level ?? 'moyen';
        const pairs = PAIR_SETS[level] || PAIR_SETS.moyen;
        const pair = pairs[rand(0, pairs.length - 1)];
        const { u1, u2, factor, v2Range, delta } = pair;

        const v2 = rand(v2Range[0], v2Range[1]);
        const v1eq = v2 * factor; // value in u1 that equals v2 in u2

        const isEqual = Math.random() < (params.equalProb ?? 0.2);
        let v1, answerIdx;
        if (isEqual) {
          v1 = v1eq;
          answerIdx = 2;
        } else if (Math.random() < 0.5) {
          v1 = v1eq + delta; // u1 side is bigger
          answerIdx = 0;
        } else {
          v1 = v1eq - delta;
          if (v1 > 0) {
            answerIdx = 1; // u2 side is bigger
          } else {
            v1 = v1eq + delta; // fallback: u1 side
            answerIdx = 0;
          }
        }

        const fmt = (n, u) => `${n}\u202f${n === 1 ? UNITS[u].label : UNITS[u].plural}`;
        const A = fmt(v1, u1);
        const B = fmt(v2, u2);

        return {
          type: 'mcq',
          title: `Lequel est le plus grand, ${A} ou ${B}\u00a0?`,
          mcqChoices: [A, B, 'aucun\u00a0: les deux sont égaux'],
          mcqAnswer: answerIdx,
        };
      },
    },

    // unitesMesure: pick a random object, show its measurement, ask for the unit
    // params: units — array subset of ['mm','cm','m','km'] shown as tile choices
    unitesMesure: {
      generate(params = {}) {
        const units = params.units ?? ['cm', 'm'];

        const pool = {
          mm: [
            { emoji: '🐜', value: 5, label: 'La fourmi mesure' },
            { emoji: '🐞', value: 8, label: 'La coccinelle mesure' },
            { emoji: '🐝', value: 15, label: "L'abeille mesure" },
            { emoji: '🐛', value: 18, label: 'La chenille mesure' },
            { emoji: '🪙', value: 24, label: 'La pièce de monnaie mesure' },
            { emoji: '🦟', value: 6, label: 'Le moustique mesure' },
          ],
          cm: [
            { emoji: '✏️', value: 19, label: 'Le crayon mesure' },
            { emoji: '🥕', value: 20, label: 'La carotte mesure' },
            { emoji: '🐟', value: 8, label: 'Le petit poisson mesure' },
            { emoji: '🦷', value: 3, label: 'La dent mesure' },
            { emoji: '📱', value: 15, label: 'Le téléphone mesure' },
            { emoji: '🍌', value: 20, label: 'La banane mesure' },
            { emoji: '🥾', value: 25, label: 'La chaussure mesure' },
            { emoji: '🖊️', value: 15, label: 'Le stylo mesure' },
            { emoji: '🥄', value: 18, label: 'La cuillère mesure' },
            { emoji: '🍎', value: 8, label: 'La pomme mesure' },
          ],
          m: [
            { emoji: '🚗', value: 4, label: 'La voiture mesure' },
            { emoji: '🚪', value: 2, label: 'La porte mesure' },
            { emoji: '🛏️', value: 2, label: 'Le lit mesure' },
            { emoji: '🐘', value: 3, label: "L'éléphant mesure" },
            { emoji: '🦒', value: 6, label: 'La girafe mesure' },
            { emoji: '🌲', value: 10, label: 'Le sapin mesure' },
            { emoji: '🚌', value: 12, label: 'Le bus mesure' },
            { emoji: '🏊', value: 25, label: 'La piscine mesure' },
          ],
          km: [
            { emoji: '🏔️', value: 5, label: 'La montagne mesure' },
            { emoji: '🌋', value: 3, label: 'Le volcan mesure' },
            { emoji: '✈️', value: 900, label: 'Le trajet Paris-Marseille mesure' },
            { emoji: '🚂', value: 500, label: 'Le trajet en train mesure' },
          ],
        };

        const candidates = units.flatMap((u) => (pool[u] || []).map((o) => ({ ...o, unit: u })));
        const obj = candidates[Math.floor(Math.random() * candidates.length)];

        // Only show the units that are in play
        const tiles = ['mm', 'cm', 'm', 'km'].filter((u) => units.includes(u));
        return {
          type: 'tile-select',
          title: `${obj.label} <strong>${obj.value}</strong> ___ .`,
          svg: { gen: 'objectMeasureSvg', par: { emoji: obj.emoji } },
          tiles,
          tileAnswers: [tiles.indexOf(obj.unit)],
        };
      },
    },

    // classerTableau: sort — a table of named quantities (prices, distances, durations), rank the names
    // params: theme ('prix'|'distances'|'durees'), count (6), direction ('desc'|'asc'|'mixed'),
    //   min / max in base units (cents, metres, minutes) — narrow ranges make values closer and harder,
    //   mixedUnits (false) — distances in km or m, durations in "h min" or "min" (conversion needed)
    classerTableau: {
      generate(params = {}) {
        const nb = (n, d = 3) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
        const coin = () => Math.random() < 0.5;
        const THEMES = {
          prix: {
            head: ['Fruit ou légume', 'Prix au kilogramme'],
            what: 'ces fruits et légumes',
            words: ['plus cher', 'moins cher'],
            names: [
              'Abricot',
              'Banane',
              'Cerise',
              'Citron',
              'Fraise',
              'Pastèque',
              'Pêche',
              'Poire',
              'Kiwi',
              'Tomate',
              'Carotte',
              'Courgette',
            ],
            min: 80,
            max: 999,
            step: 1,
            fmt: (c) => `${(c / 100).toFixed(2).replace('.', ',')} €`,
          },
          distances: {
            head: ['Enfant', 'Distance parcourue'],
            what: 'ces enfants selon la distance parcourue,',
            words: ['plus loin', 'moins loin'],
            names: ['Léa', 'Tom', 'Inès', 'Hugo', 'Nora', 'Sami', 'Jade', 'Malo', 'Chloé', 'Yanis'],
            min: 800,
            max: 9900,
            step: 10,
            fmt: (m, mixed) => (mixed && coin() ? `${nb(m)} m` : `${nb(m / 1000)} km`),
          },
          durees: {
            head: ['Film', 'Durée'],
            what: 'ces films',
            words: ['plus long', 'plus court'],
            names: [
              'Le Dragon bleu',
              'Mission Lune',
              'La Forêt secrète',
              'Robo-chat',
              'Les Pirates du lac',
              "L'Île aux fées",
              'Super Zèbre',
              'Le Grand Voyage',
            ],
            min: 45,
            max: 190,
            step: 1,
            fmt: (t, mixed) =>
              (mixed && coin()) || t < 60
                ? `${t} min`
                : `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')} min`,
          },
        };
        const th = THEMES[params.theme] ?? THEMES.prix;
        const count = Math.min(params.count ?? 6, th.names.length);
        const desc = params.direction === 'asc' ? false : params.direction === 'mixed' ? coin() : true;
        const lo = Math.ceil((params.min ?? th.min) / th.step);
        const hi = Math.floor((params.max ?? th.max) / th.step);

        // Distinct values (bounded retries, then a deterministic fallback)
        const vals = new Set();
        for (let g = 0; vals.size < count && g < 500; g++) vals.add(rand(lo, hi) * th.step);
        for (let k = lo; vals.size < count; k++) vals.add(k * th.step);

        const rows = shuffle(th.names)
          .slice(0, count)
          .map((name, i) => ({ name, v: [...vals][i] }));
        const ordered = [...rows].sort((a, b) => (desc ? b.v - a.v : a.v - b.v));
        const words = desc ? th.words : [...th.words].reverse();
        return {
          type: 'sort',
          title: `Classe ${th.what} du ${words[0]} au ${words[1]}.`,
          body: tableHtml(
            { rowLabel: th.head[0], valueLabel: th.head[1] },
            rows.map((r) => ({ label: r.name, value: th.fmt(r.v, params.mixedUnits) }))
          ),
          items: ordered.map((r) => r.name),
          direction: desc ? 'desc' : 'asc',
          sortKeepOrder: true,
          sortLabels: [`le ${words[0]}`, `le ${words[1]}`],
        };
      },
    },

    // lireTableauTile: read a data table, answer "le plus" / "le moins" with tile-select
    // params: theme ('scores'|'animaux'|'temperatures'|'livres'), question ('max'|'min'|'mix'), rows (5)
    lireTableauTile: {
      generate(params = {}) {
        const themeKey = params.theme ?? randItem(Object.keys(TABLE_THEMES));
        const theme = TABLE_THEMES[themeKey] || TABLE_THEMES.scores;
        const question =
          params.question === 'min' ? 'min' : params.question === 'max' ? 'max' : randItem(['max', 'min']);
        const rowCount = Math.min(params.rows ?? 5, theme.labels.length);
        const labels = shuffle([...theme.labels]).slice(0, rowCount);
        const values = tableValues(theme.minV, theme.maxV, rowCount);
        const data = labels.map((label, i) => ({ label, value: values[i] }));
        const target = question === 'max' ? Math.max(...values) : Math.min(...values);
        const correct = data.find((d) => d.value === target).label;
        const tiles = shuffle([...labels]);
        return {
          type: 'tile-select',
          title: question === 'max' ? theme.qMax : theme.qMin,
          body: tableHtml(theme, data),
          tiles,
          tileAnswers: [tiles.indexOf(correct)],
        };
      },
    },

    // lireTableauNombre: read a data table, answer a numeric question (total or value lookup)
    // params: theme, question ('total'|'lookup'|'mix'), rows (5)
    lireTableauNombre: {
      generate(params = {}) {
        const themeKey = params.theme ?? randItem(Object.keys(TABLE_THEMES));
        const theme = TABLE_THEMES[themeKey] || TABLE_THEMES.scores;
        const question =
          params.question === 'total'
            ? 'total'
            : params.question === 'lookup'
              ? 'lookup'
              : randItem(['total', 'lookup']);
        const rowCount = Math.min(params.rows ?? 5, theme.labels.length);
        const labels = shuffle([...theme.labels]).slice(0, rowCount);
        const values = tableValues(theme.minV, theme.maxV, rowCount);
        const data = labels.map((label, i) => ({ label, value: values[i] }));
        let title, answer;
        if (question === 'total') {
          title = theme.qTotal;
          answer = values.reduce((s, v) => s + v, 0);
        } else {
          const pick = randItem(data);
          title = theme.qLookup(pick.label);
          answer = pick.value;
        }
        return {
          type: 'number-check',
          title,
          body: tableHtml(theme, data),
          answers: [String(answer)],
        };
      },
    },

    // suitesHoraires: time sequence exercises with interleaved blanks
    // params: interval (minutes: 60|30|15), blanks (1|2), length (4|5)
    // Answer format: "Xh00" (e.g. "11h45") — normalizeAnswer strips spaces so user can type "11 h 45"
    suitesHoraires: {
      generate(params = {}) {
        const interval = params.interval ?? 60;
        const blanks = params.blanks ?? 1;
        const length = params.length ?? 4;

        // Random start, snapped to interval, within 7h00–19h00
        const minStart = 7 * 60;
        const maxStart = 19 * 60 - interval * (length - 1);
        const rawStart = rand(minStart, maxStart);
        const start = Math.round(rawStart / interval) * interval;

        const fmt = (totalMins) => {
          const h = Math.floor(totalMins / 60) % 24;
          const m = totalMins % 60;
          return `${h}h${m.toString().padStart(2, '0')}`;
        };

        const times = Array.from({ length }, (_, i) => fmt(start + i * interval));

        // Choose blank positions (not first, not last, non-adjacent if blanks>1)
        const inner = Array.from({ length: length - 2 }, (_, i) => i + 1);
        const blankPos = shuffle(inner).slice(0, blanks);

        let inputIdx = 0;
        const items = times.map((t, i) =>
          blankPos.includes(i) ? { blank: true, answer: t, inputIdx: inputIdx++ } : { value: t }
        );

        return {
          type: 'sequence',
          sequence: { items, timeMode: true },
        };
      },
    },

    // convertirMesure: « 3,5 kg = ? g », « 750 mL = ? L » (CM1–CM2) — exact, string arithmetic.
    // params: family ('masses' | 'contenances' | 'longueurs'), units (subset of the family),
    //         decimals (false — true: 1–2 decimals in the given value), maxDigits (6, answer size)
    convertirMesure: {
      generate(params = {}) {
        // exponent of each unit in the family's smallest unit
        const FAMILIES = {
          masses: { t: 9, kg: 6, hg: 5, dag: 4, g: 3, dg: 2, cg: 1, mg: 0 },
          contenances: { hL: 5, daL: 4, L: 3, dL: 2, cL: 1, mL: 0 },
          longueurs: { km: 6, hm: 5, dam: 4, m: 3, dm: 2, cm: 1, mm: 0 },
        };
        const DEFAULT_UNITS = {
          masses: ['t', 'kg', 'g', 'mg'],
          contenances: ['L', 'dL', 'cL', 'mL'],
          longueurs: ['km', 'm', 'cm', 'mm'],
        };
        const family = params.family ?? 'masses';
        const E = FAMILIES[family];
        const units = params.units ?? DEFAULT_UNITS[family];
        const maxDigits = params.maxDigits ?? 6;
        // integer m shifted by 10^s → « 3,5 » / « 3500 » (trailing zeros dropped, French comma)
        const fmt = (m, s) => {
          if (s >= 0) return String(m) + '0'.repeat(s);
          const str = String(m).padStart(-s + 1, '0');
          return `${str.slice(0, s)},${str.slice(s)}`.replace(/0+$/, '').replace(/,$/, '');
        };
        const decimalsOf = (str) => (str.split(',')[1] || '').length;
        let from, to, given, answer;
        for (let tries = 0; tries < 200; tries++) {
          [from, to] = shuffle([...units]).slice(0, 2);
          const k = params.decimals ? rand(1, 2) : 0; // decimals of the given value
          const m = rand(1, 999);
          if (k && m % 10 === 0) continue;
          given = fmt(m, -k);
          answer = fmt(m, E[from] - E[to] - k);
          const intPart = answer.split(',')[0];
          if (decimalsOf(answer) <= 3 && intPart.length <= maxDigits && (k === 0 || given.includes(','))) break;
        }
        // « 1__250 »: __ keeps a number and its unit on one unbreakable line
        const group = (s) => {
          const [i, d] = s.split(',');
          const gi = i.length >= 5 ? i.replace(/\B(?=(\d{3})+$)/g, '__') : i;
          return d ? `${gi},${d}` : gi;
        };
        return {
          type: 'number-check',
          operation: `${group(given)}__${from}__=__?__${to}`,
          answers: [answer],
        };
      },
    },

    // porteMonnaie: count a wallet drawn with moneySvg — euros, then centimes, all questions shown at once
    // so the steps are visible. Only when the centimes reach 1 € or more does it add the total
    // (1 € 20 c of small coins + 18 € = 19 € 20 c); below, euros + centimes already are the total.
    // params: notes ([500, 1000, 2000, 5000] cents), minNotes (1), maxNotes (2),
    //         euroCoins ([100, 200]), minEuroCoins (0), maxEuroCoins (2), cents ([5, 10, 20, 50]),
    //         minCents (2), maxCents (4), carryRate (0.4 — share of wallets whose centimes reach 1 € or more)
    // compterEuros: « Combien d’euros ? » for a wallet of whole-euro coins and notes drawn with moneySvg (CP–CE1).
    // params: coins ([100, 200] cents), notes ([500, 1000]), maxItems (4), max (20 — total in €)
    compterEuros: {
      generate(params = {}) {
        const coins = params.coins ?? [100, 200];
        const notes = params.notes ?? [500, 1000];
        const max = (params.max ?? 20) * 100;
        let items;
        for (let tries = 0; tries < 100; tries++) {
          items = Array.from({ length: rand(2, params.maxItems ?? 4) }, () => randItem([...coins, ...notes]));
          if (items.reduce((s, v) => s + v, 0) <= max) break;
          items = [randItem(coins), randItem(coins)];
        }
        const total = items.reduce((s, v) => s + v, 0) / 100;
        return {
          type: 'multi-question',
          svg: { gen: 'moneySvg', par: { items } },
          mqQuestions: [{ text: 'Combien d’euros en tout ? (en €)', answer: String(total) }],
        };
      },
    },

    porteMonnaie: {
      generate(params = {}) {
        const notes = params.notes ?? [500, 1000, 2000, 5000];
        const euroCoins = params.euroCoins ?? [100, 200];
        const cents = params.cents ?? [5, 10, 20, 50];
        const pick = (pool, n) => Array.from({ length: n }, () => randItem(pool));
        const sum = (a) => a.reduce((s, v) => s + v, 0);
        const wantCarry = Math.random() < (params.carryRate ?? 0.4);

        let items, euros, centimes;
        for (let tries = 0; tries < 50; tries++) {
          const big = [
            ...pick(notes, rand(params.minNotes ?? 1, params.maxNotes ?? 2)),
            ...pick(euroCoins, rand(params.minEuroCoins ?? 0, params.maxEuroCoins ?? 2)),
          ];
          const small = pick(cents, rand(params.minCents ?? 2, params.maxCents ?? 4));
          items = [...big, ...small];
          euros = sum(big) / 100;
          centimes = sum(small);
          if (centimes >= 100 === wantCarry) break;
        }
        const total = euros * 100 + centimes;

        const mqQuestions = [
          { text: 'Les billets et les pièces en euros font… (en €)', answer: String(euros) },
          { text: 'Les pièces en centimes font… (en c)', answer: String(centimes) },
        ];
        if (centimes >= 100)
          mqQuestions.push(
            { text: 'Somme totale : combien d’euros ?', answer: String(Math.floor(total / 100)) },
            { text: '… et combien de centimes ?', answer: String(total % 100) }
          );

        return { type: 'multi-question', svg: { gen: 'moneySvg', par: { items } }, mqQuestions };
      },
    },

    // compterEnAvancant: jump-line, « pour aller à » on an open line — a duration (start → the next whole
    // hour → whole hours → end), the change (price → next euro → the note) or a complement (57 → 60 → 100).
    // params: kind ('temps' | 'monnaie' | 'nombre'), hide (0 | 1 — the first round landmark is to find),
    //         step (5 — minutes / cents granularity), notes ([1000, 2000, 5000] cents, money),
    //         bonds (false — money: extra 5 / 10 / 20 € landmarks), target (100 | 1000, nombre),
    //         tens (true — nombre 1000: start off the tens, 368 → 370 → 400 → 1000)
    //         bands (false — jumps drawn to scale as colour bands instead of arrows, same stops)
    compterEnAvancant: {
      generate(params = {}) {
        const kind = ['monnaie', 'nombre'].includes(params.kind) ? params.kind : 'temps';
        const step = params.step ?? 5;
        const hide = params.hide ? [1] : [];
        if (kind === 'nombre') {
          const target = params.target === 1000 ? 1000 : 100;
          let n;
          if (target === 100) n = randItem(Array.from({ length: 89 }, (_, i) => i + 11).filter((v) => v % 10));
          else if (params.tens === false)
            do n = rand(11, 89) * 10;
            while (n % 100 === 0);
          else
            do n = rand(101, 899);
            while (n % 10 === 0);
          const marks = [n];
          for (const m of target === 100 ? [10] : [10, 100]) {
            const v = Math.ceil(marks[marks.length - 1] / m) * m;
            if (v > marks[marks.length - 1] && v < target) marks.push(v);
          }
          marks.push(target);
          return {
            type: 'jump-line',
            title: `${n} pour aller à ${target === 1000 ? '1&nbsp;000' : 100}&nbsp;: combien faut-il ajouter&nbsp;?`,
            body:
              target === 100
                ? 'Arrête-toi d’abord à la dizaine suivante, puis va jusqu’à 100.'
                : n % 10
                  ? 'Arrête-toi d’abord à la dizaine, puis à la centaine suivante, puis va jusqu’à 1&nbsp;000.'
                  : 'Arrête-toi d’abord à la centaine suivante, puis va jusqu’à 1&nbsp;000.',
            jl: { kind, points: marks.map(String), hide, ...(params.bands ? { bands: true } : {}) },
          };
        }
        if (kind === 'temps') {
          const ACTS = [
            'Le match de rugby',
            'La sortie au musée',
            'Le trajet en train',
            'La séance de cinéma',
            'L’entraînement de natation',
          ];
          let start, end;
          do {
            start = rand(7, 16) * 60 + rand(1, 60 / step - 1) * step;
            end = start + rand(Math.ceil(40 / step), Math.floor(200 / step)) * step;
          } while (Math.floor(end / 60) === Math.floor(start / 60));
          const hh = (v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
          const say = (v) => `${Math.floor(v / 60)}&nbsp;h${v % 60 ? '&nbsp;' + String(v % 60).padStart(2, '0') : ''}`;
          const next = Math.ceil(start / 60) * 60,
            last = Math.floor(end / 60) * 60;
          const points = [start, next, ...(last > next ? [last] : []), ...(end > last ? [end] : [])].map(hh);
          return {
            type: 'jump-line',
            title: `${randItem(ACTS)} va de <strong>${say(start)}</strong> à <strong>${say(end)}</strong>. Combien de temps dure-t-il&nbsp;?`,
            body: `${say(start).replace(/&nbsp;/g, ' ')} pour aller à ${say(end).replace(/&nbsp;/g, ' ')}&nbsp;: arrête-toi d’abord à l’heure pile.`,
            jl: { kind, points, hide, ...(params.bands ? { bands: true } : {}) },
          };
        }
        const ITEMS = ['un livre', 'une trousse', 'un jeu de cartes', 'une gourde', 'un ballon', 'une casquette'];
        const notes = [...(params.notes ?? [1000, 2000, 5000])].sort((a, b) => a - b);
        let price, note;
        do {
          note = randItem(notes);
          price = rand(Math.ceil(note / 5 / step), Math.floor((note - 1) / step)) * step;
        } while (price % 100 === 0 || Math.ceil(price / 100) * 100 >= note); // two hops: next euro, then the note
        const marks = [price, Math.ceil(price / 100) * 100];
        if (params.bonds)
          for (const m of [500, 1000, 2000]) {
            const v = Math.ceil(marks[marks.length - 1] / m) * m;
            if (v > marks[marks.length - 1] && v < note && marks.length < 4) marks.push(v);
          }
        if (marks[marks.length - 1] < note) marks.push(note);
        const eur = (c) => (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100));
        // « 12,30 € pour aller à 13 €, c'est comme 30 c pour aller à 100 c » (names the landmark: not when it is to find)
        const cents = price % 100;
        const like = hide.length
          ? 'Arrête-toi d’abord à l’euro suivant&nbsp;: c’est un complément à 100&nbsp;c.'
          : `${eur(price)}&nbsp;€ pour aller à ${marks[1] / 100}&nbsp;€, c’est comme ${cents}&nbsp;c pour aller à 100&nbsp;c.`;
        return {
          type: 'jump-line',
          title: `Tu achètes ${randItem(ITEMS)} à <strong>${eur(price)}&nbsp;€</strong> et tu payes avec un billet de <strong>${note / 100}&nbsp;€</strong>. Combien te rend-on&nbsp;?`,
          body: `Compte en avançant, comme le marchand. ${like}`,
          jl: { kind, points: marks.map(eur), hide, ...(params.bands ? { bands: true } : {}) },
        };
      },
    },

    // payerSomme: money-pay — make an amount with coins and notes (fewest: with as few pieces as possible)
    // params: min / max (cents), step (5), coins (offered, cents), fewest (false), showTotal (true)
    payerSomme: {
      generate(params = {}) {
        const step = params.step ?? 5;
        const coins = params.coins ?? [2000, 1000, 500, 200, 100, 50, 20, 10, 5];
        const amount = rand(Math.ceil((params.min ?? 105) / step), Math.floor((params.max ?? 2995) / step)) * step;
        const ITEMS = ['Le pain', 'Le cahier', 'Le jus de pomme', 'Le magazine', 'La boîte de crayons', 'Le bouquet'];
        return {
          type: 'money-pay',
          title: `${randItem(ITEMS)} coûte ${(amount / 100).toFixed(2).replace('.', ',')}&nbsp;€. Paye la somme exacte.`,
          mp: { amount, coins, fewest: !!params.fewest, showTotal: params.showTotal !== false },
        };
      },
    },

    // rendreMonnaie: « Léa a acheté une trousse pour 8 € 20 c. Elle paye avec un billet de 10 €. »
    // → Monnaie rendue : ? € ? c (note drawn with moneySvg). Prices never end in 0 c, so the
    // change always needs the two jumps: to the next euro, then to the note.
    // params: notes ([500, 1000, 2000, 5000] cents), step (5 — price granularity in cents), euros (false — CP:
    //         whole-euro prices, « ? € »),
    //         smallestNote (0.7 — share paid with the smallest note that covers the price)
    rendreMonnaie: {
      generate(params = {}) {
        const NAMES = [
          ['Léa', 'Elle'],
          ['Inès', 'Elle'],
          ['Nora', 'Elle'],
          ['Jade', 'Elle'],
          ['Chloé', 'Elle'],
          ['Lina', 'Elle'],
          ['Tom', 'Il'],
          ['Hugo', 'Il'],
          ['Sami', 'Il'],
          ['Malo', 'Il'],
          ['Yanis', 'Il'],
          ['Noé', 'Il'],
        ];
        // [article + item, min price, max price] in cents
        const ITEMS = [
          ['un cahier', 150, 450],
          ['une gomme', 80, 300],
          ['une trousse', 350, 1200],
          ['un livre de contes', 450, 1800],
          ['une bande dessinée', 900, 1600],
          ['un jeu de cartes', 250, 900],
          ['une boîte de feutres', 300, 1400],
          ['une gourde', 500, 1500],
          ['une casquette', 800, 2200],
          ['un ballon', 600, 2500],
          ['un puzzle', 700, 2900],
          ['un maillot de sport', 1500, 4500],
          ['un sac à dos', 1800, 4800],
        ];
        const notes = [...(params.notes ?? [500, 1000, 2000, 5000])].sort((a, b) => a - b);
        const euros = !!params.euros; // CP: whole euros, no cents
        const step = euros ? 100 : (params.step ?? 5);
        const top = notes[notes.length - 1];

        const usable = ITEMS.filter(([, lo]) => lo < top);
        const [item, lo, hi] = randItem(usable);
        let price;
        for (let tries = 0; tries < 50; tries++) {
          price = rand(Math.ceil(lo / step), Math.floor(Math.min(hi, top - 1) / step)) * step;
          if (euros || price % 100) break;
        }

        const covering = notes.filter((n) => n > price);
        const note = Math.random() < (params.smallestNote ?? 0.7) ? covering[0] : randItem(covering);
        const change = note - price;
        const [name, pronoun] = randItem(NAMES);
        const eurC = (c) => (euros ? `${c / 100}&nbsp;€` : `${Math.floor(c / 100)}&nbsp;€&nbsp;${c % 100}&nbsp;c`);
        if (euros)
          return {
            type: 'number-check',
            title: `${name} a acheté ${item} pour <strong>${eurC(price)}</strong>. ${pronoun} paye avec un billet de <strong>${note / 100}&nbsp;€</strong>. Combien lui rend-on&nbsp;?`,
            svg: { gen: 'moneySvg', par: { items: [note] } },
            operation: '? €',
            answers: [String(change / 100)],
          };

        return {
          type: 'number-check',
          title: `${name} a acheté ${item} pour <strong>${eurC(price)}</strong>. ${pronoun} paye avec un billet de <strong>${note / 100}&nbsp;€</strong>. Combien lui rend-on&nbsp;?`,
          svg: { gen: 'moneySvg', par: { items: [note] } },
          operation: '? € ? c',
          answers: [String(Math.floor(change / 100)), String(change % 100)],
        };
      },
    },

    // centimesEnEuros: 240 c = ? € ? c (answers 2 and 40).
    // params: min (100), max (999), step (5 — granularity in cents),
    //         trickyRate (0.2 — share of « 305 c » / « 400 c » cases: fewer than 10 c, or none)
    centimesEnEuros: {
      generate(params = {}) {
        const min = params.min ?? 100;
        const max = params.max ?? 999;
        const step = params.step ?? 5;
        let v;
        if (Math.random() < (params.trickyRate ?? 0.2)) {
          const small = [0];
          for (let c = step; c < 10; c += step) small.push(c);
          v = rand(Math.ceil(min / 100), Math.floor(max / 100)) * 100 + randItem(small);
        } else {
          for (let tries = 0; tries < 50; tries++) {
            v = rand(Math.ceil(min / step), Math.floor(max / step)) * step;
            if (v % 100 >= 10) break;
          }
        }
        // 1250 → « 1__250 »: __ glues the number, « c » and « = » into one unbreakable part
        const grouped = String(v).replace(/\B(?=(\d{3})+$)/g, '__');
        return {
          type: 'number-check',
          operation: `${grouped}__c__=__? € ? c`,
          answers: [String(Math.floor(v / 100)), String(v % 100)],
        };
      },
    },

    // balanceGS: tile-select (GS) — two objects on a balance that leans to the heavier one: tap the heavier
    //   (or the lighter). Objects come from weight tiers that never contradict real life.
    //   params: ask ('lourd' | 'léger'), trap (false — the lighter object is drawn bigger), text (false — CP: the
    //   instruction written as the title instead of an emoji)
    balanceGS: {
      generate(params = {}) {
        const TIERS = [
          ['🪶', '🎈', '🍃'],
          ['🍓', '🍒', '🥜'],
          ['🍎', '🥕', '🍐'],
          ['🍉', '🧱', '🎃'],
        ];
        const [i, j] = shuffle([0, 1, 2, 3])
          .slice(0, 2)
          .sort((a, b) => a - b);
        const light = randItem(TIERS[i]);
        const heavy = randItem(TIERS[j]);
        const heavyLeft = Math.random() < 0.5;
        const [left, right] = heavyLeft ? [heavy, light] : [light, heavy];
        const size = (o) => (params.trap ? (o === light ? 60 : 30) : 44);
        // The beam leans 18 px towards the heavy side; each pan hangs 50 px below its end
        const [yl, yr] = heavyLeft ? [62, 26] : [26, 62];
        const pan = (x, y, o) =>
          `<line x1="${x}" y1="${y}" x2="${x - 34}" y2="${y + 50}" stroke="var(--ct)" stroke-width="2"/>` +
          `<line x1="${x}" y1="${y}" x2="${x + 34}" y2="${y + 50}" stroke="var(--ct)" stroke-width="2"/>` +
          `<path d="M${x - 44},${y + 50} Q${x},${y + 72} ${x + 44},${y + 50} Z" fill="#d97706" stroke="#92400e" stroke-width="2"/>` +
          `<text x="${x}" y="${y + 48}" text-anchor="middle" font-size="${size(o)}">${o}</text>`;
        const svg =
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 190" width="320" height="190" role="img" aria-label="Balance">` +
          `<path d="M130,182 L190,182 L160,150 Z" fill="#b45309"/><line x1="160" y1="44" x2="160" y2="160" stroke="#b45309" stroke-width="6"/>` +
          `<line x1="70" y1="${yl}" x2="250" y2="${yr}" stroke="#b45309" stroke-width="6" stroke-linecap="round"/>` +
          `<circle cx="160" cy="44" r="6" fill="#92400e"/>` +
          pan(70, yl, left) +
          pan(250, yr, right) +
          `</svg>`;
        const leger = params.ask === 'léger';
        const say = leger ? 'Touche le plus léger.' : 'Touche le plus lourd.';
        return {
          type: 'tile-select',
          // text (CP, no voice): the instruction is the title
          title: params.text ? (leger ? 'Quel objet est le plus léger ?' : 'Quel objet est le plus lourd ?') : '⚖️',
          say,
          body: `<div style="display:flex;justify-content:center">${svg}</div>`,
          tiles: [left, right],
          tileAnswers: [(heavyLeft ? 0 : 1) ^ (leger ? 1 : 0)],
        };
      },
    },
  };

  // ── reporterCotes (CE2): perimeters compared « sans règle, au compas », then measured with a ruler ──
  // Figures on whole units (sides 1 unit = 1 cm): rectangles, L shapes (a corner cut off: same perimeter as
  // the rectangle), notched shapes (a notch adds to the perimeter), the 3-4-5 right triangle. Their vertices
  // only; the player draws them and the line the pupil carries the sides onto (type report-cotes).
  function rcShapes(maxW, maxH) {
    const out = [];
    const add = (name, pts) => {
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      if (Math.max(...xs) > maxW || Math.max(...ys) > maxH) return;
      let per = 0;
      let area2 = 0;
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        per += Math.hypot(q[0] - p[0], q[1] - p[1]);
        area2 += p[0] * q[1] - q[0] * p[1];
      });
      out.push({ name, pts, per: Math.round(per), area: Math.abs(area2) / 2 });
    };
    for (let w = 1; w <= maxW; w++)
      for (let h = 1; h <= maxH; h++) {
        if (w * h > 1)
          add('rectangle', [
            [0, 0],
            [w, 0],
            [w, h],
            [0, h],
          ]);
        for (let a = 1; a < w; a++)
          for (let b = 1; b < h; b++)
            add('L', [
              [0, 0],
              [w - a, 0],
              [w - a, b],
              [w, b],
              [w, h],
              [0, h],
            ]);
        for (let a = 1; a + 2 <= w; a++)
          for (let c = 1; c < h; c++)
            add('encoche', [
              [0, 0],
              [a, 0],
              [a, c],
              [a + 1, c],
              [a + 1, 0],
              [w, 0],
              [w, h],
              [0, h],
            ]);
      }
    add('triangle', [
      [0, 0],
      [4, 0],
      [0, 3],
    ]);
    add('triangle', [
      [0, 3],
      [4, 3],
      [4, 0],
    ]);
    add('triangle', [
      [0, 0],
      [3, 0],
      [0, 4],
    ]);
    return out;
  }

  generators.reporterCotes = {
    // reporterCotes (CE2, type report-cotes): tap each side of a figure to carry it, like with a compass,
    // onto a straight line under the drawing. mode comparer: two figures A and B — whose line is longer
    // (or the same)? The pair is often a trap: the figure that looks bigger (more area) does not have the
    // longer perimeter, or both are the same (a corner cut off). mode mesurer: one figure, then a ruler in
    // cm under its line — the perimeter. params: mode (comparer | mesurer, or a list), same (0..1: how
    // often the perimeters are equal, default 0.3)
    generate(params = {}) {
      const mode = randItem([].concat(params.mode ?? 'comparer'));
      if (mode === 'mesurer') {
        const pool = rcShapes(6, 4).filter((f) => f.per <= 20 && f.per >= 8);
        const f = randItem(pool);
        return {
          type: 'report-cotes',
          title: 'Mesure le périmètre',
          rc: { mode, k: 14, figs: [{ name: '', pts: f.pts }], answer: f.per },
        };
      }
      const pool = rcShapes(7, 5).filter((f) => f.per <= 24);
      const same = Math.random() < (params.same ?? 0.3);
      for (let tries = 0; tries < 2000; tries++) {
        const a = randItem(pool);
        const b = randItem(pool);
        if (JSON.stringify(a.pts) === JSON.stringify(b.pts)) continue;
        if (same ? a.per !== b.per : Math.abs(a.per - b.per) < 2) continue;
        // a trap most of the time: the bigger perimeter does not go with the bigger area
        if (!same && Math.random() < 0.7) {
          const [hi, lo] = a.per > b.per ? [a, b] : [b, a];
          if (hi.area > lo.area) continue;
        }
        if (same && a.area === b.area && a.name === b.name) continue;
        const answer = a.per === b.per ? '=' : a.per > b.per ? 'A' : 'B';
        return {
          type: 'report-cotes',
          title: 'Quel périmètre est le plus long\u00a0?',
          rc: {
            mode,
            k: 12,
            figs: [
              { name: 'A', pts: a.pts },
              { name: 'B', pts: b.pts },
            ],
            answer,
          },
        };
      }
      throw new Error('reporterCotes: no pair');
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = generators;
  else Object.assign((root.AppGenerators = root.AppGenerators || {}), generators);
})(typeof window !== 'undefined' ? window : globalThis);
