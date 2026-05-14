import path from 'node:path';
import fs from 'node:fs/promises';
import { loadIgnore, walk } from './walker.js';
import { extractAst } from './ast/regex-fallback.js';
import { parseMarkdown } from './markdown.js';
import { buildEdges } from './edges.js';

const CODE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.java', '.go', '.rs', '.cpp', '.c', '.h', '.hpp', '.vue', '.php', '.cs']);
const DOC_EXTS = new Set(['.md', '.markdown', '.txt', '.rst']);

export async function scan(projectDir, opts = {}) {
  const ig = await loadIgnore(projectDir);
  const files = await walk(projectDir, ig, { maxFileSize: opts.maxFileSize ?? 1_000_000 });

  const nodes = [];
  const contents = new Map();

  for (const f of files) {
    const ext = path.extname(f.rel).toLowerCase();
    const baseName = path.basename(f.rel);
    const isCode = CODE_EXTS.has(ext);
    const isDoc = DOC_EXTS.has(ext);
    if (!isCode && !isDoc && baseName !== 'manifest.json') continue;

    let content = '';
    try { content = await fs.readFile(f.abs, 'utf8'); } catch { continue; }
    contents.set(f.rel, content);

    const loc = isCode ? content.split(/\r?\n/).length : 0;
    const ast = isCode ? extractAst(content, ext) : { classes: [], functions: [] };
    const node = {
      id: f.rel,
      name: baseName,
      dir: path.dirname(f.rel) === '.' ? '/' : path.dirname(f.rel),
      ext,
      isDoc,
      loc,
      in_degree: 0,
      out_degree: 0,
      ast
    };
    if (isDoc) {
      const md = parseMarkdown(content);
      node.md_tree = md.tree;
      node.wikilinks = md.wikilinks;
    }
    nodes.push(node);
  }

  const edges = buildEdges(nodes, contents);

  return {
    project: path.basename(path.resolve(projectDir)),
    nodes,
    edges,
    meta: {
      scannedAt: new Date().toISOString(),
      totalLoc: nodes.reduce((a, n) => a + (n.loc || 0), 0),
      fileCount: nodes.length
    }
  };
}
