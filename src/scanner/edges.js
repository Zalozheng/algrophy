// Build edges between files. Ported from server.py inner loop: basename string/path/wikilink match.
// O(N * total_content). Acceptable for Phase 1. Phase 2 will add import/require parsing.
import path from 'node:path';

export function buildEdges(nodes, contents) {
  // nodes: [{id, name, ...}], contents: Map<id, string>
  const edges = [];
  const byId = new Map(nodes.map(n => [n.id, n]));
  const ids = [...byId.keys()];

  // Precompute basename (no ext) -> [id]
  const baseIndex = new Map();
  for (const n of nodes) {
    const base = path.basename(n.id, path.extname(n.id));
    if (!baseIndex.has(base)) baseIndex.set(base, []);
    baseIndex.get(base).push(n.id);
  }

  for (const fid of ids) {
    const content = contents.get(fid);
    if (!content) continue;
    for (const otherId of ids) {
      if (fid === otherId) continue;
      const base = path.basename(otherId, path.extname(otherId));
      if (!base || base.length < 2) continue;
      // cheap contains first
      if (!content.includes(base)) continue;
      // structured matches, like server.py
      if (content.includes(`'${base}'`) ||
          content.includes(`"${base}"`) ||
          content.includes(`/${base}`) ||
          content.includes(`[[${base}]]`)) {
        edges.push({ source: fid, target: otherId });
      }
    }
  }

  // Update in/out degrees on nodes
  for (const n of nodes) { n.in_degree = 0; n.out_degree = 0; }
  for (const e of edges) {
    byId.get(e.source).out_degree++;
    byId.get(e.target).in_degree++;
  }

  return edges;
}
