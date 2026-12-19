import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { findSecretHits, isSecretPath } from './check-secrets.mjs';

const SCRIPT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'check-secrets.mjs',
);

test('secret-like paths are blocked, examples allowed', () => {
  for (const name of [
    '.env',
    'backend/.env.production',
    'certs/server.pem',
    'android/app/upload.keystore',
    'credentials.txt',
    'id_ed25519',
  ]) {
    assert.equal(isSecretPath(name), true, `${name} should be blocked`);
  }
  for (const name of ['.env.example', '.env.sample', 'src/env.ts', 'README.md']) {
    assert.equal(isSecretPath(name), false, `${name} should be allowed`);
  }
});

test('credential patterns are detected and placeholders ignored', () => {
  assert.ok(
    findSecretHits('src/config.ts', 'const key = "AKIAABCDEFGHIJKLMNOP";').length,
  );
  assert.ok(
    findSecretHits(
      'src/auth.ts',
      'const k = "-----BEGIN RSA PRIVATE KEY-----";',
    ).length,
  );
  assert.equal(
    findSecretHits('src/config.ts', '// password = "your-placeholder-value-here"').length,
    0,
  );
  assert.equal(findSecretHits('src/index.ts', 'export const ok = 1;').length, 0);
});

test('--all scans tracked files for leaked credentials', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'secret-all-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  writeFileSync(
    path.join(dir, 'config.ts'),
    'const token = "ghp_1234567890123456789012345678901234567890";\n',
  );
  execFileSync('git', ['add', 'config.ts'], { cwd: dir });
  assert.throws(
    () =>
      execFileSync(process.execPath, [SCRIPT, '--all'], {
        cwd: dir,
        stdio: 'pipe',
      }),
    /secret guard blocked/,
  );
});
