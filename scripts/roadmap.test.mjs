import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  readFileSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  parseTask,
  serializeTask,
  render,
  renderTable,
  formatTaskId,
  PRIOS,
  BUCKETS,
  STATUSES,
} from './roadmap.mjs';

const SCRIPT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'roadmap.mjs',
);

function makeTask(overrides = {}) {
  return {
    data: {
      id: 'TODO-001',
      title: 'Example',
      status: 'open',
      prio: 'P5',
      bucket: 'Architecture',
      area: '',
      agent: '',
      commit: '',
      created: '2026-12-06',
      updated: '2026-12-06',
      ...overrides,
    },
    body: '# TODO-001 · Example\n',
  };
}

test('frontmatter round-trips through parse and serialize', () => {
  const source =
    '+++\nid = "TODO-007"\ntitle = "Has a \\"quote\\" inside"\nstatus = "open"\n+++\n\n# Body\n';
  const { data, body } = parseTask(source);
  assert.equal(data.id, 'TODO-007');
  assert.equal(data.title, 'Has a "quote" inside');
  assert.equal(body, '\n# Body\n');

  const again = parseTask(serializeTask(data, body));
  assert.equal(again.data.title, data.title);
  assert.equal(again.body, body);
});

test('parse rejects a file without frontmatter fences', () => {
  assert.throws(() => parseTask('# no frontmatter\n'), /opening/);
});

test('formatTaskId normalizes shorthand and rejects garbage', () => {
  assert.equal(formatTaskId('1'), 'TODO-001');
  assert.equal(formatTaskId('todo-42'), 'TODO-042');
  assert.throws(() => formatTaskId('abc'), /invalid task id/);
});

test('render groups by status and sorts by priority', () => {
  const tasks = [
    makeTask({ id: 'TODO-001', title: 'Low', status: 'open', prio: 'P2' }),
    makeTask({ id: 'TODO-002', title: 'High', status: 'open', prio: 'P9' }),
    makeTask({
      id: 'TODO-003',
      title: 'Doing',
      status: 'wip',
      prio: 'P5',
      agent: 'dev-hieu',
    }),
    makeTask({
      id: 'TODO-004',
      title: 'Shipped',
      status: 'done',
      prio: 'P5',
      commit: 'abc1234',
    }),
  ];

  const out = render(tasks);

  assert.match(out, /GENERATED FILE - DO NOT EDIT/);
  assert.match(out, /## In progress \(1\)/);
  assert.match(out, /## Open \(2\)/);
  assert.match(out, /## Done \(1\)/);
  assert.ok(
    out.indexOf('TODO-002') < out.indexOf('TODO-001'),
    'P9 must sort before P2',
  );
  assert.match(out, /abc1234/);
  assert.match(out, /dev-hieu/);
});

test('render escapes pipes in titles', () => {
  const out = render([makeTask({ title: 'a | b' })]);
  assert.match(out, /a \\\| b/);
});

test('enum lists match the documented vocabulary', () => {
  assert.deepEqual(STATUSES, ['open', 'wip', 'done', 'obsolete']);
  assert.deepEqual(BUCKETS, [
    'Correctness',
    'Hardening',
    'Prevention',
    'Security',
    'Performance',
    'Architecture',
    'Docs',
    'Migration',
    'Cleanup',
  ]);
  assert.equal(PRIOS[0], 'P9');
});

test('renderTable pads cells the way Prettier does', () => {
  const out = renderTable(
    ['ID', 'Prio'],
    [
      ['TODO-001', 'P6'],
      ['X', 'Longer value here'],
    ],
  );
  assert.deepEqual(out, [
    '| ID       | Prio              |',
    '| -------- | ----------------- |',
    '| TODO-001 | P6                |',
    '| X        | Longer value here |',
  ]);
});

test('render is idempotent', () => {
  const tasks = [
    makeTask({ id: 'TODO-001' }),
    makeTask({ id: 'TODO-002', status: 'done', commit: 'abc1234' }),
  ];
  assert.equal(render(tasks), render(tasks));
});

function sandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'workflow-roadmap-'));
  mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  copyFileSync(SCRIPT, path.join(dir, 'scripts', 'roadmap.mjs'));
  return dir;
}

function run(dir, ...args) {
  return execFileSync(
    process.execPath,
    [path.join(dir, 'scripts', 'roadmap.mjs'), ...args],
    {
      cwd: dir,
      encoding: 'utf8',
    },
  );
}

