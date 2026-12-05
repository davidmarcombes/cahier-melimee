/**
 * Answer oracle for the manipulation generators (generators/manips.js): every item is read again from what the
 * pupil sees — the prompt, the sentence, the drawing — and its answer recomputed apart from the generator.
 * For gen-checks.js. Exact decimal arithmetic on strings (no floats on the answers).
 */
const { Unparseable } = require('./arith.js');
const lib = require('../../src/assets/js/manipulations.js');

const text = (html) =>
  String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\s\u00a0\u202f]+/g, ' ')
    .trim();
// « 3 450,25 » → « 3450,25 »
const plain = (s) => String(s).replace(/[\s\u00a0\u202f]/g, '');

// Decimal string × 10^p, exact (p may be negative)
function shift(s, p) {
  const [i, d = ''] = plain(s).split(',');
  const digits = (i + d).replace(/^0+/, '') || '0';
  // value = digits × 10^(p − d.length)
  const e = p - d.length;
  if (digits === '0') return '0';
  if (e >= 0) return digits + '0'.repeat(e);
  const pad = digits.padStart(-e + 1, '0');
  return lib.canon(`${pad.slice(0, e)},${pad.slice(e)}`);
}

// Rational arithmetic for proportion tables: numbers as [num, den] in hundredths
const hund = (s) => {
  const [i, d = ''] = plain(s).split(',');
  if (d.length > 2) throw new Unparseable(`nombre « ${s} »`);
  return Number(i) * 100 + Number(d.padEnd(2, '0') || 0);
};
const fromHund = (v) => lib.canon(`${Math.floor(v / 100)},${String(v % 100).padStart(2, '0')}`);

const UNITS = [
  ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'],
  ['kg', 'hg', 'dag', 'g', 'dg', 'cg', 'mg'],
  ['hL', 'daL', 'L', 'dL', 'cL', 'mL'],
];
const PLACE = (label) => {
  const t = plain(label);
  if (/^10*$/.test(t)) return t.length - 1;
  const m = t.match(/^0,(0*)1$/);
  if (m) return -(m[1].length + 1);
  throw new Unparseable(`colonne « ${label} »`);
};

// The start number laid out as the table shows it: digits from column `first`, comma after `comma`
function laidOut(gn) {
  const cells = lib.gnCells(gn, 0, []);
  return lib.gnRead(cells, gn.comma).value;
}
// Can the answer be shown on this table? Every digit of it in a column, 0s written in empty cells allowed
function fits(gn, answer, commaCol) {
  const [i, d = ''] = answer.split(',');
  const intLen = i === '0' ? 1 : i.length;
  return commaCol - intLen + 1 >= 0 && commaCol + d.length < gn.cols.length;
}

