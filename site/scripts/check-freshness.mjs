#!/usr/bin/env node
/**
 * Offline snapshot freshness gate.
 *
 * This script regenerates committed snapshot data from the required source
 * checkouts and compares the result with the committed snapshots. It also
 * verifies that canonical Markdown remains untouched by generation.
 *
 * This is intentionally an offline preparation/verification step. It does not
 * publish, deploy, or otherwise mutate remote state.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '../..');
const siteDir = join(repoRoot, 'site');
const snapshotFiles = [
  'data/blog-feed.json',
  'data/guides.json',
];
const builders = [
  'scripts/build-feed.ts',
  'scripts/build-guides.ts',
];
const markdownRoots = [
  'okf',
  'site/src/content',
  'site/public/guides',
];
const volatileKeys = new Set([
  'generatedAt',
  'generated_at',
  'builtAt',
  'built_at',
  'updatedAt',
  'updated_at',
]);

function hashBuffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function collectMarkdown(dir, result = new Map()) {
  if (!existsSync(dir)) return result;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      collectMarkdown(fullPath, result);
    } else if (entry.endsWith('.md')) {
      const content = readFileSync(fullPath);
      result.set(relative(repoRoot, fullPath), {
        content,
        hash: hashBuffer(content),
      });
    }
  }
  return result;
}

function stableNormalize(value) {
  if (Array.isArray(value)) {
    return value.map(stableNormalize);
  }
  if (value && typeof value === 'object') {
    const normalized = {};
    for (const key of Object.keys(value).sort()) {
      if (volatileKeys.has(key)) continue;
      normalized[key] = stableNormalize(value[key]);
    }
    return normalized;
  }
  return value;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function snapshotDiff(beforePath, afterPath) {
  const before = stableNormalize(readJson(beforePath));
  const after = stableNormalize(readJson(afterPath));
  return JSON.stringify(before) !== JSON.stringify(after);
}

function runBuilder(script) {
  const result = spawnSync('pnpm', ['exec', 'tsx', script], {
    cwd: siteDir,
    env: {
      ...process.env,
      CI: 'true',
      FRESHNESS_OFFLINE: '1',
    },
    encoding: 'utf8',
  });

  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? '');
    process.stderr.write(result.stderr ?? '');
    throw new Error(`Snapshot builder failed: ${script} (exit ${result.status})`);
  }
}

const snapshotBackups = new Map();
const markdownBackups = new Map();
const errors = [];

try {
  for (const relativePath of snapshotFiles) {
    const fullPath = join(siteDir, relativePath);
    snapshotBackups.set(relativePath, existsSync(fullPath) ? readFileSync(fullPath) : null);
  }

  const markdownBefore = new Map();
  for (const relativeRoot of markdownRoots) {
    const rootPath = join(repoRoot, relativeRoot);
    collectMarkdown(rootPath, markdownBefore);
  }
  for (const [relativePath, entry] of markdownBefore) {
    markdownBackups.set(relativePath, entry.content);
  }

  for (const builder of builders) {
    runBuilder(builder);
  }

  for (const relativePath of snapshotFiles) {
    const fullPath = join(siteDir, relativePath);
    const expected = snapshotBackups.get(relativePath);
    if (!existsSync(fullPath)) {
      errors.push(`Snapshot missing after generation: ${relativePath}`);
      continue;
    }
    if (expected === null) {
      errors.push(`Committed snapshot was not present before generation: ${relativePath}`);
      continue;
    }
    if (snapshotDiff(fullPath, join(siteDir, relativePath))) {
      // The comparison above uses the live file twice only if it was not
      // restored, so compare against the backed-up bytes by parsing them.
      const current = stableNormalize(readJson(fullPath));
      const committed = stableNormalize(JSON.parse(expected.toString('utf8')));
      if (JSON.stringify(current) !== JSON.stringify(committed)) {
        errors.push(`Out-of-date snapshot: ${relativePath}`);
      }
    } else {
      const current = stableNormalize(readJson(fullPath));
      const committed = stableNormalize(JSON.parse(expected.toString('utf8')));
      if (JSON.stringify(current) !== JSON.stringify(committed)) {
        errors.push(`Out-of-date snapshot: ${relativePath}`);
      }
    }
  }

  const markdownAfter = new Map();
  for (const relativeRoot of markdownRoots) {
    const rootPath = join(repoRoot, relativeRoot);
    collectMarkdown(rootPath, markdownAfter);
  }

  for (const [relativePath, before] of markdownBefore) {
    const after = markdownAfter.get(relativePath);
    if (!after || after.hash !== before.hash) {
      errors.push(`Generator modified canonical Markdown: ${relativePath}`);
    }
  }
  for (const relativePath of markdownAfter.keys()) {
    if (!markdownBefore.has(relativePath)) {
      errors.push(`Generator created unexpected Markdown: ${relativePath}`);
    }
  }
} catch (error) {
  errors.push(error instanceof Error ? error.message : String(error));
} finally {
  // Always restore the working tree so this gate is side-effect free.
  for (const [relativePath, content] of snapshotBackups) {
    const fullPath = join(siteDir, relativePath);
    if (content === null) {
      try {
        writeFileSync(fullPath, '');
      } catch {
        // Best-effort cleanup only.
      }
    } else {
      writeFileSync(fullPath, content);
    }
  }
  for (const [relativePath, content] of markdownBackups) {
    writeFileSync(join(repoRoot, relativePath), content);
  }
}

if (errors.length > 0) {
  for (const error of errors) {
    process.stderr.write(`freshness: ${error}\n`);
  }
  process.exit(1);
}

process.stdout.write('freshness: committed snapshots and canonical Markdown are up to date\n');
