# algrophy

> 把任何代码仓库或 Markdown 笔记瞬间变成可交互的知识图谱。  
> _Turn any repo or notes folder into an interactive knowledge graph in seconds._

[![npm](https://img.shields.io/npm/v/algrophy.svg)](https://www.npmjs.com/package/algrophy)
[![license](https://img.shields.io/npm/l/algrophy.svg)](./LICENSE)
[![node](https://img.shields.io/node/v/algrophy.svg)](https://nodejs.org)

---

## 60 秒上手 / Quick start

```bash
npm install -g algrophy
方式二：直接指定路径（任意目录下都可以）
npm install -g ./algrophy
cd <你的项目>
algrophy .
```

浏览器自动弹出 `http://127.0.0.1:18088`，整个仓库的代码 + 文档关系图实时渲染。

```bash
# 无头模式：导出 graph.json + GRAPH_REPORT.md + 离线 graph.html
algrophy scan . -o ./algrophy-out

# 只导出某种格式
algrophy export md  . -o context.md
algrophy export html . -o map.html
algrophy export json . -o graph.json

# 在当前目录生成默认 .algignore
algrophy init
```

---

## 为什么做这个 / Why

- **Obsidian 看不懂代码**：双链图谱只认 Markdown，碰上 `.py / .ts / .go` 就抓瞎。
- **`grep` 太笨**：跳来跳去看不到全局架构。
- **graphify 是 Python**：我想要一个 **`npm install` 即用** 的等价物，对 JS/TS 工程链友好。
- **写作场景一样能用**：笔记、剧本、小说大纲、新闻/论文摘录，都是节点和边。

algrophy = `architecture` + `graph` + `philosophy`。

---

## 它能干嘛 / What it does

| 场景 | 怎么用 |
|---|---|
| 读陌生代码仓 | `algrophy .` 一眼看出 god-node、入度/出度热点 |
| 整理 Obsidian 笔记 | 自动识别 `[[双链]]` + 标题层级，导出金字塔结构 |
| 抓论文 / 新闻做综述 | _(roadmap)_ `algrophy ingest <url>` → MD outline 并入图 |
| 写小说 / 剧本 | 用 `.md` 文件描写人物/场景/伏笔，互相 `[[]]` 链接 |
| 喂 LLM 做 GraphRAG | `algrophy export md` → 直接粘给 Claude / GPT 当上下文 |

---

## CLI 速查 / CLI reference

```
algrophy [dir]                 # 默认 = serve
algrophy serve [dir] [options] # 扫描 + 启动本地 HTTP + 打开浏览器
  --port <n>       默认 18088
  --host <addr>    默认 127.0.0.1（只有需要局域网访问时再改 0.0.0.0）
  --no-open        不自动打开浏览器
algrophy scan  [dir] -o <outDir>    # 无头：写 graph.json + GRAPH_REPORT.md + graph.html
algrophy export <fmt> [dir] -o <f>  # fmt: json | md | html
algrophy init                        # 在当前目录生成 .algignore 模板
```

路线图中的命令（尚未实现，见 CHANGELOG）：`watch` / `query` / `mcp` / `ingest`。

---

## `.algignore` 语法

`.algignore` 使用与 `.gitignore` 完全相同的语法，被额外叠加在扫描器的默认忽略列表之上。
扫描时同时读取 `.gitignore` + `.algignore`，两者取并集。

常见条目：

```gitignore
# 目录
node_modules/
dist/
.git/
__pycache__/

# 文件
*.min.js
*.map
package-lock.json

# 取消忽略（前置 !）
!docs/important.md
```

执行 `algrophy init` 会在当前目录释放一个合理默认模板。

---

## MCP 接入（路线图 / roadmap）

```jsonc
// Claude Code / Cursor / Codex settings
{
  "mcpServers": {
    "algrophy": {
      "command": "algrophy",
      "args": ["mcp"]
    }
  }
}
```

> 暂未发布 MCP 子命令。Phase 4 完成后 `algrophy mcp` 将以 stdio 方式暴露 `query_graph / get_node / get_neighbors / shortest_path / export_context` 工具。

---

## 隐私 / Privacy

- **纯本地运行**，无遥测、无上传。
- HTTP server 默认只绑定 `127.0.0.1`，`--host 0.0.0.0` 必须显式指定，并建议仅在受信网络下使用。
- `/api/file` 带路径穿越守卫，只返回项目根目录内文件。
- `ingest <url>` 将来会主动下载外链网页/PDF —— 该命令需显式触发，默认不走网络。

---

## 路线图 / Roadmap

- [x] Phase 1 — Node.js 平移 + regex AST + 基础图 + 导出
- [ ] Phase 2 — tree-sitter 多语言精准 AST
- [ ] Phase 3 — `.algignore` 增强 + `watch` + SSE 实时增量
- [ ] Phase 4 — `algrophy mcp` (MCP stdio server)
- [ ] Phase 5 — `algrophy ingest <url|pdf>` 用于写作场景
- [ ] Phase 6 — 可插拔 LLM provider（语义摘要 / 实体抽取）
- [ ] Phase 7 — 离线单文件 HTML 分享 + GIF 演示 + npm 发布自动化

详见 [CHANGELOG](./CHANGELOG.md)。

---

## 贡献 / Contributing

欢迎 issue / PR。提交前请：

1. `npm test` 通过。
2. 在 `CHANGELOG.md` 的 `Unreleased` 段落追加变更。
3. 新增外部依赖请在 PR 描述中说明理由。

---

## License

[MIT](./LICENSE) © 2026 algrophy contributors
