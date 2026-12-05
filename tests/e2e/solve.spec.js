/**
 * Solvability — every exercise of every series page can be solved, and a wrong answer is refused.
 *
 * For each exercise, a per-type solver writes the correct answer into the player state (the same
 * fields the inputs are bound to) and triggers validation the way the UI does (check(), mcqTap(),
 * mqCheck()…). This catches content whose expected answer is inconsistent with the data shown,
 * generators whose output the player cannot validate, and puzzles without a solution
 * (futoshiki / kenken / numberlink / maze are actually solved by search).
 *
 * The whole pass runs synchronously inside the page: no await between "set state", "validate"
 * and "read solvedFlags", so success/error timers (auto-advance, error flash) cannot interfere.
 *
 * Types without a solver are reported (annotation + test-results/solve-coverage/), not failed.
 * Requires _site/ to be built: npm run build:e2e (or simply `npm run check`).
 */
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { discoverPages, waitForAlpine } from './pages.js';

const PAGES = discoverPages({ includeIndexes: false });
const COVERAGE_DIR = join(process.cwd(), 'test-results', 'solve-coverage');
const GEN_ROUNDS = 10; // fresh draws solved per generated series

// Runs in the browser. Must be self-contained (serialised by Playwright).
function solveAll() {
  const root = document.querySelector('[x-data^="seriesPlayer"]');
  if (!root || !window.Alpine) return null;
  const p = window.Alpine.$data(root);
  const WRONG = '-987654';
  // An expected answer that is null/undefined/NaN can never be typed by a student: fail, do not feed "null" back
  const str = (x) => {
    if (x === null || x === undefined || x === '' || Number.isNaN(x))
      throw new Error(`expected answer is missing (${x})`);
    return String(x);
  };
  const norm = (s) =>
    String(s ?? '')
      .replace(/\s/g, '')
      .replace(',', '.')
      .toLowerCase();

  // Answers list with the first element replaced by WRONG when w is true
  const spoil = (list, w) => list.map((x, k) => (w && k === 0 ? WRONG : str(x)));
  const setup = (i) => {
    p.currentIndex = i;
    p._setupCurrentExercise();
    p.showError = false;
  };

  // ── Search-based solvers ─────────────────────────────────────────────────
  function latin(size, given, ok) {
    const v = given.map((x) => (x == null || x === '' ? 0 : Number(x)));
    let budget = 500000;
    const place = (idx) => {
      if (idx === v.length) return true;
      if (v[idx]) return ok(v, idx) && place(idx + 1);
      const r = Math.floor(idx / size),
        c = idx % size;
      for (let n = 1; n <= size; n++) {
        if (--budget < 0) return false;
        let clash = false;
        for (let k = 0; k < size && !clash; k++) clash = v[r * size + k] === n || v[k * size + c] === n;
        if (clash) continue;
        v[idx] = n;
        if (ok(v, idx) && place(idx + 1)) return true;
        v[idx] = 0;
      }
      return false;
    };
    return place(0) ? v : null;
  }

  // Cells are filled in reading order, so each new cell is checked against its left and top
  // neighbours: hCons[c] sits between columns c and c+1, vCons[c] between rows r and r+1.
  function futoSolve(f) {
    const { size, rows } = f;
    const holds = (a, b, sign) => !sign || (sign === '<' ? a < b : a > b);
    const ok = (v, idx) => {
      const r = Math.floor(idx / size),
        c = idx % size;
      if (c > 0 && !holds(v[idx - 1], v[idx], (rows[r].hCons || [])[c - 1])) return false;
      if (r > 0 && !holds(v[idx - size], v[idx], (rows[r - 1].vCons || [])[c])) return false;
      return true;
    };
    return latin(size, f.given || Array(size * size).fill(null), ok);
  }

  function kenSolve(k) {
    const { size, cages } = k;
    const cageOf = {};
    cages.forEach((cg) => cg.cells.forEach(([r, c]) => (cageOf[r * size + c] = cg)));
    const ok = (v, idx) => {
      const cg = cageOf[idx];
      if (!cg) return true;
      const vals = cg.cells.map(([r, c]) => v[r * size + c]);
      if (vals.some((x) => !x)) return true;
      if (cg.op === '') return vals[0] === cg.target;
      if (cg.op === '+') return vals.reduce((s, x) => s + x, 0) === cg.target;
      if (cg.op === '×') return vals.reduce((s, x) => s * x, 1) === cg.target;
      if (cg.op === '-') return Math.abs(vals[0] - vals[1]) === cg.target;
      if (cg.op === '÷') return Math.max(...vals) / Math.min(...vals) === cg.target;
      return false;
    };
    return latin(size, Array(size * size).fill(0), ok);
  }

  function linkSolve(nl) {
    const { size, pairs } = nl;
    const owner = Array(size * size).fill(0);
    pairs.forEach(([a, b], k) => {
      owner[a[0] * size + a[1]] = k + 1;
      owner[b[0] * size + b[1]] = k + 1;
    });
    const paths = {};
    let budget = 300000;
    const nb = (i) => {
      const r = Math.floor(i / size),
        c = i % size,
        out = [];
      if (r > 0) out.push(i - size);
      if (r < size - 1) out.push(i + size);
      if (c > 0) out.push(i - 1);
      if (c < size - 1) out.push(i + 1);
      return out;
    };
    const route = (k) => {
      if (k === pairs.length) return owner.every(Boolean);
      const [a, b] = pairs[k];
      const start = a[0] * size + a[1],
        end = b[0] * size + b[1];
      const path = [start];
      const dfs = (cur) => {
        if (--budget < 0) return false;
        for (const n of nb(cur)) {
          if (n === end) {
            path.push(n);
            paths[k + 1] = path.map((i) => [Math.floor(i / size), i % size]);
            if (route(k + 1)) return true;
            path.pop();
            continue;
          }
          if (owner[n]) continue;
          owner[n] = k + 1;
          path.push(n);
          if (dfs(n)) return true;
          path.pop();
          owner[n] = 0;
        }
        return false;
      };
      return dfs(start);
    };
    return route(0) ? paths : null;
  }

  function mazeSolve(m) {
    const size = m.grid.length,
      okCell = p._mazeRuleCheck(m.rule, m.ruleParam);
    const key = ([r, c]) => r * size + c;
    const prev = { [key(m.start)]: null };
    const queue = [m.start];
    while (queue.length) {
      const [r, c] = queue.shift();
      if (r === m.end[0] && c === m.end[1]) break;
      for (const [dr, dc] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const n = [r + dr, c + dc];
        if (n[0] < 0 || n[1] < 0 || n[0] >= size || n[1] >= size || key(n) in prev) continue;
        if (!okCell(m.grid[n[0]][n[1]])) continue;
        prev[key(n)] = [r, c];
        queue.push(n);
      }
    }
    if (!(key(m.end) in prev)) return null;
    const path = [];
    for (let cur = m.end; cur; cur = prev[key(cur)]) path.unshift(cur);
    return path;
  }

  // Correct order of sort / drag-sort items, mirroring check()
  const toNum = (s) => {
    // = sortValue() in modules/player.js: "3 050", "4,5", "3/4", HTML fractions
    const html = String(s).replace(/<span class="fn">([^<]*)<\/span><span class="fd">([^<]*)<\/span>/g, '$1/$2');
    const t = html
      .replace(/<[^>]*>/g, '')
      .replace(/\s/g, '')
      .replace(',', '.');
    const frac = t.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    return frac ? Number(frac[1]) / Number(frac[2]) : parseFloat(t);
  };
  const sortedIdx = (list, desc) =>
    list
      .map((v, i) => ({ v: toNum(v), i }))
      .sort((a, b) => (desc ? b.v - a.v : a.v - b.v))
      .map((x) => x.i);

  // ── Per-type solvers: (e, w) → validate; return 'no-wrong' when no wrong variant exists ──
  const S = {
    mcq: (e, w) => {
      if (!(e.mcqChoices?.length > 1)) throw new Error('mcqChoices missing');
      p.mcqTap(w ? (e.mcqAnswer + 1) % e.mcqChoices.length : e.mcqAnswer);
    },
    'compare-groups': (e, w) => p.groupsTap(w ? (e.cmpGroupAnswer + 1) % 3 : e.cmpGroupAnswer),
    'number-hunt': (e, w) => {
      if (w) return p.huntTap(e.grid.indexOf(2)); // 2 before 1: refused
      for (let n = 1; n <= e.count; n++) p.huntTap(e.grid.indexOf(n));
    },
    'function-machine': (e, w) => {
      if (e.machine.mode === 'compute') {
        p.fmInput = w ? WRONG : str(e.machine.answer);
        p.check();
      } else p.fmTap(w ? e.machine.answer + 1 : e.machine.answer);
    },
    'tile-select': (e, w) => {
      if (w && !e.tileAnswers?.length) return 'no-wrong';
      p.tileSelected = w ? e.tileAnswers.slice(1) : [...e.tileAnswers];
      p.check();
    },
    'number-strip': (e, w) => {
      const answers = e.stripAnswers || [];
      if (w) {
        const decoy = (e.stripChoices || []).findIndex((_, index) => !answers.includes(index));
        if (decoy < 0) return 'no-wrong';
        p.stripPlacements = answers.map((choice, index) => (index === 0 ? decoy : choice));
      } else p.stripPlacements = [...answers];
      p.check();
    },
    'svg-tiles': (e, w) => {
      if (w && !e.answers?.length) return 'no-wrong';
      p.svgSelected = (w ? e.answers.slice(1) : e.answers).map(Number);
      p.check();
    },
    checkbox: (e, w) => {
      const exp = e.checkedAnswers || [];
      if (w && !exp.length) return 'no-wrong';
      p.checkSelected = w ? exp.slice(1) : [...exp];
      p.check();
    },
    select: (e, w) => {
      p.selectAnswers = spoil(
        (e.selectStatements || []).map((s) => s.answer),
        w
      );
      p.check();
    },
    sort: (e, w) => {
      const items = e.items || [];
      const order = e.sortKeepOrder ? items.map((_, i) => i) : sortedIdx(items, e.direction === 'desc');
      const wanted = order.map((i) => items[i]);
      if (w) wanted.reverse();
      const used = new Set();
      p.sortPicked = wanted.map((v) => {
        const at = p.sortShuffled.findIndex((s, k) => s === v && !used.has(k));
        used.add(at);
        return at;
      });
      p.check();
      if (w && new Set(items.map(toNum)).size < 2) return 'no-wrong';
    },
    'drag-sort': (e, w) => {
      const order = sortedIdx(e.tiles || [], e.direction === 'desc');
      p.dragTilesOrder = w ? [...order].reverse() : order;
      p.check();
    },
    'fill-table': (e, w) => {
      let first = true;
      const cells = (e.table?.rows || []).flat().filter((c) => c.blank);
      if (e.table?.area) cells.push(e.table.area.total);
      cells.forEach((cell) => {
        p.tableInputs[cell.idx] = w && first ? WRONG : str(cell.answer);
        first = false;
      });
      p.check();
    },
    futoshiki: (e, w) => {
      const sol = e._solution ? e._solution.flat() : futoSolve(e.futoshiki);
      if (!sol) throw new Error('no solution found');
      p.futoInputs = sol.map((x, k) => (w && k === 0 ? str((x % e.futoshiki.size) + 1) : str(x)));
      p.check();
    },
    kenken: (e, w) => {
      const sol = e._solution ? e._solution.flat() : kenSolve(e.kenken);
      if (!sol) throw new Error('no solution found');
      p.kkInputs = sol.map((x, k) => (w && k === 0 ? str((x % e.kenken.size) + 1) : str(x)));
      p.check();
    },
    numberlink: (e, w) => {
      const paths = linkSolve(e.numberlink);
      if (!paths) throw new Error('no solution found (or search budget exceeded)');
      p.nlkPaths = w ? {} : paths;
      p.check();
    },
    'grid-board': (e, w) => {
      const b = e.board;
      if (b.mode === 'area') {
        // the shipped figure; wrong: one square fewer
        p.gbPaint = (w ? b.solution.slice(1) : b.solution).map((q) => [...q]);
        return p.check();
      }
      if (b.mode === 'draw') {
        const gcd = (x, y) => (y ? gcd(y, x % y) : Math.abs(x));
        let segs;
        if (b.task === 'copy') {
          const [dr, dc] = b.anchor ? [b.anchor.to[0] - b.anchor.from[0], b.anchor.to[1] - b.anchor.from[1]] : [0, 0];
          segs = b.model.map((s) => s.map(([r, c]) => [r + dr, c + dc]));
        } else if (b.task === 'complete') {
          // only the sides still to draw, so the wrong answer (one fewer) misses one
          const k = (sg) => sg.map(String).sort().join('|');
          const given = new Set(b.given.map(k));
          segs = b.target.filter((t) => !given.has(k(t)));
        } else if (b.task === 'shape') {
          // Search: a side u, the next side square to it, every place on the grid
          for (let a = -b.rows; a <= b.rows && !segs; a++)
            for (let c = -b.cols; c <= b.cols && !segs; c++)
              for (let t = 1; (a || c) && t <= 10 && !segs; t++) {
                const v = [(-c / gcd(a, c)) * t, (a / gcd(a, c)) * t];
                const P =
                  b.want.shape === 'triangleRectangle'
                    ? [[0, 0], [a, c], v]
                    : [[0, 0], [a, c], [a + v[0], c + v[1]], v];
                const r0 = -Math.min(...P.map((q) => q[0]));
                const c0 = -Math.min(...P.map((q) => q[1]));
                const Q = P.map(([r, k]) => [r + r0, k + c0]);
                if (Q.some(([r, k]) => r > b.rows || k > b.cols) || !p.gbShapeOk(Q, b.want)) continue;
                segs = Q.map((q, i) => [q, Q[(i + 1) % Q.length]]);
              }
          if (!segs) throw new Error('no shape found');
        } else {
          const d0 = [b.ref[1][0] - b.ref[0][0], b.ref[1][1] - b.ref[0][1]];
          const d = b.task === 'perp' ? [-d0[1], d0[0]] : d0;
          const u = [d[0] / gcd(d[0], d[1]), d[1] / gcd(d[0], d[1])];
          const inside = ([r, c]) => r >= 0 && c >= 0 && r <= b.rows && c <= b.cols;
          let [s0, s1] = [b.through, b.through];
          while (inside([s0[0] - u[0], s0[1] - u[1]])) s0 = [s0[0] - u[0], s0[1] - u[1]];
          while (inside([s1[0] + u[0], s1[1] + u[1]])) s1 = [s1[0] + u[0], s1[1] + u[1]];
          segs = [[s0, s1]];
        }
        p.gbSegs = w ? segs.slice(0, -1) : segs;
        return p.check();
      }
      if (b.mode === 'debug') return p.gbTapStep(w ? (b.bug + 1) % b.program.length : b.bug);
      if (b.mode === 'mirror') {
        const target = p.gbTarget.map((k) => k.split(',').map(Number));
        p.gbPaint = w ? target.slice(0, -1) : target;
        return p.check();
      }
      if (b.mode === 'follow') {
        const run = p.gbRun(b.program);
        if (!run.end) throw new Error('program leaves the grid');
        p.gbPick = w ? [...b.start] : run.end;
        return p.check();
      }
      // write: breadth-first search over the pupil's buttons (shortest program)
      const moves = b.dir ? ['F', 'TL', 'TR'] : ['U', 'D', 'L', 'R'];
      let frontier = [[]];
      const seen = new Set(['']);
      let prog = null;
      for (let d = 0; d < 60 && !prog && frontier.length; d++) {
        const next = [];
        for (const pr of frontier) {
          const run = p.gbRun(pr);
          if (run.end && run.end[0] === b.goal[0] && run.end[1] === b.goal[1]) {
            prog = pr;
            break;
          }
          for (const m of moves) {
            const q = [...pr, m];
            const r = p.gbRun(q);
            const k = r.crash ? null : r.end + ',' + r.h;
            if (k === null || seen.has(k)) continue;
            seen.add(k);
            next.push(q);
          }
        }
        frontier = next;
      }
      if (!prog) throw new Error('goal cannot be reached');
      p.gbProg = w ? prog.slice(0, -1) : prog;
      p.check();
    },
    maze: (e, w) => {
      const path = mazeSolve(e.maze);
      if (!path) throw new Error('no path from start to end');
      p.mazePath = w ? path.slice(0, -1) : path;
      p.check();
    },
    'magic-color': (e, w) => {
      p.mcColors = (e.magicColor?.cells || []).map((c, k) => (w && k === 0 ? -1 : c.colorIdx));
      p.check();
    },
    venn: (e, w) => {
      p.vennPlacements = Object.fromEntries(e.venn.items.map((it, k) => [k, w && k === 0 ? '__' : it.zone]));
      p.check();
    },
    classify: (e, w) => {
      p.classifyPlacements = Object.fromEntries(e.items.map((it, k) => [k, w && k === 0 ? '__' : it.cat]));
      p.check();
    },
    'bar-chart': (e, w) => {
      if (e.bc.mode === 'build') {
        p.bcValues = e.bc.values.map((v, k) => (w && k === 0 ? v + 1 : v));
        return p.check();
      }
      e.bc.questions.forEach((q, k) => {
        p.bcInputs[k] = w && k === 0 ? WRONG : str(q.answer);
        p.bcCheck(k);
      });
    },
    'prob-tree': (e, w) => {
      // pick: the issues that fit (wrong: one missing, or an extra one); fill: the generator's solution
      // (wrong: the first blank given the outcome of another blank of its stage, or of a fixed node)
      const pt = e.pt;
      if (pt.mode === 'pick') {
        const others = pt.view.nodes.filter((n) => n.stage === 2 && !pt.answers.includes(n.k)).map((n) => n.k);
        p.ptSel = w ? (pt.answers.length > 1 ? pt.answers.slice(1) : [...pt.answers, others[0]]) : [...pt.answers];
      } else {
        const fill = { ...pt.solution };
        if (w) {
          const first = pt.view.nodes.find((n) => n.o === null);
          const sib = pt.view.nodes.find((n) => n.k !== first.k && n.parent === first.parent);
          fill[first.k] = sib.o === null ? fill[sib.k] : sib.o;
        }
        p.ptFill = fill;
      }
      p.check();
    },
    'fraction-wall': (e, w) => {
      // the generator's solution; wrong: one piece short
      const sol = e.fw.solution;
      p.fwPlaced = w ? sol.slice(1) : [...sol];
      const [n, d] = String(e.fw.target).split('/').map(Number);
      if (e.fw.askDen) p.fwInput = String((n * e.fw.askDen) / d);
      p.check();
    },
    'fraction-paint': (e, w) => {
      p.paintCells = Array.from({ length: e.denominator }, (_, k) => k < e.numerator + (w ? 1 : 0));
      p.check();
    },
    'click-blocks': (e, w) => {
      p.clickBlockLevels = (e.columns || []).map((c, k) => (w && k === 0 ? c.answer + 1 : c.answer));
      p.check();
    },
    matching: (e, w) => {
      const a = e.pairs.answers;
      if (w && a.length < 2) return 'no-wrong';
      p.matchConnections = a.map((r, l) => ({ left: l, right: w && l < 2 ? a[1 - l] : r }));
      p.check();
    },
    'logic-grid': (e, w) => {
      const g = e.grid,
        nc = g.columns.length;
      const cells = new Array(g.rows.length * nc).fill(0);
      g.solution.forEach((row, r) => row.forEach((on, c) => on && (cells[r * nc + c] = 2)));
      if (w) {
        const first = cells.indexOf(2);
        cells[first] = 0;
        cells[first - (first % nc) + (((first % nc) + 1) % nc)] = 2;
      }
      p.gridCells = cells;
      p.check();
    },
    'tri-arith': (e, w) => {
      const t = e.triangle,
        vals = [...t.vertices, ...t.edges],
        given = [...t.givenV, ...t.givenE];
      let first = true;
      p.triInputs = vals.map((v) => str(v));
      vals.forEach((v, k) => {
        if (!given[k] && w && first) {
          p.triInputs[k] = WRONG;
          first = false;
        }
      });
      p.check();
    },
    pyramid: (e, w) => {
      const py = e.pyramid;
      let first = true;
      py.rows.forEach((row, r) =>
        row.forEach((val, c) => {
          if (py.given[r][c]) return;
          p.pyramidInputs[p.pyramidFlatIdx(r, c)] = w && first ? WRONG : str(val);
          first = false;
        })
      );
      p.check();
    },
    'true-false': (e, w) => {
      p.tfInputs = (e.statements || []).map((s, k) => (w && k === 0 ? !s.answer : s.answer));
      p.check();
    },
    compare: (e, w) => {
      p.cmpInputs = (e.comparisons || []).map((c, k) => (w && k === 0 ? (c.answer === '<' ? '>' : '<') : c.answer));
      p.check();
    },
    seq: (e, w) => {
      const s = e.sequence || e.bounding || e.convert || e.forms || e.opTri;
      const ans = s.answers || s.items.filter((it) => it.blank).map((it) => it.answer);
      p.seqInputs = spoil(ans, w);
      p.check();
    },
    'calc-chain': (e, w) => {
      p.ccInputs = spoil(
        (e.chain?.steps || []).map((s) => s.answer),
        w
      );
      p.check();
    },
    'decimal-triple': (e, w) => {
      const KEYS = ['dizaines', 'unites', 'dixiemes', 'centiemes', 'milliemes'];
      const d = { fracNum: String(e.dtFrac?.num), fracDen: String(e.dtFrac?.den), decimal: String(e.dtDecimal) };
      (e.dtPlaces || []).forEach((v, k) => v !== null && (d[KEYS[k]] = str(v)));
      if (w) d[e.dtGiven === 'decimal' ? 'fracNum' : 'decimal'] = WRONG;
      p.dtInputs = d;
      p.check();
    },
    decomp: (e, w) => {
      p.decompInputs = spoil(
        (e.decomp?.parts || []).filter((x) => !x.comma).map((x) => x.answer),
        w
      );
      p.check();
    },
    'compare-solutions': (e, w) => {
      p.csSelected = w ? 1 - e.correctSolution : e.correctSolution;
      p.check();
    },
    'error-analysis': (e, w) => {
      p.eaStepSelected = e.wrongStep;
      p.eaCorrection = w ? WRONG : str(e.correction);
      p.check();
    },
    estimation: (e, w) => {
      p.estInput = str((e.estAnswers || [])[0]);
      p.userInput = w ? WRONG : str(e.answers[0]);
      p.check();
    },
    'fact-family': (e, w) => {
      p.ffInputs = spoil(
        (e.ffEquations || []).map((q) => q.answer),
        w
      );
      p.check();
    },
    'multi-question': (e, w) => {
      e.mqQuestions.forEach((q, k) => {
        p.mqInputs[k] = w && k === 0 ? WRONG : str(q.answer);
        p.mqCheck(k);
      });
    },
    'inverse-problem': (e, w) => {
      const ans = [e.ipBase.answer, ...e.ipInverses.map((x) => x.answer)];
      ans.forEach((a, k) => {
        p.ipInputs[k] = w && k === 0 ? WRONG : str(a);
        p.ipCheck(k);
      });
    },
    'guided-problem': (e, w) => {
      if (w) return 'no-wrong';
      for (const step of e.gpSteps || []) {
        if (step.tokens) p.gpAdvance();
        else if (step.choices) {
          if (!step.choices.some((c) => norm(c) === norm(step.answers[0])))
            throw new Error(`step answer "${step.answers[0]}" not among its choices`);
          p.gpAdvance();
        } else {
          p.gpInput = str(step.answers[0]);
          p.gpCheckInput();
        }
      }
    },
    'fraction-check': (e, w) => {
      const [n, d] = String(e.answers[0]).split('/');
      p.rfInputs = [w ? WRONG : n, d];
      p.check();
    },
    'coordinate-grid': (e, w) => {
      const [x, y] = String(e.answers[0]).split(',');
      if (e.cg?.mode === 'place') {
        p.cgPoint = { x: Number(x) + (w ? 1 : 0), y: Number(y) };
        return p.cgCheck();
      }
      p.cgInputs = [w ? WRONG : x.trim(), y.trim()];
      p.check();
    },
    'number-line': (e, w) => {
      if (e.nl?.mode === 'place' || e.nl?.mode === 'estimate') {
        p.nlVal = w ? -987654 : toNum(e.answers[0]);
        return p.nlCheck();
      }
      return S.input(e, w);
    },
    clock: (e, w) => {
      if (e.clockMode !== 'set') return S.input(e, w);
      p.clkH = e.hour % 12 || 12;
      p.clkM = (e.minute + (w ? 5 : 0)) % 60;
      p.check();
    },
    // Fields computed by jumpLine() in player.js (jlView): the solver reads them back from there
    'jump-line': (e, w) => {
      p.jlInputs = spoil(
        p.jlView.fields.map((f) => f.answer),
        w
      );
      p.check();
    },
    // Fields computed by fractionOp() in player.js (foView)
    'fraction-op': (e, w) => {
      p.foInputs = spoil(
        p.foView.fields.map((f) => f.answer),
        w
      );
      p.check();
    },
    'broken-calc': (e, w) => {
      // Type the shipped solution on the keys; wrong: the second number plus one when its digits work
      const [a, op, b] = e.calc.solution;
      const type = (n) =>
        String(n)
          .split('')
          .forEach((d) => p.calcKey(d));
      p.calcKey('C');
      type(a);
      p.calcKey(op);
      const wrong = [b + 1, b + 2, b + 3].find(
        (x) =>
          !String(x)
            .split('')
            .some((d) => e.calc.broken.includes(d))
      );
      if (w && wrong == null) return 'no-wrong';
      type(w ? wrong : b);
      p.calcKey('=');
      if (!w && p.calcResult !== e.calc.target) throw new Error(`typed ${a} ${op} ${b}, display ${p.calcResult}`);
    },
    'story-steps': (e, w) => {
      // Every stage in turn: tap the right choice / type the answer; wrong: the first stage's other choice
      const stages = e.ss.stages;
      if (w) {
        const a = stages[0].ask;
        if (a.kind === 'choice') return p.ssTap((a.answer + 1) % a.choices.length);
        if (a.kind === 'multi' || a.kind === 'order') {
          // multi: every choice but one right one (or all of them); order: the right cards reversed
          const pick = a.kind === 'order' ? [...a.answer].reverse() : a.choices.map((_, i) => i);
          for (const i of pick) p.ssToggle(i);
          return p.check();
        }
        if (a.kind === 'build') {
          // the pills in the tray order: never one of the sentences accepted
          const t = (k) => a.answers.includes(k);
          a.pills.forEach((_, i) => p.ssBuild(i));
          if (t(p.ssBuiltText)) return 'no-wrong';
          return p.check();
        }
        if (a.kind === 'diagram') {
          // the right boxes, the wrong sign
          for (const key of ['start', 'change', 'end']) {
            p.ssTapChip(p.ssChips.findIndex((c) => c.at === null && c.v === str(a.slots[key])));
            p.ssTapSlot(key);
          }
          p.ssSign = a.sign === '+' ? '−' : '+';
          return p.check();
        }
        p.ssInput = WRONG;
        return p.check();
      }
      for (const st of stages) {
        if (st.ask.kind === 'choice') p.ssTap(st.ask.answer);
        else if (st.ask.kind === 'multi' || st.ask.kind === 'order') {
          for (const i of st.ask.answer) p.ssToggle(i);
          p.check();
        } else if (st.ask.kind === 'build') {
          // the first sentence accepted, pill by pill (depth first: « Léa » may start « Léa et Tom »)
          const want = st.ask.answers[0];
          const dfs = (seq) => {
            p.ssBuilt = seq;
            const t = p.ssBuiltText;
            if (t === want) return true;
            // « que Aya » is glued to « qu’Aya » only once the name is there: compare unglued
            const raw = (x) => x.replace(/qu’/g, 'que ');
            if (seq.length && !raw(want).startsWith(`${raw(t)} `)) return false;
            return st.ask.pills.some((_, j) => !seq.includes(j) && dfs([...seq, j]));
          };
          if (!dfs([])) throw new Error(`no pills make « ${want} »`);
          p.check();
        } else if (st.ask.kind === 'diagram') {
          for (const key of ['start', 'change', 'end']) {
            p.ssTapChip(p.ssChips.findIndex((c) => c.at === null && c.v === str(st.ask.slots[key])));
            p.ssTapSlot(key);
          }
          p.ssSign = st.ask.sign;
          p.check();
        } else {
          p.ssInput = str(st.ask.answer);
          p.check();
        }
      }
    },
    'report-cotes': (e, w) => {
      // carry every side of every figure, then the answer (wrong: another letter, or the perimeter + 1)
      e.rc.figs.forEach((f, i) => f.pts.forEach((_, s) => p.rcSide(i, s)));
      if (e.rc.mode === 'comparer') {
        const other = ['A', 'B', '='].find((x) => x !== e.rc.answer);
        return p.rcChoose(w ? other : e.rc.answer);
      }
      p.rcInput = str(w ? Number(e.rc.answer) + 1 : e.rc.answer);
      p.check();
    },
    'dice-game': (e, w) => {
      // Play a whole round: roll, close a group making the dice (fewest tiles), stop when none does.
      // Wrong: « je ne peux plus » on the first roll — tiles 1…n can always make it, so it is refused
      p.dgRoll();
      if (w) return p.dgStop();
      for (let k = 0; k < 40 && !p.dgOver; k++) {
        if (!p.dgDice.length) p.dgRoll();
        const move = p.dgMove;
        if (!move) p.dgStop();
        else for (const n of move) p.dgTap(n);
      }
    },
    'hundred-board': (e, w) => {
      // find: tap the target (wrong: a number next to it); color: the pattern (wrong: one missing);
      // fill: type each blank (wrong: one more)
      const hb = e.hb;
      if (hb.mode === 'find') p.hbPick = w ? (hb.target === hb.start ? hb.target + 1 : hb.target - 1) : hb.target;
      else if (hb.mode === 'color') p.hbColored = w ? hb.answer.slice(1) : [...hb.answer];
      else p.hbInputs = hb.blanks.map((n) => String(w ? n + 1 : n));
      p.check();
    },
    'target-blocks': (e, w) => {
      // Put every tile at its place in the shipped solution (decoys stay in the tray); wrong: all in the tray
      p.tbAt = w ? e.tb.tiles.map(() => null) : e.tb.solution.map((at) => at && [...at]);
      p.check();
    },
    'strategy-game': (e, w) => {
      // Play the winning move every time (the computer answers at once); wrong: the worst move, which
      // loses against a computer that never errs — no wrong variant against one that may
      const { total, moves, misere, smart } = e.sg;
      if (w && smart < 1) return 'no-wrong';
      const win = [!!misere];
      for (let r = 1; r <= total; r++) win[r] = moves.some((m) => m <= r && !win[r - m]);
      p._sgFast = true;
      if (p.sgTurn === 'ordi') p._sgComputer();
      while (p.sgTurn === 'eleve') {
        const legal = moves.filter((m) => m <= p.sgLeft);
        const good = legal.filter((m) => !win[p.sgLeft - m]);
        const bad = legal.filter((m) => win[p.sgLeft - m]);
        p.sgPlay(w ? (bad[0] ?? legal[0]) : good[0]);
      }
      if (w) p.check();
      else if (p.sgWinner !== 'eleve') throw new Error(`lost the game: ${JSON.stringify(p.sgLog)}`);
    },
    tangram: (e, w) => {
      // Put every piece on its place in the shipped solution; wrong: leave the first one in the tray
      p.tgAt = e.tg.pieces.map((q, k) => (w && k === 0 ? q.start : q.sol));
      p.check();
    },
    picross: (e, w) => {
      // Colour the picture cell by cell (keyboard path); wrong: leave its first coloured cell empty
      const cells = e.px.picture.join('').split('');
      const skip = cells.indexOf('#');
      p.pxMode = 1;
      cells.forEach((c, i) => c === '#' && !(w && i === skip) && p.pxKey(i));
      if (w) p.check();
    },
    'compte-est-bon': (e, w) => {
      // Play the shipped solution step by step (tile values → the first unused tile with that value);
      // wrong (useAll): stop one step short — the target is then never alone. Otherwise there is no wrong move.
      const play = (a, op, b) => {
        const at = (v, not) => p.cebTiles.findIndex((t, k) => !t.used && t.v === v && k !== not);
        const i = at(a);
        p.cebTap(i);
        p.cebPickOp(op);
        p.cebTap(at(b, i));
      };
      if (w && !e.ceb.useAll) return 'no-wrong';
      const steps = w ? e.ceb.solution.slice(0, -1) : e.ceb.solution;
      steps.forEach(([a, op, b]) => play(a, op, b));
      if (w) p.check();
    },
    // decimal-blocks: the result row's pieces and the number, from decimalBlocks() in player.js (dbkView);
    // wrong: one piece too many in the last column
    'decimal-blocks': (e, w) => {
      const v = p.dbkView;
      p.dbkCounts = v.r.map((d, i) => (w && i === v.r.length - 1 ? d + 1 : d));
      p.dbkInput = v.answer;
      p.check();
    },
    // manipulations.js — glisse-nombre: slide the digits (or put the comma after the unit asked), then the 0s
    // the table asks for; wrong: one column too far
    'glisse-nombre': (e, w) => {
      const gn = e.gn;
      if (gn.mode === 'glisse') {
        const pw = gn.op.replace(/\D/g, '').length - 1;
        p.gnShift = (gn.op.startsWith('×') ? -pw : pw) + (w ? (gn.op.startsWith('×') ? 1 : -1) : 0);
      } else p.gnComma = gn.cols.indexOf(gn.to) + (w ? (gn.cols.indexOf(gn.to) > 0 ? -1 : 1) : 0);
      p.gnZeros = [];
      p.gnZeros = p.gnView.read.gaps;
      p.check();
    },
    // partage: q on each plate (or q boxes), then q and r; wrong: one more each
    partage: (e, w) => {
      const pa = e.pa;
      const by = pa.mode === 'groupes' ? pa.k : pa.n;
      const q = Math.floor(pa.total / by),
        r = pa.total % by;
      if (pa.mode === 'groupes') p.paBoxes = q;
      else p.paPlates = Array.from({ length: pa.n }, () => q);
      p.paInputs = [String(w ? q + 1 : q), String(r)];
      p.check();
    },
    // array-grid: the rectangle asked (area: the first that fits) and its product; wrong: rows and columns swapped
    // (build), or a product one off
    'array-grid': (e, w) => {
      const ag = e.ag;
      if (ag.mode === 'area') {
        let rc = null;
        for (let r = 2; r <= ag.R && !rc; r++) for (let c = 2; c <= ag.C; c++) if (r * c === ag.area) rc = [r, c];
        [p.agR, p.agC] = w ? [1, ag.area <= ag.C ? ag.area : 1] : rc;
        return p.check();
      }
      if (ag.mode === 'build') [p.agR, p.agC] = [ag.rows, ag.cols];
      p.agInput = String(ag.rows * ag.cols + (w ? 1 : 0));
      p.check();
    },
    // balance: masses from the heaviest that still fit, then the mass; wrong: one gram more written
    balance: (e, w) => {
      const bl = e.bl;
      let left = bl.mass;
      const on = [];
      bl.weights
        .map((m, i) => [m, i])
        .sort((x, y) => y[0] - x[0])
        .forEach(([m, i]) => m <= left && (on.push(i), (left -= m)));
      if (left) throw new Error(`balance: ${bl.mass} g cannot be made`);
      p.blOn = on;
      p.blInput = String(bl.mass + (w ? 1 : 0));
      p.check();
    },
    // prop-table: every blank cell and every « ? » arrow; wrong: the first cell one off
    'prop-table': (e, w) => {
      const pr = e.pr;
      const keys = Object.keys(pr.answers);
      p.prVals = Object.fromEntries(keys.map((k, i) => [k, w && !i ? pr.answers[k] + '1' : pr.answers[k]]));
      const ops = {};
      pr.arrows.forEach((a, i) => a.blank && (ops[i] = a.op));
      if (pr.coef && pr.coef.blank) ops.coef = pr.coef.op;
      p.prOps = ops;
      p.check();
    },
    'ten-frame': (e, w) => {
      // Tokens from the first cell on (the first box fills first); wrong: one token too many / too few
      const { target, frames = 1 } = e.tf;
      const n = w ? (target < 10 * frames ? target + 1 : target - 1) : target;
      p.tfCells = Array.from({ length: 10 * frames }, (_, i) => (i < n ? 2 : 0));
      p.check();
    },
    memory: (e, w) => {
      // Turn each pair's two cards; wrong: two cards of different pairs
      const at = (k) => p.memDeck.map((c, i) => (c.pair === k ? i : -1)).filter((i) => i >= 0);
      if (w) {
        p.memFlip(at(0)[0]);
        p.memFlip(at(1)[0]);
        if (p.memFound.length) throw new Error('two cards of different pairs kept as a pair');
        return;
      }
      e.mem.pairs.forEach((_, k) => at(k).forEach((i) => p.memFlip(i)));
    },
    'money-pay': (e, w) => {
      // Greedy with the coins offered: the fewest pieces (euro denominations)
      let left = e.mp.amount;
      const coins = [...e.mp.coins].sort((a, b) => b - a);
      const picked = [];
      for (const c of coins)
        while (left >= c) {
          picked.push(c);
          left -= c;
        }
      // Wrong: one coin too many
      p.mpPicked = w ? [...picked, coins[coins.length - 1]] : picked;
      p.check();
    },
    'think-board': (e, w) => {
      p.tbStory = e.tbStoryKeyword || '';
      return S.input(e, w);
    },
    // number-check, problem, clock, fraction, base-10, ruler, bar-model, emoji-equations…
    input: (e, w) => {
      if (p.trouInputs.length > 0) {
        const n = p.trouInputs.length;
        p.trouInputs = spoil(n === 1 ? [e.answers[0]] : e.answers.slice(0, n), w);
      } else p.userInput = w ? WRONG : str(e.answers[0]);
      p.check();
    },
  };
  S['compare-expressions'] = S.compare;
  for (const t of ['sequence', 'bounding', 'convert', 'number-forms', 'op-triangle']) S[t] = S.seq;
  for (const t of ['number-check', 'problem', 'fraction', 'base-10', 'ruler', 'thermometer']) S[t] = S.input;
  for (const t of ['bar-model', 'emoji-equations', 'count-objects', 'column-op']) S[t] = S.input;
  // Bar model built by the pupil: each box gets its chip (wrong: first the boxes in reverse order, which
  // must be refused), then the answer is typed
  S['bar-model'] = (e, w) => {
    if (e.bmBuild) {
      const cells = e.bmBuild.rows.flatMap((r) => r.cells);
      const place = (order) => {
        const used = new Set();
        cells.forEach((c, k) => {
          const i = p.bmChips.findIndex((ch, j) => !used.has(j) && ch.v === order[k].want);
          used.add(i);
          p.bmTapChip(i);
          p.bmTapCell(c.key);
        });
        p.check();
      };
      if (w) {
        place([...cells].reverse());
        if (p.bmBuilt) throw new Error('a model with the boxes reversed was accepted');
      }
      place(cells);
      if (!p.bmBuilt) throw new Error(`right model refused: ${p.bmHint}`);
    }
    return S.input(e, w);
  };

  // Enter checks one field alone (enterField / _fieldOk): with the right answers in, none may be judged wrong
  const FIELDS = { 'fill-table': 'tableInputs', 'calc-chain': 'ccInputs', decomp: 'decompInputs' };
  Object.assign(FIELDS, { 'fact-family': 'ffInputs', 'tri-arith': 'triInputs', pyramid: 'pyramidInputs' });
  Object.assign(FIELDS, { 'coordinate-grid': 'cgInputs', 'fraction-check': 'rfInputs', 'decimal-triple': 'dtInputs' });
  FIELDS['jump-line'] = 'jlInputs';
  FIELDS['fraction-op'] = 'foInputs';
  FIELDS['hundred-board'] = 'hbInputs';
  for (const t of ['sequence', 'bounding', 'convert', 'number-forms', 'op-triangle']) FIELDS[t] = 'seqInputs';
  const wrongFields = (t) => {
    if (t === 'estimation') return ['est', 'exact'].filter((k) => p._fieldOk(k) === false);
    const vals = p[FIELDS[t] || 'trouInputs'] || [];
    return Object.keys(vals)
      .filter((k) => String(vals[k] ?? '').trim())
      .map((k) => (Array.isArray(vals) ? Number(k) : k))
      .filter((k) => p._fieldOk(k) === false);
  };

  const out = { total: p.exercises.length, solved: 0, failed: [], acceptedWrong: [], unsupported: [] };
  for (let i = 0; i < p.exercises.length; i++) {
    setup(i);
    const e = p.cur,
      t = e.type || 'number-check',
      solver = S[t];
    const tag = `#${i + 1} (${t})`;
    if (!solver) {
      out.unsupported.push(t);
      continue;
    }
    try {
      const r = solver(e, true);
      if (r !== 'no-wrong' && p.solvedFlags[i]) out.acceptedWrong.push(tag);
      setup(i);
      p.solvedFlags[i] = false;
      const check = p.check;
      let badFields = [];
      p.check = () => {
        badFields = wrongFields(t);
        return check.call(p);
      };
      try {
        solver(e, false);
      } finally {
        p.check = check;
      }
      if (p.solvedFlags[i]) out.solved++;
      else out.failed.push(`${tag} correct answer refused`);
      if (badFields.length) out.failed.push(`${tag} right field(s) ${badFields.join(', ')} judged wrong on Enter`);
    } catch (err) {
      out.failed.push(`${tag} ${err.message}`);
    }
  }
  return out;
}

