// Hero: the datasheet cover. Name on the left, a live oscilloscope of real activity on the right.
import { SCREEN, cropMarks, esc, fmt, fontFaces, stamp, svgShell } from '../lib/kit.mjs';
import { FEATURES, PART } from '../content.mjs';

const W = 1000;
const H = 520;

// Catmull-Rom spline through points, emitted as cubic Béziers.
function spline(pts, floor) {
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    // Control points are clamped to the ground line so the curve never dips below zero.
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(floor, p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(floor, p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export function renderHero({ t, data, build }) {
  const { rand } = build;

  // ---- scope geometry: 10 x 7 divisions of 42px
  const sx = 532, sy = 84, sw = 420, sh = 294, div = 42;
  const ground = sy + sh - div;
  const ceiling = sy + 64;

  const span = build.window;
  const all = data.days;
  const win = all.slice(-span);
  const mean = win.map((_, i) => {
    const end = all.length - span + i;
    const slice = all.slice(Math.max(0, end - 6), end + 1);
    return slice.reduce((s, d) => s + d.count, 0) / slice.length;
  });
  const peak = Math.max(...win.map((d) => d.count), 1);
  const xAt = (i) => sx + (i / (win.length - 1)) * sw;
  // Square-root vertical scale, so one huge day doesn't flatten the rest of the trace.
  const yAt = (v) => ground - Math.sqrt(v / peak) * (ground - ceiling);
  const ch1 = spline(win.map((d, i) => [xAt(i), yAt(d.count)]), ground);
  const ch2 = spline(mean.map((v, i) => [xAt(i), yAt(v)]), ground);
  const winSum = win.reduce((s, d) => s + d.count, 0);
  const trigV = [...win.map((d) => d.count)].sort((a, b) => a - b)[Math.floor(win.length * 0.75)];
  const trigY = yAt(trigV);

  const grid = [];
  for (let i = 1; i < 10; i++) grid.push(`<line x1="${sx + i * div}" y1="${sy}" x2="${sx + i * div}" y2="${sy + sh}"/>`);
  for (let j = 1; j < 7; j++) grid.push(`<line x1="${sx}" y1="${sy + j * div}" x2="${sx + sw}" y2="${sy + j * div}"/>`);
  const ticks = [];
  const cx = sx + sw / 2;
  const cy = sy + 3 * div + div / 2;
  for (let k = 0; k <= 50; k++) {
    const x = sx + k * (sw / 50);
    ticks.push(`<line x1="${x.toFixed(1)}" y1="${cy - (k % 5 ? 2 : 4)}" x2="${x.toFixed(1)}" y2="${cy + (k % 5 ? 2 : 4)}"/>`);
  }
  for (let k = 0; k <= 35; k++) {
    const y = sy + k * (sh / 35);
    ticks.push(`<line x1="${cx - (k % 5 ? 2 : 4)}" y1="${y.toFixed(1)}" x2="${cx + (k % 5 ? 2 : 4)}" y2="${y.toFixed(1)}"/>`);
  }

  // ---- one randomly chosen measurement per build
  const peakDate = new Date(`${data.peakDay.date}T00:00:00Z`);
  const meas = rand.pick([
    { label: 'Peak day', value: `${data.peakDay.count}`, sub: stamp(peakDate) },
    { label: 'Longest run', value: `${data.longestStreak} d`, sub: 'in a row' },
    { label: 'Busiest day', value: data.busiestWeekday.slice(0, 3), sub: 'by events' },
    { label: 'Days on', value: `${data.activeDays}`, sub: 'of 365' },
  ]);
  const readouts = [
    { label: 'CH1 total', value: fmt(winSum), sub: 'events', color: t.signal },
    { label: 'CH2 mean', value: (winSum / span).toFixed(2), sub: 'per day' },
    { label: 'Timebase', value: `${span} d`, sub: `${(span / 10).toFixed(1)} d/div` },
    meas,
  ];
  const cellW = sw / 4;
  const readoutSvg = readouts
    .map((r, i) => {
      const x = sx + i * cellW + (i ? 12 : 0);
      return `<g>
  ${i ? `<line x1="${x - 12}" y1="${sy + sh + 16}" x2="${x - 12}" y2="${sy + sh + 68}" stroke="${t.rule}"/>` : ''}
  <text x="${x}" y="${sy + sh + 32}" class="lbl">${esc(r.label)}</text>
  <text x="${x}" y="${sy + sh + 54}" class="val"${r.color ? ` style="fill:${r.color}"` : ''}>${esc(r.value)}</text>
  <text x="${x}" y="${sy + sh + 69}" class="sub">${esc(r.sub)}</text>
</g>`;
    })
    .join('\n');

  const startDate = new Date(`${win[0].date}T00:00:00Z`);
  const endDate = new Date(`${win[win.length - 1].date}T00:00:00Z`);

  // Feature bullets are solder pads.
  const features = FEATURES.map(
    (f, i) =>
      `<rect x="48" y="${366 + i * 25}" width="7" height="7" rx="1" fill="${t.pad}"/><text x="68" y="${374 + i * 25}" class="feat">${esc(f)}</text>`,
  ).join('\n');

  const style = `
${fontFaces('mono', 'monoBold', 'sans', 'sansBold')}
.band{font-size:12.5px;fill:${t.dim}}
.name{font-size:76px;font-weight:700;fill:${t.ink};letter-spacing:-2px}
.lede{font-size:17px;fill:${t.ink}}
.feat{font-size:14px;fill:${t.dim}}
.lbl{font-size:12px;fill:${t.dim}}
.val{font-size:20px;font-weight:700;fill:${t.ink}}
.sub{font-size:11px;fill:${t.faint}}
.scr{font-size:11px;fill:${SCREEN.text}}
.draw{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 2.8s cubic-bezier(.6,.05,.2,1) .3s forwards}
.draw2{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 2.8s cubic-bezier(.6,.05,.2,1) .8s forwards}
@keyframes draw{to{stroke-dashoffset:0}}
`;

  const body = `
<defs>
  <filter id="glow" x="-10%" y="-30%" width="120%" height="160%">
    <feGaussianBlur stdDeviation="3" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <radialGradient id="phosphor" cx="50%" cy="55%" r="70%">
    <stop offset="0" stop-color="#111a17"/><stop offset="1" stop-color="${SCREEN.bg}"/>
  </radialGradient>
  <clipPath id="screen"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="3"/></clipPath>
</defs>

${cropMarks(16, 16, W - 32, H - 32, t.faint)}
<rect x="16" y="16" width="${W - 32}" height="${H - 32}" fill="${t.panel}" stroke="${t.rule}"/>

<text x="48" y="43" class="band"><tspan font-weight="700" fill="${t.ink}">${PART}</tspan>   Datasheet</text>
<text x="${W - 48}" y="43" class="band" text-anchor="end">Revision ${build.revLabel}, ${build.stamp}</text>
<line x1="16" y1="60" x2="${W - 16}" y2="60" stroke="${t.rule}"/>

<text x="46" y="172" class="sans name">Prakash</text>
<text x="46" y="252" class="sans name">Sewani</text>
<text x="48" y="306" class="sans lede">Software from the sensor to the screen.</text>
<text x="48" y="344" class="lbl">Features</text>
${features}

<!-- scope: the one moving thing on the cover -->
<rect x="${sx - 10}" y="${sy - 10}" width="${sw + 20}" height="${sh + 20}" rx="7" fill="none" stroke="${t.rule}"/>
<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="3" fill="url(#phosphor)"/>
<g clip-path="url(#screen)">
  <g stroke="${SCREEN.grid}" stroke-width="1">${grid.join('')}</g>
  <g stroke="${SCREEN.axis}" stroke-width="1">${ticks.join('')}</g>
  <line x1="${sx}" y1="${trigY.toFixed(1)}" x2="${sx + sw}" y2="${trigY.toFixed(1)}" stroke="${SCREEN.ch1}" stroke-opacity=".3" stroke-dasharray="2 5"/>
  <path d="${ch2}" pathLength="1" class="draw2" fill="none" stroke="${SCREEN.ch2}" stroke-width="1.6" stroke-opacity=".9" filter="url(#glow)"/>
  <path id="ch1" d="${ch1}" pathLength="1" class="draw" fill="none" stroke="${SCREEN.ch1}" stroke-width="2" filter="url(#glow)"/>
  <circle r="3.6" fill="#fffbe6" opacity="0" filter="url(#glow)">
    <set attributeName="opacity" to="1" begin="3.1s"/>
    <animateMotion dur="7s" begin="3.1s" repeatCount="indefinite"><mpath xlink:href="#ch1"/></animateMotion>
  </circle>
</g>
<path d="M${sx - 10},${(trigY - 5).toFixed(1)} l7,5 l-7,5z" fill="${SCREEN.ch1}"/>
<text x="${sx + 12}" y="${sy + 22}" class="scr"><tspan fill="${SCREEN.ch1}">CH1</tspan>  contributions, √ scale</text>
<text x="${sx + 12}" y="${sy + 38}" class="scr"><tspan fill="${SCREEN.ch2}">CH2</tspan>  7-day mean</text>
<text x="${sx + sw - 12}" y="${sy + 22}" class="scr" text-anchor="end">Run  Auto</text>
<text x="${sx + 12}" y="${sy + sh - 12}" class="scr">${stamp(startDate)}</text>
<text x="${sx + sw - 12}" y="${sy + sh - 12}" class="scr" text-anchor="end">${stamp(endDate)}</text>

${readoutSvg}

<line x1="16" y1="${H - 50}" x2="${W - 16}" y2="${H - 50}" stroke="${t.rule}"/>
<text x="48" y="${H - 28}" class="band">Kalyan, India  (UTC+05:30)</text>
<text x="${W / 2}" y="${H - 28}" class="band" text-anchor="middle">Recalibrates every Monday, Wednesday and Friday</text>
<text x="${W - 48}" y="${H - 28}" class="band" text-anchor="end">prakashsewani.com</text>
`;

  return svgShell({
    width: W,
    height: H,
    t,
    title: 'Prakash Sewani, software engineer, sensor to screen',
    desc: `Datasheet cover for part ${PART}: Prakash Sewani, software engineer working across industrial automation, IoT and edge. An oscilloscope plots daily public GitHub contributions over the last ${span} days (${winSum} events), with a seven-day mean as a second channel.`,
    style,
    body,
  });
}
