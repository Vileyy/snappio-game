#!/usr/bin/env node
/**
 * Block staged secret-like files and credential patterns.
 * Runs from `.githooks/pre-commit`; scans the staged index, not the working tree.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ALLOWED_ENV = /(^|\/)\.env\.(example|sample|template|dist)$/i;
const SECRET_PATHS = [
  /(^|\/)\.env(\..+)?$/i,
  /\.(pem|key|p12|pfx|jks|keystore|mobileprovision)$/i,
  /(^|\/)id_(rsa|dsa|ecdsa|ed25519)(\.pub)?$/i,
  /(^|\/)credentials(\.[^/]+)?$/i,
  /(^|\/)\.clerk-sk\.live$/i,
];

export const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,})\b/,
  /\b(sk|rk)_live_[A-Za-z0-9]{16,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /(api[_-]?key|secret|token|password)["']?\s*[:=]\s*["'][A-Za-z0-9_\-./+]{24,}["']/i,
];

const PLACEHOLDER = /(example|placeholder|changeme|change[_-]?me|your[_-]|dummy|sample|replace)/i;
// The guard's own test file contains fake credential fixtures.
const SELF_TEST = /(^|\/)scripts\/check-secrets\.test\.mjs$/;

export function isSecretPath(name) {
  if (ALLOWED_ENV.test(name)) return false;
  const normalized = name.replace(/\\/g, '/');
  return SECRET_PATHS.some((pattern) => pattern.test(normalized));
}

export function findSecretHits(name, content) {
  if (SELF_TEST.test(name.replace(/\\/g, '/'))) return [];
  if (isSecretPath(name)) return [`secret-like filename: ${name}`];
  if (content.includes('\0')) return [];
  const hits = [];
  for (const pattern of SECRET_PATTERNS) {
    const match = pattern.exec(content);
    if (match && !PLACEHOLDER.test(match[0])) {
      hits.push(`${name}: matches ${pattern.source.slice(0, 40)}…`);
    }
  }
  return hits;
}

function gitFiles(args) {
  const out = execFileSync('git', args, { encoding: 'utf8' }).trim();
  return out ? out.split('\n') : [];
}

function readContent(name, all) {
  try {
    return all
      ? readFileSync(name, 'utf8')
      : execFileSync('git', ['show', `:${name}`], {
          encoding: 'utf8',
          maxBuffer: 10 * 1024 * 1024,
        });
  } catch {
    // Binary or unreadable entry: path check still applies.
    return '';
  }
}

function main(argv) {
  const all = argv.includes('--all');
  const files = all
    ? gitFiles(['ls-files'])
    : gitFiles(['diff', '--cached', '--name-only', '--diff-filter=ACM']);
  const hits = [];
  for (const name of files) {
    hits.push(...findSecretHits(name, readContent(name, all)));
  }
  if (hits.length) {
    console.error('✗ secret guard blocked this commit:');
    for (const hit of hits) console.error(`  - ${hit}`);
    console.error('Remove the secret from the staging area, add the file to .gitignore,');
    console.error('and rotate the credential if it was ever committed.');
    process.exitCode = 1;
    return;
  }
  console.log('✓ secret guard ok');
}

if (process.argv[1]) {
  const invoked = realpathSync(process.argv[1]);
  const self = realpathSync(fileURLToPath(import.meta.url));
  if (invoked === self) main(process.argv.slice(2));
}