test('new creates a task file and a rendered dashboard', () => {
  const dir = sandbox();
  const out = run(
    dir,
    'new',
    '--title',
    'Backup prod database nightly',
    '--prio',
    'P7',
    '--bucket',
    'Hardening',
  );

  assert.match(out, /created TODO-001/);
  const taskFile = path.join(dir, 'tasks', 'TODO-001.md');
  assert.ok(existsSync(taskFile));

  const { data, body } = parseTask(readFileSync(taskFile, 'utf8'));
  assert.equal(data.status, 'open');
  assert.equal(data.prio, 'P7');
  assert.equal(data.bucket, 'Hardening');
  assert.equal(data.agent, '');
  assert.match(body, /## Acceptance criteria/);

  const dashboard = readFileSync(path.join(dir, 'TODO.md'), 'utf8');
  assert.match(dashboard, /TODO-001/);
  assert.match(dashboard, /Backup prod database nightly/);
});

test('claim marks the task wip and records the agent', () => {
  const dir = sandbox();
  run(dir, 'new', '--title', 'Something');
  const out = execFileSync(
    process.execPath,
    [path.join(dir, 'scripts', 'roadmap.mjs'), 'claim', 'TODO-001'],
    {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, AGENT_ID: 'dev-hieu' },
    },
  );

  assert.match(out, /claimed TODO-001 as dev-hieu/);
  const { data } = parseTask(
    readFileSync(path.join(dir, 'tasks', 'TODO-001.md'), 'utf8'),
  );
  assert.equal(data.status, 'wip');
  assert.equal(data.agent, 'dev-hieu');
  assert.equal(data.commit, 'WIP');
});

test('claim refuses a task held by another agent unless stealing', () => {
  const dir = sandbox();
  run(dir, 'new', '--title', 'Something');
  const script = path.join(dir, 'scripts', 'roadmap.mjs');
  execFileSync(process.execPath, [script, 'claim', 'TODO-001'], {
    cwd: dir,
    env: { ...process.env, AGENT_ID: 'alice' },
  });

  assert.throws(
    () =>
      execFileSync(process.execPath, [script, 'claim', 'TODO-001'], {
        cwd: dir,
        env: { ...process.env, AGENT_ID: 'bob' },
        stdio: 'pipe',
      }),
    /already claimed by alice/,
  );

  const out = execFileSync(
    process.execPath,
    [script, 'claim', 'TODO-001', '--steal', '--reason', 'alice is on holiday'],
    { cwd: dir, env: { ...process.env, AGENT_ID: 'bob' }, encoding: 'utf8' },
  );
  assert.match(out, /stealing TODO-001 from alice/);
  const { data } = parseTask(
    readFileSync(path.join(dir, 'tasks', 'TODO-001.md'), 'utf8'),
  );
  assert.equal(data.agent, 'bob');
});

test('done records the commit and closes the task', () => {
  const dir = sandbox();
  run(dir, 'new', '--title', 'Something');
  run(dir, 'claim', 'TODO-001');
  const out = run(dir, 'done', 'TODO-001', '--commit', 'deadbee');

  assert.match(out, /TODO-001 done \(commit deadbee\)/);
  const { data } = parseTask(
    readFileSync(path.join(dir, 'tasks', 'TODO-001.md'), 'utf8'),
  );
  assert.equal(data.status, 'done');
  assert.equal(data.commit, 'deadbee');

  const dashboard = readFileSync(path.join(dir, 'TODO.md'), 'utf8');
  assert.match(dashboard, /## Done \(1\)/);
});

test('check fails when the dashboard is stale', () => {
  const dir = sandbox();
  run(dir, 'new', '--title', 'Something');
  writeFileSync(path.join(dir, 'TODO.md'), 'stale\n');

  assert.throws(
    () =>
      execFileSync(
        process.execPath,
        [path.join(dir, 'scripts', 'roadmap.mjs'), 'check'],
        { cwd: dir, stdio: 'pipe' },
      ),
    /out of date/,
  );

  run(dir, 'render');
  assert.match(run(dir, 'check'), /roadmap ok \(1 task\)/);
});

test('check ignores the daily date in the dashboard header', () => {
  const dir = sandbox();
  run(dir, 'new', '--title', 'Something');
  const dashboard = readFileSync(path.join(dir, 'TODO.md'), 'utf8');
  writeFileSync(
    path.join(dir, 'TODO.md'),
    dashboard.replace(/_Generated \d{4}-\d{2}-\d{2}/, '_Generated 2020-01-01'),
  );

  assert.match(run(dir, 'check'), /roadmap ok \(1 task\)/);
});
