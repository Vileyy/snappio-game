#!/usr/bin/env node
/**
 * Roadmap-as-data tooling.
 *
 * Source of truth: one file per task in `tasks/TODO-NNN.md`
 * (TOML frontmatter between `+++` fences + markdown body).
 * Dashboard: `TODO.md` is GENERATED - never edit it by hand.
 *
 * Usage:
 *   bun run todo new --title "..." [--bucket Architecture] [--prio P5] [--area "..."]
 *   bun run todo list [--status open|wip|done|obsolete|all]
 *   bun run todo claim TODO-003 [--steal --reason "..."] [--git]
 *   bun run todo done TODO-003 [--commit <hash>] [--git]
 *   bun run todo render
 *   bun run todo check
 */

import { execFileSync } from 'node:child_process';
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  mkdirSync,
  realpathSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TASKS_DIR = path.join(ROOT, 'tasks');
const DASHBOARD = path.join(ROOT, 'TODO.md');

function projectName() {
  try {
    const pkg = JSON.parse(
      readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
    );
    return String(pkg.name || path.basename(ROOT)).replace(/^@[^/]+\//, '');
  } catch {
    return path.basename(ROOT);
  }
}

function projectTitle() {
  const name = projectName();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export const BUCKETS = [
  'Correctness',
  'Hardening',
  'Prevention',
  'Security',
  'Performance',
  'Architecture',
  'Docs',
  'Migration',
  'Cleanup',
];

export const PRIOS = ['P9', 'P8', 'P7', 'P6', 'P5', 'P4', 'P3', 'P2', 'P1'];
export const STATUSES = ['open', 'wip', 'done', 'obsolete'];

const STATUS_LABEL = {
  wip: 'In progress',
  open: 'Open',
  done: 'Done',
  obsolete: 'Obsolete',
};

const FIELD_ORDER = [
  'id',
  'title',
  'status',
  'prio',
  'bucket',
  'area',
  'agent',
  'commit',
  'created',
  'updated',
];

// ---------------------------------------------------------------------------
// Frontmatter
// ---------------------------------------------------------------------------

function parseValue(raw) {
  const value = raw.trim();
  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner
      .split(',')
      .map((item) => unquote(item.trim()))
      .filter(Boolean);
  }
  return unquote(value);
}

function unquote(value) {
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return value;
}

function quote(value) {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function parseTask(source) {
  if (!source.startsWith('+++')) {
    throw new Error('missing opening +++ frontmatter fence');
  }
  const end = source.indexOf('\n+++', 3);
  if (end === -1) throw new Error('missing closing +++ frontmatter fence');
  const block = source.slice(3, end).trim();
  const body = source.slice(end + 4).replace(/^\n/, '');

  const data = {};
  for (const line of block.split('\n')) {
    if (!line.trim()) continue;
    const match = /^([A-Za-z_][\w-]*)\s*=\s*(.*)$/.exec(line);
    if (!match) throw new Error(`unparsable frontmatter line: ${line}`);
    data[match[1]] = parseValue(match[2]);
  }
  return { data, body };
}

export function serializeTask(data, body) {
  const keys = [
    ...FIELD_ORDER.filter((key) => key in data),
    ...Object.keys(data).filter((key) => !FIELD_ORDER.includes(key)),
  ];
  const lines = keys.map((key) => {
    const value = data[key];
    if (Array.isArray(value)) {
      return `${key} = [${value.map(quote).join(', ')}]`;
    }
    return `${key} = ${quote(value)}`;
  });
  return `+++\n${lines.join('\n')}\n+++\n${body}`;
}

// ---------------------------------------------------------------------------
// Task store
// ---------------------------------------------------------------------------

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function taskFiles() {
  if (!existsSync(TASKS_DIR)) return [];
  return readdirSync(TASKS_DIR)
    .filter((name) => /^TODO-\d{3,}\.md$/.test(name))
    .sort()
    .map((name) => path.join(TASKS_DIR, name));
}

export function loadTasks() {
  return taskFiles().map((file) => {
    const source = readFileSync(file, 'utf8');
    const { data, body } = parseTask(source);
    return { file, name: path.basename(file), data, body };
  });
}

function nextId(tasks) {
  const max = tasks.reduce((highest, task) => {
    const number = Number(/\d+/.exec(task.data.id ?? '0')?.[0] ?? 0);
    return Math.max(highest, number);
  }, 0);
  return `TODO-${String(max + 1).padStart(3, '0')}`;
}

function findTask(tasks, id) {
  const task = tasks.find((candidate) => candidate.data.id === id);
  if (!task) {
    throw new Error(
      `unknown task ${id} (run: bun run todo list --status open)`,
    );
  }
  return task;
}

function save(task) {
  task.data.updated = today();
  writeFileSync(task.file, serializeTask(task.data, task.body), 'utf8');
}

export function formatTaskId(input) {
  const match = /^(?:TODO-)?(\d{1,})$/i.exec(String(input).trim());
  if (!match)
    throw new Error(`invalid task id: ${input} (expected TODO-001 or 1)`);
  return `TODO-${String(Number(match[1])).padStart(3, '0')}`;
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

function escapeCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|');
}

function prioRank(prio) {
  const index = PRIOS.indexOf(prio);
  return index === -1 ? PRIOS.length : index;
}

export function renderTable(headers, rows) {
  const widths = headers.map((header, index) =>
    Math.max(
      cellWidth(header),
      3,
      ...rows.map((row) => cellWidth(row[index] ?? '')),
    ),
  );
  const pad = (value, width) => value + ' '.repeat(width - cellWidth(value));
  const line = (cells) =>
    `| ${cells.map((cell, index) => pad(cell, widths[index])).join(' | ')} |`;

  return [
    line(headers),
    `| ${widths.map((width) => '-'.repeat(width)).join(' | ')} |`,
    ...rows.map(line),
  ];
}

function cellWidth(value) {
  // Prettier measures display width; code points are close enough for ASCII titles.
  return [...String(value)].length;
}

export function render(tasks) {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const task of tasks) {
    if (task.data.status in counts) counts[task.data.status] += 1;
  }

  const summary = [
    counts.wip ? `${counts.wip} in progress` : null,
    `${counts.open} open`,
    `${counts.done} done`,
    counts.obsolete ? `${counts.obsolete} obsolete` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const lines = [
    '<!-- GENERATED FILE - DO NOT EDIT. Source: tasks/TODO-NNN.md. Regenerate: bun run todo render -->',
    '',
    `# ${projectTitle()} roadmap`,
    '',
    `_Generated ${today()} · ${tasks.length} task${tasks.length === 1 ? '' : 's'}: ${summary}_`,
    '',
  ];

  for (const status of ['wip', 'open', 'done', 'obsolete']) {
    const group = tasks
      .filter((task) => task.data.status === status)
      .sort(
        (a, b) =>
          prioRank(a.data.prio) - prioRank(b.data.prio) ||
          a.data.id.localeCompare(b.data.id),
      );
    if (!group.length) continue;

    lines.push(`## ${STATUS_LABEL[status]} (${group.length})`, '');

    if (status === 'wip') {
      lines.push(
        ...renderTable(
          ['ID', 'Prio', 'Bucket', 'Title', 'Agent', 'Since'],
          group
            .map((task) => [
              task.data.id,
              task.data.prio,
              task.data.bucket,
              task.data.title,
              task.data.agent || '—',
              task.data.updated,
            ])
            .map((row) => row.map(escapeCell)),
        ),
      );
    } else if (status === 'open') {
      lines.push(
        ...renderTable(
          ['ID', 'Prio', 'Bucket', 'Area', 'Title'],
          group
            .map((task) => [
              task.data.id,
              task.data.prio,
              task.data.bucket,
              task.data.area || '—',
              task.data.title,
            ])
            .map((row) => row.map(escapeCell)),
        ),
      );
    } else {
      lines.push(
        ...renderTable(
          ['ID', 'Prio', 'Bucket', 'Title', 'Commit'],
          group
            .map((task) => [
              task.data.id,
              task.data.prio,
              task.data.bucket,
              task.data.title,
              task.data.commit || '—',
            ])
            .map((row) => row.map(escapeCell)),
        ),
      );
    }
    lines.push('');
  }

  if (!tasks.length) {
    lines.push(
      '_No tasks yet. Create one: `bun run todo new --title "..."`_',
      '',
    );
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

function writeDashboard(tasks) {
  if (!existsSync(TASKS_DIR)) mkdirSync(TASKS_DIR, { recursive: true });
  const next = render(tasks);
  const current = existsSync(DASHBOARD)
    ? readFileSync(DASHBOARD, 'utf8')
    : null;
  if (current !== next) writeFileSync(DASHBOARD, next, 'utf8');
  return current !== next;
}

// ---------------------------------------------------------------------------
// Git helpers
// ---------------------------------------------------------------------------

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function currentBranch() {
  try {
    return git(['rev-parse', '--abbrev-ref', 'HEAD']);
  } catch {
    return null;
  }
}

function currentAgent() {
  if (process.env.AGENT_ID) return process.env.AGENT_ID;
  try {
    return git(['config', 'user.name']) || 'unknown';
  } catch {
    return 'unknown';
  }
}

function headCommit() {
  try {
    return git(['rev-parse', '--short', 'HEAD']);
  } catch {
    return '';
  }
}

function commitRoadmap(message) {
  const branch = currentBranch();
  if (branch === 'main' || branch === 'master') {
    throw new Error(
      `refusing to commit on ${branch} — create a feature branch first (see AGENTS.md · Branch policy)`,
    );
  }
  git(['add', 'tasks', 'TODO.md']);
  git(['commit', '-m', message, '--no-verify']);
  return headCommit();
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) {
      flags[key] = true;
      continue;
    }
    flags[key] = next;
    index += 1;
  }
  return { flags, positional };
}

function templateBody(data) {
  return `# ${data.id} · ${data.title}

## Context

<!-- Why this exists, current behaviour, what is missing. Replace this placeholder. -->

## Acceptance criteria

- [ ] **AC-1 —** <!-- first verifiable outcome -->
- [ ] **AC-2 —** <!-- second verifiable outcome -->

## Notes

<!-- Links, files, constraints. Optional. -->
`;
}

function validateEnum(flag, value, allowed) {
  if (!allowed.includes(value)) {
    throw new Error(
      `invalid --${flag} "${value}" (allowed: ${allowed.join(', ')})`,
    );
  }
}

function cmdNew(argv) {
  const { flags } = parseFlags(argv);
  const title = typeof flags.title === 'string' ? flags.title.trim() : '';
  if (!title) throw new Error('--title is required');

  const bucket =
    typeof flags.bucket === 'string' ? flags.bucket : 'Architecture';
  const prio = typeof flags.prio === 'string' ? flags.prio.toUpperCase() : 'P5';
  validateEnum('bucket', bucket, BUCKETS);
  validateEnum('prio', prio, PRIOS);

  const tasks = loadTasks();
  const id = nextId(tasks);
  if (!existsSync(TASKS_DIR)) mkdirSync(TASKS_DIR, { recursive: true });

  const data = {
    id,
    title,
    status: 'open',
    prio,
    bucket,
    area: typeof flags.area === 'string' ? flags.area : '',
    agent: '',
    commit: '',
    created: today(),
    updated: today(),
  };
  const file = path.join(TASKS_DIR, `${id}.md`);
  writeFileSync(file, serializeTask(data, templateBody(data)), 'utf8');
  writeDashboard([...tasks, { file, name: `${id}.md`, data, body: '' }]);

  console.log(`✓ created ${id} — ${title}`);
  console.log(`  file: tasks/${id}.md`);
  console.log(
    `  fill in Context + Acceptance criteria, then: bun run todo claim ${id}`,
  );
}

function cmdList(argv) {
  const { flags } = parseFlags(argv);
  const status = typeof flags.status === 'string' ? flags.status : 'open';
  if (status !== 'all') validateEnum('status', status, [...STATUSES, 'all']);

  const tasks = loadTasks()
    .filter((task) => status === 'all' || task.data.status === status)
    .sort(
      (a, b) =>
        prioRank(a.data.prio) - prioRank(b.data.prio) ||
        a.data.id.localeCompare(b.data.id),
    );

  if (!tasks.length) {
    console.log(`no ${status === 'all' ? '' : `${status} `}tasks`);
    return;
  }

  for (const task of tasks) {
    const agent = task.data.agent ? ` @${task.data.agent}` : '';
    console.log(
      `${task.data.id}  ${task.data.prio}  ${task.data.status.padEnd(8)} ${task.data.bucket.padEnd(13)} ${task.data.title}${agent}`,
    );
  }
}

function cmdClaim(argv) {
  const { flags, positional } = parseFlags(argv);
  const id = formatTaskId(positional[0] ?? '');
  const tasks = loadTasks();
  const task = findTask(tasks, id);
  const me = currentAgent();

  if (task.data.status === 'done' || task.data.status === 'obsolete') {
    if (!flags.force) {
      throw new Error(
        `${id} is ${task.data.status}; pass --force to reopen it`,
      );
    }
  }

  if (task.data.status === 'wip' && task.data.agent && task.data.agent !== me) {
    if (!flags.steal) {
      throw new Error(
        `${id} is already claimed by ${task.data.agent}. Use --steal --reason "..." to take it over.`,
      );
    }
    if (typeof flags.reason !== 'string' || !flags.reason.trim()) {
      throw new Error('--steal requires --reason "..."');
    }
    console.log(`! stealing ${id} from ${task.data.agent}: ${flags.reason}`);
  }

  if (task.data.status === 'wip' && task.data.agent === me) {
    console.log(`= ${id} already claimed by you (${me})`);
  } else {
    task.data.status = 'wip';
    task.data.agent = me;
    task.data.commit = 'WIP';
    save(task);
    writeDashboard(tasks);
    console.log(`✓ claimed ${id} as ${me}`);
  }

  if (flags.git) {
    const hash = commitRoadmap(`chore(todo): claim ${id}`);
    console.log(`  committed ${hash}`);
  }
}

function cmdDone(argv) {
  const { flags, positional } = parseFlags(argv);
  const id = formatTaskId(positional[0] ?? '');
  const tasks = loadTasks();
  const task = findTask(tasks, id);

  if (task.data.status === 'done') {
    console.log(`= ${id} is already done`);
    return;
  }
  if (task.data.status === 'open') {
    throw new Error(
      `${id} was never claimed — claim it first with: bun run todo claim ${id}`,
    );
  }

  const commit =
    typeof flags.commit === 'string' && flags.commit.trim()
      ? flags.commit.trim()
      : headCommit();
  task.data.status = 'done';
  task.data.commit = commit || '—';
  save(task);
  writeDashboard(tasks);

  console.log(`✓ ${id} done (commit ${task.data.commit})`);
  if (flags.git) {
    const hash = commitRoadmap(`chore(todo): ${id} done ${task.data.commit}`);
    console.log(`  committed ${hash}`);
  }
}

function cmdRender() {
  const changed = writeDashboard(loadTasks());
  console.log(
    changed ? '✓ TODO.md regenerated' : '= TODO.md already up to date',
  );
}

// The dashboard header date changes daily; a stale date is not stale content.
function withoutGeneratedDate(text) {
  return text.replace(/^_Generated \d{4}-\d{2}-\d{2} · /m, '_Generated · ');
}

function cmdCheck() {
  const errors = [];
  const tasks = loadTasks();
  const seen = new Set();

  for (const task of tasks) {
    const { data } = task;
    if (seen.has(data.id)) errors.push(`${task.name}: duplicate id ${data.id}`);
    seen.add(data.id);
    if (`${data.id}.md` !== task.name) {
      errors.push(`${task.name}: id ${data.id} does not match filename`);
    }
    if (!STATUSES.includes(data.status))
      errors.push(`${task.name}: bad status "${data.status}"`);
    if (!BUCKETS.includes(data.bucket))
      errors.push(`${task.name}: bad bucket "${data.bucket}"`);
    if (!PRIOS.includes(data.prio))
      errors.push(`${task.name}: bad prio "${data.prio}"`);
    if (!data.title) errors.push(`${task.name}: missing title`);
  }

  const expected = withoutGeneratedDate(render(tasks));
  const actual = withoutGeneratedDate(
    existsSync(DASHBOARD) ? readFileSync(DASHBOARD, 'utf8') : '',
  );
  if (actual !== expected)
    errors.push('TODO.md is out of date — run: bun run todo render');

  if (errors.length) {
    console.error('✗ roadmap check failed');
    for (const error of errors) console.error(`  - ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `✓ roadmap ok (${tasks.length} task${tasks.length === 1 ? '' : 's'})`,
  );
}

function usage() {
  console.log(`${projectName()} roadmap

  bun run todo new --title "..." [--bucket ${BUCKETS[0]}] [--prio P5] [--area "..."]
  bun run todo list [--status open|wip|done|obsolete|all]
  bun run todo claim TODO-001 [--steal --reason "..."] [--force] [--git]
  bun run todo done TODO-001 [--commit <hash>] [--git]
  bun run todo render
  bun run todo check

statuses: ${STATUSES.join(' · ')}
buckets:  ${BUCKETS.join(' · ')}
prios:    ${PRIOS.join(' · ')} (P9 highest)`);
}

function main(argv) {
  const [command = 'help', ...rest] = argv;
  try {
    switch (command) {
      case 'new':
      case 'add':
        return cmdNew(rest);
      case 'list':
      case 'ls':
        return cmdList(rest);
      case 'claim':
        return cmdClaim(rest);
      case 'done':
        return cmdDone(rest);
      case 'render':
        return cmdRender(rest);
      case 'check':
        return cmdCheck(rest);
      case 'help':
      case '--help':
      case '-h':
        return usage();
      default:
        usage();
        throw new Error(`unknown command "${command}"`);
    }
  } catch (error) {
    console.error(`✗ ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1]) {
  const invoked = realpathSync(process.argv[1]);
  const self = realpathSync(fileURLToPath(import.meta.url));
  if (invoked === self) main(process.argv.slice(2));
}