for (const { label, url } of PAGES) {
  test(`${label} — solvable`, async ({ page }) => {
    await page.goto(url);
    await waitForAlpine(page);
    const first = await page.evaluate(solveAll);
    if (!first) return; // not a series player page (défis use the timed player)

    // Generated series: a bug may only show on some draws — solve GEN_ROUNDS fresh draws
    const generated = await page.evaluate(() =>
      window.Alpine.$data(document.querySelector('[x-data^="seriesPlayer"]')).exercises.some((e) => e._gen)
    );
    const r = {
      failed: [...first.failed],
      acceptedWrong: [...first.acceptedWrong],
      unsupported: [...first.unsupported],
    };
    for (let round = 2; generated && round <= GEN_ROUNDS; round++) {
      await page.evaluate(() =>
        window.Alpine.$data(document.querySelector('[x-data^="seriesPlayer"]')).regenerateAll()
      );
      const next = await page.evaluate(solveAll);
      r.failed.push(...next.failed.map((f) => `draw ${round}: ${f}`));
      r.acceptedWrong.push(...next.acceptedWrong.map((f) => `draw ${round}: ${f}`));
      r.unsupported.push(...next.unsupported);
    }

    if (r.unsupported.length) {
      test.info().annotations.push({ type: 'unsupported', description: [...new Set(r.unsupported)].join(', ') });
      mkdirSync(COVERAGE_DIR, { recursive: true });
      writeFileSync(join(COVERAGE_DIR, label.replace('/', '__') + '.json'), JSON.stringify(r.unsupported));
    }
    const issues = [...r.failed, ...r.acceptedWrong.map((t) => `${t} wrong answer accepted`)];
    expect(issues, `Solvability issues on ${url}:\n  • ${issues.join('\n  • ')}`).toEqual([]);
  });
}
