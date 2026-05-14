# Changelog

All notable changes to this project are documented here. Format loosely follows [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] - Unreleased

### Added
- Node.js CLI (`algrophy`) with `serve` / `scan` / `export` / `init` subcommands.
- Regex-based multi-language AST extraction (py, js/ts, java, go, rs, cpp, cs, php, vue).
- Markdown heading tree + `[[wikilink]]` edges.
- File reference edge builder (port of original Python prototype).
- D3 force-graph UI with syntax-highlighted source viewer and markdown hierarchy panel.
- Offline single-file HTML export (`algrophy export html`).
- GraphRAG-ready Markdown report with god-nodes and cross-module connections.
- `.algignore` default template + `.gitignore` honouring.
- Localhost-only binding with path-traversal guard on source endpoint.

### Planned (roadmap)
- Phase 2: tree-sitter parsers for precise imports / calls.
- Phase 3: `watch` mode with SSE live updates.
- Phase 4: MCP stdio server (`algrophy mcp`).
- Phase 5: URL + PDF ingestion for writing workflows (`algrophy ingest`).
- Phase 6: Pluggable LLM provider for semantic summaries.
