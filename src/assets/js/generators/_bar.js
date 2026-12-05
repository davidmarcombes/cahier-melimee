/**
 * Bar models — the drawing (genBarModelSvg) and the boxes the pupil fills (barModelBuild, bm.build).
 * Used by the build (.eleventy.js, static bar-model exercises) and by generators (problemes.js).
 * Browser: window.BarModel (loaded with generators/problemes.js) · Node: module.exports
 */
(function (root) {
  // ── Bar Model SVG generator ──────────────────────────────────────────────────
  function genBarModelSvg(bm) {
    const W = 360,
      PX = 20,
      BAR_H = 42,
      GAP = 12;
    const F = 'font-family="system-ui,sans-serif"';
    const ans = String(bm.answer ?? '');
    // "1 250" → 1250 (parseFloat stops at the space)
    const num = (v) => parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));

    if (bm.mode === 'part-whole') {
      const wholeIsUnk = String(bm.whole) === '?';
      const wholeNum = wholeIsUnk ? num(ans) : num(bm.whole);
      const parts = (bm.parts || []).map((p) => ({
        isUnk: String(p) === '?',
        val: String(p) === '?' ? num(ans) : num(p),
        label: String(p).replace('.', ','),
      }));
      const hasPartLabels = bm.partLabels && bm.partLabels.length;
      const PY = 26;
      const SVG_H = PY + BAR_H + GAP + BAR_H + (hasPartLabels ? 22 : 10) + PY;
      let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W + PX * 2} ${SVG_H}" role="img">`;
      if (bm.wholeLabel) s += `<text x="${PX}" y="14" font-size="11" fill="var(--cs)" ${F}>${bm.wholeLabel}</text>`;
      // Whole bar
      s += `<rect x="${PX}" y="${PY}" width="${W}" height="${BAR_H}" rx="5" fill="var(--p)" fill-opacity="0.2" stroke="var(--p)" stroke-width="2"/>`;
      s += `<text x="${PX + W / 2}" y="${PY + BAR_H / 2 + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="var(--p)" ${F}>${wholeIsUnk ? '?' : String(bm.whole)}</text>`;
      // Parts
      const y2 = PY + BAR_H + GAP;
      const STROKES = ['var(--a)', 'var(--green)', 'var(--purple)'];
      // Space between two parts; the outer edges stay aligned with the whole bar
      const HGAP = 10;
      let x = PX;
      for (let i = 0; i < parts.length; i++) {
        const pw = Math.max(4, (parts[i].val / wholeNum) * W);
        const stroke = parts[i].isUnk ? 'var(--cs)' : STROKES[i % STROKES.length];
        const fill = parts[i].isUnk ? 'var(--sc)' : stroke;
        const fillOp = parts[i].isUnk ? '1' : '0.2';
        const dash = parts[i].isUnk ? ' stroke-dasharray="6,4"' : '';
        const rx = x + (i > 0 ? HGAP / 2 : 0);
        const rw = Math.max(4, pw - (i > 0 ? HGAP / 2 : 0) - (i < parts.length - 1 ? HGAP / 2 : 0));
        s += `<rect x="${rx}" y="${y2}" width="${rw}" height="${BAR_H}" rx="4" fill="${fill}" fill-opacity="${fillOp}" stroke="${stroke}" stroke-width="2"${dash}/>`;
        const tSize = parts[i].isUnk ? 22 : 15;
        s += `<text x="${rx + rw / 2}" y="${y2 + BAR_H / 2 + 6}" text-anchor="middle" font-size="${tSize}" font-weight="700" fill="${parts[i].isUnk ? 'var(--cs)' : stroke}" ${F}>${parts[i].label}</text>`;
        if (hasPartLabels && bm.partLabels[i])
          s += `<text x="${rx + rw / 2}" y="${y2 + BAR_H + 16}" text-anchor="middle" font-size="10" fill="var(--cs)" ${F}>${bm.partLabels[i]}</text>`;
        x += pw;
      }
      s += '</svg>';
      return s;
    }

    if (bm.mode === 'comparison') {
      const refNum = String(bm.ref) === '?' ? num(ans) : num(bm.ref);
      const compIsUnk = String(bm.compared) === '?';
      const compNum = compIsUnk ? num(ans) : num(bm.compared);
      const maxNum = Math.max(refNum, compNum);
      const refW = (refNum / maxNum) * W;
      const compW = (compNum / maxNum) * W;
      const PY = 26;
      const comparisonGap = 30;
      const diffH = Math.abs(refW - compW) > 10 ? 26 : 0;
      const SVG_H = PY + BAR_H + comparisonGap + BAR_H + diffH + PY;
      let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W + PX * 2} ${SVG_H}" role="img">`;
      const y1 = PY,
        y2 = PY + BAR_H + comparisonGap;
      if (bm.refLabel) s += `<text x="${PX}" y="${y1 - 6}" font-size="11" fill="var(--cs)" ${F}>${bm.refLabel}</text>`;
      if (bm.compLabel)
        s += `<text x="${PX}" y="${y2 - 6}" font-size="11" fill="var(--cs)" ${F}>${bm.compLabel}</text>`;
      // Ref bar
      s += `<rect x="${PX}" y="${y1}" width="${refW}" height="${BAR_H}" rx="5" fill="var(--p)" fill-opacity="0.2" stroke="var(--p)" stroke-width="2"/>`;
      s += `<text x="${PX + refW / 2}" y="${y1 + BAR_H / 2 + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="var(--p)" ${F}>${bm.ref}</text>`;
      // Compared bar
      const cStroke = compIsUnk ? 'var(--cs)' : 'var(--a)';
      const cFill = compIsUnk ? 'var(--sc)' : 'var(--a)';
      const cDash = compIsUnk ? ' stroke-dasharray="6,4"' : '';
      s += `<rect x="${PX}" y="${y2}" width="${compW}" height="${BAR_H}" rx="5" fill="${cFill}" fill-opacity="${compIsUnk ? '1' : '0.2'}" stroke="${cStroke}" stroke-width="2"${cDash}/>`;
      s += `<text x="${PX + compW / 2}" y="${y2 + BAR_H / 2 + 6}" text-anchor="middle" font-size="${compIsUnk ? 22 : 16}" font-weight="700" fill="${cStroke}" ${F}>${bm.compared}</text>`;
      // Difference bracket
      if (diffH > 0) {
        const minW = Math.min(refW, compW),
          maxW = Math.max(refW, compW);
        const by = y2 + BAR_H + 6;
        s += `<line x1="${PX + minW}" y1="${by}" x2="${PX + maxW}" y2="${by}" stroke="var(--cs)" stroke-width="1.5"/>`;
        s += `<line x1="${PX + minW}" y1="${by - 4}" x2="${PX + minW}" y2="${by + 4}" stroke="var(--cs)" stroke-width="1.5"/>`;
        s += `<line x1="${PX + maxW}" y1="${by - 4}" x2="${PX + maxW}" y2="${by + 4}" stroke="var(--cs)" stroke-width="1.5"/>`;
        const dl = bm.diffLabel || (bm.diff !== undefined ? String(bm.diff) : '?');
        s += `<text x="${PX + (minW + maxW) / 2}" y="${by + 16}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--cs)" ${F}>${dl}</text>`;
      }
      s += '</svg>';
      return s;
    }
    return '';
  }

  // ── Bar model built by the pupil (bm.build) ──────────────────────────────────
  // Rows of boxes drawn to scale (w: % of the longest bar); the pupil puts each chip — the numbers of
  // the statement, the « ? », and `extra` numbers that are not used — in a box. Comparison: the dashed
  // box after the shorter bar is the gap.
  function barModelBuild(bm) {
    const num = (v) => parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
    const val = (v) => (String(v) === '?' ? num(bm.answer) : num(v));
    const pct = (v, of) => Math.round((v / of) * 1000) / 10;
    let rows;
    if (bm.mode === 'part-whole') {
      const whole = val(bm.whole);
      rows = [
        { label: bm.wholeLabel || '', cells: [{ key: 'whole', want: String(bm.whole), w: 100 }] },
        {
          label: '',
          cells: bm.parts.map((p, i) => ({
            key: 'p' + i,
            want: String(p),
            w: pct(val(p), whole),
            name: (bm.partLabels || [])[i] || '',
          })),
        },
      ];
    } else {
      const ref = val(bm.ref),
        comp = val(bm.compared),
        top = Math.max(ref, comp);
      const diff = bm.diff !== undefined ? String(bm.diff) : '?';
      const bar = (key, v, label) => {
        const cells = [{ key, want: String(bm[key]), w: pct(v, top) }];
        if (v < top) cells.push({ key: 'diff', want: diff, w: pct(top - v, top), dashed: true });
        return { label: label || '', cells };
      };
      rows = [bar('ref', ref, bm.refLabel), bar('compared', comp, bm.compLabel)];
    }
    const wants = rows.flatMap((r) => r.cells.map((c) => c.want));
    return { mode: bm.mode, rows, chips: [...wants, ...(bm.extra || []).map(String)] };
  }

  const api = { genBarModelSvg, barModelBuild };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BarModel = api;
})(typeof window !== 'undefined' ? window : globalThis);
