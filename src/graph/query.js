// Graph traversal + metrics.
function adj(graph) {
  const out = new Map();
  const inn = new Map();
  for (const n of graph.nodes) { out.set(n.id, []); inn.set(n.id, []); }
  for (const e of graph.edges) {
    const s = typeof e.source === 'object' ? e.source.id : e.source;
    const t = typeof e.target === 'object' ? e.target.id : e.target;
    if (out.has(s)) out.get(s).push(t);
    if (inn.has(t)) inn.get(t).push(s);
  }
  return { out, inn };
}

export function neighbors(graph, id, depth = 1) {
  const { out, inn } = adj(graph);
  const visited = new Set([id]);
  let frontier = [id];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const cur of frontier) {
      for (const nb of [...(out.get(cur) || []), ...(inn.get(cur) || [])]) {
        if (!visited.has(nb)) { visited.add(nb); next.push(nb); }
      }
    }
    frontier = next;
    if (!frontier.length) break;
  }
  const byId = new Map(graph.nodes.map(n => [n.id, n]));
  const nodes = [...visited].map(v => byId.get(v)).filter(Boolean);
  const edges = graph.edges.filter(e => {
    const s = typeof e.source === 'object' ? e.source.id : e.source;
    const t = typeof e.target === 'object' ? e.target.id : e.target;
    return visited.has(s) && visited.has(t);
  });
  return { nodes, edges };
}

export function shortestPath(graph, from, to) {
  const { out, inn } = adj(graph);
  // undirected BFS
  const prev = new Map();
  prev.set(from, null);
  const q = [from];
  while (q.length) {
    const cur = q.shift();
    if (cur === to) break;
    for (const nb of [...(out.get(cur) || []), ...(inn.get(cur) || [])]) {
      if (!prev.has(nb)) { prev.set(nb, cur); q.push(nb); }
    }
  }
  if (!prev.has(to)) return { path: [] };
  const path = [];
  let cur = to;
  while (cur !== null) { path.unshift(cur); cur = prev.get(cur); }
  return { path };
}

export function search(graph, query) {
  const q = (query || '').toLowerCase();
  if (!q) return [];
  return graph.nodes.filter(n => {
    if (n.id.toLowerCase().includes(q)) return true;
    if (n.ast) {
      if (n.ast.classes.some(c => c.toLowerCase().includes(q))) return true;
      if (n.ast.functions.some(f => f.toLowerCase().includes(q))) return true;
    }
    return false;
  }).slice(0, 100);
}

export function godNodes(graph, topK = 10) {
  return [...graph.nodes]
    .map(n => ({ id: n.id, name: n.name, degree: (n.in_degree || 0) + (n.out_degree || 0), loc: n.loc || 0 }))
    .sort((a, b) => b.degree - a.degree)
    .slice(0, topK);
}

export function crossModule(graph) {
  const out = [];
  for (const e of graph.edges) {
    const s = typeof e.source === 'object' ? e.source.id : e.source;
    const t = typeof e.target === 'object' ? e.target.id : e.target;
    const sd = s.split('/').slice(0, -1).join('/') || '/';
    const td = t.split('/').slice(0, -1).join('/') || '/';
    if (sd !== td) out.push({ source: s, target: t, from: sd, to: td });
  }
  return out;
}
