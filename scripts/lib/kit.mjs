// Shared drawing kit: themes, embedded fonts, seeded randomness, text helpers.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Dark is a circuit board: soldermask green, silkscreen white, gold pads.
// Light is an industrial enclosure: RAL 7035 grey, black ink, safety-yellow fills.
export const THEMES = {
  dark: {
    name: 'dark',
    bg: '#0d221b',
    panel: '#112b22',
    rule: '#2a4d40',
    ruleSoft: '#1a3a2f',
    ink: '#eef0e6',
    dim: '#a3b6ab',
    faint: '#5c7d70',
    signal: '#e0b252',
    pad: '#d4a548',
    mark: '#e2b552',
    ch2: '#86d9cc',
  },
  light: {
    name: 'light',
    bg: '#dfe2de',
    panel: '#d4d8d3',
    rule: '#aeb5af',
    ruleSoft: '#c5cbc5',
    ink: '#141818',
    dim: '#4d5654',
    faint: '#859089',
    signal: '#0d5a8f',
    pad: '#f0b000',
    mark: '#c48a00',
    ch2: '#0d5a8f',
  },
};

// The scope screen stays dark in both themes, with the classic yellow and cyan channels.
export const SCREEN = {
  bg: '#090d0c',
  grid: 'rgba(214,236,226,0.07)',
  axis: 'rgba(214,236,226,0.24)',
  text: 'rgba(214,236,226,0.6)',
  ch1: '#ffd34d',
  ch2: '#5fe0d0',
};

const fontCache = new Map();
const font = (file) => {
  if (!fontCache.has(file)) {
    const b64 = readFileSync(join(ROOT, 'assets', 'fonts', file)).toString('base64');
    fontCache.set(file, b64);
  }
  return fontCache.get(file);
};

// B612 was drawn for Airbus cockpit displays: instrument type for an instrument page.
const FONT_FACES = {
  mono: `@font-face{font-family:'PSMono';font-weight:400;src:url(data:font/woff2;base64,${'%mono-400%'}) format('woff2')}`,
  monoBold: `@font-face{font-family:'PSMono';font-weight:700;src:url(data:font/woff2;base64,${'%mono-700%'}) format('woff2')}`,
  sans: `@font-face{font-family:'PSSans';font-weight:400;src:url(data:font/woff2;base64,${'%sans-400%'}) format('woff2')}`,
  sansBold: `@font-face{font-family:'PSSans';font-weight:700;src:url(data:font/woff2;base64,${'%sans-700%'}) format('woff2')}`,
};

/** Returns @font-face rules for the requested faces with the font bytes inlined. */
export function fontFaces(...names) {
  return names
    .map((n) => FONT_FACES[n].replace(/%([a-z0-9-]+)%/, (_, f) => font(`${f}.woff2`)))
    .join('\n');
}

export const MONO = `'PSMono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
export const SANS = `'PSSans', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Deterministic PRNG so each build is random but reproducible from its seed. */
export function rng(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}

/** Greedy word wrap by character budget (mono is exact; serif is close enough). */
export function wrap(text, maxChars, maxLines = Infinity) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars && line) {
      lines.push(line);
      line = w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, '') + '…';
    return kept;
  }
  return lines;
}

export const truncate = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Corner crop marks, as on a printed proof. */
export function cropMarks(x, y, w, h, color, len = 10, gap = 6) {
  const m = [];
  const corners = [
    [x, y, -1, -1],
    [x + w, y, 1, -1],
    [x, y + h, -1, 1],
    [x + w, y + h, 1, 1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    m.push(`<line x1="${cx + sx * gap}" y1="${cy}" x2="${cx + sx * (gap + len)}" y2="${cy}"/>`);
    m.push(`<line x1="${cx}" y1="${cy + sy * gap}" x2="${cx}" y2="${cy + sy * (gap + len)}"/>`);
  }
  return `<g stroke="${color}" stroke-width="1">${m.join('')}</g>`;
}

/** Common <svg> shell with title/desc for screen readers and reduced-motion handling. */
export function svgShell({ width, height, title, desc, style, body, t }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<style>
${style}
text{font-family:${MONO};fill:${t.ink}}
.sans{font-family:${SANS}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>
<rect width="${width}" height="${height}" rx="10" fill="${t.bg}"/>
${body}
</svg>
`;
}

export const fmt = (n) => Number(n).toLocaleString('en-US');

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthAbbr = (i) => MON[i];
export const stamp = (d) =>
  `${String(d.getUTCDate()).padStart(2, '0')} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

export function ago(iso, now) {
  const s = (now - new Date(iso)) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  if (s < 86400 * 60) return `${Math.round(s / 86400)}d`;
  if (s < 86400 * 365) return `${Math.round(s / (86400 * 30))}mo`;
  return `${Math.round(s / (86400 * 365))}y`;
}
