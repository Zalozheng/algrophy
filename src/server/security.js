import path from 'node:path';

// Path traversal guard. Equivalent to server.py check.
export function safeResolve(projectDir, relRequest) {
  const root = path.resolve(projectDir);
  const target = path.resolve(root, relRequest);
  if (target !== root && !target.startsWith(root + path.sep)) {
    return null;
  }
  return target;
}
