// Parse markdown headings + wikilinks. Port of server.py::parse_markdown_tree + new wikilink extraction.
export function parseMarkdown(content) {
  const tree = [];
  const wikilinks = new Set();
  const lines = content.split(/\r?\n/);
  let inFence = false;
  for (const raw of lines) {
    const line = raw;
    const fenceMatch = line.trim().match(/^(```|~~~)/);
    if (fenceMatch) { inFence = !inFence; continue; }
    if (inFence) continue;
    const m = line.trim().match(/^(#{1,6})\s+(.+)/);
    if (m) {
      tree.push({ level: m[1].length, text: m[2].trim() });
    }
  }
  // wikilinks [[target]] or [[target|alias]]
  const wlRe = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;
  let wm;
  while ((wm = wlRe.exec(content)) !== null) {
    wikilinks.add(wm[1].trim());
  }
  return { tree, wikilinks: [...wikilinks] };
}
