// Calculatrice — a small calculator for problems whose calculation is not the point (front matter
// `calculator: true`). The pupil types the calculation; the result shows with a decimal comma, and a division
// of two whole numbers also says « soit 2, reste 30 » (the remainder is often what the story needs).
// Docked on the right on a landscape screen, at the bottom on a portrait one (css: .calc-pad).
// Nested in the series player: it reads `cur` from the player's scope.

// the answer boxes (most have no type attribute)
const BOX = '.js-player input:not([type]), .js-player input[type="text"]';
const OPS = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };

// « 12×3,5+2 » → [12, '×', 3.5, '+', 2]; null when it does not read as number (op number)*
export function tokens(expr) {
  const out = [];
  const re = /(\d+(?:,\d*)?|,\d+)|([+−×÷])/gy;
  let m;
  let at = 0;
  while (at < expr.length) {
    re.lastIndex = at;
    m = re.exec(expr);
    if (!m) return null;
    out.push(m[1] !== undefined ? Number(m[1].replace(',', '.')) : m[2]);
    at = re.lastIndex;
  }
  for (let i = 0; i < out.length; i++) if ((i % 2 === 0) !== (typeof out[i] === 'number')) return null;
  return out.length % 2 === 1 ? out : null;
}

// × ÷ before + −, left to right; NaN on a division by zero
export function evaluate(ts) {
  const sum = [ts[0]];
  for (let i = 1; i < ts.length; i += 2) {
    const [op, n] = [ts[i], ts[i + 1]];
    if (op === '×' || op === '÷') {
      if (op === '÷' && n === 0) return NaN;
      sum.push(OPS[op](sum.pop(), n));
    } else sum.push(op, n);
  }
  let v = sum[0];
  for (let i = 1; i < sum.length; i += 2) v = OPS[sum[i]](v, sum[i + 1]);
  return v;
}

// 1234567.5 → « 1 234 567,5 » (6 decimals at most)
export function show(v) {
  const r = Math.round(v * 1e6) / 1e6;
  const [i, d] = String(Math.abs(r)).split('.');
  const whole = i.replace(/\B(?=(\d{3})+$)/g, ' ');
  return `${r < 0 ? '−' : ''}${whole}${d ? `,${d}` : ''}`;
}

export function calcPad() {
  return {
    calcOpen: false,
    calcExpr: '',
    calcResult: '',
    calcRest: '',
    calcDone: false,
    calcKey(k) {
      if (k === 'C') return this.calcClear();
      if (k === '⌫') {
        this.calcDone = false;
        this.calcResult = '';
        this.calcRest = '';
        this.calcExpr = this.calcExpr.slice(0, -1);
        return;
      }
      if (k === '=') return this.calcEquals();
      const isOp = k in OPS;
      if (this.calcDone) {
        // after « = »: a sign goes on from the result (a whole positive one), a digit starts again
        const r = this.calcResult.replace(/\s/g, '');
        this.calcExpr = isOp && /^[\d,]+$/.test(r) ? r : '';
        this.calcResult = '';
        this.calcRest = '';
        this.calcDone = false;
      }
      const last = this.calcExpr.split(/[+−×÷]/).pop();
      if (isOp) {
        if (!this.calcExpr) return;
        if (!last) this.calcExpr = this.calcExpr.slice(0, -1); // a sign replaces the sign before it
      }
      if (k === ',') {
        if (last.includes(',')) return;
        if (!last) this.calcExpr += '0';
      }
      if (this.calcExpr.length < 40) this.calcExpr += k;
    },
    calcEquals() {
      const ts = tokens(this.calcExpr);
      if (!ts) return;
      const v = evaluate(ts);
      this.calcDone = true;
      if (!Number.isFinite(v)) {
        this.calcResult = 'Erreur : division par 0';
        this.calcRest = '';
        return;
      }
      this.calcResult = show(v);
      // « 130 ÷ 50 »: also the whole quotient and the remainder
      const [a, op, b] = ts;
      this.calcRest =
        ts.length === 3 && op === '÷' && Number.isInteger(a) && Number.isInteger(b) && a % b !== 0
          ? `soit ${show(Math.floor(a / b))}, reste ${show(a % b)}`
          : '';
    },
    // the answer box the result goes to: the one the pupil used last, else the first one on screen
    _lastInput: null,
    init() {
      document.addEventListener('focusin', (e) => {
        if (e.target.matches(BOX) && !e.target.closest('.js-calc')) this._lastInput = e.target;
      });
    },
    _answerBox() {
      const ok = (el) => el && el.isConnected && el.offsetParent && !el.disabled && !el.closest('.js-calc');
      if (ok(this._lastInput)) return this._lastInput;
      return [...document.querySelectorAll(BOX)].find(ok) || null;
    },
    get calcCanSend() {
      return this.calcDone && /^−?[\d\s\u00a0]+(,\d+)?$/.test(this.calcResult);
    },
    // « 2,6 » into the answer box (spaces dropped), as if typed
    calcSend() {
      const box = this._answerBox();
      if (!box || !this.calcCanSend) return;
      box.value = this.calcResult.replace(/[\s\u00a0]/g, '').replace('−', '-');
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.focus();
    },
    // the keyboard types into the calculator while it is open and no answer box has the focus
    calcKeydown(e) {
      if (!this.calcOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.matches('input, textarea, select') || t.isContentEditable)) return;
      const k =
        {
          '*': '×',
          x: '×',
          X: '×',
          '/': '÷',
          ':': '÷',
          '-': '−',
          '.': ',',
          Enter: '=',
          Backspace: '⌫',
          Escape: 'C',
          Delete: 'C',
        }[e.key] ?? e.key;
      if (!/^[\d+−×÷,=⌫C]$/.test(k)) return;
      e.preventDefault();
      this.calcKey(k);
    },
    calcClear() {
      this.calcExpr = '';
      this.calcResult = '';
      this.calcRest = '';
      this.calcDone = false;
    },
  };
}