const MANIP_CHECKS = {
  glisseNombre: (e) => {
    const gn = e.gn;
    const m = text(gn.prompt).match(/^([\d ,]+) ([×÷]) ([\d ]+) = \?$/);
    if (!m) throw new Unparseable(`« ${gn.prompt} »`);
    const k = plain(m[3]);
    if (!/^10+$/.test(k)) return `facteur « ${m[3]} »`;
    const answer = shift(m[1], m[2] === '×' ? k.length - 1 : -(k.length - 1));
    const out = [];
    if (lib.canon(gn.answer) !== answer) out.push(`${gn.prompt} → ${answer}, déclaré ${gn.answer}`);
    if (laidOut(gn) !== lib.canon(m[1])) out.push(`le tableau montre ${laidOut(gn)}, pas ${m[1]}`);
    if (PLACE(gn.cols[gn.comma]) !== 0) out.push('la virgule n’est pas après les unités');
    gn.cols.forEach((c, i) => i && PLACE(c) !== PLACE(gn.cols[i - 1]) - 1 && out.push('colonnes dans le désordre'));
    if (!fits(gn, answer, gn.comma)) out.push(`${answer} ne tient pas dans le tableau`);
    return out.length ? out.join('; ') : null;
  },

  tableauConversion: (e) => {
    const gn = e.gn;
    const m = text(gn.prompt).match(/^([\d ,]+) ([a-zA-Z]+) = \? ([a-zA-Z]+)$/);
    if (!m) throw new Unparseable(`« ${gn.prompt} »`);
    const fam = UNITS.find((u) => u.includes(m[2]) && u.includes(m[3]));
    if (!fam) return `unités « ${m[2]} » → « ${m[3]} »`;
    const answer = shift(m[1], fam.indexOf(m[3]) - fam.indexOf(m[2]));
    const out = [];
    if (lib.canon(gn.answer) !== answer) out.push(`${gn.prompt} → ${answer}, déclaré ${gn.answer}`);
    if (gn.cols.join() !== fam.join()) out.push('colonnes du tableau');
    if (gn.cols[gn.comma] !== m[2]) out.push(`le nombre n’est pas posé en ${m[2]}`);
    if (laidOut(gn) !== lib.canon(m[1])) out.push(`le tableau montre ${laidOut(gn)}, pas ${m[1]}`);
    if (!fits(gn, answer, fam.indexOf(m[3]))) out.push(`${answer} ne tient pas dans le tableau`);
    return out.length ? out.join('; ') : null;
  },

  partageObjets: (e) => {
    const pa = e.pa;
    const said = text(e.body);
    const m =
      pa.mode === 'groupes'
        ? said.match(/On range (\d+) .+ par (\d+) dans/)
        : said.match(/On partage (\d+) .+ entre (\d+) enfants/);
    if (!m) throw new Unparseable(`« ${said} »`);
    const total = Number(m[1]),
      by = Number(m[2]);
    const out = [];
    if (pa.total !== total) out.push(`${total} dans la phrase, ${pa.total} à partager`);
    if ((pa.mode === 'groupes' ? pa.k : pa.n) !== by) out.push(`${by} dans la phrase`);
    if (pa.mode !== 'groupes' && (pa.names || []).length !== by) out.push('une assiette par enfant');
    const q = Math.floor(total / by),
      r = total % by;
    const eq = pa.mode === 'groupes' ? `${total} = ${q} × ${by} + ${r}` : `${total} = ${by} × ${q} + ${r}`;
    if (pa.equation !== eq) out.push(`égalité « ${pa.equation} », attendu « ${eq} »`);
    // what the player will accept, from the shared rules
    const st = lib.paState(
      pa,
      Array.from({ length: pa.n || 0 }, () => q),
      q
    );
    if (st.answers.join() !== `${q},${r}` || !st.done) out.push(`le joueur attend ${st.answers}`);
    return out.length ? out.join('; ') : null;
  },

  rectangleObjets: (e) => {
    const ag = e.ag;
    const said = text(e.body);
    const out = [];
    if (ag.mode === 'area') {
      const m = said.match(/Range (\d+) /);
      if (!m) throw new Unparseable(`« ${said} »`);
      if (Number(m[1]) !== ag.area) out.push(`${m[1]} dans la phrase, aire ${ag.area}`);
      let any = false;
      for (let r = 2; r <= ag.R; r++) for (let c = 2; c <= ag.C; c++) if (r * c === ag.area) any = true;
      if (!any) out.push(`aucun rectangle de ${ag.area} dans la grille ${ag.R} × ${ag.C}`);
      return out.length ? out.join('; ') : null;
    }
    const m = said.match(/(\d+) rangées de (\d+)/);
    if (!m) throw new Unparseable(`« ${said} »`);
    if (Number(m[1]) !== ag.rows || Number(m[2]) !== ag.cols) out.push(`« ${m[0]} », grille ${ag.rows} × ${ag.cols}`);
    if (ag.rows > ag.R || ag.cols > ag.C) out.push('le rectangle ne tient pas');
    if (!lib.agOk(ag, ag.rows, ag.cols, String(Number(m[1]) * Number(m[2]))))
      out.push('le joueur refuse la bonne réponse');
    return out.length ? out.join('; ') : null;
  },

  balanceMasses: (e) => {
    const bl = e.bl;
    const out = [];
    // each label says its weight
    bl.weights.forEach((w, i) => {
      const t = plain(bl.labels[i]);
      const v = /kg$/.test(t) ? Number(t.slice(0, -2).replace(',', '.')) * 1000 : Number(t.slice(0, -1));
      if (v !== w) out.push(`« ${bl.labels[i]} » vaut ${w} g`);
    });
    // the mass can be balanced with the weights (subset sum)
    const can = new Set([0]);
    for (const w of bl.weights) for (const s of [...can]) can.add(s + w);
    if (!can.has(bl.mass)) out.push(`${bl.mass} g ne s’équilibre pas avec ces masses`);
    if (!String(bl.ask).includes(bl.emoji)) out.push('l’objet de la question');
    return out.length ? out.join('; ') : null;
  },

  tableauProportionImage: (e) => {
    const pr = e.pr;
    const lines = (String(e.body).split(/<br>/)[1] || '').split('</p>')[0];
    const nums = text(lines).match(/\d+(?:,\d+)?/g);
    if (!nums || nums.length < 2) throw new Unparseable(`« ${text(e.body)} »`);
    const [a, b] = nums.map(hund);
    const out = [];
    if (hund(pr.cols[0][0]) !== a || hund(pr.cols[0][1]) !== b) out.push('la colonne donnée ne suit pas la phrase');
    pr.cols.forEach(([top, bottom], c) => {
      const want = (b * hund(top)) / a; // hundredths
      if (!Number.isInteger(want)) return out.push(`colonne ${top} : pas exact`);
      const shown = bottom === null ? pr.answers[`${c},1`] : bottom;
      if (shown === undefined || lib.canon(shown) !== fromHund(want))
        out.push(`colonne ${top} : ${fromHund(want)}, pas ${shown}`);
    });
    // arrows: what is done to the top row, from column to column
    for (const ar of pr.arrows) {
      const from = hund(pr.cols[ar.from][0]) / 100,
        to = hund(pr.cols[ar.to][0]) / 100;
      if (Math.abs(lib.applyOp(ar.op, from) - to) > 1e-9) out.push(`flèche ${ar.op} : ${from} → ${to}`);
      if (ar.blank && !pr.opChoices.includes(ar.op)) out.push(`${ar.op} n’est pas proposé`);
    }
    if (pr.coef) {
      if (Math.abs(lib.applyOp(pr.coef.op, a / 100) - b / 100) > 1e-9) out.push(`coefficient ${pr.coef.op}`);
      if (pr.coef.blank && !pr.opChoices.includes(pr.coef.op)) out.push(`${pr.coef.op} n’est pas proposé`);
    }
    return out.length ? out.join('; ') : null;
  },

  arrondirDroite: (e) => {
    const svg = String(e.body).match(/<svg[^>]*data-round="(\d+)" data-lo="(\d+)" data-hi="(\d+)" data-n="(\d+)"/);
    if (!svg) throw new Unparseable('droite');
    const [to, lo, hi, n] = svg.slice(1).map(Number);
    const m = text(e.title).match(/Arrondis ([\d ]+) à la (dizaine|centaine|millier)/);
    if (!m) throw new Unparseable(`« ${e.title} »`);
    const out = [];
    if (Number(plain(m[1])) !== n) out.push(`${m[1]} dans le titre, ${n} sur la droite`);
    if ({ dizaine: 10, centaine: 100, millier: 1000 }[m[2]] !== to) out.push(`arrondi à la ${m[2]}`);
    if (lo % to || hi !== lo + to || n <= lo || n >= hi) out.push(`${n} pas entre ${lo} et ${hi}`);
    const near = n - lo >= to / 2 ? hi : lo;
    if (Number(plain(e.mcqChoices[e.mcqAnswer])) !== near)
      out.push(`${near} attendu, déclaré ${e.mcqChoices[e.mcqAnswer]}`);
    if (e.mcqChoices.filter((c) => Number(plain(c)) === near).length !== 1) out.push('choix en double');
    return out.length ? out.join('; ') : null;
  },

  suiteSauts: (e) => {
    const all = [...e.sequence.given, ...e.sequence.answers].map((v) => hund(v));
    const steps = all.slice(1).map((v, i) => v - all[i]);
    const out = [];
    if (steps.some((s) => s !== steps[0]) || !steps[0]) out.push(`sauts ${steps.map((s) => s / 100)}`);
    const pts = (String(e.body).match(/<circle /g) || []).length;
    if (pts !== all.length) out.push(`${pts} points pour ${all.length} nombres`);
    for (const g of e.sequence.given) if (!text(e.body).includes(text(g))) out.push(`${g} n’est pas sur la droite`);
    return out.length ? out.join('; ') : null;
  },

  suiteFigures: (e) => {
    // count the matches (or chairs) of figures 1, 2, 3 in the drawing, continue the rule
    const counts = [1, 2, 3].map((k) => {
      const g = (String(e.body).match(new RegExp(`<g data-fig="${k}">([\\s\\S]*?)</g>`)) || [])[1] || '';
      return (g.match(/<line /g) || []).length + (g.match(/data-chaise/g) || []).length;
    });
    const step = counts[1] - counts[0];
    const out = [];
    if (counts[2] - counts[1] !== step || step <= 0) return `figures ${counts}: pas une règle`;
    for (const q of e.mqQuestions) {
      const m = q.text.match(/Figure (\d+)/);
      if (!m) throw new Unparseable(`« ${q.text} »`);
      const want = counts[0] + (Number(m[1]) - 1) * step;
      if (Number(q.answer) !== want) out.push(`figure ${m[1]} : ${want}, déclaré ${q.answer}`);
    }
    return out.length ? out.join('; ') : null;
  },

  verserMesure: (e) => {
    const m = text(e.title).match(/^Verse (.+) dans la carafe de (.+)\.$/);
    if (!m) throw new Unparseable(`« ${e.title} »`);
    const cl = (s) => {
      // ½ ¾ ¼ of a litre; « 1 L ½ »: the half goes with the litres
      const t = s.replace('½ L', '50 cL').replace('¼ L', '25 cL').replace('¾ L', '75 cL').replace(/L ½$/, 'L 50 cL');
      let total = 0;
      for (const [, v, u] of t.matchAll(/([\d,]+) ?(L|cL|mL)/g))
        total += (hund(v) * { L: 100, cL: 1, mL: 0.1 }[u]) / 100;
      return Math.round(total * 100) / 100;
    };
    const out = [];
    const want = cl(m[1]);
    if (Number(e.answers[0]) !== want) out.push(`${m[1]} = ${want} cL, déclaré ${e.answers[0]}`);
    if (e.nl.max !== cl(m[2])) out.push(`carafe de ${m[2]} : ${cl(m[2])} cL, max ${e.nl.max}`);
    if (want <= 0 || want >= e.nl.max) out.push('hors de la carafe');
    return out.length ? out.join('; ') : null;
  },
};

module.exports = { MANIP_CHECKS };
