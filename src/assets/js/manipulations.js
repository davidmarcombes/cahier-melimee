/**
 * Manipulations — five hands-on exercise types, mixed into the series player (modules/player.js) and loaded only
 * by the pages that use one (series-player.njk), so the other pages do not carry them:
 *   glisse-nombre  digits in a place-value / units table: slide them (× ÷ 10, 100, 1 000) or move the comma
 *                  to another unit (conversions), tap the empty cells that need a 0          (payload gn)
 *   partage        deal objects onto plates (sharing) or pack them by k (grouping); what is left is the remainder (pa)
 *   array-grid     tap a cell: a rectangle of objects, « 3 rangées de 5 »; or read one          (ag)
 *   balance        put weights on a pan until the beam is level, then write the mass             (bl)
 *   prop-table     proportionality table with arrows (× 2, ÷ 3…) between columns or rows       (pr)
 * Pure helpers (gnRead, propOk…) are shared with the unit tests and the answer oracle (scripts/lib/manips.js).
 * Browser: window.Manips (mixin) + window.ManipsLib · Node: module.exports = lib
 */
(function (root) {
  const TYPES = ['glisse-nombre', 'partage', 'array-grid', 'balance', 'prop-table'];

  // Canonical form of a decimal written the French way: no leading / trailing zeros, comma, no spaces
  function canon(s) {
    let t = String(s ?? '')
      .replace(/[\s\u00a0\u202f]/g, '')
      .replace('.', ',');
    if (!/^\d*(,\d*)?$/.test(t) || !/\d/.test(t)) return null;
    let [i, d = ''] = t.split(',');
    i = i.replace(/^0+/, '') || '0';
    d = d.replace(/0+$/, '');
    return d ? `${i},${d}` : i;
  }

  // glisse-nombre: the number the table shows. cells: digit strings or null (empty), comma after cell `comma`.
  // Every cell from the first digit (or the one before the comma) to the last digit (or the one before the
  // comma) must hold a digit: an empty one there is a missing 0 → { value: null, gaps: [indices] }
  function gnRead(cells, comma) {
    const filled = cells.map((c, i) => (c !== null && c !== undefined && c !== '' ? i : -1)).filter((i) => i >= 0);
    if (!filled.length) return { value: null, gaps: [] };
    const from = Math.min(filled[0], comma);
    const to = Math.max(filled[filled.length - 1], comma);
    const gaps = [];
    for (let i = from; i <= to; i++) if (cells[i] === null || cells[i] === undefined || cells[i] === '') gaps.push(i);
    if (gaps.length) return { value: null, gaps };
    const int = cells.slice(from, comma + 1).join('');
    const dec = cells.slice(comma + 1, to + 1).join('');
    return { value: canon(dec ? `${int},${dec}` : int), gaps: [] };
  }

  // glisse-nombre: digits of the start number laid out: digit k at column start + k (+ shift)
  function gnCells(gn, shift, zeros) {
    const cells = gn.cols.map(() => null);
    gn.digits.forEach((d, k) => {
      const i = gn.first + k + shift;
      if (i >= 0 && i < cells.length) cells[i] = d;
    });
    for (const z of zeros || []) if (cells[z] === null) cells[z] = '0';
    return cells;
  }

  // partage: answers and whether the arrangement is finished
  function paState(pa, plates, boxes) {
    if (pa.mode === 'groupes') {
      const pile = pa.total - boxes * pa.k;
      return {
        pile,
        done: pile >= 0 && pile < pa.k,
        answers: [String(Math.floor(pa.total / pa.k)), String(pa.total % pa.k)],
      };
    }
    const given = plates.reduce((s, n) => s + n, 0);
    const pile = pa.total - given;
    const equal = plates.every((n) => n === plates[0]);
    return {
      pile,
      equal,
      done: equal && pile >= 0 && pile < pa.n,
      answers: [String(Math.floor(pa.total / pa.n)), String(pa.total % pa.n)],
    };
  }

  // array-grid: is the rectangle r × c the one asked?
  function agOk(ag, r, c, input) {
    if (ag.mode === 'area') return r * c === ag.area && r >= (ag.min || 2) && c >= (ag.min || 2);
    if (ag.mode === 'read') return canon(input) === String(ag.rows * ag.cols);
    return r === ag.rows && c === ag.cols && canon(input) === String(ag.rows * ag.cols);
  }

  // prop-table: an operator « × 3 », « ÷ 2 » applied to a number (exact on decimals with ≤ 3 places)
  const num = (s) =>
    Number(
      String(s)
        .replace(/[\s\u00a0\u202f]/g, '')
        .replace(',', '.')
    );
  function applyOp(op, v) {
    const m = String(op).match(/^([×÷])\s*([\d,]+)$/);
    if (!m) return NaN;
    const k = num(m[2]);
    const r = m[1] === '×' ? v * k : v / k;
    return Math.round(r * 1000) / 1000;
  }
  const fmt = (v) => String(Math.round(v * 1000) / 1000).replace('.', ',');

  // prop-table: check filled cells and chosen operators. vals: { 'c,r': '12' } for blanks, ops: { arrowIdx: '× 2' }
  // → { cells: [wrong keys], arrows: [wrong indices] }
  function propCheck(pr, vals, ops) {
    const wrongCells = Object.keys(pr.answers).filter((k) => canon(vals[k]) !== canon(pr.answers[k]));
    const wrongArrows = pr.arrows.map((a, i) => (a.blank && ops[i] !== a.op ? i : -1)).filter((i) => i >= 0);
    if (pr.coef && pr.coef.blank && ops.coef !== pr.coef.op) wrongArrows.push('coef');
    return { cells: wrongCells, arrows: wrongArrows };
  }

  const lib = { TYPES, canon, gnRead, gnCells, paState, agOk, applyOp, fmt, propCheck };

  // ── Player mixin ───────────────────────────────────────────────────────────────────────────────────────────
  const Manips = {
    gnShift: 0, // glisse-nombre: columns the digits moved (− = left, × 10)
    gnComma: 0, // glisse-nombre: the comma sits after this column
    gnZeros: [], // glisse-nombre: empty cells the pupil filled with 0
    gnGaps: [], // glisse-nombre: cells shown red (a missing 0)
    gnHint: '',
    paPlates: [], // partage: objects on each plate
    paBoxes: 0, // partage (groupes): full boxes made
    paInputs: ['', ''],
    paHint: '',
    agR: 0, // array-grid: rows × columns of the rectangle tapped
    agC: 0,
    agInput: '',
    agHint: '',
    blOn: [], // balance: indices of the weights on the pan
    blInput: '',
    blHint: '',
    prVals: {}, // prop-table: blank cell 'c,r' → what the pupil wrote
    prOps: {}, // prop-table: blank arrow → operator chosen
    prActive: null, // prop-table: the arrow being labelled
    prErrors: { cells: [], arrows: [] },
    prHint: '',

    // A number for display: thousands apart (« 3 450,25 »)
    mxNum(v) {
      const [i, d] = String(v).split(',');
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (d ? ',' + d : '');
    },

    mxReset(e) {
      this.gnShift = 0;
      this.gnComma = e.gn ? e.gn.comma : 0;
      this.gnZeros = [];
      this.gnGaps = [];
      this.gnHint = '';
      this.paPlates = e.pa && e.pa.mode !== 'groupes' ? Array.from({ length: e.pa.n }, () => 0) : [];
      this.paBoxes = 0;
      this.paInputs = ['', ''];
      this.paHint = '';
      this.agR = e.ag && e.ag.mode === 'read' ? e.ag.rows : 0;
      this.agC = e.ag && e.ag.mode === 'read' ? e.ag.cols : 0;
      this.agInput = '';
      this.agHint = '';
      this.blOn = [];
      this.blInput = '';
      this.blHint = '';
      this.prVals = {};
      this.prOps = {};
      this.prActive = e.pr ? this.prFirstBlankArrow(e.pr) : null;
      this.prErrors = { cells: [], arrows: [] };
      this.prHint = '';
    },

    // ── glisse-nombre ──
    get gnView() {
      const gn = this.cur && this.cur.gn;
      if (!gn) return null;
      const cells = gnCells(gn, this.gnShift, this.gnZeros);
      const read = gnRead(cells, this.gnComma);
      return {
        cells,
        read,
        canLeft: gn.first + this.gnShift > 0,
        canRight: gn.first + this.gnShift + gn.digits.length < gn.cols.length,
      };
    },
    gnSlide(d) {
      if (this.solved || !this.cur.gn || this.cur.gn.mode !== 'glisse') return;
      const v = this.gnView;
      if ((d < 0 && !v.canLeft) || (d > 0 && !v.canRight)) return;
      this.gnShift += d;
      this.gnZeros = [];
      this.gnGaps = [];
      this.gnHint = '';
    },
    gnPlaceComma(i) {
      if (this.solved || !this.cur.gn || this.cur.gn.mode !== 'conversion') return;
      this.gnComma = i;
      this.gnGaps = [];
      this.gnHint = '';
    },
    gnTapCell(i) {
      if (this.solved || !this.cur.gn) return;
      const base = gnCells(this.cur.gn, this.gnShift, []);
      if (base[i] !== null) return;
      this.gnZeros = this.gnZeros.includes(i) ? this.gnZeros.filter((z) => z !== i) : [...this.gnZeros, i];
      this.gnGaps = [];
      this.gnHint = '';
    },

    // ── partage ──
    get paView() {
      const pa = this.cur && this.cur.pa;
      return pa ? paState(pa, this.paPlates, this.paBoxes) : null;
    },
    paGive(i) {
      if (this.solved || this.paView.pile < 1) return;
      this.paPlates = this.paPlates.map((n, k) => (k === i ? n + 1 : n));
      this.paHint = '';
    },
    paTake(i) {
      if (this.solved || !this.paPlates[i]) return;
      this.paPlates = this.paPlates.map((n, k) => (k === i ? n - 1 : n));
      this.paHint = '';
    },
    paRound() {
      if (this.solved || this.paView.pile < this.paPlates.length) return;
      this.paPlates = this.paPlates.map((n) => n + 1);
      this.paHint = '';
    },
    paPack(d) {
      if (this.solved) return;
      if (d > 0 && this.paView.pile >= this.cur.pa.k) this.paBoxes++;
      if (d < 0 && this.paBoxes > 0) this.paBoxes--;
      this.paHint = '';
    },

    // ── array-grid ──
    agTap(r, c) {
      if (this.solved || !this.cur.ag || this.cur.ag.mode === 'read') return;
      this.agR = r + 1;
      this.agC = c + 1;
      this.agHint = '';
    },

    // ── balance ──
    get blSum() {
      const bl = this.cur && this.cur.bl;
      return bl ? this.blOn.reduce((s, i) => s + bl.weights[i], 0) : 0;
    },
    get blTilt() {
      const bl = this.cur && this.cur.bl;
      if (!bl) return 0;
      // object side (left) goes down while it is heavier
      return this.blSum === bl.mass ? 0 : this.blSum < bl.mass ? -9 : 9;
    },
    // the weights on the right pan: small brass cylinders, bigger for heavier ones, in rows of 4
    get blPanSvg() {
      const bl = this.cur && this.cur.bl;
      if (!bl) return '';
      return this.blOn
        .map((i, k) => {
          const w = bl.weights[i];
          const h = w >= 1000 ? 14 : w >= 100 ? 11 : 8;
          const x = 236 + (k % 4) * 18,
            y = 111 - h - Math.floor(k / 4) * 15;
          return `<rect x="${x}" y="${y}" width="16" height="${h}" rx="2" fill="#d4a017" stroke="#7c5a06" stroke-width="1"/>`;
        })
        .join('');
    },
    blToggle(i) {
      if (this.solved) return;
      this.blOn = this.blOn.includes(i) ? this.blOn.filter((k) => k !== i) : [...this.blOn, i];
      this.blHint = '';
    },

    // ── prop-table ──
    // arcs from column to column (viewBox: 100 per column, 64 high), the label sits on the arc's top
    get prArrowsSvg() {
      const pr = this.cur && this.cur.pr;
      if (!pr) return '';
      return pr.arrows
        .map((a) => {
          const x1 = a.from * 100 + 50,
            x2 = a.to * 100 + 50,
            top = a.level ? 16 : 30;
          const dir = x2 > x1 ? -1 : 1;
          return (
            `<path d="M${x1} 62 C${x1} ${top} ${x2} ${top} ${x2} 60" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>` +
            `<path d="M${x2 + dir * 8} 50 L${x2} 61 L${x2 - dir * 2} 48" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>`
          );
        })
        .join('');
    },
    prFirstBlankArrow(pr) {
      const i = pr.arrows.findIndex((a) => a.blank);
      return i >= 0 ? i : pr.coef && pr.coef.blank ? 'coef' : null;
    },
    prChoose(op) {
      if (this.solved || this.prActive === null) return;
      this.prOps = { ...this.prOps, [this.prActive]: op };
      this.prErrors = { cells: [], arrows: [] };
      this.prHint = '';
      const pr = this.cur.pr;
      const blanks = [
        ...pr.arrows.map((a, i) => (a.blank ? i : -1)).filter((i) => i >= 0),
        ...(pr.coef && pr.coef.blank ? ['coef'] : []),
      ];
      const next = blanks.find((k) => this.prOps[k] === undefined);
      this.prActive = next === undefined ? this.prActive : next;
    },
    get prReady() {
      const pr = this.cur && this.cur.pr;
      if (!pr) return false;
      const cellsOk = Object.keys(pr.answers).every((k) => String(this.prVals[k] || '').trim());
      const arrowsOk =
        pr.arrows.every((a, i) => !a.blank || this.prOps[i] !== undefined) &&
        (!pr.coef || !pr.coef.blank || this.prOps.coef !== undefined);
      return cellsOk && arrowsOk;
    },

    // ── check: true when handled ──
    mxCheck(e) {
      if (!TYPES.includes(e.type)) return false;
      if (e.type === 'glisse-nombre') {
        const v = this.gnView;
        if (v.read.value !== null && v.read.value === canon(e.gn.answer)) {
          this._markSolvedAndAdvance();
          return true;
        }
        this.gnGaps = v.read.gaps;
        this.gnHint = v.read.gaps.length
          ? 'Il manque un 0 dans une case vide.'
          : e.gn.mode === 'glisse'
            ? e.gn.op.startsWith('×')
              ? 'Multiplier par 10 : chaque chiffre glisse d’une colonne vers la gauche.'
              : 'Diviser par 10 : chaque chiffre glisse d’une colonne vers la droite.'
            : 'La virgule se place juste après la colonne de l’unité demandée.';
        this._flashError();
        return true;
      }
      if (e.type === 'partage') {
        const v = this.paView;
        const inputsOk = v.answers.every((a, i) => canon(this.paInputs[i]) === a);
        if (v.done && inputsOk) {
          this._markSolvedAndAdvance();
          return true;
        }
        this.paHint =
          e.pa.mode === 'groupes'
            ? !v.done
              ? `Tu peux encore faire un paquet de ${e.pa.k}.`
              : 'Compte les paquets, puis ce qui reste.'
            : !v.equal
              ? 'Les assiettes n’ont pas toutes autant.'
              : !v.done
                ? 'Tu peux encore donner un tour à chacun.'
                : 'Compte ce qu’il y a sur une assiette, puis ce qui reste.';
        this._flashError();
        return true;
      }
      if (e.type === 'array-grid') {
        if (agOk(e.ag, this.agR, this.agC, this.agInput)) {
          this._markSolvedAndAdvance();
          return true;
        }
        const ag = e.ag;
        this.agHint =
          ag.mode === 'area'
            ? this.agR < 2 || this.agC < 2
              ? 'Il faut au moins 2 rangées et 2 objets par rangée.'
              : `Ton rectangle a ${this.agR * this.agC} objets, pas ${ag.area}.`
            : ag.mode === 'build' && (this.agR !== ag.rows || this.agC !== ag.cols)
              ? this.agR === ag.cols && this.agC === ag.rows
                ? 'Les rangées vont de gauche à droite.'
                : `Il faut ${ag.rows} rangées de ${ag.cols}.`
              : 'Compte les objets du rectangle.';
        this._flashError();
        return true;
      }
      if (e.type === 'balance') {
        const level = this.blSum === e.bl.mass;
        if (level && canon(this.blInput) === String(e.bl.mass)) {
          this._markSolvedAndAdvance();
          return true;
        }
        this.blHint = !level ? 'La balance n’est pas en équilibre.' : 'Additionne les masses posées.';
        this._flashError();
        return true;
      }
      if (e.type === 'prop-table') {
        const r = propCheck(e.pr, this.prVals, this.prOps);
        if (!r.cells.length && !r.arrows.length) {
          this._markSolvedAndAdvance();
          return true;
        }
        this.prErrors = r;
        this.prHint = r.arrows.length
          ? 'Regarde une flèche : par combien multiplie-t-on ?'
          : 'Une case n’est pas juste.';
        this._flashError();
        return true;
      }
      return false;
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = lib;
  else {
    root.Manips = Manips;
    root.ManipsLib = lib;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
