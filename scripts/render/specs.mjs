// "Electrical characteristics": twelve months of public activity as a datasheet table, plus Figure 1.
import { cropMarks, esc, fmt, fontFaces, monthAbbr, stamp, svgShell } from '../lib/kit.mjs';

const W = 1000;
const H = 624;

export function renderSpecs({ t, data }) {
  const peakDate = stamp(new Date(`${data.peakDay.date}T00:00:00Z`));
  const rows = [
    ['Contribution rate', ['λ', 'c'], 'per full week, 52 wk', data.weekMin, data.weekMedian, data.weekMax, 'ev/wk'],
    ['Total contributions', ['Σ', 'c'], 'trailing 12 months', '—', fmt(data.total), '—', 'events'],
    ['Commit throughput', ['N', 'commit'], 'public repositories', '—', fmt(data.commits), '—', 'commits'],
    ['Pull requests opened', ['N', 'PR'], 'trailing 12 months', '—', fmt(data.pullRequests), '—', 'PRs'],
    ['Code reviews', ['N', 'rev'], 'PR reviews submitted', '—', fmt(data.reviews), '—', 'reviews'],
    ['Repositories touched', ['N', 'repo'], 'commits landed', '—', fmt(data.reposTouched), '—', 'repos'],
    ['Active days', ['D', 'on'], 'trailing 365 days', '—', fmt(data.activeDays), '365', 'days'],
    ['Streak', ['S', ''], 'current, longest', '0', data.currentStreak, data.longestStreak, 'days'],
    ['Peak daily load', ['P', 'max'], `on ${peakDate}`, '—', '—', data.peakDay.count, 'events'],
  ];

  const col = { param: 40, sym: 290, cond: 376, min: 660, typ: 750, max: 836, unit: 856 };
  const y0 = 100, rh = 32;

  const head = `
<text x="${col.param}" y="76" class="th">Parameter</text>
<text x="${col.sym}" y="76" class="th">Symbol</text>
<text x="${col.cond}" y="76" class="th">Conditions</text>
<text x="${col.min}" y="76" class="th" text-anchor="end">Min</text>
<text x="${col.typ}" y="76" class="th" text-anchor="end">Typ</text>
<text x="${col.max}" y="76" class="th" text-anchor="end">Max</text>
<text x="${col.unit}" y="76" class="th">Unit</text>
<line x1="40" y1="88" x2="${W - 40}" y2="88" stroke="${t.ink}" stroke-width="1.5"/>`;

  const body_rows = rows
    .map(([param, [sym, subs], cond, min, typ, max, unit], i) => {
      const y = y0 + i * rh + 12;
      return `<g>
  <text x="${col.param}" y="${y}" class="td">${esc(param)}</text>
  <text x="${col.sym}" y="${y}" class="sans sym">${esc(sym)}<tspan class="subs" dy="4">${esc(subs)}</tspan></text>
  <text x="${col.cond}" y="${y}" class="tc">${esc(cond)}</text>
  <text x="${col.min}" y="${y}" class="tn" text-anchor="end">${esc(min)}</text>
  <text x="${col.typ}" y="${y}" class="tn b" text-anchor="end">${esc(typ)}</text>
  <text x="${col.max}" y="${y}" class="tn${max !== '—' && max !== '365' ? ' hi' : ''}" text-anchor="end">${esc(max)}</text>
  <text x="${col.unit}" y="${y}" class="tc">${esc(unit)}</text>
  <line x1="40" y1="${y0 + (i + 1) * rh - 4}" x2="${W - 40}" y2="${y0 + (i + 1) * rh - 4}" stroke="${t.ruleSoft}"/>
</g>`;
    })
    .join('\n');

  // ---- Figure 1: dot matrix, one column per week, dot area proportional to events
  const fy = y0 + rows.length * rh + 54;
  const firstWeekday = data.days[0].weekday;
  const peak = Math.max(...data.days.map((d) => d.count), 1);
  const pitch = 16;
  const fx = 96;
  let lastMonth = -1;
  let lastLabelCol = -9;
  const months = [];
  const dots = data.days
    .map((d, i) => {
      const c = Math.floor((i + firstWeekday) / 7);
      const x = fx + c * pitch;
      const y = fy + 14 + d.weekday * 14;
      const m = new Date(`${d.date}T00:00:00Z`).getUTCMonth();
      if (d.weekday === 0 && m !== lastMonth) {
        lastMonth = m;
        if (c - lastLabelCol >= 3 && c < 52) {
          lastLabelCol = c;
          months.push(`<text x="${x - 3}" y="${fy}" class="ax">${monthAbbr(m)}</text>`);
        }
      }
      const r = d.count === 0 ? 1.2 : 2 + 4.6 * Math.sqrt(d.count / peak);
      const fill = d.count === 0 ? t.faint : t.mark;
      const op = d.count === 0 ? 0.55 : (0.45 + 0.55 * (d.count / peak)).toFixed(2);
      return `<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" fill="${fill}" fill-opacity="${op}"/>`;
    })
    .join('');
  const dayLabels = ['Mon', 'Wed', 'Fri']
    .map((l, k) => `<text x="40" y="${fy + 14 + (1 + k * 2) * 14 + 4}" class="ax">${l}</text>`)
    .join('');

  const style = `
${fontFaces('mono', 'monoBold', 'sans', 'sansBold')}
.th{font-size:12.5px;font-weight:700;fill:${t.ink}}
.td{font-size:14px;fill:${t.ink}}
.tc{font-size:12.5px;fill:${t.dim}}
.tn{font-size:14px;fill:${t.dim};font-variant-numeric:tabular-nums}
.b{font-weight:700;fill:${t.ink}}
.hi{fill:${t.signal};font-weight:700}
.sym{font-size:17px;fill:${t.ink}}
.subs{font-size:12px}
.ax{font-size:11px;fill:${t.faint}}
.cap{font-size:13.5px;fill:${t.dim}}
.note{font-size:12.5px;fill:${t.dim}}
`;

  const body = `
${cropMarks(16, 16, W - 32, H - 32, t.faint)}
<text x="40" y="44" class="note">Measured at build time from public repositories. Read every figure as a floor.</text>
${head}
${body_rows}
${months.join('')}
${dayLabels}
${dots}
<text x="40" y="${H - 34}" class="sans cap"><tspan font-weight="700" fill="${t.ink}">Figure 1.</tspan> Daily activity, trailing 52 weeks. Dot area is proportional to events; peak ${data.peakDay.count} on ${peakDate}.</text>
`;

  return svgShell({
    width: W,
    height: H,
    t,
    title: 'Electrical characteristics: twelve months of public activity',
    desc: `${data.total} contributions, ${data.commits} commits, ${data.pullRequests} pull requests and ${data.reviews} reviews across ${data.reposTouched} repositories in the last twelve months. Weekly rate from ${data.weekMin} to ${data.weekMax}, median ${data.weekMedian}. Active on ${data.activeDays} days; current streak ${data.currentStreak} days, longest ${data.longestStreak}. Busiest weekday: ${data.busiestWeekday}.`,
    style,
    body,
  });
}
