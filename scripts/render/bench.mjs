// Test bench: one part drawn at random each build, next to a log of the latest real commits.
import { ago, cropMarks, esc, fmt, fontFaces, svgShell, truncate, wrap } from '../lib/kit.mjs';
import { PART, PARTS } from '../content.mjs';

const W = 1000;
const H = 372;

export function renderBench({ t, data, build }) {
  const { uut, now } = build;
  const props = [
    ['Language', uut.language],
    ['Commits', fmt(uut.commits)],
    ['Last push', `${ago(uut.pushedAt, now)} ago`],
    ['Stars', fmt(uut.stars)],
  ]
    .map(([l, v], i) => {
      const x = 48 + (i % 2) * 220;
      const y = 226 + Math.floor(i / 2) * 48;
      return `<text x="${x}" y="${y}" class="lbl">${l}</text><text x="${x}" y="${y + 22}" class="val">${esc(v)}</text>`;
    })
    .join('');
  const blurb = wrap(uut.blurb, 52, 2)
    .map((l, i) => `<text x="48" y="${168 + i * 22}" class="blurb">${esc(l)}</text>`)
    .join('');

  const log = data.repos
    .filter((r) => r.lastCommit && r.name !== data.login)
    .sort((a, b) => new Date(b.lastCommit.committedDate) - new Date(a.lastCommit.committedDate))
    .slice(0, 6)
    .map((r, i) => {
      const y = 104 + i * 40;
      return `<g>
  <rect x="562" y="${y - 8}" width="7" height="7" rx="1" fill="${i === 0 ? t.pad : t.faint}"/>
  <text x="582" y="${y}" class="repo">${esc(truncate(r.name, 26))}</text>
  <text x="${W - 48}" y="${y}" class="ago" text-anchor="end">${ago(r.lastCommit.committedDate, now)} ago</text>
  <text x="582" y="${y + 17}" class="msg">${esc(truncate(r.lastCommit.messageHeadline, 44))}</text>
</g>`;
    })
    .join('\n');

  const style = `
${fontFaces('mono', 'monoBold', 'sansBold')}
.eye{font-size:13px;font-weight:700;fill:${t.ink}}
.band{font-size:12px;fill:${t.dim}}
.name{font-size:44px;font-weight:700;fill:${t.ink};letter-spacing:-1.5px}
.blurb{font-size:14px;fill:${t.dim}}
.lbl{font-size:12px;fill:${t.dim}}
.val{font-size:17px;font-weight:700;fill:${t.ink}}
.repo{font-size:14px;font-weight:700;fill:${t.ink}}
.ago{font-size:12px;fill:${t.dim}}
.msg{font-size:12.5px;fill:${t.dim}}
`;

  const body = `
${cropMarks(16, 16, W - 32, H - 32, t.faint)}
<rect x="32" y="32" width="${500 - 32}" height="${H - 64}" fill="${t.panel}" stroke="${t.rule}"/>
<text x="48" y="62" class="eye">Unit under test</text>
<text x="484" y="62" class="band" text-anchor="end">${PART}-${uut.code}</text>
<line x1="48" y1="76" x2="484" y2="76" stroke="${t.ruleSoft}"/>
<text x="46" y="132" class="sans name">${esc(uut.repo)}</text>
${blurb}
${props}
<text x="48" y="${H - 48}" class="lbl">Drawn at random from ${PARTS.length} parts. Result: pass.</text>

<text x="562" y="62" class="eye">Bench log</text>
<text x="${W - 48}" y="62" class="band" text-anchor="end">Latest public commits</text>
<line x1="562" y1="76" x2="${W - 48}" y2="76" stroke="${t.ruleSoft}"/>
${log}
`;

  return svgShell({
    width: W,
    height: H,
    t,
    title: `Unit under test: ${uut.repo}`,
    desc: `This build's featured project is ${uut.repo}: ${uut.blurb} Written in ${uut.language}, ${uut.commits} commits, last pushed ${ago(uut.pushedAt, now)} ago. Beside it, a log of the latest public commits across repositories.`,
    style,
    body,
  });
}
