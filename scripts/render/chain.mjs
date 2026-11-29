// Functional block diagram: Sense -> Edge -> Transport -> Service -> Surface, on a platform rail.
// Each build injects a fault on one random link and shows the system recovering.
import { cropMarks, esc, fontFaces, svgShell } from '../lib/kit.mjs';
import { CHAIN, LINKS, RAIL } from '../content.mjs';

const W = 1000;
const H = 400;

export function renderChain({ t, build }) {
  const bw = 156, gap = 37.5, x0 = 35, by = 52, bh = 196;
  const busY = by + 46;
  const fault = build.faultLink;

  const blocks = CHAIN.map((b, i) => {
    const x = x0 + i * (bw + gap);
    const pins = [0, 1, 2]
      .flatMap((k) => [
        i > 0 ? `<rect x="${x - 4}" y="${busY - 14 + k * 14 - 2}" width="4" height="4" fill="${t.pad}"/>` : '',
        i < CHAIN.length - 1 ? `<rect x="${x + bw}" y="${busY - 14 + k * 14 - 2}" width="4" height="4" fill="${t.pad}"/>` : '',
      ])
      .join('');
    const items = b.items
      .map((it, k) => `<text x="${x + 14}" y="${by + 112 + k * 20}" class="item">${esc(it)}</text>`)
      .join('');
    return `<g>
  <rect x="${x}" y="${by}" width="${bw}" height="${bh}" fill="${t.panel}" stroke="${t.rule}"/>
  
  <text x="${x + 14}" y="${by + 26}" class="tag">U${i + 1}</text>
  <text x="${x + 13}" y="${by + 64}" class="sans ttl">${esc(b.title)}</text>
  <line x1="${x + 14}" y1="${by + 84}" x2="${x + bw - 14}" y2="${by + 84}" stroke="${t.ruleSoft}"/>
  ${items}
  ${pins}
  <line x1="${x + bw / 2}" y1="${by + bh}" x2="${x + bw / 2}" y2="${by + bh + 52}" stroke="${t.faint}" stroke-dasharray="2 4"/>
  <circle cx="${x + bw / 2}" cy="${by + bh + 52}" r="4" fill="${t.pad}"/>
</g>`;
  }).join('\n');

  const links = LINKS.map((label, i) => {
    const x = x0 + (i + 1) * bw + i * gap + 4;
    const len = gap - 8;
    const isFault = i === fault;
    const pkts = [0, 1, 2]
      .map(
        (k) =>
          `<rect class="${isFault ? 'pkf' : 'pk'}" style="animation-delay:${(k * 0.55 + i * 0.21).toFixed(2)}s" x="${x}" y="${busY - 2}" width="5" height="4" fill="${isFault ? t.signal : t.ink}"/>`,
      )
      .join('');
    const lx = x + len / 2;
    return `<g>
  <line x1="${x}" y1="${busY}" x2="${x + len}" y2="${busY}" stroke="${isFault ? t.signal : t.dim}" ${isFault ? 'stroke-dasharray="3 3"' : ''}/>
  <path d="M${x + len - 5},${busY - 4} l5,4 l-5,4" fill="none" stroke="${isFault ? t.signal : t.dim}"/>
  ${pkts}
  ${isFault ? `<text x="${lx}" y="${busY - 12}" class="x" text-anchor="middle">×</text>` : ''}
  <text transform="translate(${lx + 4} ${busY + 22}) rotate(90)" class="link${isFault ? ' fl' : ''}">${esc(label)}</text>
</g>`;
  }).join('\n');

  const railY = by + bh + 52;
  const railItems = RAIL.map((r, i) => {
    const x = x0 + (i + 0.5) * ((W - 2 * x0) / RAIL.length);
    return `<text x="${x.toFixed(1)}" y="${railY + 34}" class="rail" text-anchor="middle">${esc(r)}</text>`;
  }).join('');

  const style = `
${fontFaces('mono', 'monoBold', 'sansBold')}
.tag{font-size:12px;font-weight:700;fill:${t.faint}}
.ttl{font-size:23px;font-weight:700;fill:${t.ink};letter-spacing:-.5px}
.item{font-size:13px;fill:${t.dim}}
.link{font-size:10.5px;fill:${t.faint}}
.fl{fill:${t.signal}}
.x{font-size:16px;font-weight:700;fill:${t.signal};animation:blink 1.1s steps(1,end) infinite}
.rail{font-size:12.5px;fill:${t.dim}}
.cap{font-size:12px;fill:${t.dim}}
.capf{font-size:12px;font-weight:700;fill:${t.signal}}
.pk{opacity:0;animation:pk 1.65s linear infinite}
.pkf{opacity:0;animation:pkf 1.65s linear infinite}
@keyframes pk{0%{opacity:0;transform:translateX(0)}12%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translateX(${gap - 14}px)}}
@keyframes pkf{0%{opacity:0;transform:translateX(0)}12%{opacity:1}45%{opacity:1;transform:translateX(${(gap - 14) / 2}px)}50%,100%{opacity:0;transform:translateX(${(gap - 14) / 2}px)}}
@keyframes blink{50%{opacity:.2}}
`;

  const body = `
${cropMarks(16, 16, W - 32, H - 32, t.faint)}
${blocks}
${links}
<line x1="${x0}" y1="${railY}" x2="${W - x0}" y2="${railY}" stroke="${t.ink}" stroke-width="1.5"/>
<text x="${x0 + bw / 2 + 14}" y="${railY - 10}" class="cap">VCC  platform</text>
${railItems}
<line x1="${x0}" y1="${H - 52}" x2="${W - x0}" y2="${H - 52}" stroke="${t.ruleSoft}"/>
<text x="${x0}" y="${H - 30}" class="capf">Fault injected on link ${fault + 1}, ${LINKS[fault]}</text>
<text x="${W - x0}" y="${H - 30}" class="cap" text-anchor="end">Buffered at the edge and replayed in order. No events lost.</text>
`;

  return svgShell({
    width: W,
    height: H,
    t,
    title: 'Functional block diagram: sensor to screen',
    desc: `Five stages connected left to right. Sense: ${CHAIN[0].items.join(', ')}. Edge: ${CHAIN[1].items.join(', ')}. Transport: ${CHAIN[2].items.join(', ')}. Service: ${CHAIN[3].items.join(', ')}. Surface: ${CHAIN[4].items.join(', ')}. All stages sit on a platform rail of ${RAIL.join(', ')}. This build injected a fault on the ${LINKS[fault]} link, which was buffered and replayed with no data lost.`,
    style,
    body,
  });
}
