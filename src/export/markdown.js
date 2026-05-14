import { godNodes, crossModule } from '../graph/query.js';

export function exportMarkdown(graph) {
  let md = `# Architecture Context: ${graph.project}\n\n`;
  md += `_Generated: ${graph.meta?.scannedAt || new Date().toISOString()}_\n\n`;
  md += `- Nodes: ${graph.nodes.length}\n`;
  md += `- Edges: ${graph.edges.length}\n`;
  md += `- Total LOC: ${graph.meta?.totalLoc ?? graph.nodes.reduce((a, n) => a + (n.loc || 0), 0)}\n\n`;

  md += `## 1. God Nodes (Top Core Modules)\n\n`;
  for (const g of godNodes(graph, 10)) {
    const node = graph.nodes.find(n => n.id === g.id);
    md += `- **${g.id}** — LOC: ${g.loc}, In: ${node.in_degree}, Out: ${node.out_degree}\n`;
    if (node.ast?.functions?.length) {
      md += `  - Funcs: ${node.ast.functions.slice(0, 5).join(', ')}\n`;
    }
    if (node.ast?.classes?.length) {
      md += `  - Classes: ${node.ast.classes.slice(0, 5).join(', ')}\n`;
    }
  }

  md += `\n## 2. Cross-Module Connections\n\n`;
  const xm = crossModule(graph).slice(0, 30);
  if (xm.length === 0) md += `_None detected._\n`;
  for (const e of xm) md += `- \`${e.source}\` → \`${e.target}\` (_${e.from}_ → _${e.to}_)\n`;

  md += `\n## 3. Markdown Outlines\n`;
  const docs = graph.nodes.filter(n => n.isDoc && n.md_tree?.length);
  if (!docs.length) md += `\n_No markdown documents indexed._\n`;
  for (const n of docs) {
    md += `\n### 📄 ${n.id}\n\n`;
    for (const h of n.md_tree) {
      md += `${'  '.repeat(Math.max(0, h.level - 1))}- ${h.text}\n`;
    }
  }

  md += `\n## 4. Dependency Graph (raw)\n\n\`\`\`json\n`;
  const edgesFlat = graph.edges.map(e => ({
    from: typeof e.source === 'object' ? e.source.id : e.source,
    to: typeof e.target === 'object' ? e.target.id : e.target
  }));
  md += JSON.stringify(edgesFlat, null, 2);
  md += `\n\`\`\`\n`;
  return md;
}
