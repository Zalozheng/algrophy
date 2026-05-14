#!/usr/bin/env python3
import os
import re
import json
import webbrowser
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

PORT = 18088
PROJECT_DIR = os.path.abspath(".")
EXCLUDE_DIRS = {'.git', 'node_modules', 'dist', 'build', '__pycache__', '.vscode', '.idea', 'target'}
CODE_EXTS = {'.js', '.ts', '.py', '.java', '.go', '.rs', '.cpp', '.c', '.vue', '.php', '.cs'}
DOC_EXTS = {'.md', '.txt', '.rst'}

def parse_markdown_tree(filepath):
    tree = []
    try:
        with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
            for line in f:
                match = re.match(r'^(#{1,6})\s+(.+)', line.strip())
                if match:
                    tree.append({"level": len(match.group(1)), "text": match.group(2).strip()})
    except Exception: pass
    return tree

def extract_ast_info(filepath, ext):
    info = {"classes": [], "functions": []}
    try:
        with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read()
            if ext == '.py':
                info['classes'] = re.findall(r'^class\s+([a-zA-Z0-9_]+)', content, re.M)
                info['functions'] = re.findall(r'^def\s+([a-zA-Z0-9_]+)', content, re.M)
            elif ext in {'.js', '.ts', '.vue'}:
                info['classes'] = re.findall(r'class\s+([a-zA-Z0-9_]+)', content)
                info['functions'] = [f[0] or f[1] for f in re.findall(r'(?:function\s+([a-zA-Z0-9_]+)|const\s+([a-zA-Z0-9_]+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>)', content)]
            elif ext in {'.java', '.cs'}:
                info['classes'] = re.findall(r'(?:class|interface)\s+([a-zA-Z0-9_]+)', content)
                info['functions'] = re.findall(r'(?:public|private|protected).*\s+([a-zA-Z0-9_]+)\s*\(', content)
            elif ext == '.go':
                info['classes'] = re.findall(r'type\s+([a-zA-Z0-9_]+)\s+struct', content)
                info['functions'] = re.findall(r'func\s+(?:\([^)]+\)\s+)?([a-zA-Z0-9_]+)\s*\(', content)
    except: pass
    return info

def scan_project():
    nodes, edges = [], []
    all_files = {}
    
    for root, dirs, files in os.walk(PROJECT_DIR):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS and not d.startswith('.')]
        for f in files:
            if f.startswith('.'): continue
            ext = os.path.splitext(f)[1].lower()
            
            if ext in CODE_EXTS or ext in DOC_EXTS or f == "manifest.json":
                full_path = os.path.join(root, f)
                rel_path = os.path.relpath(full_path, PROJECT_DIR).replace('\\', '/')
                
                loc = 0
                ast_info = {"classes": [], "functions": []}
                if ext in CODE_EXTS:
                    try:
                        with open(full_path, 'r', encoding='utf-8', errors='ignore') as file:
                            loc = sum(1 for _ in file)
                        ast_info = extract_ast_info(full_path, ext)
                    except: pass

                info = {
                    "id": rel_path, "name": f, "dir": os.path.dirname(rel_path) or "/",
                    "ext": ext, "isDoc": ext in DOC_EXTS, "loc": loc,
                    "in_degree": 0, "out_degree": 0, "ast": ast_info
                }
                if info["isDoc"]: info["md_tree"] = parse_markdown_tree(full_path)
                all_files[rel_path] = info
                nodes.append(info)

    file_ids = list(all_files.keys())
    for fid in file_ids:
        full_path = os.path.join(PROJECT_DIR, fid)
        try:
            with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
                for other_fid in file_ids:
                    if fid != other_fid:
                        base_name = os.path.splitext(os.path.basename(other_fid))[0]
                        ext = os.path.splitext(other_fid)[1]
                        if (f"'{base_name}'" in content or f'"{base_name}"' in content or 
                            f"/{base_name}" in content or f"[[{base_name}]]" in content):
                            edges.append({"source": fid, "target": other_fid})
                            all_files[fid]["out_degree"] += 1
                            all_files[other_fid]["in_degree"] += 1
        except: pass

    return {"nodes": nodes, "edges": edges, "project": os.path.basename(PROJECT_DIR)}

class ArchRequestHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == '/':
            self.send_response(200)
            self.send_header('Content-type', 'text/html; charset=utf-8')
            self.end_headers()
            with open('index.html', 'rb') as f:
                self.wfile.write(f.read())
        elif parsed.path == '/api/graph':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(scan_project()).encode('utf-8'))
        elif parsed.path == '/api/file':
            file_rel_path = parse_qs(parsed.query).get('path', [''])[0]
            if not file_rel_path: return self.send_error(400)
            abs_target = os.path.abspath(os.path.join(PROJECT_DIR, file_rel_path))
            if not abs_target.startswith(os.path.abspath(PROJECT_DIR)): return self.send_error(403)
            try:
                with open(abs_target, 'r', encoding='utf-8', errors='ignore') as f:
                    self.send_response(200)
                    self.send_header('Content-type', 'text/plain; charset=utf-8')
                    self.end_headers()
                    self.wfile.write(f.read().encode('utf-8'))
            except Exception as e: self.send_error(500, str(e))
        else: self.send_error(404)
    def log_message(self, format, *args): pass

if __name__ == "__main__":
    server = ThreadingHTTPServer(('', PORT), ArchRequestHandler)
    print(f"🚀 ArchEdge Ultra 启动: http://localhost:{PORT}")
    threading.Thread(target=server.serve_forever, daemon=True).start()
    webbrowser.open(f"http://localhost:{PORT}")
    try:
        while True: pass
    except KeyboardInterrupt:
        print("关闭服务。")
