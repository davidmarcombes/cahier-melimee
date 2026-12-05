/**
 * adminReport.js — build-time enrichment data for the admin dashboard (devMode only).
 * Per-series human status, « MV » (machine verified) and review risk, from
 * scripts/lib/review-queue.js. Lists the series on disk, so renamed ids never linger.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { reviewRows } = require('../../scripts/lib/review-queue.js');

const ROOT = path.resolve(__dirname, '../..');
const MV_RANK = { fail: 0, pending: 1, skip: 2, partial: 3, ok: 4 };

// When each series' index.yaml was first committed (git log, newest first: keep the last date seen).
// Renamed folders count from the rename (--no-renames).
function gitAddDates() {
  const dates = {};
  try {
    const out = execFileSync(
      'git',
      ['log', '--no-renames', '--diff-filter=A', '--name-only', '--format=@%aI', '--', 'src/fr/*index.yaml'],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }
    );
    let at = '';
    for (const line of out.split('\n')) {
      if (line.startsWith('@')) at = line.slice(1);
      else if (line) dates[line] = at;
    }
  } catch {
    /* no git: file dates only */
  }
  return dates;
}

// Created = earliest of the git add date and the file's birth time (mtime when the filesystem has none).
// Git keeps no file dates, so a fresh clone only has the commit date; an uncommitted series only the file date.
function createdOf(rel, gitDates) {
  const git = gitDates[rel] ? new Date(gitDates[rel]) : null;
  let file = null;
  try {
    const st = fs.statSync(path.join(ROOT, rel));
    file = st.birthtimeMs ? st.birthtime : st.mtime;
  } catch {
    /* listed but gone */
  }
  const d = git && file ? (git < file ? git : file) : git || file;
  if (!d) return { created: '', committed: false };
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
  return { created: local.slice(0, 10) + ' ' + local.slice(11, 16), committed: !!git };
}

module.exports = function () {
  const gitDates = gitAddDates();
  return reviewRows().map((r) => {
    const h = r.human;
    const relPath = r.dir.replace(/^src\//, '');
    const { created, committed } = createdOf(path.posix.join('src', relPath, 'index.yaml'), gitDates);
    return {
      created,
      committed,
      id: r.id,
      path: relPath,
      absPath: path.join(ROOT, 'src', relPath, 'index.yaml').replace(/\\/g, '/'),
      humanStatus: h.status,
      humanStale: h.stale,
      humanCoverage: `${h.validated}/${h.total}`,
      humanDate: h.validatedAt ? h.validatedAt.slice(0, 10) : '',
      mvStatus: r.mv.status,
      mvLabel: r.mv.label,
      mvTitle: r.mv.title,
      mvRank: MV_RANK[r.mv.status],
      risk: r.risk,
      riskReasons: r.reasons.map((x) => `+${x.points} ${x.why}`),
    };
  });
};
