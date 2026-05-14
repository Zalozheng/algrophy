// Produce a standalone HTML by inlining graph data into the ui template.
// Replaces `fetch('/api/graph')` with an inline JSON payload so the file works offline.
export function exportHTML(graph, templateHtml) {
  const payload = JSON.stringify(graph).replace(/</g, '\\u003c');
  // Inject a prelude <script> right after <body> that sets window.__ALGROPHY_DATA__.
  // Then rewrite the fetchGraph function call to consume it.
  const prelude = `<script>window.__ALGROPHY_DATA__ = ${payload};</script>\n`;
  let out = templateHtml.replace('<body>', `<body>\n${prelude}`);

  // Rewrite fetchGraph so it uses inline data and also disable /api/file.
  out = out.replace(
    /async function fetchGraph\(\)[\s\S]*?renderGraph\(\);\s*\}/,
    `async function fetchGraph() {
      graphData = window.__ALGROPHY_DATA__;
      document.getElementById('proj-name').innerText = \`工作区: \${graphData.project} (offline)\`;
      document.getElementById('stat-files').innerText = graphData.nodes.length;
      document.getElementById('stat-edges').innerText = graphData.edges.length;
      document.getElementById('stat-loc').innerText = graphData.nodes.reduce((acc, n) => acc + (n.loc || 0), 0);
      renderGraph();
    }`
  );
  // Disable remote file fetch in offline export
  out = out.replace(
    /const res = await fetch\(`\/api\/file\?path=\$\{encodeURIComponent\(d\.id\)\}`\);\s*const code = await res\.text\(\);/,
    `const code = '// offline export: source not embedded';`
  );
  return out;
}
