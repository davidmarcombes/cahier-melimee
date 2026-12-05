/**
 * Generators — Organisation et gestion de données — hasard en images (hasardPossible, hasardComparer,
 * hasardChances, hasardRanger, hasardIssues, hasardDeuxIssues, hasardOuPas, hasardMemoire; trees: arbreCompleter,
 * arbreIssues, arbreChances, arbreCompter): urns, spinners and special dice drawn as SVG. Every drawing is read
 * again from its markup by scripts/lib/hasard.js.
 * Browser: registers into window.AppGenerators (needs generators/_core.js first) · Node: module.exports
 */
(function (root) {
  const { rand, randItem, shuffle } =
    typeof module !== 'undefined' && module.exports ? require('./_core.js') : root.GenCore;

  // Colour → fill and French forms (feminine adjective for « boule », noun for a spinner sector)
  const COLOURS = {
    rouge: { fill: '#ef4444', f: 'rouge', fs: 'rouges' },
    bleu: { fill: '#3b82f6', f: 'bleue', fs: 'bleues' },
    vert: { fill: '#22c55e', f: 'verte', fs: 'vertes' },
    jaune: { fill: '#facc15', f: 'jaune', fs: 'jaunes' },
    violet: { fill: '#a855f7', f: 'violette', fs: 'violettes' },
  };
  const NAMES = Object.keys(COLOURS);
  const f1 = (v) => Math.round(v * 10) / 10;

  // Outcomes: an array of colour names (urne, roue) or face numbers (de), one per ball / sector / face
  const describe = (source, outcomes) => {
    const counts = {};
    for (const o of outcomes) counts[o] = (counts[o] || 0) + 1;
    const parts = Object.entries(counts).map(([o, n]) =>
      source === 'urne'
        ? `${n} ${n > 1 ? 'boules' : 'boule'} ${n > 1 ? COLOURS[o].fs : COLOURS[o].f}`
        : source === 'roue'
          ? `${n} ${n > 1 ? 'parts' : 'part'} ${n > 1 ? COLOURS[o].fs : COLOURS[o].f}`
          : `${n} ${n > 1 ? 'faces' : 'face'} ${o}`
    );
    return { urne: 'Urne', roue: 'Roue', de: 'Dé' }[source] + ' : ' + parts.join(', ');
  };
  // Urn: balls in rows of 4 from the bottom of a jar, colours mixed. Spinner: equal sectors, a pointer
  // on top. Die: its 6 faces in two rows. `size`: rendered width in px.
  function chanceSvg(source, outcomes, size = 130) {
    const open = (w, h) =>
      `<svg viewBox="0 0 ${w} ${h}" width="${size}" height="${f1((size * h) / w)}" xmlns="http://www.w3.org/2000/svg" ` +
      `data-chance="${source}" role="img" aria-label="${describe(source, outcomes)}">`;
    if (source === 'urne') {
      const rows = Math.ceil(outcomes.length / 4);
      const h = 44 + rows * 20;
      const balls = shuffle(outcomes)
        .map((o, i) => {
          const inRow = Math.min(4, outcomes.length - Math.floor(i / 4) * 4);
          const x = 60 + ((i % 4) - (inRow - 1) / 2) * 20;
          const y = h - 18 - Math.floor(i / 4) * 19;
          return `<circle cx="${x}" cy="${y}" r="9" fill="${COLOURS[o].fill}" stroke="var(--ct)" stroke-width="1"/>`;
        })
        .join('');
      return (
        open(120, h) +
        `<path d="M14,14 L14,${h - 14} Q14,${h - 4} 26,${h - 4} L94,${h - 4} Q106,${h - 4} 106,${h - 14} L106,14" fill="var(--sf)" stroke="var(--ct)" stroke-width="3" stroke-linecap="round"/>` +
        balls +
        `</svg>`
      );
    }
    if (source === 'roue') {
      const [cx, cy, r] = [60, 66, 50];
      const n = outcomes.length;
      const at = (k) => {
        const a = (2 * Math.PI * k) / n - Math.PI / 2;
        return `${f1(cx + r * Math.cos(a))},${f1(cy + r * Math.sin(a))}`;
      };
      const sectors = outcomes
        .map(
          (o, k) =>
            `<path d="M${cx},${cy} L${at(k)} A${r},${r} 0 0,1 ${at(k + 1)} Z" fill="${COLOURS[o].fill}" stroke="var(--ct)" stroke-width="1.5" stroke-linejoin="round"/>`
        )
        .join('');
      return (
        open(120, 120) +
        sectors +
        `<path d="M53,4 L67,4 L60,20 Z" fill="var(--ct)"/><circle cx="${cx}" cy="${cy}" r="4" fill="var(--ct)"/></svg>`
      );
    }
    const faces = outcomes
      .map((o, i) => {
        const [x, y] = [8 + (i % 3) * 36, 6 + Math.floor(i / 3) * 36];
        return (
          `<rect x="${x}" y="${y}" width="30" height="30" rx="6" fill="var(--sf)" stroke="var(--ct)" stroke-width="2"/>` +
          `<text x="${x + 15}" y="${y + 22}" text-anchor="middle" font-size="20" font-weight="700" fill="var(--ct)">${o}</text>`
        );
      })
      .join('');
    return open(120, 78) + faces + `</svg>`;
  }
  // A single coloured ball or spinner sector, for drag-sort tiles
  const colourTile = (source, o) =>
    `<svg viewBox="0 0 40 40" width="40" height="40" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${source === 'urne' ? 'boule ' + COLOURS[o].f : o}">` +
    (source === 'urne'
      ? `<circle cx="20" cy="20" r="16" fill="${COLOURS[o].fill}" stroke="var(--ct)" stroke-width="1.5"/>`
      : `<path d="M20,36 L5,10 A30,30 0 0,1 35,10 Z" fill="${COLOURS[o].fill}" stroke="var(--ct)" stroke-width="1.5" stroke-linejoin="round"/>`) +
    `</svg>`;

  // A single die face, for tile-select tiles
  const faceTile = (n) =>
    `<svg viewBox="0 0 40 40" width="40" height="40" xmlns="http://www.w3.org/2000/svg" data-face="${n}" role="img" aria-label="face ${n}">` +
    `<rect x="3" y="3" width="34" height="34" rx="7" fill="var(--sf)" stroke="var(--ct)" stroke-width="2"/>` +
    `<text x="20" y="28" text-anchor="middle" font-size="22" font-weight="700" fill="var(--ct)">${n}</text></svg>`;
  // Children who make a claim (their pronoun for « a-t-il / a-t-elle »)
  const KID_PR = { Lina: 'elle', Hugo: 'il', Zoé: 'elle', Nathan: 'il', Inès: 'elle', Malo: 'il' };
  const KIDS = Object.keys(KID_PR);
  // Chance or not: [card, true when chance decides]. Chance: nobody can know the result before
  // (« sans regarder », a die thrown, a wheel spun); not chance: a calculation, the calendar, nature's
  // laws, or someone choosing while looking
  const EXPERIENCES = [
    ['<span aria-hidden="true">🪙</span> On lance une pièce\u00a0: pile ou face\u00a0?', true],
    ['<span aria-hidden="true">🎲</span> On lance un dé\u00a0: sur quel nombre tombe-t-il\u00a0?', true],
    [
      '<span aria-hidden="true">🎡</span> On fait tourner la roue\u00a0: sur quelle couleur s’arrête-t-elle\u00a0?',
      true,
    ],
    [
      '<span aria-hidden="true">🫙</span> On tire une boule sans regarder\u00a0: de quelle couleur est-elle\u00a0?',
      true,
    ],
    [
      '<span aria-hidden="true">🃏</span> On tire une carte sans regarder dans le paquet mélangé\u00a0: laquelle\u00a0?',
      true,
    ],
    ['<span aria-hidden="true">🎟️</span> On tire au sort un nom dans un chapeau\u00a0: lequel\u00a0?', true],
    ['<span aria-hidden="true">🧮</span> On calcule 7 + 5\u00a0: quel est le résultat\u00a0?', false],
    ['<span aria-hidden="true">📅</span> Aujourd’hui, c’est lundi\u00a0: quel jour serons-nous demain\u00a0?', false],
    ['<span aria-hidden="true">🌅</span> Le soleil se lèvera-t-il demain matin\u00a0?', false],
    [
      '<span aria-hidden="true">👀</span> On prend dans l’urne la boule rouge, en regardant\u00a0: de quelle couleur est-elle\u00a0?',
      false,
    ],
    [
      '<span aria-hidden="true">✋</span> On pose le dé avec la main, le 6 en haut\u00a0: quel nombre voit-on\u00a0?',
      false,
    ],
    ['<span aria-hidden="true">🧊</span> On laisse un glaçon au soleil\u00a0: va-t-il fondre\u00a0?', false],
  ];

  // ── Problems from a bar chart ──────────────────────────────────────────────────────────────────────
  // A theme: what is counted (unit, plural; ofUnit « d’ » before a vowel), the bars (emoji + a name of at
  // most 8 letters: the chart's columns are narrow), a price for the two-step question
  const CHART_THEMES = [
    {
      title: 'Les fruits vendus au marché',
      unit: 'fruits',
      of: 'de',
      bars: [
        ['🍎', 'pommes'],
        ['🍌', 'bananes'],
        ['🍐', 'poires'],
        ['🍊', 'oranges'],
        ['🍑', 'pêches'],
      ],
      sold: 'vendues',
      price: { word: 'Chaque fruit coûte', unit: '€', each: [2, 3] },
    },
    {
      title: 'Les livres empruntés à la bibliothèque',
      unit: 'livres',
      of: 'de',
      bars: [
        ['📘', 'romans'],
        ['📗', 'BD'],
        ['📙', 'contes'],
        ['📕', 'albums'],
        ['📓', 'poèmes'],
      ],
      sold: 'empruntés',
    },
    {
      title: 'Les animaux vus pendant la sortie',
      unit: 'animaux',
      of: 'de',
      ofUnit: 'd’',
      bars: [
        ['🐦', 'oiseaux'],
        ['🐝', 'abeilles'],
        ['🐜', 'fourmis'],
        ['🦆', 'canards'],
        ['🐇', 'lapins'],
      ],
      sold: 'vus',
    },
  ];
  const chartLabel = ([e, n]) => `${e} ${n}`;

  const INTRO = {
    urne: 'On tire une boule sans regarder.',
    roue: 'On fait tourner la roue. Toutes les parts ont la même taille.',
    de: 'On lance ce dé. Voici ses 6 faces.',
  };
  const figure = (html) => `<div style="display:flex;justify-content:center;gap:1.5rem">${html}</div>`;

  // Event text: `items` (colours or numbers), the outcome is one of them — or none of them (`not`)
  function eventText(source, items, not) {
    if (source === 'urne') {
      const cols = items.map((c) => COLOURS[c].f).join(' ou ');
      return `Tirer une boule ${not ? "qui n'est pas " : ''}${cols}`;
    }
    if (source === 'roue')
      return `La flèche s'arrête ${not ? 'ailleurs que ' : ''}sur ${items.map((c) => 'le ' + c).join(' ou ')}`;
    return `Obtenir ${not ? "autre chose qu'" : ''}${items.map((n) => 'un ' + n).join(' ou ')}`;
  }
  const chancesOf = (outcomes, items, not) => outcomes.filter((o) => items.includes(o) !== not).length;

  // A composition: `kinds` colours (urne, roue) or numbers 1–6 (de) on `total` outcomes, each at least once
  function compose(source, total, kinds) {
    const pool = source === 'de' ? shuffle([1, 2, 3, 4, 5, 6]) : shuffle(NAMES);
    const used = pool.slice(0, kinds);
    const outcomes = [...used];
    while (outcomes.length < total) outcomes.push(randItem(used));
    return { outcomes, used, absent: pool.slice(kinds) };
  }
  const sourceOf = (params) => params.source || randItem(params.sources || ['urne', 'roue', 'de']);
  // Spinner sectors: grouped by colour, or mixed (`mix`)
  const arrange = (source, outcomes, mix) =>
    source === 'roue' && !mix ? [...outcomes].sort((a, b) => NAMES.indexOf(a) - NAMES.indexOf(b)) : outcomes;
  const chances = (a, n) => `${a} ${a > 1 ? 'chances' : 'chance'} sur ${n}`;

  // ── Probability trees (CM2: an experiment in two steps) ─────────────────────────────────────────────
  // A device: its outcomes (ids), how an outcome is drawn (kind), its sentence and the columns' heads.
  // Every device is fair: each outcome has the same chance (one ball of each colour, equal parts).
  const COIN_NAME = { P: 'Pile', F: 'Face' };
  const TREE_DEVICES = {
    piece: () => ({ kind: 'coin', outcomes: ['P', 'F'], text: 'une pièce (Pile ou Face)', head: 'pièce' }),
    roue: (k) => {
      const cols = NAMES.slice(0, k);
      return {
        kind: 'colour',
        outcomes: cols,
        text: `une roue à ${k} parts égales (${cols.map((c) => COLOURS[c].f).join(', ')})`,
        head: 'roue',
      };
    },
    roueNum: (k) => ({
      kind: 'number',
      outcomes: Array.from({ length: k }, (_, i) => String(i + 1)),
      text: `une roue à ${k} parts égales numérotées de 1 à ${k}`,
      head: 'roue',
    }),
    urne: (k) => {
      const cols = NAMES.slice(0, k);
      return {
        kind: 'colour',
        outcomes: cols,
        text: `une urne avec ${k} boules (${cols.map((c) => 'une ' + COLOURS[c].f).join(', ')})`,
        head: 'boule',
      };
    },
  };
  // Two-step experiments: the sentence, the two devices and the columns' heads
  const TREE_COMBOS = {
    pièces: () => {
      const d = TREE_DEVICES.piece();
      return {
        sentence: 'On lance une pièce (Pile ou Face), puis on la lance une 2e fois.',
        devs: [d, d],
        heads: ['1er lancer', '2e lancer'],
        same: true,
      };
    },
    pièceRoue: () => {
      const [a, b] = [TREE_DEVICES.piece(), TREE_DEVICES.roue(3)];
      return {
        sentence: `On lance ${a.text}, puis on fait tourner ${b.text}.`,
        devs: [a, b],
        heads: ['pièce', 'roue'],
      };
    },
    rouePièce: () => {
      const [a, b] = [TREE_DEVICES.roue(randItem([2, 3])), TREE_DEVICES.piece()];
      return {
        sentence: `On fait tourner ${a.text}, puis on lance ${b.text}.`,
        devs: [a, b],
        heads: ['roue', 'pièce'],
      };
    },
    urne: () => {
      const d = TREE_DEVICES.urne(randItem([2, 3]));
      return {
        sentence: `On tire une boule dans ${d.text}, on la remet, puis on tire une 2e boule.`,
        devs: [d, d],
        heads: ['1re boule', '2e boule'],
        same: true,
      };
    },
    roues: () => {
      const d = TREE_DEVICES.roueNum(3);
      return {
        sentence: `On fait tourner ${d.text}, puis on la fait tourner une 2e fois.`,
        devs: [d, d],
        heads: ['1er tour', '2e tour'],
        same: true,
        numbers: true,
      };
    },
    pièceNombres: () => {
      const [a, b] = [TREE_DEVICES.piece(), TREE_DEVICES.roueNum(randItem([3, 4]))];
      return {
        sentence: `On lance ${a.text}, puis on fait tourner ${b.text}.`,
        devs: [a, b],
        heads: ['pièce', 'roue'],
      };
    },
  };
  const comboOf = (params) => TREE_COMBOS[randItem(params.combos || Object.keys(TREE_COMBOS))]();
  // How an outcome is named in an event: « Pile », « le rouge », « le 2 »
  const outcomeName = (kind, o) => (kind === 'coin' ? COIN_NAME[o] : 'le ' + o);
  // One outcome drawn at (x, y): a coin with P / F, a coloured disc, a disc with a number
  function treeGlyph(kind, o, x, y, r) {
    if (kind === 'colour')
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${COLOURS[o].fill}" stroke="var(--ct)" stroke-width="1.5" data-o="${o}"/>`;
    const fill = kind === 'coin' ? '#fde68a' : 'var(--sf)';
    return (
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="var(--ct)" stroke-width="1.5"/>` +
      `<text x="${x}" y="${f1(y + r * 0.42)}" text-anchor="middle" font-size="${f1(r * 1.15)}" font-weight="700" fill="#1e293b" data-o="${o}">${o}</text>`
    );
  }
  // The same glyph alone, as an HTML picture (palette buttons, filled blanks)
  const glyphHtml = (kind, o) =>
    `<svg viewBox="0 0 32 32" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${kind === 'coin' ? COIN_NAME[o] : o}">${treeGlyph(kind, o, 16, 16, 14)}</svg>`;

  // Layout of a two-step tree in a 300-wide viewBox: a root on the left, stage 1 in the middle, stage 2
  // (one leaf per issue) on the right, then the issue column. `s2[p]` lists the children of stage-1 node p
  // (null: a blank « ? »); a stage-1 node with no children list gets a stub « … » (a tree only begun).
  function treeLayout(s1, s2) {
    const leaves = s2.reduce((t, c) => t + (c ? c.length : 1), 0);
    const row = leaves <= 4 ? 40 : leaves <= 6 ? 36 : 32;
    const top = 22;
    const h = top + leaves * row + 4;
    const nodes = [];
    let y0 = top + row / 2;
    s1.forEach((o, p) => {
      const kids = s2[p];
      const ys = (kids || [null]).map((_, j) => y0 + j * row);
      y0 += ys.length * row;
      const y = (ys[0] + ys[ys.length - 1]) / 2;
      nodes.push({ k: nodes.length, stage: 1, parent: -1, o, x: 105, y });
      const me = nodes.length - 1;
      if (kids) kids.forEach((c, j) => nodes.push({ k: nodes.length, stage: 2, parent: me, o: c, x: 200, y: ys[j] }));
      else nodes.push({ k: nodes.length, stage: 2, parent: me, o: undefined, x: 200, y });
    });
    return { w: 300, h, row, r: row <= 32 ? 13 : 15, nodes, root: { x: 14, y: (top + h - 4) / 2 } };
  }
  // Rendered width (px) of a tree drawing: at most 1.2 px a unit, and never over 290 px high
  const treeWidth = (L, maxH = 290) => Math.round(L.w * Math.min(1.2, maxH / L.h));
  // The tree as SVG. combo: devices + heads; tree: { s1: [ids], s2: [[ids | null]] | null } ;
  // issues: draw the issue column (both outcomes side by side); pick: leaves are tapped (wider rows)
  function arbreSvg(combo, tree, { issues = true, maxH } = {}) {
    const L = treeLayout(tree.s1, tree.s2);
    if (!issues) L.w = 225;
    const [k1, k2] = combo.devs.map((d) => d.kind);
    const parts = [];
    const head = (x, t) =>
      `<text x="${x}" y="13" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ct)">${t}</text>`;
    parts.push(head(105, combo.heads[0]), head(200, combo.heads[1]));
    if (issues) parts.push(head(262, 'issue'));
    const line = (a, b) =>
      `<line x1="${a.x}" y1="${f1(a.y)}" x2="${b.x}" y2="${f1(b.y)}" stroke="var(--ct)" stroke-width="1.5" stroke-linecap="round"/>`;
    for (const n of L.nodes) {
      const from = n.stage === 1 ? { x: L.root.x + 4, y: L.root.y } : { x: 105 + L.r, y: L.nodes[n.parent].y };
      const to = { x: n.x - L.r, y: n.y };
      if (n.o === undefined) {
        parts.push(
          `<line x1="${from.x}" y1="${f1(from.y)}" x2="${from.x + 30}" y2="${f1(from.y)}" stroke="var(--ct)" stroke-width="1.5" stroke-dasharray="3 4"/>` +
            `<text x="${from.x + 44}" y="${f1(from.y + 5)}" text-anchor="middle" font-size="16" fill="var(--ct)" data-stub="1">…</text>`
        );
        continue;
      }
      parts.push(line(from, to));
    }
    parts.push(`<circle cx="${L.root.x}" cy="${f1(L.root.y)}" r="4" fill="var(--ct)"/>`);
    for (const n of L.nodes) {
      if (n.o === undefined) continue;
      const kind = n.stage === 1 ? k1 : k2;
      const at = `data-node="${n.k}" data-stage="${n.stage}" data-parent="${n.parent}"`;
      if (n.o === null) {
        parts.push(
          `<g ${at} data-blank="1"><circle cx="${n.x}" cy="${f1(n.y)}" r="${L.r}" fill="var(--sf)" stroke="var(--ct)" stroke-width="1.5" stroke-dasharray="4 3"/>` +
            `<text x="${n.x}" y="${f1(n.y + 5)}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ct)">?</text></g>`
        );
        continue;
      }
      parts.push(`<g ${at}>${treeGlyph(kind, n.o, n.x, f1(n.y), L.r)}</g>`);
      if (issues && n.stage === 2) {
        const first = L.nodes[n.parent].o;
        parts.push(
          `<g data-issue="${n.k}">${treeGlyph(k1, first, 250, f1(n.y), 9)}${treeGlyph(k2, n.o, 274, f1(n.y), 9)}</g>`
        );
      }
    }
    const said = (kind, o) => (o === null ? '?' : kind === 'coin' ? COIN_NAME[o] : o);
    const label =
      'Arbre : ' +
      tree.s1
        .map((o, p) =>
          tree.s2[p]
            ? `${said(k1, o)} puis ${tree.s2[p].map((c) => (c === null ? '?' : said(k2, c))).join(' ou ')}`
            : `${said(k1, o)} puis …`
        )
        .join(' ; ');
    return {
      svg:
        `<svg viewBox="0 0 ${L.w} ${L.h}" width="100%" xmlns="http://www.w3.org/2000/svg" data-tree="1" role="img" aria-label="${label}" style="display:block">` +
        parts.join('') +
        `</svg>`,
      layout: L,
      width: treeWidth(L, maxH),
    };
  }
  const fullTree = (combo) => ({
    s1: [...combo.devs[0].outcomes],
    s2: combo.devs[0].outcomes.map(() => [...combo.devs[1].outcomes]),
  });
  // Every issue [o1, o2] of a combo, in the tree's order
  const issuesOf = (combo) => combo.devs[0].outcomes.flatMap((a) => combo.devs[1].outcomes.map((b) => [a, b]));
  // Events on an issue: [text after « obtenir », test]
  function treeEvents(combo) {
    const [d1, d2] = combo.devs;
    const ev = [];
    const both = [...new Set([...d1.outcomes, ...d2.outcomes])];
    if (combo.same) {
      ev.push(['deux fois le même résultat', ([a, b]) => a === b]);
      ev.push(['deux résultats différents', ([a, b]) => a !== b]);
      for (const x of both) {
        const nm = outcomeName(d1.kind, x);
        ev.push([`au moins une fois ${nm}`, ([a, b]) => a === x || b === x]);
        ev.push([`exactement une fois ${nm}`, ([a, b]) => (a === x) !== (b === x)]);
        ev.push([`${nm} au 1er essai`, ([a]) => a === x]);
      }
      for (const x of d1.outcomes)
        for (const y of d2.outcomes)
          if (x !== y)
            ev.push([`${outcomeName(d1.kind, x)} puis ${outcomeName(d2.kind, y)}`, ([a, b]) => a === x && b === y]);
    } else {
      for (const x of d1.outcomes)
        for (const y of d2.outcomes)
          ev.push([`${outcomeName(d1.kind, x)} et ${outcomeName(d2.kind, y)}`, ([a, b]) => a === x && b === y]);
      for (const x of d1.outcomes) ev.push([outcomeName(d1.kind, x), ([a]) => a === x]);
      for (const x of d2.outcomes) ev.push([outcomeName(d2.kind, x), ([, b]) => b === x]);
      for (const x of d1.outcomes)
        if (d2.outcomes.length > 2)
          ev.push([
            `${outcomeName(d1.kind, x)} mais pas ${outcomeName(d2.kind, d2.outcomes[0])}`,
            ([a, b]) => a === x && b !== d2.outcomes[0],
          ]);
    }
    if (combo.numbers) {
      for (let s = 3; s <= 5; s++) ev.push([`une somme égale à ${s}`, ([a, b]) => +a + +b === s]);
      for (let s = 3; s <= 4; s++) ev.push([`une somme plus grande que ${s}`, ([a, b]) => +a + +b > s]);
    }
    return ev;
  }

  const generators = {
    // hasardPossible: mcq — an urn / spinner / special die is drawn; is the event impossible, possible or
    //   certain? With levels: 4, « peu probable » (at most 1 chance in 4) and « très probable » (at least
    //   3 in 4) replace « possible »; levels: 5 adds « une chance sur deux ».
    //   params: source ('urne' | 'roue' | 'de', or sources: list to pick from), levels (3 | 4 | 5),
    //   total ([4, 8] outcomes; a die always has 6), mix (false — spinner colours mixed)
    hasardPossible: {
      generate(params = {}) {
        const source = sourceOf(params);
        const levels = [4, 5].includes(params.levels) ? params.levels : 3;
        const LABELS = {
          3: ['Impossible', 'Possible', 'Certain'],
          4: ['Impossible', 'Peu probable', 'Très probable', 'Certain'],
          5: ['Impossible', 'Peu probable', 'Une chance sur deux', 'Très probable', 'Certain'],
        }[levels];
        const [tMin, tMax] = params.total || [4, 8];
        const want = rand(0, LABELS.length - 1);
        const levelOf = (a, n) => {
          if (a === 0) return 0;
          if (a === n) return LABELS.length - 1;
          if (levels === 3) return 1;
          if (levels === 5 && a * 2 === n) return 2;
          return a * 4 <= n ? 1 : a * 4 >= 3 * n ? levels - 2 : -1;
        };
        for (let tries = 0; tries < 500; tries++) {
          const total = source === 'de' ? 6 : rand(tMin, tMax);
          const { outcomes, used, absent } = compose(source, total, rand(2, Math.min(3, total)));
          // Candidate events: one item (there or not), two items, « not » one item
          const events = [];
          for (const x of [...used, ...absent.slice(0, 1)]) events.push([[x], false], [[x], true]);
          for (let i = 0; i < used.length; i++)
            for (let j = i + 1; j < used.length; j++) events.push([[used[i], used[j]], false]);
          if (absent.length) events.push([[used[0], absent[0]], false]);
          const ok = events.filter(([items, not]) => levelOf(chancesOf(outcomes, items, not), total) === want);
          if (!ok.length) continue;
          const [items, not] = randItem(ok);
          const drawn = arrange(source, outcomes, params.mix);
          return {
            type: 'mcq',
            title: `${eventText(source, items, not)}, c'est…`,
            body: `<p>${INTRO[source]}</p>` + figure(chanceSvg(source, drawn)),
            mcqChoices: LABELS,
            mcqAnswer: want,
          };
        }
        throw new Error('hasardPossible: no event found');
      },
    },

    // hasardComparer: mcq — two urns (or spinners) A and B: with which one is a colour more (or less)
    //   likely? params: source ('urne' | 'roue'), sameTotal (false — both have as many outcomes, the
    //   counts can be compared directly), trap (false — the likelier one has fewer balls of the colour),
    //   equal (0 — chance both give the same odds), ask ('plus' | 'moins', default 'plus'),
    //   total ([4, 10]), mix (false)
    hasardComparer: {
      generate(params = {}) {
        const source = params.source || randItem(['urne', 'roue']);
        const [tMin, tMax] = params.total || [4, 10];
        const ask = params.ask || 'plus';
        const equal = Math.random() < (params.equal ?? 0);
        const colour = randItem(NAMES);
        const others = shuffle(NAMES.filter((c) => c !== colour));
        let pair;
        for (let tries = 0; tries < 2000 && !pair; tries++) {
          const n1 = rand(tMin, tMax);
          const n2 = params.sameTotal ? n1 : rand(tMin, tMax);
          const a1 = rand(1, n1 - 1);
          const a2 = rand(1, n2 - 1);
          const [p1, p2] = [a1 / n1, a2 / n2];
          if (equal) {
            if (p1 !== p2 || (n1 === n2 && !params.sameTotal)) continue; // 2 in 4 vs 3 in 6, not twins
          } else {
            if (Math.abs(p1 - p2) < (params.sameTotal ? 0.01 : 0.15)) continue;
            // trap: the likelier one has fewer balls of the colour
            if (params.trap && !((p1 > p2 && a1 < a2) || (p2 > p1 && a2 < a1))) continue;
            if (!params.trap && !params.sameTotal && p1 > p2 !== a1 > a2) continue;
          }
          pair = [
            [a1, n1],
            [a2, n2],
          ];
        }
        if (!pair) throw new Error('hasardComparer: no pair found');
        const pictures = pair.map(([a, n], i) => {
          const rest = n - a;
          const k = rest > 1 && Math.random() < 0.5 ? 2 : 1;
          const fill = Array.from({ length: rest }, (_, j) => others[(j + i) % k]);
          const outcomes = [...Array(a).fill(colour), ...fill];
          return chanceSvg(source, arrange(source, outcomes, params.mix), 120);
        });
        const [p1, p2] = pair.map(([a, n]) => a / n);
        const what = source === 'urne' ? `tirer une boule ${COLOURS[colour].f}` : `tomber sur le ${colour}`;
        const name = source === 'urne' ? "l'urne" : 'la roue';
        const Name = source === 'urne' ? "L'urne" : 'La roue';
        return {
          type: 'mcq',
          title: `Avec quelle ${source === 'urne' ? 'urne' : 'roue'} a-t-on le ${ask} de chances de ${what}\u00a0?`,
          body:
            `<p>${INTRO[source]}</p>` +
            figure(
              pictures
                .map((svg, i) => `<div style="text-align:center">${svg}<div><strong>${'AB'[i]}</strong></div></div>`)
                .join('')
            ),
          mcqChoices: [`${Name} A`, `${Name} B`, `Autant avec ${name} A qu'avec ${name} B`],
          mcqAnswer: equal ? 2 : p1 > p2 === (ask === 'plus') ? 0 : 1,
        };
      },
    },

    // hasardChances: mcq — « a chances sur b » for an event on a drawn urn / spinner / die.
    //   params: source / sources, total ([4, 10]; a die has 6), union (false — the event may name two
    //   items), mix (false). Distractors: a sur (b − a), (b − a) sur b, 1 sur (number of colours),
    //   (a + 1) sur b — never one equal in value to the answer.
    hasardChances: {
      generate(params = {}) {
        const source = sourceOf(params);
        const [tMin, tMax] = params.total || [4, 10];
        for (let tries = 0; tries < 500; tries++) {
          const total = source === 'de' ? 6 : rand(tMin, tMax);
          const { outcomes, used } = compose(source, total, rand(2, Math.min(4, total - 1)));
          const items = params.union && used.length > 2 && Math.random() < 0.5 ? used.slice(0, 2) : [randItem(used)];
          const a = chancesOf(outcomes, items, false);
          if (a === total) continue;
          const value = (s) => {
            const [x, y] = s.match(/\d+/g).map(Number);
            return x / y;
          };
          const answer = chances(a, total);
          const wrong = shuffle(
            [chances(a, total - a), chances(total - a, total), chances(1, used.length), chances(a + 1, total)].filter(
              (s, i, all) =>
                all.findIndex((t) => value(t) === value(s)) === i && value(s) !== a / total && value(s) <= 1
            )
          ).slice(0, 3);
          if (wrong.length < 3) continue;
          const choices = shuffle([answer, ...wrong]);
          return {
            type: 'mcq',
            title: `${eventText(source, items, false)}\u00a0: combien de chances\u00a0?`,
            body: `<p>${INTRO[source]}</p>` + figure(chanceSvg(source, arrange(source, outcomes, params.mix))),
            mcqChoices: choices,
            mcqAnswer: choices.indexOf(answer),
          };
        }
        throw new Error('hasardChances: no event found');
      },
    },

    // hasardRanger: drag-sort — order the colours of an urn / spinner from least to most likely (or the
    //   reverse). Colour tiles keep their listed order, which is the answer.
    //   params: source ('urne' | 'roue'), count (3 colours), total ([6, 12]), direction ('asc' | 'desc'),
    //   mix (false)
    hasardRanger: {
      generate(params = {}) {
        const source = params.source || randItem(['urne', 'roue']);
        const count = params.count || 3;
        const [tMin, tMax] = params.total || [6, 12];
        const direction = params.direction || randItem(['asc', 'desc']);
        const min = (count * (count + 1)) / 2; // counts 1, 2, … all different
        let counts;
        do {
          const total = rand(Math.max(tMin, min), Math.max(tMax, min));
          counts = Array.from({ length: count }, () => 1);
          for (let left = total - count; left > 0; left--) counts[rand(0, count - 1)]++;
        } while (new Set(counts).size !== count);
        const cols = shuffle(NAMES).slice(0, count);
        const outcomes = cols.flatMap((c, i) => Array(counts[i]).fill(c));
        const byChance = cols.map((c, i) => [c, counts[i]]).sort((x, y) => x[1] - y[1]);
        const ordered = (direction === 'asc' ? byChance : byChance.reverse()).map(([c]) => colourTile(source, c));
        return {
          type: 'drag-sort',
          title: `Range les couleurs de la ${direction === 'asc' ? 'moins probable à la plus probable' : 'plus probable à la moins probable'}.`,
          body: `<p>${INTRO[source]}</p>` + figure(chanceSvg(source, arrange(source, outcomes, params.mix))),
          direction,
          tiles: ordered,
        };
      },
    },

    // hasardIssues: tile-select — an urn / spinner / special die is drawn; tap every possible outcome
    //   (« issue ») among the tiles: the colours or faces that are there (each once, however many balls
    //   carry it) and 1–2 that are not. params: source / sources, total ([4, 9]; a die has 6), mix
    hasardIssues: {
      generate(params = {}) {
        const source = sourceOf(params);
        const [tMin, tMax] = params.total || [4, 9];
        const total = source === 'de' ? 6 : rand(tMin, tMax);
        const { outcomes, used, absent } = compose(source, total, rand(2, source === 'de' ? 4 : 3));
        const wrong = absent.slice(0, rand(1, Math.min(2, absent.length)));
        const tiles = shuffle([...used.map((o) => [o, true]), ...wrong.map((o) => [o, false])]);
        return {
          type: 'tile-select',
          title: 'Touche toutes les issues possibles.',
          body:
            `<p>${INTRO[source]} ${source === 'de' ? 'Sur quel nombre peut-il tomber' : source === 'urne' ? 'De quelle couleur peut être la boule' : 'Sur quelle couleur la flèche peut-elle s’arrêter'}\u00a0?</p>` +
            figure(chanceSvg(source, arrange(source, outcomes, params.mix))),
          tiles: tiles.map(([o]) => (source === 'de' ? faceTile(o) : colourTile(source, o))),
          tileAnswers: tiles.map(([, ok], i) => (ok ? i : -1)).filter((i) => i >= 0),
        };
      },
    },

    // hasardDeuxIssues: mcq — « deux issues ne veut pas dire une chance sur deux ». A child says: either
    //   it is X or it is not, two possibilities, so one chance in two. Is that right? The drawing decides:
    //   more, fewer or exactly one chance in two. params: source / sources (urne, roue: two colours; de: a
    //   usual die or a special one), total ([4, 10]), equal (0.2 — chance it really is one in two), mix
    hasardDeuxIssues: {
      generate(params = {}) {
        const source = sourceOf(params);
        const [tMin, tMax] = params.total || [4, 10];
        const equal = Math.random() < (params.equal ?? 0.2);
        const [kid] = shuffle(KIDS);
        for (let tries = 0; tries < 500; tries++) {
          let outcomes, item, claim;
          if (source === 'de') {
            const usual = Math.random() < 0.5;
            outcomes = usual ? [1, 2, 3, 4, 5, 6] : compose('de', 6, rand(2, 3)).outcomes;
            item = randItem(outcomes);
            claim = `Soit le dé tombe sur ${item}, soit il ne tombe pas sur ${item}\u00a0: il y a deux possibilités, donc une chance sur deux d’obtenir un ${item}.`;
          } else {
            const total = rand(tMin, tMax);
            const [c1, c2] = shuffle(NAMES).slice(0, 2);
            const a = rand(1, total - 1);
            outcomes = [...Array(a).fill(c1), ...Array(total - a).fill(c2)];
            item = c1;
            claim =
              source === 'urne'
                ? `Il y a deux couleurs, ${COLOURS[c1].f} ou ${COLOURS[c2].f}\u00a0: donc une chance sur deux de tirer une boule ${COLOURS[c1].f}.`
                : `La flèche s’arrête sur le ${c1} ou sur le ${c2}\u00a0: deux possibilités, donc une chance sur deux de tomber sur le ${c1}.`;
          }
          const a = outcomes.filter((o) => o === item).length;
          const n = outcomes.length;
          if ((2 * a === n) !== equal) continue;
          const answer = 2 * a === n ? 0 : 2 * a > n ? 1 : 2;
          return {
            type: 'mcq',
            title: `${eventText(source, [item], false)}\u00a0: ${kid} a-t-${KID_PR[kid]} raison\u00a0?`,
            body:
              `<p>${INTRO[source]}</p>` +
              figure(chanceSvg(source, arrange(source, outcomes, params.mix))) +
              `<p><span aria-hidden="true">💬</span> <strong>${kid}</strong>\u00a0: «\u00a0${claim}\u00a0»</p>`,
            mcqChoices: [
              'Oui, c’est une chance sur deux',
              'Non, il y a plus d’une chance sur deux',
              'Non, il y a moins d’une chance sur deux',
            ],
            mcqAnswer: answer,
          };
        }
        throw new Error('hasardDeuxIssues: no drawing found');
      },
    },

    // hasardOuPas: classify — is it chance (« Le hasard décide ») or can we know it beforehand
    //   (« On le sait à l'avance »)? 6 cards from a fixed list, each with its emoji; params: count (6)
    hasardOuPas: {
      generate(params = {}) {
        const count = params.count || 6;
        const half = Math.floor(count / 2);
        const pick = [
          ...shuffle(EXPERIENCES.filter(([, h]) => h)).slice(0, count - half),
          ...shuffle(EXPERIENCES.filter(([, h]) => !h)).slice(0, half),
        ];
        return {
          type: 'classify',
          classifyStack: true,
          title: 'Le hasard décide-t-il\u00a0?',
          body: '<p>Range chaque carte dans la bonne boîte.</p>',
          categories: [
            { id: 'hasard', label: '🎲 Le hasard décide' },
            { id: 'avance', label: '📌 On le sait à l’avance' },
          ],
          items: shuffle(pick).map(([html, h]) => ({ html, cat: h ? 'hasard' : 'avance' })),
        };
      },
    },

    // graphiqueProbleme: bar-chart (read) — a bar chart of a theme, then questions from it, one step
    //   to several: read a bar, how many more, how many altogether, and a two-step one (how many more
    //   to reach the biggest bar, or what a bar brought in at so many € each).
    //   params: bars (4), step (5: the graduation; values are multiples of it), max (50), asks
    //   (['lire', 'ecart', 'total', 'etapes']: one question each, in this order)
    graphiqueProbleme: {
      generate(params = {}) {
        const theme = randItem(CHART_THEMES);
        const count = params.bars || 4;
        const step = params.step || 5;
        const max = params.max || 50;
        const asks = params.asks || ['lire', 'ecart', 'total', 'etapes'];
        for (let tries = 0; tries < 500; tries++) {
          const bars = shuffle(theme.bars).slice(0, count);
          const values = bars.map(() => step * rand(1, max / step));
          if (new Set(values).size !== count) continue; // no two bars alike: « the biggest » is one
          const [i, j] = shuffle([...Array(count).keys()]);
          const [vi, vj] = [values[i], values[j]];
          if (vi === vj) continue;
          const [hi, lo] = vi > vj ? [i, j] : [j, i];
          const name = (k) => bars[k][1];
          const top = values.indexOf(Math.max(...values));
          const questions = [];
          for (const a of asks) {
            if (a === 'lire') questions.push({ text: `Combien ${theme.of} ${name(i)}\u00a0?`, answer: String(vi) });
            if (a === 'ecart')
              questions.push({
                text: `Combien ${theme.of} ${name(hi)} de plus que ${theme.of} ${name(lo)}\u00a0?`,
                answer: String(values[hi] - values[lo]),
              });
            if (a === 'total')
              questions.push({
                text: `Combien ${theme.ofUnit || theme.of + ' '}${theme.unit} en tout\u00a0?`,
                answer: String(values.reduce((x, y) => x + y, 0)),
              });
            if (a === 'etapes') {
              const k = [...Array(count).keys()].find((x) => x !== top && x !== i) ?? lo;
              if (theme.price && Math.random() < 0.5) {
                const each = rand(...theme.price.each);
                questions.push({
                  text: `${theme.price.word} ${each}\u00a0€. Combien d’euros ont rapporté les ${name(k)}\u00a0?`,
                  answer: String(values[k] * each),
                });
              } else
                questions.push({
                  text: `Combien ${theme.of} ${name(k)} faudrait-il en plus pour en avoir autant que ${theme.of} ${name(top)}\u00a0?`,
                  answer: String(values[top] - values[k]),
                });
            }
          }
          return {
            type: 'bar-chart',
            title: theme.title,
            body: `<p>Les graduations vont de <strong>${step} en ${step}</strong>.</p>`,
            bc: {
              mode: 'read',
              labels: bars.map(chartLabel),
              values,
              yMax: max,
              yStep: step,
              unit: theme.unit,
              questions,
            },
          };
        }
        throw new Error('graphiqueProbleme: no chart');
      },
    },

    // graphiquePictogramme: bar-chart (build) — a pictogram (rows of emojis, one emoji = `scale` items)
    //   gives the data; build the bar chart by tapping the cells. params: bars (4), scale (1 | 2 | 5),
    //   max (10 bar cells), step (1: what a cell is worth; with scale 2, cells of 2)
    graphiquePictogramme: {
      generate(params = {}) {
        const theme = randItem(CHART_THEMES);
        const count = params.bars || 4;
        const scale = params.scale || 1;
        const step = params.step || scale;
        const cells = params.max || 10;
        for (let tries = 0; tries < 500; tries++) {
          const bars = shuffle(theme.bars).slice(0, count);
          const icons = bars.map(() => rand(1, Math.floor((cells * step) / scale)));
          const values = icons.map((n) => n * scale);
          if (values.some((v) => v % step || v > cells * step) || new Set(values).size < count - 1) continue;
          const rows = bars
            .map(
              (b, k) =>
                `<tr><td style="text-align:right;padding:.2rem .5rem;white-space:nowrap">${b[1]}</td><td data-picto="${b[0]}" style="font-size:1.4rem;letter-spacing:.1rem;padding:.2rem .5rem;text-align:left">${b[0].repeat(icons[k])}</td></tr>`
            )
            .join('');
          return {
            type: 'bar-chart',
            title: `Construis le diagramme\u00a0: ${theme.title.toLowerCase()}`,
            body:
              `<table class="not-prose" style="margin:0 auto .5rem;border-collapse:collapse">${rows}</table>` +
              (scale > 1
                ? `<p><strong>Attention\u00a0:</strong> un dessin compte pour <strong>${scale} ${theme.unit}</strong>.</p>`
                : '<p>Un dessin compte pour 1.</p>') +
              '<p>Touche les cases pour monter chaque barre.</p>',
            bc: {
              mode: 'build',
              labels: bars.map(chartLabel),
              values,
              yMax: cells * step,
              yStep: step,
              unit: theme.unit,
              questions: [],
            },
          };
        }
        throw new Error('graphiquePictogramme: no pictogram');
      },
    },

    // arbreCompleter: prob-tree (fill) — an experiment in two steps (a coin, a spinner, an urn with the
    //   ball put back); complete its tree by tapping each « ? » and choosing an outcome. Any order of the
    //   branches is right as long as every branch holds each outcome once.
    //   params: combos (pièces | pièceRoue | rouePièce | urne | roues | pièceNombres), blanks ('branche': a
    //   whole later branch | 'feuilles': leaves here and there | 'tout': the whole tree, stage 1 too)
    arbreCompleter: {
      generate(params = {}) {
        const combo = comboOf(params);
        const t = fullTree(combo);
        const blanks = params.blanks || 'branche';
        const s1 = [...t.s1];
        let s2 = t.s2.map((c) => [...c]);
        if (blanks === 'branche') {
          const p = rand(1, s1.length - 1);
          s2[p] = s2[p].map(() => null);
        } else if (blanks === 'feuilles') {
          // half the leaves, at least one in every branch, never a whole branch but the last
          s2 = s2.map((c, p) => {
            const keep = shuffle(c.map((_, j) => j)).slice(
              0,
              p === s2.length - 1 ? 0 : rand(1, Math.ceil(c.length / 2))
            );
            return c.map((o, j) => (keep.includes(j) ? o : null));
          });
        } else {
          s1.fill(null);
          s2 = s2.map((c) => c.map(() => null));
        }
        const full = arbreSvg(combo, fullTree(combo), { issues: false }).layout.nodes;
        const { svg, layout, width } = arbreSvg(combo, { s1, s2 }, { issues: false });
        const solution = {};
        for (const n of layout.nodes) if (n.o === null) solution[n.k] = full[n.k].o;
        return {
          type: 'prob-tree',
          title: 'Complète l’arbre',
          body: `<p>${combo.sentence}</p>`,
          pt: {
            mode: 'fill',
            svg,
            view: {
              px: width,
              w: layout.w,
              h: layout.h,
              r: layout.r,
              row: layout.row,
              nodes: layout.nodes.map(({ k, stage, parent, o, x, y }) => ({ k, stage, parent, o, x, y })),
            },
            palette: combo.devs.map((d) => d.outcomes.map((o) => ({ o, html: glyphHtml(d.kind, o) }))),
            solution,
          },
        };
      },
    },

    // arbreIssues: prob-tree (pick) — the whole tree is drawn with its issues; tap every issue where the
    //   event happens (« au moins une fois Pile », « deux fois le même résultat », « une somme égale à 4 »…).
    //   params: combos, min (2 — fewest issues that fit)
    arbreIssues: {
      generate(params = {}) {
        for (let tries = 0; tries < 200; tries++) {
          const combo = comboOf(params);
          const all = issuesOf(combo);
          const ok = treeEvents(combo).filter(([, f]) => {
            const a = all.filter(f).length;
            return a >= (params.min ?? 2) && a < all.length;
          });
          if (!ok.length) continue;
          const [text, f] = randItem(ok);
          const { svg, layout, width } = arbreSvg(combo, fullTree(combo));
          const leaves = layout.nodes.filter((n) => n.stage === 2);
          return {
            type: 'prob-tree',
            title: 'Quelles issues conviennent\u00a0?',
            body: `<p>${combo.sentence}</p><p>Touche toutes les issues où l’on obtient <strong>${text}</strong>.</p>`,
            pt: {
              mode: 'pick',
              svg,
              view: {
                px: width,
                w: layout.w,
                h: layout.h,
                r: layout.r,
                row: layout.row,
                nodes: layout.nodes.map(({ k, stage, parent, o, x, y }) => ({ k, stage, parent, o, x, y })),
              },
              answers: leaves.filter((n) => f([layout.nodes[n.parent].o, n.o])).map((n) => n.k),
            },
          };
        }
        throw new Error('arbreIssues: no event');
      },
    },

    // arbreChances: mcq — the tree and its issues are drawn (all equally likely); « a chances sur n »
    //   for an event. Distractors: a over the number of branches added (n1 + n2), the issues that do not
    //   fit, a over the rest, 1 over n — never two choices of the same value.
    //   params: combos, min (1)
    arbreChances: {
      generate(params = {}) {
        for (let tries = 0; tries < 200; tries++) {
          const combo = comboOf(params);
          const all = issuesOf(combo);
          const n = all.length;
          const ok = treeEvents(combo).filter(([, f]) => {
            const a = all.filter(f).length;
            return a >= (params.min ?? 1) && a < n;
          });
          if (!ok.length) continue;
          const [text, f] = randItem(ok);
          const a = all.filter(f).length;
          const [n1, n2] = combo.devs.map((d) => d.outcomes.length);
          const seen = new Set([a / n]);
          const wrong = [];
          for (const [x, y] of shuffle([
            [a, n1 + n2],
            [n - a, n],
            [a, n - a],
            [1, n],
            [a, n2],
          ])) {
            if (x < 1 || x > y || seen.has(x / y)) continue;
            seen.add(x / y);
            wrong.push(chances(x, y));
          }
          if (wrong.length < 3) continue;
          const choices = shuffle([chances(a, n), ...wrong.slice(0, 3)]);
          return {
            type: 'mcq',
            title: `Combien de chances d’obtenir ${text}\u00a0?`,
            body:
              `<p>${combo.sentence} Toutes les issues ont la même chance.</p>` +
              (({ svg, width }) => `<div style="width:min(100%,${width}px);margin:0 auto">${svg}</div>`)(
                arbreSvg(combo, fullTree(combo), { maxH: 210 })
              ),
            mcqChoices: choices,
            mcqAnswer: choices.indexOf(chances(a, n)),
            mcqGrid: true,
          };
        }
        throw new Error('arbreChances: no event');
      },
    },

    // arbreCompter: mcq — how many issues in all? With aide 'arbre' the whole tree is drawn (count its
    //   ends); with 'début' it is begun (the first branch drawn, the others « … »); with 'aucune' only the
    //   sentence. Distractors: n1 + n2 (adding instead of
    //   multiplying), n1 × n2 ± 1, the larger of n1, n2.
    //   params: combos, aide ('arbre' | 'début' | 'aucune')
    arbreCompter: {
      generate(params = {}) {
        const combo = comboOf(params);
        const [n1, n2] = combo.devs.map((d) => d.outcomes.length);
        const n = n1 * n2;
        const wrong = [...new Set([n1 + n2, n + 1, n - 1, Math.max(n1, n2), n + n1])].filter((x) => x !== n && x > 0);
        const choices = [n, ...shuffle(wrong).slice(0, 3)].sort((x, y) => x - y).map(String);
        const begun = {
          s1: [...combo.devs[0].outcomes],
          s2: combo.devs[0].outcomes.map((_, p) => (p === 0 ? [...combo.devs[1].outcomes] : null)),
        };
        return {
          type: 'mcq',
          title: 'Combien d’issues y a-t-il en tout\u00a0?',
          body:
            `<p>${combo.sentence}</p>` +
            (params.aide === 'aucune'
              ? '<p>Imagine l’arbre de toutes les issues.</p>'
              : params.aide === 'arbre'
                ? (({ svg, width }) =>
                    `<p>Chaque bout de l’arbre est une issue.</p><div style="width:min(100%,${width}px);margin:0 auto">${svg}</div>`)(
                    arbreSvg(combo, fullTree(combo), { issues: false, maxH: 230 })
                  )
                : (({ svg, width }) =>
                    `<p>L’arbre est commencé.</p><div style="width:min(100%,${width}px);margin:0 auto">${svg}</div>`)(
                    arbreSvg(combo, begun, { issues: false, maxH: 230 })
                  )),
          mcqChoices: choices,
          mcqAnswer: choices.indexOf(String(n)),
          mcqCompact: true,
        };
      },
    },

    // hasardMemoire: mcq — independence (« le dé ne se souvient pas »): a child got the same result 4 to 6
    //   times in a row; at the next throw, is it likelier, less likely, or as likely? (ask 'prochain'), or
    //   how many chances (ask 'chances'). params: source ('de' | 'pièce', or sources), ask
    hasardMemoire: {
      generate(params = {}) {
        const source = params.source || randItem(params.sources || ['de', 'pièce']);
        const ask = params.ask || 'prochain';
        const kid = randItem(KIDS);
        const Pr = KID_PR[kid][0].toUpperCase() + KID_PR[kid].slice(1);
        const k = rand(4, 6);
        const de = source === 'de';
        const x = de ? String(rand(1, 6)) : randItem(['P', 'F']);
        const tile = de
          ? faceTile(x)
          : `<span style="display:inline-block;width:40px;height:40px">${glyphHtml('coin', x)}</span>`;
        const nm = de ? `le ${x}` : COIN_NAME[x];
        const Nm = de ? `Le ${x}` : COIN_NAME[x];
        let title, choices, answer;
        if (ask === 'chances') {
          const faces = de ? 6 : 2;
          title = `Au lancer suivant, combien de chances d’obtenir ${nm}\u00a0?`;
          const right = chances(1, faces);
          choices = shuffle([
            right,
            'Aucune chance\u00a0: il est déjà sorti',
            `${chances(faces, faces)}\u00a0: il sort à chaque fois`,
          ]);
          answer = choices.indexOf(right);
        } else {
          title = 'Au lancer suivant, que peut-on dire\u00a0?';
          const right = de ? `${Nm} a autant de chances que les autres faces` : 'Pile et Face ont autant de chances';
          const other = de ? null : COIN_NAME[x === 'P' ? 'F' : 'P'];
          choices = shuffle([
            right,
            `${Nm} a plus de chances de sortir`,
            de ? `${Nm} a moins de chances de sortir` : `${other} a plus de chances de sortir`,
          ]);
          answer = choices.indexOf(right);
        }
        return {
          type: 'mcq',
          title,
          body:
            `<p>${kid} lance ${de ? 'un dé ordinaire' : 'une pièce'} ${k} fois de suite. ${Pr} obtient\u00a0:</p>` +
            `<div style="display:flex;justify-content:center;gap:.4rem;margin:.5rem 0" data-history="${x}">${tile.repeat(k)}</div>`,
          mcqChoices: choices,
          mcqAnswer: answer,
        };
      },
    },
  };

  // ── diagrammeTexte (CM2, bar-chart build): the data are in a text, some said straight, some by a relation
  // (« 10 de plus que », « deux fois moins que ») — work them out, then build the bar chart. params: bars (4),
  // step (5), max (12 cells)
  const deOf = (w) => (/^[aeéèêiîoôuûh]/i.test(w) ? `d’${w}` : `de ${w}`);
  generators.diagrammeTexte = {
    generate(params = {}) {
      const count = params.bars || 4;
      const step = params.step || 5;
      const cells = params.max || 12;
      for (let tries = 0; tries < 500; tries++) {
        const theme = randItem(CHART_THEMES);
        const bars = shuffle(theme.bars).slice(0, count);
        const v = bars.map(() => rand(1, cells) * step);
        const [a, b, c, d] = v;
        // c is a + gap or a − gap; d is b × 2 or b ÷ 2
        const gap = c - a;
        if (!gap || Math.abs(gap) < step) continue;
        const dbl = d === 2 * b ? 'plus' : 2 * d === b ? 'moins' : null;
        if (count >= 4 && !dbl) continue;
        if (new Set(v).size < count) continue;
        const n = (k) => bars[k][1];
        let text = `${theme.title}\u00a0: on a compté <strong>${a}</strong> ${n(0)} et <strong>${b}</strong> ${n(1)}. `;
        text += `Il y a <strong>${Math.abs(gap)}</strong> ${n(2)} de ${gap > 0 ? 'plus' : 'moins'} que ${deOf(n(0))}`;
        if (count >= 4) text += `, et <strong>deux fois ${dbl}</strong> ${deOf(n(3))} que ${deOf(n(1))}`;
        text += '.';
        return {
          type: 'bar-chart',
          title: 'Du texte au diagramme',
          body: `<p data-texte>${text}</p><p>Calcule ce qui manque, puis touche les cases pour monter chaque barre.</p>`,
          bc: {
            mode: 'build',
            labels: bars.map(chartLabel),
            values: v,
            yMax: cells * step,
            yStep: step,
            unit: theme.unit,
            questions: [],
          },
        };
      }
      throw new Error('diagrammeTexte: no data');
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = generators;
  else Object.assign((root.AppGenerators = root.AppGenerators || {}), generators);
})(typeof window !== 'undefined' ? window : globalThis);
