import { Command } from 'commander';
import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { scan } from './scanner/index.js';
import { startServer } from './server/index.js';
import { exportJSON } from './export/json.js';
import { exportMarkdown } from './export/markdown.js';
import { exportHTML } from './export/html.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');

async function readPkg() {
  const raw = await fs.readFile(path.join(PKG_ROOT, 'package.json'), 'utf8');
  return JSON.parse(raw);
}

async function openInBrowser(url) {
  try {
    const { default: open } = await import('open');
    await open(url);
  } catch {
    console.log(`(open failed) Visit ${url} manually.`);
  }
}

function resolveDir(dir) {
  return path.resolve(process.cwd(), dir || '.');
}

export async function run(argv) {
  const pkg = await readPkg();
  const program = new Command();

  program
    .name('algrophy')
    .description(pkg.description)
    .version(pkg.version);

  program
    .command('serve', { isDefault: true })
    .description('Scan a project and open the interactive graph in your browser')
    .argument('[dir]', 'project directory', '.')
    .option('-p, --port <port>', 'port to listen on', '18088')
    .option('--host <host>', 'host to bind (default 127.0.0.1)', '127.0.0.1')
    .option('--no-open', 'do not auto-open the browser')
    .action(async (dir, opts) => {
      const projectDir = resolveDir(dir);
      const port = Number(opts.port);
      const host = opts.host;
      const uiDir = path.join(PKG_ROOT, 'ui');
      const url = `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`;
      await startServer({ projectDir, uiDir, host, port });
      console.log(`algrophy serving ${path.basename(projectDir)} at ${url}`);
      if (host === '0.0.0.0') {
        console.warn('warning: bound to 0.0.0.0, server reachable on the network');
      }
      if (opts.open) await openInBrowser(url);
    });

  program
    .command('scan')
    .description('Headless scan: write graph.json + GRAPH_REPORT.md + graph.html to <out>')
    .argument('[dir]', 'project directory', '.')
    .option('-o, --out <dir>', 'output directory', 'algrophy-out')
    .action(async (dir, opts) => {
      const projectDir = resolveDir(dir);
      const outDir = path.resolve(process.cwd(), opts.out);
      await fs.mkdir(outDir, { recursive: true });
      const graph = await scan(projectDir);
      await fs.writeFile(path.join(outDir, 'graph.json'), exportJSON(graph));
      await fs.writeFile(path.join(outDir, 'GRAPH_REPORT.md'), exportMarkdown(graph));
      const uiHtml = await fs.readFile(path.join(PKG_ROOT, 'ui', 'index.html'), 'utf8');
      await fs.writeFile(path.join(outDir, 'graph.html'), exportHTML(graph, uiHtml));
      console.log(`algrophy scan -> ${outDir}`);
      console.log(`  nodes: ${graph.nodes.length}  edges: ${graph.edges.length}`);
    });

  program
    .command('export <fmt>')
    .description('Export only one format: json | md | html')
    .argument('[dir]', 'project directory', '.')
    .option('-o, --out <file>', 'output file (default stdout for json/md, required for html)')
    .action(async (fmt, dir, opts) => {
      const projectDir = resolveDir(dir);
      const graph = await scan(projectDir);
      let content;
      if (fmt === 'json') content = exportJSON(graph);
      else if (fmt === 'md') content = exportMarkdown(graph);
      else if (fmt === 'html') {
        const uiHtml = await fs.readFile(path.join(PKG_ROOT, 'ui', 'index.html'), 'utf8');
        content = exportHTML(graph, uiHtml);
      } else throw new Error(`unknown format: ${fmt}`);
      if (opts.out) {
        await fs.writeFile(path.resolve(process.cwd(), opts.out), content);
        console.log(`wrote ${opts.out}`);
      } else {
        process.stdout.write(content);
      }
    });

  program
    .command('init')
    .description('Write a default .algignore in the current directory')
    .action(async () => {
      const dest = path.resolve(process.cwd(), '.algignore');
      if (existsSync(dest)) {
        console.error('.algignore already exists, refusing to overwrite');
        process.exitCode = 1;
        return;
      }
      const tpl = await fs.readFile(path.join(PKG_ROOT, '.algignore'), 'utf8');
      await fs.writeFile(dest, tpl);
      console.log(`wrote ${dest}`);
    });

  await program.parseAsync(argv);
}
