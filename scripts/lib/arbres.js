/**
 * Probability trees (arbreCompleter, arbreIssues, arbreChances, arbreCompter) and independence
 * (hasardMemoire) — read back apart from the generator: the two steps from the sentence (a coin, a
 * spinner with equal parts, an urn whose ball is put back), the tree from the SVG (node fills and texts,
 * branches from the lines' ends), the event from its words. For gen-checks.js.
 */
const { Unparseable } = require('./arith.js');

const FILLS = { '#ef4444': 'rouge', '#3b82f6': 'bleu', '#22c55e': 'vert', '#facc15': 'jaune', '#a855f7': 'violet' };
const FEM = { rouge: 'rouge', bleue: 'bleu', verte: 'vert', jaune: 'jaune', violette: 'violet' };
const text = (html) =>
  String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\s\u00a0]+/g, ' ')
    .trim();
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : null;
};

// A step's words → { kind, outcomes }
function readDevice(s) {
  let m;
  if (/pièce/.test(s)) return { kind: 'coin', outcomes: ['P', 'F'] };
  if ((m = s.match(/roue à (\d+) parts égales numérotées de 1 à (\d+)/))) {
    if (m[1] !== m[2]) throw new Unparseable(`roue « ${m[0]} »`);
    return { kind: 'number', outcomes: Array.from({ length: +m[1] }, (_, i) => String(i + 1)) };
  }
  if ((m = s.match(/(?:roue à (\d+) parts égales|urne avec (\d+) boules) \(([^)]*)\)/))) {
    const cols = m[3].split(/,\s*/).map((w) => FEM[w.replace(/^une /, '')]);
    if (cols.some((c) => !c) || cols.length !== +(m[1] || m[2])) throw new Unparseable(`couleurs « ${m[3]} »`);
    return { kind: 'colour', outcomes: cols };
  }
  return null;
}
// The sentence → the two steps: « …, puis … » (a « 2e fois / 2e boule » repeats the first device)
function readSteps(html) {
  const s = text((String(html).match(/<p>([\s\S]*?)<\/p>/) || [])[1]);
  const parts = s.split(/,? puis |\. Puis /i);
  if (parts.length !== 2) throw new Unparseable(`not two steps in « ${s} »`);
  const a = readDevice(parts[0]);
  const b = /2e (fois|boule)/.test(parts[1]) ? a : readDevice(parts[1]);
  if (!a || !b) throw new Unparseable(`device in « ${s} »`);
  return [a, b];
}

