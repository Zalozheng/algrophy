import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import ignore from 'ignore';

const DEFAULT_IGNORE = [
  '.git/',
  'node_modules/',
  'dist/',
  'build/',
  'out/',
  'target/',
  '.next/',
  '.nuxt/',
  '.svelte-kit/',
  '.cache/',
  '__pycache__/',
  '.venv/',
  'venv/',
  '.idea/',
  '.vscode/',
  '.DS_Store',
  '*.lock',
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  '*.min.js',
  '*.map',
  'algrophy-out/',
  'ingested/'
];

export async function loadIgnore(projectDir) {
  const ig = ignore().add(DEFAULT_IGNORE);
  const algIgnore = path.join(projectDir, '.algignore');
  const gitIgnore = path.join(projectDir, '.gitignore');
  for (const f of [gitIgnore, algIgnore]) {
    if (existsSync(f)) {
      try {
        const txt = await fs.readFile(f, 'utf8');
        ig.add(txt);
      } catch {}
    }
  }
  return ig;
}

export async function walk(projectDir, ig, { maxFileSize = 1_000_000 } = {}) {
  const out = [];
  async function visit(absDir) {
    let entries;
    try { entries = await fs.readdir(absDir, { withFileTypes: true }); }
    catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.') && !['.algignore', '.gitignore'].includes(e.name)) continue;
      const abs = path.join(absDir, e.name);
      const rel = path.relative(projectDir, abs).replace(/\\/g, '/');
      if (!rel) continue;
      // ignore lib needs trailing slash for dir test
      const testPath = e.isDirectory() ? rel + '/' : rel;
      if (ig.ignores(testPath)) continue;
      if (e.isDirectory()) {
        await visit(abs);
      } else if (e.isFile()) {
        try {
          const st = statSync(abs);
          if (st.size > maxFileSize) continue;
          out.push({ abs, rel, size: st.size });
        } catch {}
      }
    }
  }
  await visit(projectDir);
  return out;
}
