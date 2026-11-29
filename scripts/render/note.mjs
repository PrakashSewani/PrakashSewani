// Field note: one principle per build, set in the serif like a margin note.
import { cropMarks, esc, fontFaces, svgShell, wrap } from '../lib/kit.mjs';
import { NOTES } from '../content.mjs';

const W = 1000;

export function renderNote({ t, build }) {
  const { noteIndex } = build;
  const text = NOTES[noteIndex];
  const lines = wrap(text, 44);
  const H = 150 + lines.length * 46;
  const n = String(noteIndex + 1).padStart(2, '0');

  const quote = lines
    .map(
      (l, i) =>
        `<text x="${W / 2}" y="${110 + i * 46}" class="sans q" text-anchor="middle">${i === 0 ? '“' : ''}${esc(l)}${i === lines.length - 1 ? '”' : ''}</text>`,
    )
    .join('');

  const style = `
${fontFaces('mono', 'sans')}
.eye{font-size:13px;fill:${t.dim}}
.q{font-size:31px;fill:${t.ink};letter-spacing:-.6px}
.sig{font-size:12.5px;fill:${t.faint}}
`;

  const body = `
${cropMarks(16, 16, W - 32, H - 32, t.faint)}
<rect x="${W / 2 - 4}" y="38" width="8" height="8" rx="1" fill="${t.pad}"/>
<text x="${W / 2}" y="68" class="eye" text-anchor="middle">Field note ${noteIndex + 1}</text>
${quote}
<text x="${W / 2}" y="${H - 38}" class="sig" text-anchor="middle">One of ${NOTES.length}. A new one is drawn on every build.</text>
`;

  return svgShell({
    width: W,
    height: H,
    t,
    title: `Field note ${n}`,
    desc: text,
    style,
    body,
  });
}
