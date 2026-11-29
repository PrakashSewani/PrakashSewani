#!/usr/bin/env node
// Builds the profile datasheet: every SVG in assets/ (dark + light) and the dynamic parts of README.md.
// Runs Mon/Wed/Fri from .github/workflows/recalibrate.yml. Each run is a new revision: fresh
// measurements, a new random draw (unit under test, field note, scope timebase, injected fault).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { THEMES, fmt, rng, stamp } from './lib/kit.mjs';
import { fetchProfile } from './lib/github.mjs';
import { LINKS, NOTES, PART, PARTS } from './content.mjs';
import { renderHero } from './render/hero.mjs';
import { renderChain } from './render/chain.mjs';
import { renderSpecs } from './render/specs.mjs';
import { renderBench } from './render/bench.mjs';
import { renderNote } from './render/note.mjs';

const LOGIN = process.env.PROFILE_LOGIN ?? 'PrakashSewani';
const TOKEN = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
const STATE_FILE = 'data/state.json';

if (!TOKEN) {
  console.error('Missing GITHUB_TOKEN (or GH_TOKEN).');
  process.exit(1);
}

const state = existsSync(STATE_FILE)
  ? JSON.parse(await readFile(STATE_FILE, 'utf8'))
  : { rev: 0, history: [] };

const data = await fetchProfile(LOGIN, TOKEN);
const now = new Date();
const rev = state.rev + 1;
const rand = rng(`${LOGIN}:${rev}:${now.toISOString().slice(0, 10)}`);

// ---- this revision's random draw (never repeats the previous pick)
const pickNot = (n, last) => {
  let i = rand.int(n);
  if (n > 1 && i === last) i = (i + 1 + rand.int(n - 1)) % n;
  return i;
};
const live = PARTS.map((p) => ({ ...p, ...data.repos.find((r) => r.name.toLowerCase() === p.repo.toLowerCase()) }))
  .filter((p) => p.url);
const lastUut = live.findIndex((p) => p.code === state.lastUut);
const uut = live[pickNot(live.length, lastUut)];
const noteIndex = pickNot(NOTES.length, state.lastNote);
const faultLink = pickNot(LINKS.length, state.lastFault);

const build = {
  rev,
  revLabel: String(rev).padStart(3, '0'),
  stamp: stamp(now),
  now,
  rand,
  window: rand.pick([56, 84, 112]),
  faultLink,
  uut,
  noteIndex,
};

// ---- render every panel in both themes
await mkdir('assets', { recursive: true });
const panels = { hero: renderHero, chain: renderChain, specs: renderSpecs, bench: renderBench, note: renderNote };
for (const [name, render] of Object.entries(panels)) {
  for (const t of Object.values(THEMES)) {
    await writeFile(`assets/${name}-${t.name}.svg`, render({ t, data, build }), 'utf8');
  }
}

// ---- revision history
const cause = { schedule: 'Scheduled recalibration', push: 'Hardware change', workflow_dispatch: 'Manual recalibration' }[
  process.env.GITHUB_EVENT_NAME
] ?? (state.rev === 0 ? 'Initial release' : 'Bench build');
const delta = state.lastTotal == null ? '' : ` (${data.total - state.lastTotal >= 0 ? '+' : ''}${data.total - state.lastTotal})`;
const summary = `${cause}. Measured ${fmt(data.total)} events${delta}. Unit under test: ${uut.repo}. Field note ${noteIndex + 1}. Fault on the ${LINKS[faultLink]} link, recovered.`;
const history = [{ rev: build.revLabel, date: build.stamp, summary }, ...state.history].slice(0, 12);

// ---- README: replace content between <!-- dyn:NAME --> markers
const picture = (name, alt, width = '100%') => `<picture>
  <source media="(prefers-color-scheme: light)" srcset="./assets/${name}-light.svg">
  <img src="./assets/${name}-dark.svg" width="${width}" alt="${alt}">
</picture>`;

const blocks = {
  bench: `<a href="${uut.url}">\n${picture('bench', `Unit under test: ${uut.repo}. ${uut.blurb} Beside it, the latest public commits.`)}\n</a>`,
  revisions: [
    '| Rev | Date | Change |',
    '| :-- | :-- | :-- |',
    ...history.slice(0, 5).map((h) => `| \`${h.rev}\` | ${h.date} | ${h.summary} |`),
  ].join('\n'),
  stamp: `<sub>Part <code>${PART}</code>, revision <code>${build.revLabel}</code>, recalibrated ${build.stamp}. Next run on the coming Monday, Wednesday or Friday at 05:23 UTC.</sub>`,
};

let readme = await readFile('README.md', 'utf8');
for (const [name, content] of Object.entries(blocks)) {
  const re = new RegExp(`(<!-- dyn:${name} -->)[\\s\\S]*?(<!-- /dyn:${name} -->)`);
  if (!re.test(readme)) throw new Error(`README is missing the dyn:${name} markers`);
  readme = readme.replace(re, `$1\n${content}\n$2`);
}
await writeFile('README.md', readme, 'utf8');

await mkdir('data', { recursive: true });
await writeFile(
  STATE_FILE,
  JSON.stringify(
    { rev, lastUut: uut.code, lastNote: noteIndex, lastFault: faultLink, lastTotal: data.total, history },
    null,
    2,
  ) + '\n',
  'utf8',
);

console.log(`REV ${build.revLabel}: ${summary}`);
