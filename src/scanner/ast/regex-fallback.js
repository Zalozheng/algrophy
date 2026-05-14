// Regex AST extraction. Ported from server.py::extract_ast_info.
export function extractAst(content, ext) {
  const info = { classes: [], functions: [] };
  try {
    if (ext === '.py') {
      info.classes = matchAll(/^class\s+([a-zA-Z0-9_]+)/gm, content);
      info.functions = matchAll(/^def\s+([a-zA-Z0-9_]+)/gm, content);
    } else if (ext === '.js' || ext === '.ts' || ext === '.tsx' || ext === '.jsx' || ext === '.vue' || ext === '.mjs' || ext === '.cjs') {
      info.classes = matchAll(/class\s+([a-zA-Z0-9_]+)/g, content);
      const fns = [];
      const fnRe = /(?:function\s+([a-zA-Z0-9_]+)|(?:const|let|var)\s+([a-zA-Z0-9_]+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>)/g;
      let m;
      while ((m = fnRe.exec(content)) !== null) {
        fns.push(m[1] || m[2]);
      }
      info.functions = fns.filter(Boolean);
    } else if (ext === '.java' || ext === '.cs') {
      info.classes = matchAll(/(?:class|interface)\s+([a-zA-Z0-9_]+)/g, content);
      info.functions = matchAll(/(?:public|private|protected)[^\n]*?\s+([a-zA-Z0-9_]+)\s*\(/g, content);
    } else if (ext === '.go') {
      info.classes = matchAll(/type\s+([a-zA-Z0-9_]+)\s+struct/g, content);
      info.functions = matchAll(/func\s+(?:\([^)]+\)\s+)?([a-zA-Z0-9_]+)\s*\(/g, content);
    } else if (ext === '.rs') {
      info.classes = matchAll(/(?:struct|enum|trait)\s+([a-zA-Z0-9_]+)/g, content);
      info.functions = matchAll(/fn\s+([a-zA-Z0-9_]+)\s*[<(]/g, content);
    } else if (ext === '.cpp' || ext === '.c' || ext === '.h' || ext === '.hpp') {
      info.classes = matchAll(/(?:class|struct)\s+([a-zA-Z0-9_]+)/g, content);
      info.functions = matchAll(/^[a-zA-Z_][a-zA-Z0-9_:<>*&\s]*\s+([a-zA-Z0-9_]+)\s*\(/gm, content);
    } else if (ext === '.php') {
      info.classes = matchAll(/class\s+([a-zA-Z0-9_]+)/g, content);
      info.functions = matchAll(/function\s+([a-zA-Z0-9_]+)/g, content);
    }
  } catch {}
  // dedupe + cap
  info.classes = [...new Set(info.classes)].slice(0, 200);
  info.functions = [...new Set(info.functions)].slice(0, 500);
  return info;
}

function matchAll(re, content) {
  const out = [];
  let m;
  while ((m = re.exec(content)) !== null) {
    out.push(m[1]);
  }
  return out;
}
