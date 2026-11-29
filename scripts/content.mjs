// Hand-written content. Edit freely; the build picks from these lists.

export const PART = 'PS-94';

export const FEATURES = [
  'Industrial automation, IoT and edge runtimes',
  'Rust, Go, TypeScript and C#',
  'Local-first by default, spec before code',
  'Keeps telling the truth when links drop',
];

// Parts the "unit under test" bench rotates through. `code` is the catalogue number.
export const PARTS = [
  { code: 'CS-01', repo: 'Class-Spy', blurb: 'Hover a class, see where the CSS lives. Live on the VS Code Marketplace.' },
  { code: 'ER-02', repo: 'episode-roulette', blurb: 'A fair random-episode button inside Netflix and Prime Video.' },
  { code: 'JF-03', repo: 'jury-forge', blurb: 'Self-hostable, bring-your-own-key AI code review as a GitHub App.' },
  { code: 'NR-04', repo: 'NexusRelay', blurb: 'One API in front of many LLM providers: routing, RBAC, budgets, traces.' },
  { code: 'DR-05', repo: 'dev-rig', blurb: 'Portable AI dev environments. Sync tools and configs, launch with one command.' },
  { code: 'DM-06', repo: 'dormant-macos', blurb: 'Archive and restore local workspaces on macOS without losing a single repo.' },
  { code: 'VL-07', repo: 'veil', blurb: 'Keeps secrets off screen while you stream or share.' },
  { code: 'GV-08', repo: 'git-vacuum', blurb: 'Mirror every repository you own or touch, in one command.' },
  { code: 'RS-09', repo: 'rstats-cli', blurb: 'A small, honest system monitor for the terminal.' },
  { code: 'DS-10', repo: 'DoneSignal', blurb: 'Plays a sound when your agent, build or script finishes.' },
  { code: 'WR-11', repo: 'works-after-reinstall', blurb: 'Rebuild a Windows machine so everything just works after a reinstall.' },
  { code: 'AD-12', repo: 'algorithm-desk', blurb: 'A local C#, Python and Java bench for practising algorithms.' },
];

export const NOTES = [
  'If it only works while someone is watching, it does not work.',
  'Every network is partitioned. Some just have not told you yet.',
  'Retries are a promise. Idempotency is how you keep it.',
  'Measure at the sensor. Everything after that is an opinion.',
  'A timestamp without a timezone is a rumour.',
  'Ship the boring version first. Earn the clever one.',
  'Backpressure is the system telling you the truth. Listen to it.',
  'The best dashboard is the one nobody has to open.',
  'Local-first is just respect, implemented.',
  'Defaults are decisions you make for everyone else. Make good ones.',
  'Write the spec until the code feels obvious. Then write the code.',
  'Logs are for you, metrics are for the system, traces are for you at 3 a.m.',
  'A small tool that never breaks beats a big one that usually works.',
  'Make the failure loud, local and boring.',
];

// Functional block diagram: sensor to screen.
export const CHAIN = [
  { id: 'SENSE', title: 'Sense', items: ['Modbus RTU/TCP', 'PLC & device I/O', 'telemetry', 'C++'] },
  { id: 'EDGE', title: 'Edge', items: ['Rust', 'Go', 'Python', 'local-first'] },
  { id: 'TRANSPORT', title: 'Transport', items: ['Kafka', 'RabbitMQ', 'WebSockets, SSE', 'REST, GraphQL'] },
  { id: 'SERVICE', title: 'Service', items: ['C# / .NET', 'Node.js', 'PostgreSQL', 'Redis, MongoDB', 'SQL Server'] },
  { id: 'SURFACE', title: 'Surface', items: ['React, Next.js', 'Angular', 'React Native', 'Swift', 'Tailwind'] },
];
export const LINKS = ['registers', 'frames', 'events', 'state'];
export const RAIL = ['Docker', 'Kubernetes', 'Terraform', 'AWS', 'Azure', 'GitHub Actions', 'Linux'];