// Tree SVG → { nodes: [{ k, stage, x, y, r, o (null: « ? »), parent }], stubs, problems }
function readTree(svg) {
  const s = String(svg || '');
  if (!/<svg\b[^>]*data-tree="1"/.test(s)) return null;
  const problems = [];
  const nodes = [];
  for (const [, open, inner] of s.matchAll(/<g (data-node="[^>]*)>([\s\S]*?)<\/g>/g)) {
    const tag = ' ' + open;
    const c = inner.match(/<circle\b[^>]*>/);
    if (!c) {
      problems.push('node without a disc');
      continue;
    }
    const [x, y, r] = ['cx', 'cy', 'r'].map((a) => Number(attr(c[0], a)));
    const t = inner.match(/<text\b[^>]*>([^<]*)<\/text>/);
    let o;
    if (attr(tag, 'data-blank')) o = null;
    else if (t) o = t[1].trim();
    else o = FILLS[attr(c[0], 'fill')];
    if (o === undefined) problems.push(`node of unknown fill ${attr(c[0], 'fill')}`);
    nodes.push({ k: Number(attr(tag, 'data-node')), stage: x < 150 ? 1 : 2, x, y, r, o });
  }
  // branches: a line from the root (x < 30) to a stage-1 node, from a stage-1 node to a stage-2 node
  const lines = [...s.matchAll(/<line\b[^>]*>/g)]
    .map(([tag]) => ['x1', 'y1', 'x2', 'y2', 'stroke-dasharray'].map((a) => attr(tag, a)))
    .filter((l) => !l[4])
    .map((l) => l.slice(0, 4).map(Number));
  const near = (a, b) => Math.abs(a - b) < 0.6;
  for (const n of nodes) {
    const into = lines.filter(([, , x2, y2]) => near(x2, n.x - n.r) && near(y2, n.y));
    if (into.length !== 1) {
      problems.push(`node ${n.k}: ${into.length} branches into it`);
      continue;
    }
    const [x1, y1] = into[0];
    if (n.stage === 1) {
      if (x1 > 30) problems.push(`node ${n.k} not from the root`);
      n.parent = -1;
    } else {
      const p = nodes.find((m) => m.stage === 1 && near(m.x + m.r, x1) && near(m.y, y1));
      if (!p) problems.push(`node ${n.k}: branch from nowhere`);
      else n.parent = p.k;
    }
  }
  const stubs = (s.match(/data-stub="1"/g) || []).length;
  return { nodes, stubs, problems };
}
// The issue column must repeat each leaf's path
function issueProblems(svg, tree) {
  const out = [];
  for (const [, k, inner] of String(svg).matchAll(/<g data-issue="(\d+)">([\s\S]*?)<\/g>/g)) {
    const leaf = tree.nodes.find((n) => n.k === +k);
    const glyphs = [...inner.matchAll(/<circle\b[^>]*>(?:<text\b[^>]*>([^<]*)<\/text>)?/g)].map(([tag, t]) =>
      t !== undefined ? t.trim() : FILLS[attr(tag, 'fill')]
    );
    const first = leaf && tree.nodes.find((n) => n.k === leaf.parent);
    if (!leaf || !first || glyphs.join() !== [first.o, leaf.o].join()) out.push(`issue ${k} drawn ${glyphs.join(' ')}`);
  }
  return out;
}
const sortJoin = (xs) => [...xs].map(String).sort().join('|');
// The complete tree's leaves are every [o1, o2] once
function treeProblems(tree, steps, labelOf = (n) => n.o) {
  const out = [];
  const s1 = tree.nodes.filter((n) => n.stage === 1);
  if (sortJoin(s1.map(labelOf)) !== sortJoin(steps[0].outcomes)) out.push(`stage 1 is ${s1.map(labelOf).join(',')}`);
  for (const p of s1) {
    const kids = tree.nodes.filter((n) => n.parent === p.k).map(labelOf);
    if (sortJoin(kids) !== sortJoin(steps[1].outcomes)) out.push(`branch ${labelOf(p)}: ${kids.join(',')}`);
  }
  return out;
}

// An outcome's name → [kind, id]: « Pile », « Face », « le rouge », « le 3 »
function readName(w) {
  if (w === 'Pile' || w === 'Face') return ['coin', w[0]];
  const m = w.match(/^le (\w+)$/);
  if (m && /^\d+$/.test(m[1])) return ['number', m[1]];
  if (m && FILLS[Object.keys(FILLS).find((f) => FILLS[f] === m[1])]) return ['colour', m[1]];
  throw new Unparseable(`outcome « ${w} »`);
}
// The event's words → a test on an issue [a, b]
function readTreeEvent(words, steps) {
  const w = words.trim();
  let m;
  const at = (name) => {
    const [kind, id] = readName(name);
    const s = steps.map((d, i) => (d.kind === kind ? i : -1)).filter((i) => i >= 0);
    if (s.length !== 1) throw new Unparseable(`« ${name} » fits ${s.length} steps`);
    return (iss) => iss[s[0]] === id;
  };
  const any = (name) => readName(name)[1];
  if (w === 'deux fois le même résultat') return ([a, b]) => a === b;
  if (w === 'deux résultats différents') return ([a, b]) => a !== b;
  if ((m = w.match(/^une somme égale à (\d+)$/))) return ([a, b]) => +a + +b === +m[1];
  if ((m = w.match(/^une somme plus grande que (\d+)$/))) return ([a, b]) => +a + +b > +m[1];
  if ((m = w.match(/^au moins une fois (.+)$/))) {
    const x = any(m[1]);
    return ([a, b]) => a === x || b === x;
  }
  if ((m = w.match(/^exactement une fois (.+)$/))) {
    const x = any(m[1]);
    return ([a, b]) => (a === x) !== (b === x);
  }
  if ((m = w.match(/^(.+) au 1er essai$/))) {
    const x = any(m[1]);
    return ([a]) => a === x;
  }
  if ((m = w.match(/^(.+) puis (.+)$/))) {
    const [x, y] = [any(m[1]), any(m[2])];
    return ([a, b]) => a === x && b === y;
  }
  if ((m = w.match(/^(.+) mais pas (.+)$/))) {
    const [f, g] = [at(m[1]), at(m[2])];
    return (iss) => f(iss) && !g(iss);
  }
  if ((m = w.match(/^(.+) et (.+)$/))) {
    const [f, g] = [at(m[1]), at(m[2])];
    return (iss) => f(iss) && g(iss);
  }
  return at(w);
}
const svgIn = (html) => (String(html).match(/<svg\b[^>]*data-tree="1"[\s\S]*?<\/svg>/) || [])[0];
const chancesValue = (c) => {
  const m = String(c).match(/^(\d+) chances? sur (\d+)$/);
  return m ? [+m[1], +m[2]] : null;
};
// Leaves of a complete, right tree as issues [o1, o2] with their node
function leavesOf(tree) {
  return tree.nodes
    .filter((n) => n.stage === 2)
    .map((n) => ({ n, iss: [tree.nodes.find((p) => p.k === n.parent).o, n.o] }));
}

const ARBRE_CHECKS = {
  arbreCompleter: (e) => {
    const steps = readSteps(e.body);
    const tree = readTree(e.pt.svg);
    if (!tree) return 'no tree drawing';
    const out = [...tree.problems];
    const blanks = tree.nodes.filter((n) => n.o === null);
    if (!blanks.length) out.push('nothing to fill');
    const view = e.pt.view.nodes;
    for (const n of tree.nodes) {
      const v = view.find((x) => x.k === n.k);
      if (!v || (v.o === null) !== (n.o === null) || (n.o !== null && String(v.o) !== n.o))
        out.push(`view of node ${n.k}`);
    }
    e.pt.palette.forEach((p, i) => {
      if (sortJoin(p.map((x) => x.o)) !== sortJoin(steps[i].outcomes))
        out.push(`palette ${i + 1}: ${p.map((x) => x.o)}`);
    });
    const sol = e.pt.solution || {};
    out.push(...treeProblems(tree, steps, (n) => (n.o === null ? sol[n.k] : n.o)).map((p) => 'solution: ' + p));
    return out.length ? out.join('; ') : null;
  },
  arbreIssues: (e) => {
    const steps = readSteps(e.body);
    const tree = readTree(e.pt.svg);
    if (!tree) return 'no tree drawing';
    const out = [...tree.problems, ...treeProblems(tree, steps), ...issueProblems(e.pt.svg, tree)];
    const ev = String(e.body).match(/où l’on obtient <strong>([^<]*)<\/strong>/);
    if (!ev) throw new Unparseable('no event');
    const f = readTreeEvent(ev[1], steps);
    const want = leavesOf(tree)
      .filter(({ iss }) => f(iss))
      .map(({ n }) => n.k);
    if (!want.length || want.length === leavesOf(tree).length) out.push(`« ${ev[1]} »: ${want.length} issues`);
    if (sortJoin(want) !== sortJoin(e.pt.answers)) out.push(`« ${ev[1]} »: issues ${want} declared ${e.pt.answers}`);
    return out.length ? out.join('; ') : null;
  },
  arbreChances: (e) => {
    const steps = readSteps(e.body);
    const svg = svgIn(e.body);
    const tree = readTree(svg);
    if (!tree) return 'no tree drawing';
    const out = [...tree.problems, ...treeProblems(tree, steps), ...issueProblems(svg, tree)];
    const ev = String(e.title).match(/d’obtenir (.+?)\s*\?$/);
    if (!ev) throw new Unparseable(`title « ${e.title} »`);
    const f = readTreeEvent(ev[1].replace(/\u00a0/g, ' ').trim(), steps);
    const leaves = leavesOf(tree);
    const a = leaves.filter(({ iss }) => f(iss)).length;
    const n = leaves.length;
    const vals = e.mcqChoices.map(chancesValue);
    if (vals.some((v) => !v)) throw new Unparseable(`choices ${e.mcqChoices}`);
    const fit = vals.map(([x, y], i) => (x * n === a * y ? i : -1)).filter((i) => i >= 0);
    if (fit.length !== 1 || fit[0] !== e.mcqAnswer)
      out.push(`${a} chances in ${n}, declared « ${e.mcqChoices[e.mcqAnswer]} » (${fit.length} of that value)`);
    return out.length ? out.join('; ') : null;
  },
  arbreCompter: (e) => {
    const steps = readSteps(e.body);
    const n = steps[0].outcomes.length * steps[1].outcomes.length;
    const out = [];
    const svg = svgIn(e.body);
    if (svg) {
      // the whole tree, or a tree begun: all of stage 1, the first branch whole, a stub « … » on each other one
      const tree = readTree(svg);
      out.push(...tree.problems);
      const s1 = tree.nodes.filter((x) => x.stage === 1);
      if (sortJoin(s1.map((x) => x.o)) !== sortJoin(steps[0].outcomes)) out.push('stage 1');
      const kids = s1.map((p) => tree.nodes.filter((x) => x.parent === p.k).map((x) => x.o));
      if (sortJoin(kids[0]) !== sortJoin(steps[1].outcomes)) out.push('first branch');
      const whole = tree.stubs === 0 && kids.every((k) => sortJoin(k) === sortJoin(steps[1].outcomes));
      const begun = kids.slice(1).every((k) => !k.length) && tree.stubs === s1.length - 1;
      if (!whole && !begun) out.push('neither the whole tree nor a tree begun');
    }
    if (e.mcqChoices.filter((c) => Number(c) === n).length !== 1 || Number(e.mcqChoices[e.mcqAnswer]) !== n)
      out.push(`${n} issues, declared ${e.mcqChoices[e.mcqAnswer]}`);
    return out.length ? out.join('; ') : null;
  },
  // Independence: the past throws change nothing — « autant de chances », or 1 chance on the faces
  hasardMemoire: (e) => {
    const said = text(e.body);
    const m = said.match(/lance (un dé ordinaire|une pièce) (\d) fois de suite/);
    if (!m) throw new Unparseable(`« ${said} »`);
    const faces = m[1] === 'une pièce' ? 2 : 6;
    const tiles = (String(e.body).match(/data-history="[^"]*">([\s\S]*)<\/div>/) || [])[1] || '';
    const shown = (tiles.match(/<svg\b/g) || []).length;
    const out = [];
    if (shown !== +m[2]) out.push(`${m[2]} throws said, ${shown} drawn`);
    const right = /combien de chances/.test(e.title)
      ? (c) => {
          const v = chancesValue(c);
          return v && v[0] === 1 && v[1] === faces;
        }
      : (c) => /autant de chances/.test(c);
    const fit = e.mcqChoices.map((c, i) => (right(c) ? i : -1)).filter((i) => i >= 0);
    if (fit.length !== 1 || fit[0] !== e.mcqAnswer) out.push(`declared « ${e.mcqChoices[e.mcqAnswer]} »`);
    return out.length ? out.join('; ') : null;
  },
};

module.exports = { readTree, ARBRE_CHECKS };
