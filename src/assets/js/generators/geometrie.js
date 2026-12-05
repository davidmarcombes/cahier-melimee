/**
 * Generators — Espace et géométrie — figures dans toute orientation (trouverFormes), angles sans rapporteur
 * (trouverAngles, comparerAngles, rangerAngles). Every drawing is checked again from its markup by
 * scripts/lib/shapes.js. Tracer sur quadrillage (tracerGrille, grid-board draw), checked by scripts/lib/grid-board.js.
 * Tangram (tangramFigure), checked by scripts/lib/tangram.js.
 * Browser: registers into window.AppGenerators (needs generators/_core.js first) · Node: module.exports
 */
(function (root) {
  const { rand, randItem, shuffle } =
    typeof module !== 'undefined' && module.exports ? require('./_core.js') : root.GenCore;

  // Angles (trouverAngles, comparerAngles, rangerAngles) — no protractor at the cours moyen: angles are
  // drawn and compared by eye, never read in degrees. Checked from the drawing by scripts/lib/shapes.js.
  const pickF = (a, b) => a + Math.random() * (b - a);
  const ANGLE_RANGES = { aigu: [25, 70], droit: [90, 90], obtus: [110, 160] };
  const NEAR_ANGLE_RANGES = { aigu: [64, 76], droit: [90, 90], obtus: [104, 116] };
  // Two arms of arms[i] px (26–60) from a vertex, the first at `turn` degrees, the second `deg` further
  // anticlockwise, with an arc in the angle. Fixed scale, centred, so arm lengths compare from one drawing
  // to the next; only a drawing wider than the box is shrunk to fit. `size`: rendered px.
  function angleSvg(deg, turn, arms, size = 96) {
    const rad = Math.PI / 180;
    const dir = (t, l) => [l * Math.cos(t * rad), l * Math.sin(t * rad)];
    const ends = [dir(turn, arms[0]), dir(turn + deg, arms[1])];
    const xs = [0, ends[0][0], ends[1][0]];
    const ys = [0, ends[0][1], ends[1][1]];
    const [cx, cy] = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
    const k = Math.min(1, 88 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)));
    const f = (v) => Math.round(v * 10) / 10;
    const at = ([x, y]) => [f(50 + (x - cx) * k), f(50 - (y - cy) * k)];
    const [v, a, b] = [[0, 0], ...ends].map(at);
    const r = Math.min(16, 0.4 * Math.min(...arms));
    const [p, q] = [dir(turn, r), dir(turn + deg, r)].map(at);
    return (
      `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
      `<path d="M${v} L${p} A${f(r * k)} ${f(r * k)} 0 0 0 ${q} Z" fill="#fb923c" fill-opacity="0.6"/>` +
      `<polyline points="${a} ${v} ${b}" fill="none" stroke="var(--ct)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `</svg>`
    );
  }
  // A protractor laid on an angle: centre on the vertex, one arm along the 0 of a scale. Outer scale: 0 on
  // the right, 180 on the left; inner scale the other way. side right: the first arm goes right, the angle
  // reads on the outer scale; left: the first arm goes left, it reads on the inner one. The angle is the
  // only <polyline> (end–vertex–end, as angleSvg), so scripts/lib/shapes.js readAngle measures it.
  function protractorSvg(deg, side = 'right') {
    const rad = Math.PI / 180;
    const f = (v) => Math.round(v * 10) / 10;
    const [cx, cy, R] = [130, 128, 100];
    const pt = (a, r) => [f(cx + r * Math.cos(a * rad)), f(cy - r * Math.sin(a * rad))];
    let s = `<path d="M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy} Z" fill="#e0f2fe" fill-opacity=".55" stroke="#0369a1" stroke-width="1.2"/>`;
    for (let a = 0; a <= 180; a += 5) {
      const long = a % 10 === 0;
      const [x1, y1] = pt(a, R);
      const [x2, y2] = pt(a, R - (long ? 9 : 5));
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0369a1" stroke-width="${long ? 1.2 : 0.7}"/>`;
      if (a % 10 === 0 && a > 0 && a < 180) {
        const [ox, oy] = pt(a, R - 17);
        const [ix, iy] = pt(a, R - 31);
        s += `<text x="${ox}" y="${f(oy + 3)}" text-anchor="middle" font-size="8" fill="#0c4a6e" data-scale="out">${a}</text>`;
        s += `<text x="${ix}" y="${f(iy + 3)}" text-anchor="middle" font-size="7" fill="#c2410c" data-scale="in">${180 - a}</text>`;
      }
    }
    s += `<text x="${cx + R - 12}" y="${cy - 3}" font-size="8" fill="#0c4a6e">0</text><text x="${cx - R + 3}" y="${cy - 3}" font-size="8" fill="#0c4a6e">180</text>`;
    s += `<circle cx="${cx}" cy="${cy}" r="2" fill="#0369a1"/>`;
    // the angle: arms longer than the protractor
    const [a0, a1] = side === 'right' ? [0, deg] : [180, 180 - deg];
    const ends = [pt(a0, R + 22), pt(a1, R + 22)];
    const [p, q] = [pt(a0, 18), pt(a1, 18)];
    const sweep = side === 'right' ? 0 : 1;
    s += `<path d="M${cx},${cy} L${p[0]},${p[1]} A18 18 0 0 ${sweep} ${q[0]},${q[1]} Z" fill="#fb923c" fill-opacity="0.6"/>`;
    s += `<polyline points="${ends[0][0]},${ends[0][1]} ${cx},${cy} ${ends[1][0]},${ends[1][1]}" fill="none" stroke="var(--ct)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg viewBox="0 0 260 136" width="320" height="167" xmlns="http://www.w3.org/2000/svg" data-protractor="${side}" role="img" aria-label="Un angle et un rapporteur posé dessus">${s}</svg>`;
  }

  // A turn that keeps both arms of a `deg` angle at least 15° away from horizontal and vertical
  const offAxisTurn = (deg) => {
    const ok = (t) => Math.min(((t % 90) + 90) % 90, 90 - (((t % 90) + 90) % 90)) >= 15;
    for (;;) {
      const t = pickF(0, 360);
      if (ok(t) && ok(t + deg)) return t;
    }
  };

  // Tracer sur quadrillage helpers. Convex hull of lattice points (corners only, in order)
  function convexHull(pts) {
    const P = [...new Map(pts.map((p) => [p + '', p])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (P.length < 3) return P;
    const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => {
      const h = [];
      for (const p of list) {
        while (h.length >= 2 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
        h.push(p);
      }
      return h.slice(0, -1);
    };
    return [...half(P), ...half([...P].reverse())];
  }
  // Twice the area of a polygon
  const area2 = (P) =>
    Math.abs(P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0));
  // Unit sides of a cell outline joined into the outline's straight sides
  function mergeSegments(segs) {
    const key = (p) => p + '';
    const nb = {};
    for (const [a, b] of segs) {
      (nb[key(a)] = nb[key(a)] || []).push(b);
      (nb[key(b)] = nb[key(b)] || []).push(a);
    }
    const start = segs[0][0];
    const loop = [start];
    for (let prev = null, at = start; ;) {
      const [x, y] = nb[key(at)];
      const next = prev && key(x) === key(prev) ? y : x;
      if (key(next) === key(start)) break;
      loop.push(next);
      [prev, at] = [at, next];
      if (loop.length > segs.length) break;
    }
    const corners = loop.filter((p, i) => {
      const a = loop[(i + loop.length - 1) % loop.length];
      const b = loop[(i + 1) % loop.length];
      return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]);
    });
    const out = corners.map((p, i) => [p, corners[(i + 1) % corners.length]]);
    out.units = loop.length; // unit sides walked from the start: fewer than all means a second loop
    out.total = segs.length;
    return out;
  }
  const loopLength = (merged) => (merged.units === merged.total ? merged.length : -1);

  // Tangram pieces: corners on the lattice, sides along its lines or diagonals (scripts/lib/tangram.js)
  const TG_SHAPES = {
    gt: [
      [0, 0],
      [4, 0],
      [2, 2],
    ],
    mt: [
      [0, 0],
      [2, 0],
      [0, 2],
    ],
    pt: [
      [0, 0],
      [2, 0],
      [1, 1],
    ],
    ca: [
      [1, 0],
      [2, 1],
      [1, 2],
      [0, 1],
    ],
    pa: [
      [0, 0],
      [2, 0],
      [3, 1],
      [1, 1],
    ],
    cq: [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ],
    re: [
      [0, 0],
      [4, 0],
      [4, 2],
      [0, 2],
    ],
  };
  const TG_COLOURS = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e', '#a855f7', '#14b8a6', '#ec4899'];
  // Corners flipped (f), turned r quarter turns clockwise, moved to their box at (0, 0)
  function tgOrient(pts, r, f) {
    let p = pts.map(([x, y]) => [f ? -x : x, y]);
    for (let k = 0; k < r % 4; k++) p = p.map(([x, y]) => [-y, x]);
    const [mx, my] = [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1]))];
    return p.map(([x, y]) => [x - mx, y - my]);
  }
  // Tangram figures: the solution, piece by piece [shape, x, y, quarter turns, flipped]. Found by a tiling
  // search on the lattice (tangram pieces only turn by quarter turns there); gs_*: big simple pieces
  const TANGRAM_FIGURES = {
    carre: {
      name: 'le carré',
      emoji: '🟧',
      pieces: [
        ['gt', 0, 0, 0, 0],
        ['gt', 0, 0, 3, 0],
        ['pa', 3, 0, 1, 0],
        ['pt', 2, 1, 1, 0],
        ['ca', 1, 2, 0, 0],
        ['mt', 2, 2, 2, 0],
        ['pt', 0, 3, 2, 0],
      ],
    },
    triangle: {
      name: 'le grand triangle',
      emoji: '🔺',
      pieces: [
        ['gt', 2, 0, 1, 0],
        ['pa', 4, 0, 1, 1],
        ['pt', 5, 1, 3, 0],
        ['gt', 0, 2, 2, 0],
        ['mt', 4, 2, 3, 0],
        ['ca', 5, 2, 0, 0],
        ['pt', 6, 3, 2, 0],
      ],
    },
    bateau: {
      name: 'le bateau',
      emoji: '⛵',
      pieces: [
        ['gt', 2, 0, 3, 0],
        ['mt', 2, 2, 2, 0],
        ['pa', 4, 2, 1, 1],
        ['pt', 5, 3, 3, 0],
        ['gt', 0, 4, 0, 0],
        ['ca', 3, 4, 0, 0],
        ['pt', 2, 5, 2, 0],
      ],
    },
    parallelogramme: {
      name: 'le parallélogramme',
      emoji: '🔷',
      pieces: [
        ['gt', 2, 0, 1, 0],
        ['mt', 4, 0, 0, 0],
        ['ca', 5, 0, 0, 0],
        ['pt', 6, 0, 0, 0],
        ['pa', 4, 1, 1, 0],
        ['pt', 5, 1, 3, 0],
        ['gt', 0, 2, 2, 0],
      ],
    },
    bonhomme: {
      name: 'le bonhomme',
      emoji: '🧍',
      pieces: [
        ['ca', 1, 0, 0, 0],
        ['pa', 0, 2, 0, 1],
        ['gt', 1, 2, 1, 0],
        ['pt', 3, 2, 3, 0],
        ['pt', 0, 3, 0, 0],
        ['gt', 1, 4, 3, 0],
        ['mt', 1, 6, 2, 0],
      ],
    },
    maison: {
      name: 'la maison',
      emoji: '🏠',
      pieces: [
        ['gt', 0, 1, 2, 0],
        ['gt', 0, 3, 0, 0],
        ['mt', 0, 3, 3, 0],
        ['pt', 3, 3, 1, 0],
        ['pt', 2, 4, 2, 0],
        ['pa', 3, 0, 1, 1],
      ],
    },
    poisson: {
      name: 'le poisson',
      emoji: '🐟',
      pieces: [
        ['gt', 0, 0, 1, 0],
        ['gt', 2, 0, 3, 0],
        ['mt', 4, 0, 2, 0],
        ['pt', 4, 2, 0, 0],
        ['pt', 5, 2, 1, 0],
      ],
    },
    fleche: {
      name: 'la flèche',
      emoji: '⬆️',
      pieces: [
        ['gt', 0, 0, 2, 0],
        ['mt', 1, 2, 0, 0],
        ['gt', 1, 2, 1, 0],
        ['pt', 1, 4, 3, 0],
        ['pt', 1, 5, 2, 0],
      ],
    },
    maisonnette: {
      name: 'la cabane',
      emoji: '🛖',
      pieces: [
        ['gt', 0, 0, 2, 0],
        ['mt', 1, 2, 0, 0],
        ['pt', 2, 2, 1, 0],
        ['pt', 1, 3, 2, 0],
      ],
    },
    bougie: {
      name: 'la bougie',
      emoji: '🕯️',
      pieces: [
        ['ca', 0, 0, 0, 0],
        ['mt', 0, 2, 0, 0],
        ['gt', 0, 2, 1, 0],
        ['pt', 0, 4, 3, 0],
        ['pt', 0, 5, 2, 0],
      ],
    },
    oiseau: {
      name: 'l’oiseau',
      emoji: '🐦',
      pieces: [
        ['gt', 0, 0, 1, 0],
        ['gt', 2, 2, 0, 0],
        ['mt', 2, 2, 3, 0],
      ],
    },
    gs_maison: {
      name: 'la maison',
      emoji: '🏠',
      pieces: [
        ['gt', 0, 0, 2, 0],
        ['re', 0, 2, 0, 0],
      ],
    },
    gs_maison3: {
      name: 'la maison',
      emoji: '🏠',
      pieces: [
        ['gt', 0, 0, 2, 0],
        ['cq', 0, 2, 0, 0],
        ['cq', 2, 2, 0, 0],
      ],
    },
    gs_bateau: {
      name: 'le bateau',
      emoji: '⛵',
      pieces: [
        ['mt', 2, 0, 3, 0],
        ['gt', 0, 2, 0, 0],
      ],
    },
    gs_sapin: {
      name: 'le sapin',
      emoji: '🎄',
      pieces: [
        ['gt', 0, 0, 2, 0],
        ['cq', 1, 2, 0, 0],
      ],
    },
    gs_poisson: {
      name: 'le poisson',
      emoji: '🐟',
      pieces: [
        ['gt', 0, 0, 1, 0],
        ['gt', 2, 0, 3, 0],
        ['gt', 4, 0, 1, 0],
      ],
    },
    gs_fusee: {
      name: 'la fusée',
      emoji: '🚀',
      pieces: [
        ['pt', 2, 0, 2, 0],
        ['re', 2, 1, 1, 0],
        ['mt', 0, 3, 2, 0],
        ['mt', 4, 3, 3, 0],
      ],
    },
  };

  // Cubes (compterCubes, vueCubes) — a stack is a height map H[y][x] (y = 0 the front row), drawn in
  // perspective cavalière: front faces are true squares, depth goes up and to the right. A stack is only
  // drawn when every column shows its top (no column is taller than the one behind it), so no cube can be
  // hidden without a visible one above it. Read back by scripts/lib/cubes.js (data-h, 3 faces of 2 polygons a cube).
  // each face: an opaque base in the theme colour, then a white (lighter) or black (darker) shade with the outline
  const CUBE_SHADE = 'stroke="var(--ct)" stroke-width="1.2" stroke-linejoin="round"';
  function cubeStackSvg(H, a = 30) {
    const depth = H.length;
    const cols = H[0].length;
    const top = Math.max(1, ...H.flat());
    const d = a * 0.45; // depth step, at 45° (a receding edge ≈ 0.64 of a side)
    const f = (v) => Math.round(v * 10) / 10;
    const W = cols * a + depth * d + 4;
    const Ht = top * a + depth * d + 4;
    const X = (x, y) => 2 + x * a + y * d;
    const Y = (y, z) => Ht - 2 - z * a - y * d;
    const poly = (pts, shade) => {
      const p = pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
      return `<polygon points="${p}" fill="var(--p)"/><polygon points="${p}" ${CUBE_SHADE} fill="${shade[0]}" fill-opacity="${shade[1]}"/>`;
    };
    let s = '';
    for (let y = depth - 1; y >= 0; y--)
      for (let z = 0; z < top; z++)
        for (let x = 0; x < cols; x++) {
          if (H[y][x] <= z) continue;
          s += poly(
            [
              [X(x + 1, y), Y(y, z)],
              [X(x + 1, y + 1), Y(y + 1, z)],
              [X(x + 1, y + 1), Y(y + 1, z + 1)],
              [X(x + 1, y), Y(y, z + 1)],
            ],
            ['#000', 0.25]
          );
          s += poly(
            [
              [X(x, y), Y(y, z + 1)],
              [X(x + 1, y), Y(y, z + 1)],
              [X(x + 1, y + 1), Y(y + 1, z + 1)],
              [X(x, y + 1), Y(y + 1, z + 1)],
            ],
            ['#fff', 0.65]
          );
          s += poly(
            [
              [X(x, y), Y(y, z)],
              [X(x + 1, y), Y(y, z)],
              [X(x + 1, y), Y(y, z + 1)],
              [X(x, y), Y(y, z + 1)],
            ],
            ['#fff', 0.35]
          );
        }
    const px = (v) => f(Math.min(v * 1.6, 300));
    return `<svg viewBox="0 0 ${f(W)} ${f(Ht)}" width="${px(W)}" height="${f((px(W) * Ht) / W)}" data-h="${H.map((r) => r.join('')).join('/')}" role="img" aria-label="Un assemblage de cubes" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  }
  // A grid of squares ([[col, row], …], row 0 at the top) — views of a stack and cube nets; `labels`: a letter per square
  function squaresSvg(cells, s = 16, labels = null) {
    const W = Math.max(...cells.map((c) => c[0])) + 1;
    const Hh = Math.max(...cells.map((c) => c[1])) + 1;
    const body = cells
      .map(([c, r], i) => {
        const rect = `<rect x="${c * s + 1}" y="${r * s + 1}" width="${s}" height="${s}" fill="var(--p)" fill-opacity=".3" stroke="var(--ct)" stroke-width="1.2"/>`;
        const t = labels
          ? `<text x="${c * s + 1 + s / 2}" y="${r * s + 1 + s * 0.7}" text-anchor="middle" font-size="${s * 0.6}" font-weight="700" fill="var(--ct)">${labels[i]}</text>`
          : '';
        return rect + t;
      })
      .join('');
    const k = labels ? 2.6 : 1.6;
    return `<svg viewBox="0 0 ${W * s + 2} ${Hh * s + 2}" width="${(W * s + 2) * k}" height="${(Hh * s + 2) * k}" role="img" aria-label="Un dessin de carrés" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }
  // Squares of a view: front (x across, height up), right side (depth across — the front on the left —,
  // height up), top (x across, the front row at the bottom)
  function cubeView(H, kind) {
    const depth = H.length;
    const cols = H[0].length;
    const top = Math.max(...H.flat());
    const out = [];
    if (kind === 'dessus') {
      for (let y = 0; y < depth; y++) for (let x = 0; x < cols; x++) if (H[y][x]) out.push([x, depth - 1 - y]);
      return out;
    }
    const across = kind === 'face' ? cols : depth;
    for (let i = 0; i < across; i++) {
      const h = kind === 'face' ? Math.max(...H.map((r) => r[i])) : Math.max(...H[i]);
      for (let z = 0; z < h; z++) out.push([i, top - 1 - z]);
    }
    return out;
  }
  const normCells = (cells) => {
    const mx = Math.min(...cells.map((c) => c[0]));
    const my = Math.min(...cells.map((c) => c[1]));
    return cells.map(([x, y]) => [x - mx, y - my]).sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  };
  const cellsKey = (cells) => JSON.stringify(normCells(cells));
  // A random stack: every column shows its top, the footprint holds together
  function randomStack({ cols, depth, maxH, total }) {
    for (let t = 0; t < 500; t++) {
      const H = Array.from({ length: depth }, () => new Array(cols).fill(0));
      const n = rand(total[0], total[1]);
      // add cubes one at a time where the stack stays good: a new column next to one already there, no
      // column taller than the one behind it
      for (let k = 0; k < n; k++) {
        const ok = [];
        for (let y = 0; y < depth; y++)
          for (let x = 0; x < cols; x++) {
            const h = H[y][x] + 1;
            if (h > maxH) continue;
            if (y + 1 < depth && H[y + 1][x] && h > H[y + 1][x]) continue;
            if (y > 0 && H[y - 1][x] > h) continue;
            const near = [
              [x + 1, y],
              [x - 1, y],
              [x, y + 1],
              [x, y - 1],
            ].some(([nx, ny]) => H[ny] && H[ny][nx]);
            if (h === 1 && k > 0 && !near) continue;
            ok.push([x, y]);
          }
        if (!ok.length) break;
        const [x, y] = randItem(ok);
        H[y][x]++;
      }
      if (H.flat().reduce((s, v) => s + v, 0) !== n) continue;
      // no empty edge column / row (the drawing would show an empty margin)
      if (H.every((r) => !r[0]) || H.every((r) => !r[cols - 1]) || !H[0].some(Boolean) || !H[depth - 1].some(Boolean))
        continue;
      return H;
    }
    throw new Error('randomStack: no stack for these params');
  }
  // Cube nets: fold by rolling a cube over each edge — 6 squares, 6 different faces
  function foldNet(cells) {
    const key = (c) => c.join();
    const at = new Map(cells.map((c, i) => [key(c), i]));
    const face = new Array(cells.length);
    face[0] = { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0] };
    const neg = (p) => p.map((x) => -x);
    const todo = [0];
    while (todo.length) {
      const i = todo.pop();
      const { n, u, v } = face[i];
      const [x, y] = cells[i];
      for (const [dx, dy, next] of [
        [1, 0, () => ({ n: u, u: neg(n), v })],
        [-1, 0, () => ({ n: neg(u), u: n, v })],
        [0, 1, () => ({ n: v, u, v: neg(n) })],
        [0, -1, () => ({ n: neg(v), u, v: n })],
      ]) {
        const j = at.get(key([x + dx, y + dy]));
        if (j != null && !face[j]) {
          face[j] = next();
          todo.push(j);
        }
      }
    }
    return face.map((fc) => fc && fc.n.join());
  }
  const isCubeNet = (cells) =>
    cells.length === 6 && new Set(foldNet(cells)).size === 6 && !foldNet(cells).includes(undefined);
  // The 11 nets of the cube, then shapes of 6 squares that do not fold into one (near misses)
  const CUBE_NETS = [
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 0],
      [0, 2],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 0],
      [1, 2],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 0],
      [2, 2],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 0],
      [3, 2],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 0],
      [1, 2],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 0],
      [2, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [2, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [3, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [3, 1],
      [4, 1],
    ],
  ];
  const NOT_NETS = [
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ], // 2 × 3
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [5, 0],
    ], // a row of 6
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [0, 0],
    ], // a row of 5
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 0],
      [1, 0],
    ], // two flaps side by side
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 0],
      [3, 0],
    ], // two flaps on the same side, at both ends
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [0, 0],
      [2, 0],
    ], // two flaps on the same side, one apart
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [1, 1],
      [2, 1],
      [3, 1],
    ], // a 2 × 2 block inside
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 2],
      [3, 2],
    ], // two squares stacked on the end of a row of 4
    [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [1, 2],
      [2, 2],
    ], // a cross with a corner
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
      [3, 2],
    ], // a long S
  ];
  // Turned a quarter turn k times, and flipped
  const turnCells = (cells, k, flip) =>
    normCells(
      cells.map(([x, y]) => {
        let [a, b] = flip ? [-x, y] : [x, y];
        for (let i = 0; i < k; i++) [a, b] = [-b, a];
        return [a, b];
      })
    );

  // Nets of a pavé (patronsPave): unfold a box of dims [X, Y, Z] along the layout of a cube net — each face
  // is a rectangle whose sides are the box lengths along the face's two in-plane axes. Rectangles [x, y, w, h]
  // (units), or null when two faces would overlap or touch along anything but their fold.
  function layoutBoxNet(cells, dims) {
    const key = (c) => c.join();
    const at = new Map(cells.map((c, i) => [key(c), i]));
    const neg = (p) => p.map((x) => -x);
    const ax = (p) => p.findIndex((x) => x !== 0);
    const face = new Array(cells.length);
    const rect = new Array(cells.length);
    face[0] = { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0] };
    const size = (f) => [dims[ax(f.u)], dims[ax(f.v)]];
    rect[0] = [0, 0, ...size(face[0])];
    const todo = [0];
    while (todo.length) {
      const i = todo.pop();
      const { n, u, v } = face[i];
      const [x, y] = cells[i];
      const [rx, ry, rw, rh] = rect[i];
      for (const [dx, dy, next, place] of [
        [1, 0, () => ({ n: u, u: neg(n), v }), () => [rx + rw, ry]],
        [-1, 0, () => ({ n: neg(u), u: n, v }), (w) => [rx - w, ry]],
        [0, 1, () => ({ n: v, u, v: neg(n) }), () => [rx, ry + rh]],
        [0, -1, () => ({ n: neg(v), u, v: n }), (w, h) => [rx, ry - h]],
      ]) {
        const j = at.get(key([x + dx, y + dy]));
        if (j == null || face[j]) continue;
        face[j] = next();
        const [w, h] = size(face[j]);
        rect[j] = [...place(w, h), w, h];
        todo.push(j);
      }
    }
    return netRectsOk(rect) ? rect : null;
  }
  // No two rectangles overlap, exactly 5 contacts (the folds), each along a whole edge of both
  function netRectsOk(R) {
    let contacts = 0;
    for (let i = 0; i < R.length; i++)
      for (let j = i + 1; j < R.length; j++) {
        const [a, b] = [R[i], R[j]];
        const ox = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
        const oy = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
        if (ox > 0 && oy > 0) return false;
        const touchV = ox === 0 && oy > 0;
        const touchH = oy === 0 && ox > 0;
        if (!touchV && !touchH) continue;
        contacts++;
        if (touchV && !(a[1] === b[1] && a[3] === b[3])) return false;
        if (touchH && !(a[0] === b[0] && a[2] === b[2])) return false;
      }
    return contacts === R.length - 1;
  }
  // A net on squared paper: each face a rectangle (u px a unit) with its unit squares drawn inside
  function boxNetSvg(R, u = 12) {
    const x0 = Math.min(...R.map((r) => r[0]));
    const y0 = Math.min(...R.map((r) => r[1]));
    const W = Math.max(...R.map((r) => r[0] + r[2])) - x0;
    const H = Math.max(...R.map((r) => r[1] + r[3])) - y0;
    let body = '';
    for (const [x, y, w, h] of R) {
      const [px, py] = [(x - x0) * u + 1, (y - y0) * u + 1];
      let grid = '';
      for (let i = 1; i < w; i++) grid += `M${px + i * u} ${py}v${h * u}`;
      for (let j = 1; j < h; j++) grid += `M${px} ${py + j * u}h${w * u}`;
      body += `<rect x="${px}" y="${py}" width="${w * u}" height="${h * u}" fill="var(--p)" fill-opacity=".3" stroke="var(--ct)" stroke-width="1.4"/>`;
      if (grid) body += `<path d="${grid}" stroke="var(--ct)" stroke-opacity=".25" stroke-width="0.8" fill="none"/>`;
    }
    const k = 1.6;
    return `<svg viewBox="0 0 ${W * u + 2} ${H * u + 2}" width="${f1((W * u + 2) * k)}" height="${f1((H * u + 2) * k)}" style="max-height:6rem;width:auto;max-width:100%" data-s="${u}" role="img" aria-label="Un patron" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }
  const f1 = (v) => Math.round(v * 10) / 10;

  // Areas (colorierAire, aireQuadrillage, comparerAires) — figures made of squares of a grid, checked again
  // by scripts/lib/grid-board.js (area boards) and scripts/lib/aires.js (drawings: <rect> squares, <polygon> halves)
  const aKey = (p) => `${p[0]},${p[1]}`;
  const near4 = ([r, c]) => [
    [r + 1, c],
    [r - 1, c],
    [r, c + 1],
    [r, c - 1],
  ];
  // A random piece of n squares inside the box [r0, r1) × [c0, c1); `tight` (0–1): how much it keeps to a block
  function growPiece(n, [r0, r1, c0, c1], tight = 0.5) {
    for (let t = 0; t < 200; t++) {
      const start = [rand(r0, r1 - 1), rand(c0, c1 - 1)];
      const cells = [start];
      const set = new Set([aKey(start)]);
      while (cells.length < n) {
        const ring = [];
        for (const p of cells)
          for (const q of near4(p))
            if (q[0] >= r0 && q[0] < r1 && q[1] >= c0 && q[1] < c1 && !set.has(aKey(q))) {
              const touching = near4(q).filter((x) => set.has(aKey(x))).length;
              for (let w = 0; w < (Math.random() < tight ? touching * touching : 1); w++) ring.push(q);
            }
        if (!ring.length) break;
        const q = randItem(ring);
        if (set.has(aKey(q))) continue;
        set.add(aKey(q));
        cells.push(q);
      }
      if (cells.length === n && !pieceHole(cells)) return cells;
    }
    return null;
  }
  function pieceHole(cells) {
    const set = new Set(cells.map(aKey));
    const rs = cells.map((p) => p[0]);
    const cs = cells.map((p) => p[1]);
    const [r0, r1, c0, c1] = [Math.min(...rs) - 1, Math.max(...rs) + 1, Math.min(...cs) - 1, Math.max(...cs) + 1];
    const seen = new Set([aKey([r0, c0])]);
    const todo = [[r0, c0]];
    while (todo.length)
      for (const q of near4(todo.pop()))
        if (q[0] >= r0 && q[0] <= r1 && q[1] >= c0 && q[1] <= c1 && !set.has(aKey(q)) && !seen.has(aKey(q))) {
          seen.add(aKey(q));
          todo.push(q);
        }
    return seen.size + set.size !== (r1 - r0 + 1) * (c1 - c0 + 1);
  }
  const pieceSides = (cells) => {
    const set = new Set(cells.map(aKey));
    return cells.reduce((n, p) => n + near4(p).filter((q) => !set.has(aKey(q))).length, 0);
  };
  function pieceShape(cells) {
    const forms = [];
    for (const flip of [false, true])
      for (let k = 0; k < 4; k++) {
        let c = cells.map(([r, q]) => (flip ? [r, -q] : [r, q]));
        for (let i = 0; i < k; i++) c = c.map(([r, q]) => [q, -r]);
        const r0 = Math.min(...c.map((p) => p[0]));
        const q0 = Math.min(...c.map((p) => p[1]));
        forms.push(JSON.stringify(c.map(([r, q]) => [r - r0, q - q0]).sort((x, y) => x[0] - y[0] || x[1] - y[1])));
      }
    return forms.sort()[0];
  }
  // A figure on squared paper: whole squares and half squares (a right triangle with its right angle in
  // corner tl / tr / bl / br of its square). s: side of a square in px
  function areaFigureSvg(cells, halves = [], s = 26) {
    const all = [...cells, ...halves];
    const rows = Math.max(...all.map((p) => p[0])) + 2;
    const cols = Math.max(...all.map((p) => p[1])) + 2;
    const x0 = Math.min(...all.map((p) => p[1])) - 1;
    const y0 = Math.min(...all.map((p) => p[0])) - 1;
    const W = (cols - x0) * s;
    const H = (rows - y0) * s;
    let grid = '';
    for (let i = 0; i <= cols - x0; i++) grid += `M${i * s} 0V${H}`;
    for (let j = 0; j <= rows - y0; j++) grid += `M0 ${j * s}H${W}`;
    const X = (c) => (c - x0) * s;
    const Y = (r) => (r - y0) * s;
    const fill = 'fill="var(--p)" fill-opacity=".45" stroke="var(--ct)" stroke-width="1.5"';
    const sq = cells.map(([r, c]) => `<rect x="${X(c)}" y="${Y(r)}" width="${s}" height="${s}" ${fill}/>`).join('');
    const tri = halves
      .map(([r, c, k]) => {
        const [x, y] = [X(c), Y(r)];
        const P = {
          tl: [
            [x, y],
            [x + s, y],
            [x, y + s],
          ],
          tr: [
            [x, y],
            [x + s, y],
            [x + s, y + s],
          ],
          bl: [
            [x, y],
            [x + s, y + s],
            [x, y + s],
          ],
          br: [
            [x + s, y],
            [x + s, y + s],
            [x, y + s],
          ],
        }[k];
        return `<polygon points="${P.map((p) => p.join(',')).join(' ')}" ${fill}/>`;
      })
      .join('');
    return `<svg viewBox="-1 -1 ${W + 2} ${H + 2}" width="${W + 2}" height="${H + 2}" data-s="${s}" role="img" aria-label="Une figure sur un quadrillage" xmlns="http://www.w3.org/2000/svg"><path d="${grid}" stroke="var(--cs)" stroke-opacity=".35" stroke-width="1" fill="none"/>${sq}${tri}</svg>`;
  }

  // Plane shapes for trouverFormes / proprietesFigure: kind → <svg> of a filled polygon, disc or oval,
  //   turned on demand. params: near (distractors close to the target), colour (false → plain fill)
  function shapeKit(params = {}) {
    const near = !!params.near;
    const pick = (a, b) => a + Math.random() * (b - a);
    const rad = Math.PI / 180;
    const off90 = (x) => Math.abs(x - 90);
    const anglesOf = (p) =>
      p.map((v, i) => {
        const [u, w] = [p[(i + p.length - 1) % p.length], p[(i + 1) % p.length]];
        const a = Math.atan2(u[1] - v[1], u[0] - v[0]) - Math.atan2(w[1] - v[1], w[0] - v[0]);
        const d = Math.abs(a / rad) % 360;
        return d > 180 ? 360 - d : d;
      });
    const triangle = (ok) => {
      for (let tries = 0; tries < 500; tries++) {
        const p = randItem([
          () => [
            [0, 0],
            [1, 0],
            [0.5, Math.sqrt(3) / 2],
          ],
          () => [
            [0, 0],
            [1, 0],
            [0.5, pick(0.35, 1.3)],
          ],
          () => [
            [0, 0],
            [1, 0],
            [pick(-0.2, 1.2), pick(0.4, 1)],
          ],
          () => [
            [0, 0],
            [1, 0],
            [0, pick(0.45, 1)],
          ],
        ])();
        const a = anglesOf(p);
        if (Math.min(...a) >= 22 && ok(a, p)) return p;
      }
      throw new Error('trouverFormes: no triangle found');
    };
    const sidesOf = (p) =>
      p.map((v, i) => Math.hypot(p[(i + 1) % p.length][0] - v[0], p[(i + 1) % p.length][1] - v[1]));
    // Closest ratio between two sides (1 = two sides equal)
    const spread = (s) => Math.min(...s.flatMap((x, i) => s.slice(i + 1).map((y) => Math.max(x, y) / Math.min(x, y))));
    const between = (u, v) =>
      Math.acos(Math.min(1, Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)))) / rad;
    const edge = (p, i) => [p[(i + 1) % p.length][0] - p[i][0], p[(i + 1) % p.length][1] - p[i][1]];
    // Convex n-gon, irregular: no corner almost flat, no side tiny
    const polygone = (n, ok = () => true) => {
      for (let tries = 0; tries < 2000; tries++) {
        const p = Array.from({ length: n }, (_, i) => {
          const t = ((360 * (i + pick(-0.28, 0.28))) / n + 45) * rad;
          const r = pick(0.65, 1);
          return [r * Math.cos(t), r * Math.sin(t)];
        });
        const a = anglesOf(p);
        const s = sidesOf(p);
        const convex = Math.abs(a.reduce((x, y) => x + y, 0) - (n - 2) * 180) < 0.5;
        if (
          convex &&
          Math.min(...a) >= 45 &&
          Math.max(...a) <= 152 &&
          Math.min(...s) / Math.max(...s) >= 0.4 &&
          ok(a, p)
        )
          return p;
      }
      throw new Error(`trouverFormes: no ${n}-gon found`);
    };
    const regular = (n) =>
      Array.from({ length: n }, (_, i) => [Math.cos((90 + (360 * i) / n) * rad), Math.sin((90 + (360 * i) / n) * rad)]);
    // Kind → vertices before turning (y up, longest side about 1)
    const KINDS = {
      carre: () => [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      rectangle: () => {
        const r = near ? pick(1.25, 1.4) : pick(1.6, 2.2);
        return [
          [0, 0],
          [r, 0],
          [r, 1],
          [0, 1],
        ];
      },
      losange: () => {
        const a = (near ? pick(68, 76) : pick(48, 64)) * rad;
        return [
          [0, 0],
          [1, 0],
          [1 + Math.cos(a), Math.sin(a)],
          [Math.cos(a), Math.sin(a)],
        ];
      },
      parallelogramme: () => {
        const a = (near ? pick(74, 80) : pick(55, 70)) * rad;
        const l = pick(0.5, 0.75);
        return [
          [0, 0],
          [1.3, 0],
          [1.3 + l * Math.cos(a), l * Math.sin(a)],
          [l * Math.cos(a), l * Math.sin(a)],
        ];
      },
      // No corner within 10° of a right angle (a trapèze rectangle is its own kind)
      trapeze: () => {
        const t = pick(0.4, 0.65);
        const h = pick(0.45, 0.7);
        const o = pick(0.2 * h, 1 - t - 0.2 * h);
        return [
          [0, 0],
          [1, 0],
          [o + t, h],
          [o, h],
        ];
      },
      // No corner near a right angle
      cerfVolant: () => {
        for (;;) {
          const w = pick(0.45, 0.6);
          const p = [
            [0, pick(0.35, 0.5)],
            [w, 0],
            [0, -pick(0.9, 1.2)],
            [-w, 0],
          ];
          if (anglesOf(p).every((x) => off90(x) >= 8)) return p;
        }
      },
      triangle: () => triangle((a) => a.every((x) => off90(x) < 0.01 || off90(x) >= 8)),
      triangleRectangle: () => triangle((a) => a.some((x) => off90(x) < 0.01)),
      autreTriangle: () =>
        triangle((a) =>
          near ? a.every((x) => off90(x) >= 7) && a.some((x) => off90(x) <= 13) : a.every((x) => off90(x) > 20)
        ),
      trapezeRectangle: () => {
        const [t, h] = [pick(0.4, 0.7), pick(0.45, 0.7)];
        return [
          [0, 0],
          [1, 0],
          [t, h],
          [0, h],
        ];
      },
      // No two sides parallel, no corner near a right angle
      quadrilatere: () =>
        polygone(
          4,
          (a, p) =>
            a.every((x) => off90(x) >= 8) &&
            Math.max(...a) <= 140 &&
            between(edge(p, 0), edge(p, 2)) >= 10 &&
            between(edge(p, 1), edge(p, 3)) >= 10
        ),
      triangleEquilateral: () => [
        [0, 0],
        [1, 0],
        [0.5, Math.sqrt(3) / 2],
      ],
      // Not right, not almost equilateral
      triangleIsocele: () => {
        const apex = randItem([pick(30, 46), pick(76, 82), pick(98, 120)]) * rad;
        return [
          [0, 0],
          [1, 0],
          [0.5, 0.5 / Math.tan(apex / 2)],
        ];
      },
      // Right, the two sides of the right angle clearly different
      triangleRectangleQ: () => [
        [0, 0],
        [1, 0],
        [0, pick(0.52, 0.78)], // hypotenuse ≥ 1.12 × the long side
      ],
      // No two sides close, no right angle
      triangleQuelconque: () => triangle((a, p) => a.every((x) => off90(x) >= 8) && spread(sidesOf(p)) >= 1.15),
      pentagone: () => (Math.random() < 0.3 ? regular(5) : polygone(5)),
      hexagone: () => (Math.random() < 0.3 ? regular(6) : polygone(6)),
    };

    const turnBy = (p, t) => {
      const [c, s] = [Math.cos(t * rad), Math.sin(t * rad)];
      return p.map(([x, y]) => [x * c - y * s, x * s + y * c]);
    };
    // No side within 15° of horizontal or vertical
    // (13° for the equilateral triangle: its three directions never all clear 15°)
    const isTurned = (p, lim = 15) =>
      p.every((v, i) => {
        const w = p[(i + 1) % p.length];
        const t = (((Math.atan2(w[1] - v[1], w[0] - v[0]) / rad) % 90) + 90) % 90;
        return Math.min(t, 90 - t) >= lim;
      });
    const place = (kind, p, wantTurned) => {
      if (Math.random() < 0.5) p = p.map(([x, y]) => [-x, y]); // mirror image
      if (!wantTurned)
        return turnBy(p, ['rectangle', 'losange', 'parallelogramme'].includes(kind) ? randItem([0, 90]) : 0);
      // 5 or 6 sides always keep one near an axis: any turn
      if (kind === 'pentagone' || kind === 'hexagone') return turnBy(p, pick(0, 360));
      for (let tries = 0; tries < 200; tries++) {
        const q = turnBy(p, pick(0, 360));
        if (isTurned(q, kind === 'triangleEquilateral' ? 13 : 15)) return q;
      }
      return null; // some triangles always keep a side near an axis: draw another one
    };

    const COLOURS = ['#60a5fa', '#f87171', '#4ade80', '#facc15', '#c084fc', '#fb923c'];
    const f = (v) => Math.round(v * 10) / 10;
    // Codes (opts.codes): equal sides get the same number of ticks (one group 1 tick, the next 2…), each
    //   right angle a small square. Drawn as <line data-code> / <polyline data-code>.
    const codesSvg = (P) => {
      const n = P.length;
      const S = P.map((v, i) => Math.hypot(P[(i + 1) % n][0] - v[0], P[(i + 1) % n][1] - v[1]));
      const group = Array(n).fill(0);
      let g = 0;
      S.forEach((x, i) => {
        if (group[i]) return;
        const same = S.map((y, j) => (j !== i && !group[j] && Math.max(x, y) / Math.min(x, y) < 1.01 ? j : -1)).filter(
          (j) => j >= 0
        );
        if (!same.length) return;
        g++;
        [i, ...same].forEach((j) => (group[j] = g));
      });
      const ink = 'stroke="var(--ct)" stroke-width="1.5" fill="none" data-code';
      let out = '';
      P.forEach((v, i) => {
        if (!group[i]) return;
        const w = P[(i + 1) % n];
        const [ux, uy] = [(w[0] - v[0]) / S[i], (w[1] - v[1]) / S[i]];
        for (let t = 0; t < group[i]; t++) {
          const o = (t - (group[i] - 1) / 2) * 3;
          const [mx, my] = [(v[0] + w[0]) / 2 + ux * o, (v[1] + w[1]) / 2 + uy * o];
          out += `<line x1="${f(mx - uy * 4)}" y1="${f(my + ux * 4)}" x2="${f(mx + uy * 4)}" y2="${f(my - ux * 4)}" ${ink}/>`;
        }
      });
      P.forEach((v, i) => {
        const [a, b] = [P[(i + n - 1) % n], P[(i + 1) % n]];
        const u = [a[0] - v[0], a[1] - v[1]];
        const w = [b[0] - v[0], b[1] - v[1]];
        const cos = (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w));
        if (Math.abs(cos) > 0.01) return;
        const [p1, p2] = [u, w].map((d) => [(d[0] / Math.hypot(...d)) * 7, (d[1] / Math.hypot(...d)) * 7]);
        out += `<polyline points="${f(v[0] + p1[0])},${f(v[1] + p1[1])} ${f(v[0] + p1[0] + p2[0])},${f(v[1] + p1[1] + p2[1])} ${f(v[0] + p2[0])},${f(v[1] + p2[1])}" ${ink}/>`;
      });
      return out;
    };
    const draw = (kind, wantTurned, opts = {}) => {
      const size = pick(64, 90);
      const fill = params.colour === false ? 'var(--sf)' : randItem(COLOURS);
      const paint = `fill="${fill}" stroke="var(--ct)" stroke-width="2.5" stroke-linejoin="round"`;
      let shape;
      if (kind === 'disque') shape = `<circle cx="50" cy="50" r="${f(size / 2)}" ${paint}/>`;
      else if (kind === 'ovale') {
        const rx = size / 2;
        shape = `<ellipse cx="50" cy="50" rx="${f(rx)}" ry="${f(rx / pick(1.4, 1.7))}" transform="rotate(${Math.round(pick(0, 180))} 50 50)" ${paint}/>`;
      } else {
        let p = null;
        for (let tries = 0; !p && tries < 50; tries++) p = place(kind, KINDS[kind](), wantTurned);
        if (!p) throw new Error(`trouverFormes: cannot turn a ${kind}`);
        const xs = p.map((v) => v[0]);
        const ys = p.map((v) => v[1]);
        const k = size / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
        const [cx, cy] = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
        const P = p.map(([x, y]) => [f(50 + (x - cx) * k), f(50 - (y - cy) * k)]);
        shape = `<polygon points="${P.map((v) => v.join(',')).join(' ')}" ${paint}/>`;
        if (opts.codes) shape += codesSvg(P);
      }
      const px = opts.px || 84;
      return `<svg viewBox="0 0 100 100" width="${px}" height="${px}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shape}</svg>`;
    };

    return { draw, KINDS, pick, place, turnBy, isTurned, COLOURS, f };
  }

  const generators = {
    // colorierAire: grid-board (mode area) — colour a figure on the grid. task (or a list): aire (`area`
    //   squares in one piece), perimetre (and a perimeter: `perimeter` sides of squares), meme-aire (the area
    //   of the blue model, another shape), autre-perimetre (the model's area, another perimeter).
    //   params: area ([5, 10]), size ([6, 8] rows × cols; [6, 9] with a model), model ([4, 7] squares).
    //   The board ships one solution (scripts/lib/grid-board.js checks it, the e2e solver plays it).
    colorierAire: {
      generate(params = {}) {
        const task = Array.isArray(params.task) ? randItem(params.task) : params.task || 'aire';
        const pick = (v, d) => (Array.isArray(v) ? rand(v[0], v[1]) : (v ?? d));
        const withModel = task === 'meme-aire' || task === 'autre-perimetre';
        const [rows, cols] = params.size || (withModel ? [6, 9] : [6, 8]);
        const plural = (n) => `${n} carreau${n > 1 ? 'x' : ''}`;
        for (let t = 0; t < 300; t++) {
          if (withModel) {
            const A = pick(params.model, rand(4, 7));
            const left = Math.floor((cols - 1) / 2);
            const model = growPiece(A, [0, rows, 0, left], 0.5);
            if (!model) continue;
            const mSides = pieceSides(model);
            const mShape = pieceShape(model);
            let solution = null;
            for (let k = 0; k < 60 && !solution; k++) {
              const s = growPiece(A, [0, rows, left + 1, cols], Math.random());
              if (s && (task === 'meme-aire' ? pieceShape(s) !== mShape : pieceSides(s) !== mSides)) solution = s;
            }
            if (!solution) continue;
            const title =
              task === 'meme-aire'
                ? 'Colorie une figure qui a la même aire que la figure bleue, mais une autre forme.'
                : 'Colorie une figure qui a la même aire que la figure bleue, mais un autre périmètre.';
            return { type: 'grid-board', title, board: { mode: 'area', rows, cols, task, model, solution } };
          }
          const A = pick(params.area, rand(5, 10));
          if (task === 'perimetre') {
            // perimeters some figure of A squares reaches, one of them asked
            const found = {};
            for (let k = 0; k < 80; k++) {
              const s = growPiece(A, [0, rows, 0, cols], Math.random());
              if (s) found[pieceSides(s)] = s;
            }
            const ps = Object.keys(found).map(Number);
            if (ps.length < 2) continue;
            const P = randItem(ps);
            return {
              type: 'grid-board',
              title: `Colorie une figure d’aire ${plural(A)} et de périmètre ${P}.`,
              body: 'Le périmètre se compte en côtés de carreau.',
              board: { mode: 'area', rows, cols, task, area: A, perimeter: P, solution: found[P] },
            };
          }
          const solution = growPiece(A, [0, rows, 0, cols], 0.5);
          if (!solution) continue;
          return {
            type: 'grid-board',
            title: `Colorie une figure d’aire ${plural(A)}.`,
            body: 'Les carreaux se touchent par un côté.',
            board: { mode: 'area', rows, cols, task: 'aire', area: A, solution },
          };
        }
        throw new Error('colorierAire: no board for these params');
      },
    },

    // aireQuadrillage: number-check — the area of a figure drawn on squared paper, in squares: whole squares
    //   and `halves` ([0, 0]) half squares cut along a diagonal. params: squares ([5, 10]), halves, box ([5, 6]), note.
    //   Checked from the drawing by scripts/lib/aires.js.
    aireQuadrillage: {
      generate(params = {}) {
        const pick = (v, d) => (Array.isArray(v) ? rand(v[0], v[1]) : (v ?? d));
        const [br, bc] = params.box || [5, 6];
        for (let t = 0; t < 200; t++) {
          const cells = growPiece(pick(params.squares, rand(5, 10)), [1, br + 1, 1, bc + 1], 0.6);
          if (!cells) continue;
          const set = new Set(cells.map(aKey));
          const want = pick(params.halves, 0);
          // half squares in empty squares next to the figure, a leg along a side of a whole square
          const spots = [];
          for (let r = 0; r <= br + 1; r++)
            for (let c = 0; c <= bc + 1; c++) {
              if (set.has(aKey([r, c]))) continue;
              const up = set.has(aKey([r - 1, c]));
              const down = set.has(aKey([r + 1, c]));
              const lf = set.has(aKey([r, c - 1]));
              const rt = set.has(aKey([r, c + 1]));
              const ks = [
                up || lf ? 'tl' : null,
                up || rt ? 'tr' : null,
                down || lf ? 'bl' : null,
                down || rt ? 'br' : null,
              ].filter(Boolean);
              if (ks.length) spots.push([r, c, randItem(ks)]);
            }
          if (spots.length < want) continue;
          const halves = shuffle(spots).slice(0, want);
          const area = cells.length + halves.length / 2;
          return {
            type: 'number-check',
            bodyFirst: true,
            body:
              `<div style="display:flex;justify-content:center">${areaFigureSvg(cells, halves)}</div>` +
              (params.note ? `<p>${params.note}</p>` : ''),
            operation: `Aire__=__?__carreaux`,
            answers: [String(area).replace('.', ',')],
          };
        }
        throw new Error('aireQuadrillage: no figure for these params');
      },
    },

    // comparerAires: mcq — which of two figures on squared paper has the bigger area (or the same)?
    //   params: squares ([6, 12]), equal (0.25: chance of the same area), trap (true: the figure with more
    //   squares has the shorter outline). Checked from the drawings by scripts/lib/aires.js.
    comparerAires: {
      generate(params = {}) {
        const pick = (v, d) => (Array.isArray(v) ? rand(v[0], v[1]) : (v ?? d));
        const equal = Math.random() < (params.equal ?? 0.25);
        const trap = params.trap !== false;
        for (let t = 0; t < 400; t++) {
          const a = pick(params.squares, rand(6, 12));
          const b = equal ? a : a + randItem([-2, -1, 1, 2]);
          if (b < 3) continue;
          // the bigger one compact, the smaller one stretched out (trap), so its outline looks longer
          const big = Math.max(a, b);
          const pa = growPiece(a, [0, 5, 0, 6], trap && a === big && !equal ? 1 : 0.05);
          const pb = growPiece(b, [0, 5, 0, 6], trap && b === big && !equal ? 1 : 0.05);
          if (!pa || !pb) continue;
          if (trap && !equal && pieceSides(a === big ? pa : pb) >= pieceSides(a === big ? pb : pa)) continue;
          if (equal && pieceShape(pa) === pieceShape(pb)) continue;
          const pics = [pa, pb].map((c) => areaFigureSvg(c, [], 18));
          return {
            type: 'mcq',
            title: 'Quelle figure a la plus grande aire ?',
            body:
              '<div style="display:flex;justify-content:center;flex-wrap:wrap;gap:1.5rem">' +
              pics
                .map((svg, i) => `<div style="text-align:center">${svg}<div><strong>${'AB'[i]}</strong></div></div>`)
                .join('') +
              '</div>',
            mcqChoices: ['La figure A', 'La figure B', 'Elles ont la même aire'],
            mcqAnswer: a === b ? 2 : a > b ? 0 : 1,
          };
        }
        throw new Error('comparerAires: no pair of figures');
      },
    },

    // compterCubes: number-check — how many cubes in a stack drawn in perspective (hidden cubes count: no
    //   cube floats). params: cols ([2, 3]), depth ([1, 1]), maxH (2), total ([3, 6]), note (a line under the
    //   drawing). Checked by scripts/lib/cubes.js.
    compterCubes: {
      generate(params = {}) {
        const pick = (v, d) => (Array.isArray(v) ? rand(v[0], v[1]) : (v ?? d));
        const H = randomStack({
          cols: pick(params.cols, 3),
          depth: pick(params.depth, 1),
          maxH: params.maxH || 2,
          total: params.total || [3, 6],
        });
        const n = H.flat().reduce((s, v) => s + v, 0);
        return {
          type: 'number-check',
          bodyFirst: true,
          body:
            `<div style="display:flex;justify-content:center">${cubeStackSvg(H)}</div>` +
            (params.note ? `<p>${params.note}</p>` : ''),
          operation: 'Il__y__a__?__cubes.',
          answers: [String(n)],
        };
      },
    },

    // volumeCubes: number-check — the volume, in unit cubes, of a stack drawn like compterCubes. shape pave
    //   (a full block a × b × c), tas (a random stack, hidden cubes under its columns). couches: a pavé
    //   drawn layer by layer, one flat stack per layer, so the pupil counts one layer then multiplies.
    //   params: shape ('pave' | 'tas'), dims ([[2, 4], [1, 3], [1, 3]]: length, depth, height ranges),
    //   couches (false), total ([5, 12]: a heap's cubes). Checked by scripts/lib/cubes.js.
    volumeCubes: {
      generate(params = {}) {
        const shape = params.shape || randItem(['pave', 'tas']);
        const [[a0, a1], [b0, b1], [c0, c1]] = params.dims || [
          [2, 4],
          [1, 3],
          [1, 3],
        ];
        const [a, b, c] = [rand(a0, a1), rand(b0, b1), rand(c0, c1)];
        const centre = (html) =>
          `<div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:.6rem">${html}</div>`;
        if (shape === 'pave' && params.couches && c > 1) {
          const layer = Array.from({ length: b }, () => new Array(a).fill(1));
          return {
            type: 'number-check',
            bodyFirst: true,
            body:
              centre(Array.from({ length: c }, () => cubeStackSvg(layer, 26)).join('')) +
              `<p>Le pavé est dessiné couche par couche\u00a0: ${c} couches pareilles.</p>`,
            operation: 'Le__volume__est__de__?__petits__cubes.',
            answers: [String(a * b * c)],
          };
        }
        const H =
          shape === 'pave'
            ? Array.from({ length: b }, () => new Array(a).fill(c))
            : randomStack({ cols: a, depth: Math.max(2, b), maxH: Math.max(2, c), total: params.total || [5, 12] });
        const n = H.flat().reduce((x, y) => x + y, 0);
        return {
          type: 'number-check',
          bodyFirst: true,
          body:
            centre(cubeStackSvg(H)) +
            (shape === 'tas' ? '<p>Aucun cube ne flotte en l’air\u00a0: il y en a peut-être, cachés dessous.</p>' : ''),
          operation: 'Le__volume__est__de__?__petits__cubes.',
          answers: [String(n)],
        };
      },
    },

    // volumeComparer: mcq — two stacks A and B (drawn like compterCubes): which has the bigger volume, or
    //   both the same? At most 4 cubes apart, so they must be counted. params: equal (0.25), max (20)
    volumeComparer: {
      generate(params = {}) {
        const equal = Math.random() < (params.equal ?? 0.25);
        const max = params.max || 20;
        const draw = () => randomStack({ cols: rand(2, 3), depth: 2, maxH: 3, total: [4, Math.min(12, max)] });
        const pave = () => {
          const [a, b, c] = [rand(2, 4), rand(1, 2), rand(1, 3)];
          return Array.from({ length: b }, () => new Array(a).fill(c));
        };
        for (let tries = 0; tries < 2000; tries++) {
          const [A, B] = [Math.random() < 0.5 ? pave() : draw(), Math.random() < 0.5 ? pave() : draw()];
          const [na, nb] = [A, B].map((H) => H.flat().reduce((x, y) => x + y, 0));
          if (na > max || nb > max || na < 4 || nb < 4) continue;
          if ((na === nb) !== equal) continue;
          if (!equal && Math.abs(na - nb) > 4) continue;
          const pics = [A, B].map(
            (H, i) =>
              `<div style="text-align:center">${cubeStackSvg(H, 24)}<div><strong>${'AB'[i]}</strong></div></div>`
          );
          return {
            type: 'mcq',
            title: 'Quel assemblage a le plus grand volume\u00a0?',
            body:
              `<div style="display:flex;justify-content:center;align-items:flex-end;gap:2rem;flex-wrap:wrap">${pics.join('')}</div>` +
              '<p>Tous les petits cubes sont pareils. Aucun cube ne flotte en l’air.</p>',
            mcqChoices: ['A', 'B', 'A et B ont le même volume'],
            mcqAnswer: equal ? 2 : na > nb ? 0 : 1,
          };
        }
        throw new Error('volumeComparer: no pair');
      },
    },

    // vueCubes: tile-select — pick the view (face, dessus or droite) of a stack among other views and their
    //   mirror images. params: views (['face', 'dessus']), cols ([2, 3]), depth ([2, 2]), maxH (3), total ([4, 9]),
    //   count (4). Checked by scripts/lib/cubes.js.
    vueCubes: {
      generate(params = {}) {
        const pick = (v, d) => (Array.isArray(v) ? rand(v[0], v[1]) : (v ?? d));
        const NAMES = { face: 'de face', dessus: 'de dessus', droite: 'de droite' };
        const count = params.count || 4;
        for (let t = 0; t < 200; t++) {
          const H = randomStack({
            cols: pick(params.cols, 3),
            depth: pick(params.depth, 2),
            maxH: params.maxH || 3,
            total: params.total || [4, 9],
          });
          const kind = randItem(params.views || ['face', 'dessus']);
          const want = cubeView(H, kind);
          const others = [];
          const seen = new Set([cellsKey(want)]);
          const add = (cells) => {
            if (!cells.length || seen.has(cellsKey(cells))) return;
            seen.add(cellsKey(cells));
            others.push(cells);
          };
          for (const k of shuffle(['face', 'dessus', 'droite'].filter((v) => v !== kind))) add(cubeView(H, k));
          add(turnCells(want, 0, true));
          add(turnCells(want, 2, false));
          // one square more or less, still standing on the ground for front / side views
          const extra = [...want, [Math.max(...want.map((c) => c[0])) + 1, Math.max(...want.map((c) => c[1]))]];
          add(extra);
          if (want.length > 2) add(want.slice(0, -1));
          if (others.length < count - 1) continue;
          const tiles = shuffle([want, ...shuffle(others).slice(0, count - 1)]);
          return {
            type: 'tile-select',
            title: `Clique sur la vue <strong>${NAMES[kind]}</strong> de cet assemblage.`,
            body: `<div style="display:flex;justify-content:center">${cubeStackSvg(H)}</div>`,
            tiles: tiles.map((c) => squaresSvg(c)),
            tileAnswers: [tiles.indexOf(want)],
          };
        }
        throw new Error('vueCubes: no stack with enough different views');
      },
    },

    // patronsCube: tile-select — tap every net that folds into a cube, among shapes of 6 squares that do
    //   not. params: count (6), answers ([2, 3]). Nets turned and flipped at random. Checked by scripts/lib/cubes.js.
    patronsCube: {
      generate(params = {}) {
        const count = params.count || 6;
        const [aMin, aMax] = params.answers || [2, 3];
        const k = rand(aMin, aMax);
        const nets = shuffle([...CUBE_NETS]).slice(0, k);
        const bad = shuffle(NOT_NETS.filter((c) => c.length === 6 && !isCubeNet(c))).slice(0, count - k);
        const shapes = [...nets, ...bad].map((c) => turnCells(c, rand(0, 3), Math.random() < 0.5));
        const order = shuffle(shapes.map((_, i) => i));
        return {
          type: 'tile-select',
          title: 'Clique sur tous les <strong>patrons de cube</strong>.',
          body: 'Un patron se plie pour former le cube, sans que deux faces se recouvrent.',
          tiles: order.map((i) => squaresSvg(shapes[i])),
          tileAnswers: order.map((i, pos) => (i < k ? pos : -1)).filter((pos) => pos >= 0),
        };
      },
    },

    // patronsPave: tile-select — the pavé is drawn as a stack of unit cubes; tap every net of it (rectangles
    //   on squared paper) among near misses: one face of the wrong size, or a layout where two faces would
    //   fold onto each other. params: dims (lengths to pick from, [1, 3]), count (4), answers ([1, 2]).
    //   Checked by scripts/lib/cubes.js (reads the rectangles, rolls a box over them).
    patronsPave: {
      generate(params = {}) {
        const [lo, hi] = params.dims || [1, 3];
        const count = params.count || 4;
        const [aMin, aMax] = params.answers || [1, 2];
        for (let t = 0; t < 500; t++) {
          const dims = [rand(lo, hi), rand(lo, hi), rand(lo, hi)];
          if (new Set(dims).size < 2) continue; // not a cube
          const k = rand(aMin, aMax);
          const good = [];
          for (const net of shuffle([...CUBE_NETS])) {
            if (good.length === k) break;
            const R = layoutBoxNet(turnCells(net, rand(0, 3), Math.random() < 0.5), shuffle([...dims]));
            if (R) good.push(R);
          }
          if (good.length < k) continue;
          const bad = [];
          // a layout that does not fold (two faces on each other), lengths that look right
          for (const shape of shuffle(
            NOT_NETS.filter((c) => !/^\[\[0,0\],\[1,0\],\[2,0\],\[3,0\],\[4,0\],\[5,0\]\]$/.test(JSON.stringify(c)))
          )) {
            if (bad.length >= Math.ceil((count - k) / 2)) break;
            const R = layoutBoxNet(turnCells(shape, rand(0, 3), Math.random() < 0.5), shuffle([...dims]));
            if (R) bad.push(R);
          }
          // a net with one end face of the wrong length (it does not close)
          for (let s = 0; s < 40 && bad.length < count - k; s++) {
            const R = layoutBoxNet(turnCells(randItem(CUBE_NETS), rand(0, 3), Math.random() < 0.5), shuffle([...dims]));
            if (!R) continue;
            const i = rand(1, 5);
            const [x, y, w, h] = R[i];
            const W = R.map((r, j) => (j === i ? null : r));
            // the side away from the fold gets another length: try both directions
            const alt = randItem([w + 1, h + 1, Math.max(1, w - 1), Math.max(1, h - 1)]);
            const touchesLeft = W.some((r) => r && r[0] + r[2] === x && r[1] === y);
            const touchesRight = W.some((r) => r && r[0] === x + w && r[1] === y);
            const touchesTop = W.some((r) => r && r[1] + r[3] === y && r[0] === x);
            const touchesBottom = W.some((r) => r && r[1] === y + h && r[0] === x);
            let nr = null;
            if ((touchesLeft || touchesRight) && alt !== w && alt !== h)
              nr = touchesLeft ? [x, y, alt, h] : [x + w - alt, y, alt, h];
            else if ((touchesTop || touchesBottom) && alt !== h && alt !== w)
              nr = touchesTop ? [x, y, w, alt] : [x, y + h - alt, w, alt];
            if (!nr) continue;
            const R2 = R.map((r, j) => (j === i ? nr : r));
            if (netRectsOk(R2)) bad.push(R2);
          }
          if (bad.length < count - k) continue;
          const shapes = [...good, ...bad.slice(0, count - k)];
          const tiles = shapes.map((R) => boxNetSvg(R));
          if (new Set(tiles).size !== tiles.length) continue;
          const order = shuffle(tiles.map((_, i) => i));
          const [X, Y, Z] = dims;
          const H = Array.from({ length: Y }, () => Array(X).fill(Z));
          return {
            type: 'tile-select',
            title: 'Clique sur tous les <strong>patrons de ce pavé</strong>.',
            body:
              `<div style="display:flex;justify-content:center">${cubeStackSvg(H, 20)}</div>` +
              '<p>Compte les cubes. Un patron se plie sans trou ni face en trop.</p>',
            tiles: order.map((i) => tiles[i]),
            tileAnswers: order.map((i, pos) => (i < k ? pos : -1)).filter((pos) => pos >= 0),
          };
        }
        throw new Error('patronsPave: no set of nets');
      },
    },

    // faceOpposee: mcq — on a cube net with lettered faces, which face is opposite the one asked?
    //   Checked by scripts/lib/cubes.js (folds the net read from the drawing).
    faceOpposee: {
      generate() {
        const cells = turnCells(randItem(CUBE_NETS), rand(0, 3), Math.random() < 0.5);
        const letters = shuffle(['A', 'B', 'C', 'D', 'E', 'F']);
        const normals = foldNet(cells);
        const i = rand(0, 5);
        const opp = normals.findIndex(
          (nm) =>
            nm ===
            normals[i]
              .split(',')
              .map((x) => String(-Number(x) || 0))
              .join()
        );
        const choices = letters.filter((_, j) => j !== i).sort();
        return {
          type: 'mcq',
          title: `Quand on plie ce patron, quelle face sera en face de la face <strong>${letters[i]}</strong> ?`,
          body: `<div style="display:flex;justify-content:center">${squaresSvg(cells, 16, letters)}</div>`,
          mcqChoices: choices,
          mcqAnswer: choices.indexOf(letters[opp]),
          mcqCompact: true,
        };
      },
    },

    // trouverFormes: tile-select — tap every <target> among plane shapes drawn in any orientation (a
    //   square on its tip is still a square, a triangle need not sit on a side). Checked from the
    //   drawing alone by scripts/lib/shapes.js.
    //   params: target ('carre' | 'rectangle' | 'losange' | 'triangle' | 'triangleRectangle' | 'disque' |
    //   'trapeze' | 'trapezeRectangle' | 'parallelogramme' | 'quadrilatere' | 'pentagone' | 'hexagone' |
    //   'triangleIsocele' | 'triangleEquilateral'),
    //   among (distractor kinds, default by target), count (6 tiles), answers ([2, 3]),
    //   turn ('all' | 'some' | 'none'; 'some' turns one answer and keeps another upright),
    //   near (false — distractors close to the target: rectangles and rhombi almost square,
    //   parallelograms almost rectangles, triangles almost right), inclusive (false — a square also
    //   counts as a rectangle / rhombus, an equilateral triangle as isosceles, and one is drawn; otherwise none is), colour (true — fills vary),
    //   kid (false — GS: the title is an emoji and the instruction is spoken from say)
    trouverFormes: {
      generate(params = {}) {
        const target = params.target || 'carre';
        const near = !!params.near;
        // Inclusive: one answer is the special case (a square among rectangles, an equilateral among isosceles)
        const SPECIAL = { rectangle: 'carre', losange: 'carre', triangleIsocele: 'triangleEquilateral' };
        const inclusive = !!params.inclusive && !!SPECIAL[target];
        const turn = params.turn || 'all';
        const [aMin, aMax] = params.answers || [2, 3];
        const count = params.count || 6;
        const { draw } = shapeKit(params);
        const AMONG = {
          carre: near
            ? ['rectangle', 'losange', 'parallelogramme', 'rectangle', 'losange']
            : ['rectangle', 'losange', 'triangle', 'disque', 'trapeze'],
          rectangle: ['parallelogramme', 'trapeze', 'losange', 'triangle', 'cerfVolant'],
          losange: ['cerfVolant', 'parallelogramme', 'rectangle', 'trapeze'],
          triangle: ['carre', 'rectangle', 'losange', 'disque', 'trapeze'],
          triangleRectangle: ['autreTriangle'],
          disque: ['ovale', 'carre', 'triangle', 'rectangle'],
          // No parallelogram: under the inclusive definition it is a trapèze too
          trapeze: ['quadrilatere', 'cerfVolant', 'quadrilatere', 'triangle', 'pentagone'],
          trapezeRectangle: ['trapeze', 'quadrilatere', 'trapeze', 'parallelogramme'],
          // No rectangle, rhombus or square: they are parallelograms
          parallelogramme: ['trapeze', 'quadrilatere', 'cerfVolant', 'trapeze', 'triangle'],
          quadrilatere: ['triangle', 'pentagone', 'hexagone', 'triangle', 'disque'],
          pentagone: ['hexagone', 'quadrilatere', 'hexagone', 'trapeze', 'triangle'],
          hexagone: ['pentagone', 'quadrilatere', 'pentagone', 'parallelogramme', 'triangle'],
          triangleIsocele: ['triangleQuelconque', 'triangleRectangleQ', 'triangleQuelconque'],
          triangleEquilateral: ['triangleIsocele', 'triangleQuelconque', 'triangleIsocele', 'triangleRectangleQ'],
        };
        const NAMES = {
          carre: 'carrés',
          rectangle: 'rectangles',
          losange: 'losanges',
          triangle: 'triangles',
          triangleRectangle: 'triangles rectangles',
          disque: 'disques',
          trapeze: 'trapèzes',
          trapezeRectangle: 'trapèzes rectangles',
          parallelogramme: 'parallélogrammes',
          quadrilatere: 'quadrilatères',
          pentagone: 'pentagones',
          hexagone: 'hexagones',
          triangleIsocele: 'triangles isocèles',
          triangleEquilateral: 'triangles équilatéraux',
        };
        if (!NAMES[target]) throw new Error(`trouverFormes: unknown target « ${target} »`);
        // A square is a rectangle and a rhombus: never a distractor for them
        const among = (params.among || AMONG[target]).filter(
          (k) => k !== target && !(k === 'carre' && (target === 'rectangle' || target === 'losange'))
        );

        const k = rand(aMin, aMax);
        // Answers first (the first one turned, the second upright when turn = 'some'), then distractors
        // Quadrilatères: every kind of four-sided figure, one each
        const QUADS = shuffle([
          'carre',
          'rectangle',
          'losange',
          'parallelogramme',
          'trapeze',
          'trapezeRectangle',
          'quadrilatere',
          'cerfVolant',
        ]);
        const kinds = Array.from({ length: k }, (_, i) =>
          target === 'quadrilatere' ? QUADS[i] : inclusive && i === k - 1 && k > 1 ? SPECIAL[target] : target
        );
        const pool = shuffle(among);
        for (let i = 0; kinds.length < count; i++) kinds.push(pool[i % pool.length]);
        const seen = new Set();
        const tiles = kinds.map((kind, i) => {
          const t = turn === 'all' || (turn === 'some' && (i === 0 || (i !== 1 && Math.random() < 0.5)));
          let svg = draw(kind, t);
          while (seen.has(svg)) svg = draw(kind, t); // two discs of the same size and colour
          seen.add(svg);
          return svg;
        });
        const order = shuffle(tiles.map((_, i) => i));
        // GS « Où est le triangle ? » (ask: 'ou', one answer): the shape is named, not described
        const ONE = { carre: 'carré', rectangle: 'rectangle', triangle: 'triangle', disque: 'disque' };
        const say =
          params.ask === 'ou' && ONE[target]
            ? `Où est le ${ONE[target]} ? Touche-le.`
            : `Touche tous les ${NAMES[target]}.`;
        return {
          type: 'tile-select',
          title: params.kid
            ? '🔍'
            : inclusive
              ? `Clique sur toutes les figures qui sont des <strong>${NAMES[target]}</strong>.`
              : `Clique sur tous les <strong>${NAMES[target]}</strong>.`,
          ...(params.kid ? { say } : {}),
          tiles: order.map((i) => tiles[i]),
          tileAnswers: order.map((i, pos) => (i < k ? pos : -1)).filter((pos) => pos >= 0),
        };
      },
    },

    // GS shapes (kid mode: emoji title, spoken say). The four families of the cycle 1 programme: square,
    //   rectangle, triangle, disc. Checked from the drawings by scripts/lib/shapes.js (gen-checks).
    // formeModele: tile-select — the model (dashed frame) in the body, tap every shape of the same family;
    //   all upright, colours and sizes vary. params: kinds (families drawn), count (5), answers ([2, 3])
    formeModele: {
      generate(params = {}) {
        const kinds = params.kinds || ['carre', 'rectangle', 'triangle', 'disque'];
        const target = params.target || randItem(kinds);
        const [aMin, aMax] = params.answers || [2, 3];
        const count = params.count || 5;
        const { draw } = shapeKit({});
        const k = rand(aMin, aMax);
        const others = shuffle(kinds.filter((x) => x !== target));
        const list = Array.from({ length: count }, (_, i) => (i < k ? target : others[i % others.length]));
        const seen = new Set();
        const tiles = list.map((kind) => {
          let svg = draw(kind, false);
          while (seen.has(svg)) svg = draw(kind, false);
          seen.add(svg);
          return svg;
        });
        const order = shuffle(tiles.map((_, i) => i));
        const model = draw(target, false, { px: 84 });
        return {
          type: 'tile-select',
          title: '🔍',
          say: 'Touche toutes les formes pareilles que le modèle.',
          body: `<div class="flex justify-center"><span data-model style="display:inline-block;border:3px dashed var(--cs);border-radius:1rem;padding:.25rem">${model}</span></div>`,
          tiles: order.map((i) => tiles[i]),
          tileAnswers: order.map((i, pos) => (i < k ? pos : -1)).filter((pos) => pos >= 0),
        };
      },
    },

    // trieurFormes: mcq — the boîte à formes. A shape drawn turned (body), four holes upright (choices):
    //   the one it fits is the same polygon, only turned (never flipped), same size. params: kinds (the four
    //   families), triangles (false — two different triangle holes: the piece fits one of them only)
    trieurFormes: {
      generate(params = {}) {
        const { KINDS, pick, turnBy, isTurned, COLOURS, f } = shapeKit({});
        let kinds = params.kinds || ['carre', 'rectangle', 'triangle', 'disque'];
        if (params.triangles) kinds = ['triangle', 'triangleRectangleQ', 'carre', 'rectangle'];
        const target = params.target || randItem(kinds);
        const size = 60;
        const fit = (P, k, cx, cy) => P.map(([x, y]) => [f(50 + (x - cx) * k), f(50 - (y - cy) * k)]);
        const frame = (P) => {
          const xs = P.map((v) => v[0]);
          const ys = P.map((v) => v[1]);
          return {
            ext: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)),
            cx: (Math.max(...xs) + Math.min(...xs)) / 2,
            cy: (Math.max(...ys) + Math.min(...ys)) / 2,
          };
        };
        const svg = (inner, label) =>
          `<svg viewBox="0 0 100 100" width="84" height="84" style="display:block;margin:auto" xmlns="http://www.w3.org/2000/svg" ${label}>${inner}</svg>`;
        const holeOf = (kind) => {
          if (kind === 'disque')
            return {
              kind,
              hole: svg(`<circle cx="50" cy="50" r="${size / 2}" fill="#475569" data-hole/>`, 'aria-hidden="true"'),
            };
          const P = KINDS[kind]();
          const { ext, cx, cy } = frame(P);
          const k = size / ext;
          const Q = fit(P, k, cx, cy);
          return {
            kind,
            P,
            k,
            hole: svg(
              `<polygon points="${Q.map((v) => v.join(',')).join(' ')}" fill="#475569" data-hole/>`,
              'aria-hidden="true"'
            ),
          };
        };
        const holes = kinds.map(holeOf);
        const t = holes[kinds.indexOf(target)];
        const fill = randItem(COLOURS);
        const paint = `fill="${fill}" stroke="var(--ct)" stroke-width="2.5" stroke-linejoin="round"`;
        let piece;
        if (target === 'disque') piece = `<circle cx="50" cy="50" r="${size / 2}" ${paint}/>`;
        else {
          let Q = null;
          for (let tries = 0; !Q && tries < 300; tries++) {
            const R = turnBy(t.P, pick(20, 340));
            if (isTurned(R, 12)) Q = R;
          }
          if (!Q) Q = turnBy(t.P, 45);
          const { cx, cy } = frame(Q);
          const R = fit(Q, t.k, cx, cy);
          piece = `<polygon points="${R.map((v) => v.join(',')).join(' ')}" ${paint}/>`;
        }
        const pieceSvg = svg(piece, 'role="img" aria-label="La forme à ranger" data-piece').replace(
          'width="84" height="84"',
          'width="104" height="104"'
        );
        const choices = shuffle(holes.map((h) => h.hole));
        return {
          type: 'mcq',
          title: '🧩',
          say: 'Dans quel trou va cette forme ? Touche le bon trou.',
          body: `<div class="flex justify-center">${pieceSvg}</div>`,
          mcqChoices: choices,
          mcqAnswer: choices.indexOf(t.hole),
          mcqCompact: true,
        };
      },
    },

    // quatreFamilles: classify — shapes drawn turned (triangles with no side flat, never equilateral, some
    //   right-angled), sorted into four boxes labelled with an upright grey drawing of the family.
    //   params: count (8), kinds (the families)
    quatreFamilles: {
      generate(params = {}) {
        const kinds = params.kinds || ['carre', 'rectangle', 'triangle', 'disque'];
        const count = params.count || 8;
        const { draw } = shapeKit({});
        const grey = shapeKit({ colour: false });
        const DRAWN = { triangle: ['triangleQuelconque', 'triangleRectangleQ', 'triangleIsocele'] };
        const list = shuffle(Array.from({ length: count }, (_, i) => kinds[i % kinds.length]));
        const seen = new Set();
        const items = list.map((cat) => {
          let html;
          do {
            const kind = DRAWN[cat] ? randItem(DRAWN[cat]) : cat;
            html = draw(kind, cat !== 'disque', { px: 60 });
          } while (seen.has(html));
          seen.add(html);
          return { html, cat };
        });
        return {
          type: 'classify',
          title: '🔺',
          say: 'Range chaque forme avec sa famille.',
          categories: kinds.map((id) => ({
            id,
            label: '',
            svg: grey.draw(id === 'triangle' ? 'triangleEquilateral' : id, false, { px: 44 }),
          })),
          items,
        };
      },
    },

    // pointsAlignes: mcq (CP, « repérer des alignements à la règle ») — five points A–E, exactly three of them
    //   on one line (the others clearly off every line through two points); pick the aligned three. Checked from
    //   the point coordinates (gen-checks). params: count (5 points)
    pointsAlignes: {
      generate(params = {}) {
        const count = params.count || 5;
        const L = 'ABCDEFG'.slice(0, count).split('');
        const off = (p, q, r) =>
          Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) /
          Math.hypot(q[0] - p[0], q[1] - p[1]);
        const triples = [];
        for (let i = 0; i < count; i++)
          for (let j = i + 1; j < count; j++) for (let k = j + 1; k < count; k++) triples.push([i, j, k]);
        for (let tries = 0; tries < 2000; tries++) {
          const t = Math.random() * Math.PI;
          const [ux, uy] = [Math.cos(t), Math.sin(t)];
          const c = [100 + rand(-20, 20), 70 + rand(-15, 15)];
          const d = shuffle([-62, -24, 18, 55])
            .slice(0, 3)
            .map((v) => v + rand(-6, 6));
          const r1 = (v) => Math.round(v * 10) / 10;
          const P = d.map((v) => [r1(c[0] + ux * v), r1(c[1] + uy * v)]);
          while (P.length < count) P.push([rand(14, 186), rand(14, 126)]);
          if (P.some(([x, y]) => x < 12 || x > 188 || y < 12 || y > 128)) continue;
          if (P.some((p, i) => P.some((q, j) => j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 34))) continue;
          const far = ([i, j, k]) => Math.max(off(P[i], P[j], P[k]), off(P[j], P[k], P[i]), off(P[k], P[i], P[j]));
          if (triples.some((tr) => tr.some((x) => x > 2) && far(tr) < 10)) continue;
          const order = shuffle(P.map((_, i) => i)); // label i → point order[i]
          const name = (pi) => L[order.indexOf(pi)];
          const right = [0, 1, 2].map(name).sort().join(', ');
          const others = shuffle(triples.filter(([i, j, k]) => k > 2 || j > 2 || i > 2))
            .slice(0, 2)
            .map((tr) => tr.map(name).sort().join(', '));
          const dots = order
            .map((pi, i) => {
              const [x, y] = P[pi];
              return `<circle data-p="${L[i]}" cx="${x}" cy="${y}" r="3.5" fill="var(--ct)"/><text x="${x + 6}" y="${y - 6}" font-size="13" font-weight="700" fill="var(--ct)">${L[i]}</text>`;
            })
            .join('');
          const choices = shuffle([right, ...others]);
          return {
            type: 'mcq',
            title: 'Quels trois points sont alignés ? Vérifie avec ta règle.',
            body: `<div style="display:flex;justify-content:center"><svg viewBox="0 0 200 140" width="300" height="210" style="max-width:100%;height:auto" role="img" aria-label="Cinq points">${dots}</svg></div>`,
            mcqChoices: choices,
            mcqAnswer: choices.indexOf(right),
            mcqCompact: true,
          };
        }
        throw new Error('pointsAlignes: no layout found');
      },
    },

    // proprietesFigure: one figure, drawn turned or not, and a question on what can be seen or checked on
    //   it (with a set square: a corner of a sheet). Checked from the drawing by scripts/lib/shapes.js.
    //   params: ask ('cotes' | 'sommets' | 'anglesDroits' | 'paralleles' | 'triangle'), kinds (figures
    //   drawn, default by ask), turned (0.6 — share of figures turned), codes (false — 'triangle': equal
    //   sides and right angles coded, the pupil reads the codes)
    proprietesFigure: {
      generate(params = {}) {
        const ask = params.ask || 'cotes';
        const KINDS = {
          cotes: ['triangle', 'carre', 'rectangle', 'losange', 'trapeze', 'quadrilatere', 'pentagone', 'hexagone'],
          anglesDroits: [
            'carre',
            'rectangle',
            'trapezeRectangle',
            'triangleRectangleQ',
            'losange',
            'parallelogramme',
            'trapeze',
            'quadrilatere',
            'triangleQuelconque',
          ],
          paralleles: [
            'carre',
            'rectangle',
            'losange',
            'parallelogramme',
            'trapeze',
            'trapezeRectangle',
            'quadrilatere',
            'cerfVolant',
          ],
          triangle: ['triangleRectangleQ', 'triangleIsocele', 'triangleEquilateral', 'triangleQuelconque'],
        };
        KINDS.sommets = KINDS.cotes;
        if (!KINDS[ask]) throw new Error(`proprietesFigure: unknown ask « ${ask} »`);
        const kind = randItem(params.kinds || KINDS[ask]);
        const { draw } = shapeKit({ colour: params.colour });
        const svg = draw(kind, Math.random() < (params.turned ?? 0.6), { codes: !!params.codes, px: 150 });
        const body = `<div style="display:flex;justify-content:center">${svg}</div>`;
        const SIDES = { triangle: 3, pentagone: 5, hexagone: 6 };
        if (ask === 'cotes' || ask === 'sommets')
          return {
            type: 'number-check',
            bodyFirst: true,
            body,
            operation: `Cette__figure__a__?__${ask === 'cotes' ? 'côtés' : 'sommets'}.`,
            answers: [String(SIDES[kind] || 4)],
          };
        if (ask === 'anglesDroits') {
          const RIGHTS = { carre: 4, rectangle: 4, trapezeRectangle: 2, triangleRectangleQ: 1 };
          return {
            type: 'number-check',
            bodyFirst: true,
            body: `${body}<p>Combien d'angles droits a cette figure ? Tu peux vérifier avec une équerre ou le coin d'une feuille.</p>`,
            operation: '?__angle(s)__droit(s)',
            answers: [String(RIGHTS[kind] || 0)],
          };
        }
        if (ask === 'paralleles') {
          const choices = ['aucune', '1 paire', '2 paires'];
          const PAIRS = { carre: 2, rectangle: 2, losange: 2, parallelogramme: 2, trapeze: 1, trapezeRectangle: 1 };
          return {
            type: 'mcq',
            title: 'Combien de paires de côtés parallèles a ce quadrilatère ?',
            body,
            mcqChoices: choices,
            mcqAnswer: PAIRS[kind] || 0,
            mcqCompact: true,
          };
        }
        // triangle: the one true name among the four (an equilateral triangle is isosceles too: that
        // choice is left out for it)
        const NAMES = {
          triangleRectangleQ: 'un triangle rectangle',
          triangleIsocele: 'un triangle isocèle',
          triangleEquilateral: 'un triangle équilatéral',
          triangleQuelconque: 'un triangle quelconque',
        };
        const choices = shuffle(
          Object.entries(NAMES)
            .filter(([k]) => !(kind === 'triangleEquilateral' && k === 'triangleIsocele'))
            .map(([, v]) => v)
        );
        return {
          type: 'mcq',
          title: 'Quel est ce triangle ?',
          body: params.codes ? `${body}<p>Les codes montrent les côtés égaux et les angles droits.</p>` : body,
          mcqChoices: choices,
          mcqAnswer: choices.indexOf(NAMES[kind]),
        };
      },
    },

    // trouverAngles: tile-select — tap every acute / right / obtuse angle, turned at random, with arms of
    //   random lengths (the first answer always has both arms off the axes).
    //   params: target ('aigu' | 'droit' | 'obtus'), count (6), answers ([2, 3]),
    //   near (false — acute and obtuse angles 14–26° from a right angle instead of 20–65°)
    trouverAngles: {
      generate(params = {}) {
        const target = params.target || 'droit';
        const NAMES = { aigu: 'angles aigus', droit: 'angles droits', obtus: 'angles obtus' };
        if (!NAMES[target]) throw new Error(`trouverAngles: unknown target « ${target} »`);
        const ranges = params.near ? NEAR_ANGLE_RANGES : ANGLE_RANGES;
        const [aMin, aMax] = params.answers || [2, 3];
        const count = params.count || 6;
        const k = rand(aMin, aMax);
        const others = shuffle(Object.keys(NAMES).filter((n) => n !== target));
        const tiles = Array.from({ length: count }, (_, i) => {
          const [lo, hi] = ranges[i < k ? target : others[i % 2]];
          const deg = rand(lo, hi);
          return angleSvg(deg, i === 0 ? offAxisTurn(deg) : pickF(0, 360), [pickF(30, 60), pickF(30, 60)]);
        });
        const order = shuffle(tiles.map((_, i) => i));
        return {
          type: 'tile-select',
          title: `Clique sur tous les <strong>${NAMES[target]}</strong>.`,
          tiles: order.map((i) => tiles[i]),
          tileAnswers: order.map((i, pos) => (i < k ? pos : -1)).filter((pos) => pos >= 0),
        };
      },
    },

    // comparerAngles: mcq — which of two drawn angles A and B is bigger (or smaller), or are they equal?
    //   params: gap (20 — degrees at least between unequal angles), equal (0 — chance they are equal),
    //   trap (true — the bigger angle has the shorter arms; equal angles get long / short arms),
    //   ask ('grand' | 'petit', random by default)
    comparerAngles: {
      generate(params = {}) {
        const gap = params.gap ?? 20;
        const equal = Math.random() < (params.equal ?? 0);
        const trap = params.trap !== false;
        const ask = params.ask || randItem(['grand', 'petit']);
        let degs;
        do degs = [rand(25, 160), rand(25, 160)];
        while (!equal && Math.abs(degs[0] - degs[1]) < gap);
        if (equal) degs[1] = degs[0];
        const long = () => [rand(52, 60), rand(48, 60)];
        const short = () => [rand(26, 34), rand(26, 36)];
        const free = () => [rand(30, 60), rand(30, 60)];
        const arms = !trap
          ? [free(), free()]
          : equal
            ? shuffle([long(), short()])
            : degs.map((d, i) => (d > degs[1 - i] ? short() : long()));
        const pictures = degs.map((d, i) => angleSvg(d, pickF(0, 360), arms[i], 140));
        const big = degs[0] > degs[1] ? 0 : 1;
        return {
          type: 'mcq',
          title: `Quel angle est le plus ${ask}\u00a0?`,
          body:
            `<div style="display:flex;justify-content:center;gap:1.5rem">` +
            pictures
              .map((svg, i) => `<div style="text-align:center">${svg}<div><strong>${'AB'[i]}</strong></div></div>`)
              .join('') +
            `</div>`,
          mcqChoices: ["L'angle A", "L'angle B", 'Ils sont égaux'],
          mcqAnswer: equal ? 2 : ask === 'grand' ? big : 1 - big,
        };
      },
    },

    // rangerAngles: drag-sort — order 3–4 drawn angles. Picture tiles keep their listed order, which is
    //   the answer. params: count (4), gap (15 — degrees at least between two angles),
    //   direction ('asc' | 'desc', random by default), trap (true — the bigger the angle, the shorter its arms)
    // classerAngles: classify — angle drawings (turned at random) into four boxes: aigu, droit, obtus, plat.
    //   params: count (6), plat (true — at least one flat angle), near (false — see trouverAngles)
    classerAngles: {
      generate(params = {}) {
        const count = params.count || 6;
        const ranges = params.near ? NEAR_ANGLE_RANGES : ANGLE_RANGES;
        const kinds = ['aigu', 'droit', 'obtus', ...(params.plat === false ? [] : ['plat'])];
        // every box gets one, then random kinds
        const picks = shuffle([...kinds, ...Array.from({ length: count - kinds.length }, () => randItem(kinds))]);
        const items = picks.map((k) => {
          const deg = k === 'plat' ? 180 : rand(...ranges[k]);
          return {
            html: angleSvg(deg, k === 'plat' ? pickF(0, 180) : offAxisTurn(deg), [pickF(32, 58), pickF(32, 58)], 84),
            cat: k,
          };
        });
        return {
          type: 'classify',
          title: 'Range chaque angle dans sa boîte.',
          categories: kinds.map((k) => ({
            id: k,
            label: { aigu: 'Aigu', droit: 'Droit', obtus: 'Obtus', plat: 'Plat' }[k],
          })),
          items,
        };
      },
    },

    // mesurerAngle: a protractor laid on an angle — read its measure. mcq (the trap: reading the other
    //   scale, 180 − the angle) or number-check. params: ask ('mcq' | 'nombre'), step (10 — the angle is a
    //   multiple of it: 10 or 5), side ('right' | 'left', random)
    mesurerAngle: {
      generate(params = {}) {
        const step = params.step || 10;
        let deg;
        do deg = step * rand(Math.ceil(20 / step), Math.floor(160 / step));
        while (deg === 90 && Math.random() < 0.7);
        const side = params.side || randItem(['right', 'left']);
        const svg = protractorSvg(deg, side);
        const body =
          `<div style="display:flex;justify-content:center">${svg}</div>` +
          '<p>Le rapporteur a deux graduations. Pars du <strong>0</strong> qui est sur un côté de l’angle.</p>';
        if ((params.ask || 'mcq') === 'nombre')
          return {
            type: 'number-check',
            bodyFirst: true,
            title: 'Mesure l’angle avec le rapporteur.',
            body,
            operation: 'L’angle__mesure__?__degrés.',
            answers: [String(deg)],
          };
        const wrong = shuffle([180 - deg, deg + step, deg - step].filter((v) => v !== deg && v > 0 && v < 180));
        const choices = shuffle([deg, ...[...new Set(wrong)].slice(0, 3)]).map((v) => `${v}°`);
        return {
          type: 'mcq',
          title: 'Combien mesure l’angle orange\u00a0?',
          body,
          mcqChoices: choices,
          mcqAnswer: choices.indexOf(`${deg}°`),
        };
      },
    },

    rangerAngles: {
      generate(params = {}) {
        const count = params.count || 4;
        const gap = params.gap ?? 15;
        const direction = params.direction || randItem(['asc', 'desc']);
        // Sorted draws, then spread by `gap`: increasing, at least `gap` apart, within 25–165°
        const degs = Array.from({ length: count }, () => rand(25, 165 - (count - 1) * gap))
          .sort((a, b) => a - b)
          .map((d, i) => d + i * gap);
        const step = 30 / (count - 1);
        const tiles = degs.map((d, i) => {
          const l = () => (params.trap === false ? rand(30, 60) : Math.round(60 - i * step - pickF(0, 4)));
          return angleSvg(d, pickF(0, 360), [l(), l()]);
        });
        return {
          type: 'drag-sort',
          title: `Range les angles du plus ${direction === 'asc' ? 'petit au plus grand' : 'grand au plus petit'}.`,
          direction,
          tiles: direction === 'asc' ? tiles : tiles.reverse(),
        };
      },
    },

    // Tracer sur quadrillage / papier pointé (grid-board, mode draw). task: copy (figure: ortho = outline of
    // cells, free = polygon with slanted sides; anchor: start from a given point), complete (the two missing
    // sides of a square / rectangle), mirror (draw the image of a broken line, axis v / h / vh / diag / any),
    // shape (carre / rectangle / triangleRectangle, ask: sides / area / free / tilted, or a list to draw from), parallel / perp (slopes:
    // axis / diag / any). Points are [r, c], 0…rows / 0…cols.
    tracerGrille: {
      generate(params = {}) {
        const task = randItem([].concat(params.task || 'copy'));
        const paper = params.paper || 'grid';
        const k = ([r, c]) => r + ',' + c;
        const fits = (rows, cols) => (p) => p[0] >= 0 && p[1] >= 0 && p[0] <= rows && p[1] <= cols;
        const ring = (P) => P.map((p, i) => [p, P[(i + 1) % P.length]]);
        const out = (title, board) => ({ type: 'grid-board', title, board: { mode: 'draw', paper, task, ...board } });

        if (task === 'copy') {
          const [rows, cols] = params.size || [6, 8];
          for (let attempt = 0; attempt < 400; attempt++) {
            let model;
            if (params.figure === 'free') {
              // Corners drawn in a small box, kept only if they are all corners of their convex hull
              const [lo, hi] = params.corners || [3, 4];
              const n = rand(lo, hi);
              const box = params.box || 4;
              const pts = Array.from({ length: n }, () => [rand(0, box), rand(0, box)]);
              const hull = convexHull(pts);
              if (hull.length !== n || area2(hull) < 6) continue;
              model = ring(hull);
            } else {
              // Outline of a group of cells: one closed line, no hole, no corners touching
              const [lo, hi] = params.cells || [4, 6];
              const want = rand(lo, hi);
              const box = params.box || 4;
              const cells = [[rand(0, box - 1), rand(0, box - 1)]];
              const has = (p) => cells.some((q) => q[0] === p[0] && q[1] === p[1]);
              while (cells.length < want) {
                const next = cells
                  .flatMap(([r, c]) => [
                    [r - 1, c],
                    [r + 1, c],
                    [r, c - 1],
                    [r, c + 1],
                  ])
                  .filter((p) => p[0] >= 0 && p[1] >= 0 && p[0] < box && p[1] < box && !has(p));
                cells.push(randItem(next));
              }
              model = [];
              for (const [r, c] of cells) {
                if (!has([r - 1, c]))
                  model.push([
                    [r, c],
                    [r, c + 1],
                  ]);
                if (!has([r + 1, c]))
                  model.push([
                    [r + 1, c],
                    [r + 1, c + 1],
                  ]);
                if (!has([r, c - 1]))
                  model.push([
                    [r, c],
                    [r + 1, c],
                  ]);
                if (!has([r, c + 1]))
                  model.push([
                    [r, c + 1],
                    [r + 1, c + 1],
                  ]);
              }
              const deg = {};
              for (const sg of model) for (const p of sg) deg[k(p)] = (deg[k(p)] || 0) + 1;
              if (Object.values(deg).some((d) => d !== 2)) continue;
              if (new Set(cells.map((p) => p[0])).size < 2 || new Set(cells.map((p) => p[1])).size < 2) continue; // not a bar
              model = mergeSegments(model);
              if (loopLength(model) !== model.length) continue; // a hole: two loops
            }
            const pts = model.flat();
            const r0 = Math.min(...pts.map((p) => p[0]));
            const c0 = Math.min(...pts.map((p) => p[1]));
            model = model.map((sg) => sg.map(([r, c]) => [r - r0, c - c0]));
            const h = Math.max(...model.flat().map((p) => p[0]));
            const w = Math.max(...model.flat().map((p) => p[1]));
            if (h > rows || w > cols || h < 1 || w < 1) continue;
            if (!params.anchor) return out('Reproduis la figure sur le quadrillage.', { rows, cols, model });
            const from = randItem(model.map((sg) => sg[0]));
            const to = [rand(from[0], rows - h + from[0]), rand(from[1], cols - w + from[1])];
            return out('Reproduis la figure en partant du point rouge.', { rows, cols, model, anchor: { from, to } });
          }
          throw new Error('tracerGrille: no figure found');
        }

        if (task === 'complete') {
          const [rows, cols] = params.size || [6, 8];
          const shape = randItem(params.shapes || ['carre', 'rectangle']);
          const [lo, hi] = params.side || [2, 4];
          for (let attempt = 0; attempt < 400; attempt++) {
            const u = params.tilted
              ? randItem([
                  [1, 2],
                  [2, 1],
                  [1, 1],
                  [2, -1],
                  [1, -2],
                  [1, -1],
                ])
              : randItem([
                  [0, 1],
                  [1, 0],
                ]);
            const a = params.tilted ? 1 : rand(lo, hi);
            const b = shape === 'carre' ? a : params.tilted ? rand(2, 3) : rand(lo, hi);
            if (shape === 'rectangle' && a === b) continue;
            const U = [u[0] * a, u[1] * a];
            const V = [-u[1] * b, u[0] * b];
            const P0 = [rand(0, rows), rand(0, cols)];
            const P = [
              P0,
              [P0[0] + U[0], P0[1] + U[1]],
              [P0[0] + U[0] + V[0], P0[1] + U[1] + V[1]],
              [P0[0] + V[0], P0[1] + V[1]],
            ];
            if (!P.every(fits(rows, cols))) continue;
            const sides = ring(P);
            const first = rand(0, 3);
            const given = [sides[first], sides[(first + 1) % 4]];
            const title = shape === 'carre' ? 'Termine le carré.' : 'Termine le rectangle.';
            return out(title, { rows, cols, given, target: sides });
          }
          throw new Error('tracerGrille: no shape fits');
        }

        if (task === 'mirror') {
          const AXES = { vh: ['v', 'h'], diag: ['d', 'a'], any: ['v', 'h', 'd', 'a'] };
          const STEPS = params.diagonals
            ? [
                [0, 1],
                [1, 0],
                [0, -1],
                [-1, 0],
                [1, 1],
                [1, -1],
                [-1, 1],
                [-1, -1],
              ]
            : [
                [0, 1],
                [1, 0],
                [0, -1],
                [-1, 0],
              ];
          for (let attempt = 0; attempt < 400; attempt++) {
            const axis = randItem(AXES[params.axis || 'vh'] || [params.axis]);
            const diag = axis === 'd' || axis === 'a';
            const size = params.size || [6, 8];
            const [rows, cols] = diag ? [size[0], size[0]] : axis === 'v' ? [size[0], size[1]] : [size[1], size[0]];
            const at = axis === 'v' ? cols / 2 : rows / 2;
            if (!diag && !Number.isInteger(at)) throw new Error('tracerGrille: the axis needs an even grid');
            const mirror = ([r, c]) =>
              axis === 'v'
                ? [r, 2 * at - c]
                : axis === 'h'
                  ? [2 * at - r, c]
                  : axis === 'd'
                    ? [c, r]
                    : [cols - c, rows - r];
            // Side of the axis: >0 one side, 0 on it
            const side = ([r, c]) =>
              axis === 'v' ? c - at : axis === 'h' ? r - at : axis === 'd' ? r - c : r + c - cols;
            const s = randItem([-1, 1]);
            const ok = (p) => fits(rows, cols)(p) && side(p) * s >= 0;
            const start = [rand(0, rows), rand(0, cols)];
            if (!ok(start)) continue;
            const line = [start];
            const [lo, hi] = params.segments || [3, 4];
            const n = rand(lo, hi);
            for (let t = 0; t < 40 && line.length <= n; t++) {
              const [dr, dc] = randItem(STEPS);
              const len = rand(1, params.maxLen || 2);
              const last = line[line.length - 1];
              const prev = line[line.length - 2];
              const p = [last[0] + dr * len, last[1] + dc * len];
              if (!ok(p) || line.some((q) => q[0] === p[0] && q[1] === p[1])) continue;
              // a real corner: never straight on, never back along the last side
              if (prev && (last[0] - prev[0]) * dc === (last[1] - prev[1]) * dr) continue;
              line.push(p);
            }
            if (line.length <= n) continue;
            const given = line.slice(1).map((p, i) => [line[i], p]);
            // At least two points off the axis; touching the axis or kept a square away from it
            if (line.filter((p) => side(p) !== 0).length < 2) continue;
            if (params.touch !== false && !line.some((p) => side(p) === 0)) continue;
            if (given.some(([p, q]) => side(p) === 0 && side(q) === 0)) continue; // a side along the axis hides it
            if (params.touch === false && line.some((p) => Math.abs(side(p)) < 1)) continue;
            const image = given.map((sg) => sg.map(mirror));
            const board = {
              task: 'complete',
              rows,
              cols,
              given,
              target: [...given, ...image],
              axis: diag ? { axis } : { axis, at },
            };
            return out('Trace le symétrique de la figure par rapport à la droite rouge.', board);
          }
          throw new Error('tracerGrille: no broken line found');
        }

        if (task === 'shape') {
          const [rows, cols] = params.size || [6, 8];
          const shape = randItem(params.shapes || ['carre', 'rectangle', 'triangleRectangle']);
          const ask = randItem([].concat(params.ask || 'sides'));
          const NAME = { carre: 'un carré', rectangle: 'un rectangle', triangleRectangle: 'un triangle rectangle' };
          const [lo, hi] = params.side || [2, 5];
          const plural = (n) => `${n} carreau${n > 1 ? 'x' : ''}`;
          if (ask === 'tilted')
            return out(`Trace ${NAME[shape]} penché : aucun de ses côtés ne suit les lignes du quadrillage.`, {
              rows,
              cols,
              want: { shape, tilted: true },
            });
          if (ask === 'free') return out(`Trace ${NAME[shape]}.`, { rows, cols, want: { shape } });
          if (ask === 'area' && shape !== 'rectangle') {
            // Square: a side that fits; right triangle: half of a rectangle that fits, a whole number of squares
            const a = rand(lo, Math.min(hi, rows, cols));
            if (shape === 'carre')
              return out(`Trace un carré d’aire ${plural(a * a)}.`, { rows, cols, want: { shape, area: a * a } });
            let b = rand(lo, Math.min(hi, cols));
            if ((a * b) % 2) b = b > lo ? b - 1 : b + 1;
            return out(`Trace un triangle rectangle d’aire ${plural((a * b) / 2)}.`, {
              rows,
              cols,
              want: { shape, area: (a * b) / 2 },
            });
          }
          if (ask === 'area') {
            // Rectangles: an area with two ways at least (2 × 6, 3 × 4) that fit
            for (let attempt = 0; attempt < 200; attempt++) {
              const area = rand(params.area ? params.area[0] : 6, params.area ? params.area[1] : 24);
              const ways = [];
              for (let a = 1; a < Math.sqrt(area); a++)
                if (area % a === 0 && area / a <= Math.max(rows, cols) && a <= Math.min(rows, cols)) ways.push(a);
              if (ways.length < 2) continue;
              return out(`Trace un rectangle d’aire ${plural(area)}.`, {
                rows,
                cols,
                want: { shape: 'rectangle', area, inclusive: true },
              });
            }
            throw new Error('tracerGrille: no area found');
          }
          const a = rand(lo, Math.min(hi, rows));
          let b = rand(lo, Math.min(hi, cols));
          if (shape === 'carre')
            return out(`Trace un carré de ${plural(a)} de côté.`, { rows, cols, want: { shape, sides: [a] } });
          if (shape === 'rectangle') {
            if (a === b) b = b > lo ? b - 1 : b + 1;
            const [L, l] = [Math.max(a, b), Math.min(a, b)];
            return out(`Trace un rectangle de ${plural(L)} de long et ${plural(l)} de large.`, {
              rows,
              cols,
              want: { shape, sides: [L, l] },
            });
          }
          return out(
            `Trace un triangle rectangle : les côtés de l’angle droit mesurent ${plural(a)} et ${plural(b)}.`,
            { rows, cols, want: { shape, sides: [a, b] } }
          );
        }

        // parallel / perp
        const [rows, cols] = params.size || [6, 8];
        const DIRS = {
          axis: [
            [0, 1],
            [1, 0],
          ],
          diag: [
            [0, 1],
            [1, 0],
            [1, 1],
            [1, -1],
          ],
          any: [
            [1, 1],
            [1, -1],
            [1, 2],
            [2, 1],
            [1, -2],
            [2, -1],
          ],
        }[params.slopes || 'axis'];
        for (let attempt = 0; attempt < 400; attempt++) {
          const d = randItem(DIRS);
          const n = rand(2, 4);
          const p = [rand(0, rows), rand(0, cols)];
          const ref = [p, [p[0] + d[0] * n, p[1] + d[1] * n]];
          if (!ref.every(fits(rows, cols))) continue;
          const through = [rand(0, rows), rand(0, cols)];
          if ((through[0] - p[0]) * d[1] === (through[1] - p[1]) * d[0]) continue; // on the line
          // Room for 3 steps along the line to draw, through A
          const e = task === 'perp' ? [-d[1], d[0]] : d;
          let room = 0;
          for (const sg of [1, -1])
            for (let t = 1; fits(rows, cols)([through[0] + sg * t * e[0], through[1] + sg * t * e[1]]); t++) room++;
          if (room < 3) continue;
          const word = task === 'perp' ? 'perpendiculaire' : 'parallèle';
          return out(`Trace la droite ${word} à la droite d qui passe par le point A.`, { rows, cols, ref, through });
        }
        throw new Error('tracerGrille: no line found');
      },
    },

    // tangramFigure: tangram — slide the pieces from the tray onto the grey silhouette; a tap turns a
    //   piece a quarter turn. Any covering of the silhouette counts (player, scripts/lib/tangram.js).
    //   figures (names in TANGRAM_FIGURES, default every tangram one), outlines (each piece's place drawn:
    //   GS, CP), turn (false: the pieces start the right way round and do not turn — GS)
    tangramFigure: {
      figures: TANGRAM_FIGURES,
      generate(params = {}) {
        const names = params.figures || Object.keys(TANGRAM_FIGURES).filter((k) => !k.startsWith('gs_'));
        const fig = TANGRAM_FIGURES[randItem(names)];
        const turn = params.turn !== false;
        const box = (s, r, f) => {
          const p = tgOrient(TG_SHAPES[s], r, f);
          return [Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
        };
        let [fw, fh] = [0, 0];
        for (const [s, x, y, r, f] of fig.pieces) {
          const [bw, bh] = box(s, r, f);
          [fw, fh] = [Math.max(fw, x + bw), Math.max(fh, y + bh)];
        }
        const w = Math.max(fw + 2, 12);
        const [ox, oy, boardH] = [Math.floor((w - fw) / 2), 1, fh + 2];
        // Tray under the board: the pieces in a random order and way round, row after row, each row
        // centred
        const start = [];
        let [tx, ty, rowH, row] = [0, boardH + 1, 0, []];
        const centre = () => {
          const shift = Math.floor((w - tx + 1) / 2);
          for (const k of row) start[k][0] += shift;
        };
        for (const k of shuffle(fig.pieces.map((_, i) => i))) {
          const [s, , , r0, f0] = fig.pieces[k];
          const [r, f] = turn ? [rand(0, 3), s === 'pa' ? rand(0, 1) : 0] : [r0, f0];
          const [bw, bh] = box(s, r, f);
          if (tx + bw > w) {
            centre();
            [tx, ty, rowH, row] = [0, ty + rowH + 1, 0, []];
          }
          start[k] = [tx, ty, r, f];
          row.push(k);
          [tx, rowH] = [tx + bw + 1, Math.max(rowH, bh)];
        }
        centre();
        const pieces = fig.pieces.map(([shape, x, y, r, f], k) => ({
          shape,
          pts: TG_SHAPES[shape],
          sol: [x + ox, y + oy, r, f],
          start: start[k],
          color: TG_COLOURS[k % TG_COLOURS.length],
        }));
        const tg = { w, h: ty + rowH + 1, boardH, pieces, turn, name: fig.name, emoji: fig.emoji };
        if (params.outlines) tg.outlines = true;
        return { type: 'tangram', tg };
      },
    },
  };

  // ── CM2 depth: the right triangle's area, the box's volume ────────────
  // aireTriangle (CM2, number-check): a right triangle on squared paper (1 square = 1 cm²), its legs along
  // the lines; `rect: true` also draws the rectangle it is half of, dashed. The area: a × b ÷ 2 (« 7,5 »).
  // params: legs ([2, 8]), rect (true), turn (0–3 quarter turns: where the right angle is)
  generators.aireTriangle = {
    generate(params = {}) {
      const [lo, hi] = params.legs || [2, 8];
      const a = rand(lo, hi);
      let b;
      do b = rand(lo, Math.min(hi, 6));
      while (b === a && hi > lo);
      const U = 22;
      const turn = params.turn ?? rand(0, 3);
      const W = (a + 2) * U;
      const H = (b + 2) * U;
      // the right angle at one corner of the a × b rectangle
      const C = [
        [1, 1],
        [1 + a, 1],
        [1 + a, 1 + b],
        [1, 1 + b],
      ];
      const k = turn % 4;
      const tri = [C[k], C[(k + 1) % 4], C[(k + 3) % 4]].map(([x, y]) => [x * U, y * U]);
      let grid = '';
      for (let x = 0; x <= a + 2; x++) grid += `<line x1="${x * U}" y1="0" x2="${x * U}" y2="${H}"/>`;
      for (let y = 0; y <= b + 2; y++) grid += `<line x1="0" y1="${y * U}" x2="${W}" y2="${y * U}"/>`;
      const rect =
        params.rect === false
          ? ''
          : `<rect x="${U}" y="${U}" width="${a * U}" height="${b * U}" fill="none" stroke="var(--cs)" stroke-width="2" stroke-dasharray="6,4"/>`;
      const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${Math.round(W * 1.9)}px" xmlns="http://www.w3.org/2000/svg" data-tri="${a},${b}" role="img" aria-label="Un triangle rectangle sur du papier quadrillé"><g stroke="var(--cs)" stroke-opacity="0.35" stroke-width="1">${grid}</g>${rect}<polygon points="${tri
        .map((p) => p.join(','))
        .join(
          ' '
        )}" fill="var(--p)" fill-opacity="0.3" stroke="var(--p)" stroke-width="3" stroke-linejoin="round"/></svg>`;
      const area = (a * b) / 2;
      return {
        type: 'number-check',
        bodyFirst: true,
        body: `<div style="display:flex;justify-content:center">${svg}</div><p>Un carreau mesure 1 cm². ${params.rect === false ? '' : 'Le triangle est la moitié du rectangle en pointillés.'}</p>`,
        operation: 'Aire__du__triangle__=__?__cm²',
        answers: [String(area).replace('.', ',')],
      };
    },
  };

  // volumePave (CM2, number-check): a box drawn in perspective with its length, width and height in cm;
  // ask volume (L × l × h, cm³) or hauteur (the volume and two lengths given: the third). params: ask
  // ('volume' | 'hauteur', or a list), dims ([2, 9])
  generators.volumePave = {
    generate(params = {}) {
      const ask = randItem([].concat(params.ask ?? 'volume'));
      const [lo, hi] = params.dims || [2, 9];
      const L = rand(Math.max(lo, 3), hi);
      const l = rand(lo, Math.min(hi, 6));
      const h = rand(lo, Math.min(hi, 6));
      const u = 16;
      const dx = l * u * 0.6;
      const dy = l * u * 0.4;
      const x0 = 8;
      const y0 = 8 + dy;
      const W = x0 + L * u + dx + 60;
      const Hh = y0 + h * u + 30;
      const front = `<rect x="${x0}" y="${y0}" width="${L * u}" height="${h * u}" fill="var(--p)" fill-opacity="0.18" stroke="var(--p)" stroke-width="2"/>`;
      const top = `<polygon points="${x0},${y0} ${x0 + dx},${y0 - dy} ${x0 + L * u + dx},${y0 - dy} ${x0 + L * u},${y0}" fill="var(--p)" fill-opacity="0.3" stroke="var(--p)" stroke-width="2"/>`;
      const side = `<polygon points="${x0 + L * u},${y0} ${x0 + L * u + dx},${y0 - dy} ${x0 + L * u + dx},${y0 - dy + h * u} ${x0 + L * u},${y0 + h * u}" fill="var(--p)" fill-opacity="0.4" stroke="var(--p)" stroke-width="2"/>`;
      const F = 'font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="var(--ct)"';
      const labels =
        `<text x="${x0 + (L * u) / 2}" y="${y0 + h * u + 18}" text-anchor="middle" ${F}>${L} cm</text>` +
        `<text x="${x0 + L * u + dx / 2 + 6}" y="${y0 + h * u - dy / 2 + 14}" ${F}>${l} cm</text>` +
        (ask === 'hauteur'
          ? `<text x="${x0 + L * u + dx + 6}" y="${y0 - dy + (h * u) / 2 + 5}" ${F}>?</text>`
          : `<text x="${x0 + L * u + dx + 6}" y="${y0 - dy + (h * u) / 2 + 5}" ${F}>${h} cm</text>`);
      const svg = `<svg viewBox="0 0 ${W} ${Hh}" width="100%" style="max-width:${Math.round(W * 1.8)}px" xmlns="http://www.w3.org/2000/svg" data-box="${L},${l},${h}" data-ask="${ask}" role="img" aria-label="Un pavé droit">${front}${top}${side}${labels}</svg>`;
      const V = L * l * h;
      if (ask === 'hauteur')
        return {
          type: 'number-check',
          bodyFirst: true,
          body: `<div style="display:flex;justify-content:center">${svg}</div><p>Le volume de ce pavé est de <strong>${V} cm³</strong>.</p>`,
          operation: 'Sa__hauteur__est__de__?__cm.',
          answers: [String(h)],
        };
      return {
        type: 'number-check',
        bodyFirst: true,
        body: `<div style="display:flex;justify-content:center">${svg}</div>`,
        operation: 'Volume__du__pavé__=__?__cm³',
        answers: [String(V)],
      };
    },
  };

  // ── ecrireProgramme ──────────────────────────────────────────────────────
  // ecrireProgramme (CM1–CM2, story-steps build): a figure is drawn step by step; the step in colour is
  // written as a programme instruction from word pills (« Trace » « la perpendiculaire » « à (AB) »
  // « passant par A »). Look-alike pills: segment / droite and [AB] / (AB), perpendiculaire / parallèle,
  // the other point, the other length, carré / rectangle, longueur / largeur, milieu / centre, côté /
  // diagonale — each wrong sentence gets a hint that says what the drawing shows. The trace lines keep
  // the programme written so far. data-geo on each drawing (points in cm, the elements drawn before and the
  // ones in colour) lets scripts/lib/programmes.js check every sentence against the figure.
  // params: figures (triangleRectangle, milieuCercle, parallele, perpendiculaire, carreDiagonales,
  // rectangleCercle; all by default)
  const PROG_FIGURES = {
    // [AB] a cm, the perpendicular at A, C at b cm of A on it, [BC]
    triangleRectangle() {
      const [A, B, C] = randItem([
        ['A', 'B', 'C'],
        ['E', 'F', 'G'],
        ['R', 'S', 'T'],
      ]);
      const a = rand(4, 7);
      const b = randItem([2, 3, 4].filter((x) => x !== a));
      const s = randItem([1, -1]); // B on the right or the left
      const pts = { [A]: [0, 0], [B]: [s * a, 0], [C]: [0, b] };
      return {
        pts,
        steps: [
          {
            chunks: ['Trace', 'un segment', `[${A}${B}]`, `de ${a} cm`],
            wrong: [
              [1, 'une droite', `Ce qui est tracé s’arrête en ${A} et en ${B} : c’est un segment.`],
              [2, `(${A}${B})`, `(${A}${B}), c’est une droite : elle ne s’arrête pas. Le segment s’écrit [${A}${B}].`],
              [3, `de ${b} cm`, `Regarde la mesure écrite sur le segment.`],
            ],
            draw: [{ t: 'seg', a: A, b: B, len: a }],
          },
          {
            chunks: ['Trace', 'la perpendiculaire', `à (${A}${B})`, `passant par ${A}`],
            wrong: [
              [1, 'la parallèle', `Elle fait un angle droit avec (${A}${B}) : c’est une perpendiculaire.`],
              [3, `passant par ${B}`, `Regarde où elle coupe (${A}${B}) : en ${A}.`],
            ],
            draw: [
              { t: 'line', a: A, dir: [0, 1], from: -1, to: b + 1.3 },
              { t: 'right', at: A, u: [s, 0], v: [0, 1] },
            ],
          },
          {
            chunks: ['Place', `le point ${C}`, 'sur cette droite', `à ${b} cm de ${A}`],
            free: [2, 3],
            wrong: [
              [3, `à ${b} cm de ${B}`, `${C} est sur la droite qui passe par ${A} : on mesure à partir de ${A}.`],
              [3, `à ${a} cm de ${A}`, `Regarde la mesure écrite entre ${A} et ${C}.`],
            ],
            draw: [
              { t: 'point', a: C },
              { t: 'len', a: A, b: C, len: b },
            ],
          },
          {
            chunks: ['Trace', 'le segment', `[${B}${C}]`],
            wrong: [
              [2, `(${B}${C})`, `(${B}${C}), c’est une droite : elle ne s’arrête pas. Le segment s’écrit [${B}${C}].`],
              [2, `[${A}${C}]`, `Le segment en couleur relie ${B} et ${C}.`],
            ],
            draw: [{ t: 'seg', a: B, b: C }],
          },
        ],
      };
    },
    // [EF] a cm, its midpoint M, the circle of centre M and radius a / 2
    milieuCercle() {
      const [E, F, M] = randItem([
        ['A', 'B', 'M'],
        ['E', 'F', 'I'],
        ['R', 'S', 'O'],
      ]);
      const a = randItem([4, 6, 8]);
      const r = a / 2;
      const pts = { [E]: [0, 0], [F]: [a, 0], [M]: [r, 0] };
      return {
        pts,
        steps: [
          {
            chunks: ['Trace', 'un segment', `[${E}${F}]`, `de ${a} cm`],
            wrong: [
              [1, 'une droite', `Ce qui est tracé s’arrête en ${E} et en ${F} : c’est un segment.`],
              [2, `(${E}${F})`, `(${E}${F}), c’est une droite : elle ne s’arrête pas. Le segment s’écrit [${E}${F}].`],
              [3, `de ${r} cm`, `Regarde la mesure écrite sous le segment.`],
            ],
            draw: [{ t: 'seg', a: E, b: F, len: a, at: 0.25 }], // the midpoint stays free
          },
          {
            chunks: ['Place', `le milieu ${M}`, `de [${E}${F}]`],
            wrong: [
              [1, `le centre ${M}`, `Sur un segment, le point à égale distance des deux bouts s’appelle le milieu.`],
            ],
            draw: [
              { t: 'point', a: M },
              { t: 'ticks', a: E, b: F },
            ],
          },
          {
            chunks: ['Trace', 'le cercle', `de centre ${M}`, `et de rayon ${r} cm`],
            wrong: [
              [
                3,
                `et de rayon ${a} cm`,
                `${a} cm, c’est le diamètre [${E}${F}]. Le rayon va du centre ${M} au cercle : la moitié.`,
              ],
              [2, `de centre ${E}`, `Le centre du cercle est au milieu du segment : c’est ${M}.`],
            ],
            draw: [{ t: 'circle', c: M, r, len: r }],
          },
        ],
      };
    },
    // a line (d), A not on it, the parallel to (d) through A
    parallele() {
      const P = randItem(['A', 'E', 'K']);
      const tilt = randItem([-0.25, -0.15, 0.15, 0.25]);
      const pts = { [P]: [3, 2.2 + tilt * 3] };
      return {
        pts,
        lines: { d: { p: [0, 0], dir: [1, tilt] } },
        steps: [
          {
            chunks: ['Trace', 'une droite', '(d)'],
            wrong: [[1, 'un segment', 'Elle ne s’arrête pas : c’est une droite.']],
            draw: [{ t: 'line', name: 'd', from: -0.8, to: 7 }],
          },
          {
            chunks: ['Place', `un point ${P}`, 'qui n’est pas sur (d)'],
            wrong: [[2, 'sur (d)', `Regarde bien : ${P} n’est pas sur la droite (d).`]],
            draw: [{ t: 'point', a: P }],
          },
          {
            chunks: ['Trace', 'la parallèle', 'à (d)', `passant par ${P}`],
            wrong: [[1, 'la perpendiculaire', 'Les deux droites ne se coupent jamais : ce sont des parallèles.']],
            draw: [{ t: 'line', a: P, dir: [1, tilt], from: -3.8, to: 4 }],
          },
        ],
      };
    },
    // a line (d), A not on it, the perpendicular to (d) through A, H where it cuts (d)
    perpendiculaire() {
      const [P, H] = randItem([
        ['A', 'H'],
        ['E', 'K'],
        ['M', 'H'],
      ]);
      const tilt = randItem([-0.2, -0.1, 0.1, 0.2]);
      const n = Math.hypot(1, tilt);
      const foot = [3.2, 3.2 * tilt];
      const h = 2.4;
      const pts = { [P]: [foot[0] - (tilt / n) * h, foot[1] + (1 / n) * h], [H]: foot };
      return {
        pts,
        lines: { d: { p: [0, 0], dir: [1, tilt] } },
        lab: { [P]: [1, 0.3], [H]: [1, -1] }, // beside the perpendicular, not on it
        steps: [
          {
            chunks: ['Trace', 'une droite', '(d)'],
            wrong: [[1, 'un segment', 'Elle ne s’arrête pas : c’est une droite.']],
            draw: [{ t: 'line', name: 'd', from: -0.8, to: 7 }],
          },
          {
            chunks: ['Place', `un point ${P}`, 'qui n’est pas sur (d)'],
            wrong: [[2, 'sur (d)', `Regarde bien : ${P} n’est pas sur la droite (d).`]],
            draw: [{ t: 'point', a: P }],
          },
          {
            chunks: ['Trace', 'la perpendiculaire', 'à (d)', `passant par ${P}`],
            wrong: [[1, 'la parallèle', 'Elle coupe (d) en faisant un angle droit : c’est une perpendiculaire.']],
            draw: [
              { t: 'line', a: P, dir: [-tilt / n, 1 / n], from: -h - 1, to: 1 },
              { t: 'right', at: H, u: [1 / n, tilt / n], v: [-tilt / n, 1 / n] },
            ],
          },
          {
            chunks: ['Place', `le point ${H}`, 'où elle coupe (d)'],
            wrong: [[1, `le point ${P}`, `${P} est déjà placé. Le point en couleur s’appelle ${H}.`]],
            draw: [{ t: 'point', a: H }],
          },
        ],
      };
    },
    // a square ABCD, its diagonals, O where they cross, the circle of centre O through A
    carreDiagonales() {
      const [A, B, C, D] = randItem(['ABCD', 'EFGH', 'RSTU']).split('');
      const c = rand(3, 5);
      const pts = { [A]: [0, 0], [B]: [c, 0], [C]: [c, c], [D]: [0, c], O: [c / 2, c / 2] };
      return {
        pts,
        steps: [
          {
            chunks: ['Trace', `un carré ${A}${B}${C}${D}`, `de ${c} cm de côté`],
            wrong: [[1, `un rectangle ${A}${B}${C}${D}`, 'Les quatre côtés ont la même longueur : c’est un carré.']],
            draw: [{ t: 'poly', v: [A, B, C, D], len: c }],
          },
          {
            chunks: ['Trace', 'les diagonales', `[${A}${C}] et [${B}${D}]`],
            wrong: [
              [
                2,
                `[${A}${B}] et [${C}${D}]`,
                `[${A}${B}] et [${C}${D}] sont des côtés. Les diagonales relient les sommets opposés.`,
              ],
              [1, 'les côtés', 'Les segments en couleur relient les sommets opposés : ce sont les diagonales.'],
            ],
            draw: [
              { t: 'seg', a: A, b: C },
              { t: 'seg', a: B, b: D },
            ],
          },
          {
            chunks: ['Place', 'le point O', 'au croisement', 'des diagonales'],
            wrong: [[3, 'des côtés', 'O est là où les diagonales se coupent.']],
            draw: [{ t: 'point', a: 'O' }],
          },
          {
            chunks: ['Trace', 'le cercle', 'de centre O', `qui passe par ${A}`],
            wrong: [[2, `de centre ${A}`, `Le centre du cercle est au croisement des diagonales : c’est O.`]],
            draw: [{ t: 'circle', c: 'O', through: A }],
          },
        ],
      };
    },
    // a rectangle ABCD, the diagonal [AC], its midpoint O, the circle of centre O through A
    rectangleCercle() {
      const [A, B, C, D] = randItem(['ABCD', 'EFGH', 'RSTU']).split('');
      const L = rand(5, 7);
      const l = randItem([2, 3, 4]);
      const pts = { [A]: [0, 0], [B]: [L, 0], [C]: [L, l], [D]: [0, l], O: [L / 2, l / 2] };
      return {
        pts,
        steps: [
          {
            chunks: ['Trace', `un rectangle ${A}${B}${C}${D}`, `de longueur ${L} cm`, `et de largeur ${l} cm`],
            wrong: [
              [1, `un carré ${A}${B}${C}${D}`, 'Les côtés n’ont pas tous la même longueur : c’est un rectangle.'],
              [2, `de longueur ${l} cm`, 'La longueur, c’est le plus grand côté.'],
            ],
            draw: [{ t: 'poly', v: [A, B, C, D], len: L, wid: l }],
          },
          {
            chunks: ['Trace', 'la diagonale', `[${A}${C}]`],
            wrong: [
              [2, `[${B}${D}]`, `La diagonale en couleur relie ${A} et ${C}.`],
              [1, 'le côté', `[${A}${C}] relie deux sommets opposés : c’est une diagonale.`],
            ],
            draw: [{ t: 'seg', a: A, b: C }],
          },
          {
            chunks: ['Place', 'le milieu O', `de [${A}${C}]`],
            wrong: [
              [1, 'le centre O', 'Sur un segment, le point à égale distance des deux bouts s’appelle le milieu.'],
            ],
            draw: [
              { t: 'point', a: 'O' },
              { t: 'ticks', a: A, b: C },
            ],
          },
          {
            chunks: ['Trace', 'le cercle', 'de centre O', `qui passe par ${A}`],
            wrong: [[2, `de centre ${A}`, 'Le centre du cercle est le milieu O de la diagonale.']],
            draw: [{ t: 'circle', c: 'O', through: A }],
          },
        ],
      };
    },
  };

  // the figure up to step k (the step k in colour); a viewBox that holds the whole figure, so that it stays
  // in place from step to step
  function progSvg(fig, k) {
    const U = 30;
    const P = (name) => fig.pts[name];
    const lineEnds = (e) => {
      const L = e.name ? fig.lines[e.name] : { p: P(e.a), dir: e.dir };
      const n = Math.hypot(...L.dir);
      const u = [L.dir[0] / n, L.dir[1] / n];
      return [
        [L.p[0] + u[0] * e.from, L.p[1] + u[1] * e.from],
        [L.p[0] + u[0] * e.to, L.p[1] + u[1] * e.to],
      ];
    };
    const radius = (e) => e.r ?? Math.hypot(P(e.through)[0] - P(e.c)[0], P(e.through)[1] - P(e.c)[1]);
    // the box of the whole figure
    const xs = [];
    const ys = [];
    const add = ([x, y]) => (xs.push(x), ys.push(y));
    Object.values(fig.pts).forEach(add);
    for (const st of fig.steps)
      for (const e of st.draw) {
        if (e.t === 'line') lineEnds(e).forEach(add);
        if (e.t === 'circle') {
          const [cx, cy] = P(e.c);
          const r = radius(e);
          add([cx - r, cy - r]);
          add([cx + r, cy + r]);
        }
      }
    const [mx, my] = [1.4, 0.9]; // room for the labels
    const [x0, x1, y0, y1] = [Math.min(...xs) - mx, Math.max(...xs) + mx, Math.min(...ys) - my, Math.max(...ys) + my];
    const X = (x) => +((x - x0) * U).toFixed(1);
    const Y = (y) => +((y1 - y) * U).toFixed(1);
    const W = X(x1);
    const H = Y(y0);
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2];
    const ACC = 'var(--a, #f59e0b)';
    const T = (x, y, t, col = 'currentColor') =>
      `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="700" fill="${col}">${t}</text>`;
    let out = '';
    const labels = new Set();
    const label = (name, col) => {
      if (labels.has(name)) return;
      labels.add(name);
      const [x, y] = P(name);
      let dx = x - mid[0];
      let dy = y - mid[1];
      let n = Math.hypot(dx, dy);
      if (n < 0.3) [dx, dy, n] = [0, -1, 1]; // a point in the middle: its name below
      if (fig.lab && fig.lab[name]) [dx, dy, n] = [...fig.lab[name], Math.hypot(...fig.lab[name])];
      dx /= n;
      dy /= n;
      out += T(X(x + dx * 0.42), Y(y + dy * 0.42), name, col);
    };
    const lenText = (a, b, text, col, at = 0.5, inside = false) => {
      const [p, q] = [P(a), P(b)];
      const [mx, my] = [p[0] + (q[0] - p[0]) * at, p[1] + (q[1] - p[1]) * at];
      let [nx, ny] = [-(q[1] - p[1]), q[0] - p[0]];
      const n = Math.hypot(nx, ny);
      [nx, ny] = [nx / n, ny / n];
      if ((mx - mid[0]) * nx + (my - mid[1]) * ny < 0 !== inside) [nx, ny] = [-nx, -ny]; // outside the figure
      const off = 0.4 + 0.5 * Math.abs(nx); // « 2 cm » beside an upright side needs more room
      out += T(X(mx + nx * off), Y(my + ny * off), `${text}\u00a0cm`, col);
    };
    const geo = { pts: fig.pts, lines: fig.lines || {}, old: [], cur: [] };
    fig.steps.slice(0, k + 1).forEach((st, i) => {
      const now = i === k;
      const col = now ? ACC : 'currentColor';
      const sw = now ? 3 : 1.8;
      for (const e of st.draw) {
        (now ? geo.cur : geo.old).push(e);
        if (e.t === 'seg') {
          out += `<line x1="${X(P(e.a)[0])}" y1="${Y(P(e.a)[1])}" x2="${X(P(e.b)[0])}" y2="${Y(P(e.b)[1])}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
          if (e.len) lenText(e.a, e.b, e.len, col, e.at);
        } else if (e.t === 'line') {
          const [p, q] = lineEnds(e);
          out += `<line x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}" stroke="${col}" stroke-width="${sw}"/>`;
          if (e.name) out += T(X(q[0]) - 6, Y(q[1]) - 12, `(${e.name})`, col);
        } else if (e.t === 'poly') {
          const v = e.v.map(P);
          out += `<polygon points="${v.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"/>`;
          for (let j = 0; j < 4; j++) {
            const [a, b, c] = [v[(j + 3) % 4], v[j], v[(j + 1) % 4]];
            const s = 0.32;
            const u = [
              (a[0] - b[0]) / Math.hypot(a[0] - b[0], a[1] - b[1]),
              (a[1] - b[1]) / Math.hypot(a[0] - b[0], a[1] - b[1]),
            ];
            const w = [
              (c[0] - b[0]) / Math.hypot(c[0] - b[0], c[1] - b[1]),
              (c[1] - b[1]) / Math.hypot(c[0] - b[0], c[1] - b[1]),
            ];
            out += `<polyline points="${X(b[0] + u[0] * s)},${Y(b[1] + u[1] * s)} ${X(b[0] + (u[0] + w[0]) * s)},${Y(b[1] + (u[1] + w[1]) * s)} ${X(b[0] + w[0] * s)},${Y(b[1] + w[1] * s)}" fill="none" stroke="${col}" stroke-width="1.2"/>`;
          }
          lenText(e.v[0], e.v[1], e.len, col);
          if (e.wid) lenText(e.v[3], e.v[0], e.wid, col, 0.5, true); // inside: the circle passes outside
          e.v.forEach((nm) => label(nm, col));
        } else if (e.t === 'circle') {
          const r = radius(e);
          out += `<circle cx="${X(P(e.c)[0])}" cy="${Y(P(e.c)[1])}" r="${(r * U).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
          if (e.len) {
            const [cx, cy] = P(e.c);
            const [ex, ey] = [cx + r * Math.SQRT1_2, cy - r * Math.SQRT1_2];
            out += `<line x1="${X(cx)}" y1="${Y(cy)}" x2="${X(ex)}" y2="${Y(ey)}" stroke="${col}" stroke-width="1.4" stroke-dasharray="4 3"/>`;
            out += T(X(cx + r * 0.354 + 0.42), Y(cy - r * 0.354 + 0.32), `${e.len}\u00a0cm`, col);
          }
        } else if (e.t === 'right') {
          const s = 0.32;
          const [ax, ay] = P(e.at);
          out += `<polyline points="${X(ax + e.u[0] * s)},${Y(ay + e.u[1] * s)} ${X(ax + (e.u[0] + e.v[0]) * s)},${Y(ay + (e.u[1] + e.v[1]) * s)} ${X(ax + e.v[0] * s)},${Y(ay + e.v[1] * s)}" fill="none" stroke="${col}" stroke-width="1.4"/>`;
        } else if (e.t === 'len') {
          lenText(e.a, e.b, e.len, col);
        } else if (e.t === 'ticks') {
          // equal-length codes on both halves
          const [p, q] = [P(e.a), P(e.b)];
          for (const f of [0.25, 0.75]) {
            const [cx, cy] = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
            const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
            const [nx, ny] = [(-(q[1] - p[1]) / d) * 0.16, ((q[0] - p[0]) / d) * 0.16];
            out += `<line x1="${X(cx - nx)}" y1="${Y(cy - ny)}" x2="${X(cx + nx)}" y2="${Y(cy + ny)}" stroke="${col}" stroke-width="1.6"/>`;
          }
        }
        if (e.t === 'point') {
          const [x, y] = P(e.a);
          const d = 4;
          out += `<path d="M${X(x) - d} ${Y(y) - d} L${X(x) + d} ${Y(y) + d} M${X(x) - d} ${Y(y) + d} L${X(x) + d} ${Y(y) - d}" stroke="${col}" stroke-width="2"/>`;
        }
        // the points the element names, labelled once (in colour when they appear)
        for (const nm of [e.a, e.b, e.c].filter((x) => typeof x === 'string' && fig.pts[x])) {
          if (e.t === 'seg' || e.t === 'point' || e.t === 'len' || e.t === 'circle' || e.t === 'ticks') {
            if (e.t === 'len' || e.t === 'ticks') continue;
            label(nm, col);
          }
        }
      }
    });
    return (
      `<svg viewBox="0 0 ${W} ${H}" width="${W}" class="max-w-full h-auto" style="max-height:min(230px,30vh)" role="img" aria-label="La figure, l’étape ${k + 1} en couleur" data-geo='${JSON.stringify(geo).replace(/'/g, '&#39;')}'>` +
      out +
      `</svg>`
    );
  }

  generators.ecrireProgramme = {
    generate(params = {}) {
      const names = [].concat(params.figures ?? Object.keys(PROG_FIGURES));
      const fig = PROG_FIGURES[randItem(names)]();
      const stages = fig.steps.map((st, k) => {
        const join = (cs) => cs.join(' ');
        const answers = [join(st.chunks)];
        if (st.free) {
          const cs = st.chunks.slice();
          const [i, j] = st.free;
          [cs[i], cs[j]] = [cs[j], cs[i]];
          answers.push(join(cs));
        }
        const traps = st.wrong.map(([i, pill, hint]) => ({
          answer: join(st.chunks.map((c, j) => (j === i ? pill : c))),
          hint,
        }));
        return {
          html: `<div class="not-prose flex justify-center">${progSvg(fig, k)}</div>`,
          ask: {
            kind: 'build',
            text: `Étape ${k + 1}\u00a0: écris ce qui est en couleur.`,
            pills: shuffle([...st.chunks, ...st.wrong.map((w) => w[1])]),
            answers,
            traps,
            end: '.',
            placeholder: `${st.chunks[0]}…`,
            hint: 'Regarde bien la figure en couleur : quel mot dit exactement ce qui est tracé ?',
            done: '{}',
          },
        };
      });
      return { type: 'story-steps', title: 'Écris le programme de construction', ss: { prose: true, stages } };
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = generators;
  else Object.assign((root.AppGenerators = root.AppGenerators || {}), generators);
})(typeof window !== 'undefined' ? window : globalThis);
