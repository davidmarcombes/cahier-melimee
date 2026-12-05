/**
 * GS shapes (formeModele, trieurFormes, quatreFamilles) — read back from the SVG markup and named with
 * lib/shapes.js: the four families of the cycle 1 programme (square, rectangle, triangle, disc).
 */
const { readShape, shapeNames, sides, turned } = require('./shapes.js');

const svgs = (html) => String(html || '').match(/<svg\b[\s\S]*?<\/svg>/g) || [];
// Family of a drawing: a square is not a rectangle at maternelle
function familyOf(svg) {
  const { names } = shapeNames(readShape(svg));
  for (const f of ['carre', 'rectangle', 'triangle', 'disque']) if (names.has(f)) return f;
  return null;
}
const radius = (svg) => Number((String(svg).match(/<circle\b[^>]*\sr="([\d.]+)"/) || [])[1]);
// Same shape and size, up to a turn (never a flip): the side lengths in the same cyclic order
function fits(piece, hole) {
  const [a, b] = [readShape(piece), readShape(hole)];
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'circle') return Math.abs(radius(piece) - radius(hole)) < 0.5;
  if (a.kind !== 'polygon' || a.pts.length !== b.pts.length) return false;
  const [sa, sb] = [sides(a.pts), sides(b.pts)];
  const n = sa.length;
  const orient = (pts) =>
    Math.sign(pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0));
  if (orient(a.pts) !== orient(b.pts)) return false; // a flip reverses the order of the vertices
  for (let r = 0; r < n; r++) if (sa.every((x, i) => Math.abs(x - sb[(i + r) % n]) < 1)) return true;
  return false;
}

const FORME_GS_CHECKS = {
  formeModele: (e) => {
    const out = [];
    const [model] = svgs(e.body);
    const target = model && familyOf(model);
    if (!target) return 'no model shape in the body';
    const fam = e.tiles.map(familyOf);
    fam.forEach((f, i) => !f && out.push(`tile ${i}: not one of the four families`));
    const want = fam.map((f, i) => (f === target ? i : -1)).filter((i) => i >= 0);
    const got = [...e.tileAnswers].sort((a, b) => a - b);
    if (String(want) !== String(got)) out.push(`${target} tiles are [${want}], declared [${got}]`);
    if (want.length === e.tiles.length) out.push('every tile is the answer');
    if (e.tiles.some((t) => turned(readShape(t)))) out.push('a tile is turned (the model is upright)');
    return out.length ? out.join('; ') : null;
  },
  trieurFormes: (e) => {
    const [piece] = svgs(e.body);
    if (!piece) return 'no piece in the body';
    const ok = e.mcqChoices.map((c, i) => (fits(piece, c) ? i : -1)).filter((i) => i >= 0);
    if (ok.length !== 1) return `${ok.length} holes fit the piece`;
    if (ok[0] !== e.mcqAnswer) return 'the declared hole is not the one the piece fits';
    const shape = readShape(piece);
    if (shape.kind === 'polygon' && !turned(shape)) return 'the piece is not turned';
    if (new Set(e.mcqChoices.map(familyOf)).size !== e.mcqChoices.length) return 'two holes of the same family';
    return null;
  },
  quatreFamilles: (e) => {
    const out = [];
    for (const c of e.categories) if (familyOf(c.svg) !== c.id) out.push(`box ${c.id} drawn as ${familyOf(c.svg)}`);
    e.items.forEach((it, i) => {
      const f = familyOf(it.html);
      if (f !== it.cat) out.push(`item ${i}: a ${f} sorted as ${it.cat}`);
      const shape = readShape(it.html);
      if (shape?.kind === 'polygon' && !turned(shape)) out.push(`item ${i}: not turned`);
      if (shapeNames(shape).names.has('triangleEquilateral')) out.push(`item ${i}: equilateral triangle`);
    });
    for (const c of e.categories) if (!e.items.some((it) => it.cat === c.id)) out.push(`box ${c.id} gets nothing`);
    return out.length ? out.join('; ') : null;
  },
};

module.exports = { FORME_GS_CHECKS };
