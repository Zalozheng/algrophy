import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neighbors, shortestPath, search, godNodes, crossModule } from '../src/graph/query.js';

const graph = {
  nodes: [
    { id: 'a.js', name: 'a.js', in_degree: 0, out_degree: 2, loc: 10, ast: { classes: ['Alpha'], functions: ['foo'] } },
    { id: 'b.js', name: 'b.js', in_degree: 1, out_degree: 1, loc: 20, ast: { classes: [], functions: ['bar'] } },
    { id: 'sub/c.js', name: 'c.js', in_degree: 2, out_degree: 0, loc: 30, ast: { classes: [], functions: [] } },
    { id: 'sub/d.js', name: 'd.js', in_degree: 0, out_degree: 0, loc: 5, ast: { classes: [], functions: [] } }
  ],
  edges: [
    { source: 'a.js', target: 'b.js' },
    { source: 'a.js', target: 'sub/c.js' },
    { source: 'b.js', target: 'sub/c.js' }
  ]
};

test('neighbors depth 1 returns direct neighbors', () => {
  const sub = neighbors(graph, 'a.js', 1);
  const ids = sub.nodes.map(n => n.id).sort();
  assert.deepEqual(ids, ['a.js', 'b.js', 'sub/c.js']);
});

test('neighbors depth 2 traverses further', () => {
  const sub = neighbors(graph, 'sub/c.js', 2);
  const ids = sub.nodes.map(n => n.id).sort();
  assert.ok(ids.includes('a.js'));
  assert.ok(ids.includes('b.js'));
});

test('neighbors handles isolated node', () => {
  const sub = neighbors(graph, 'sub/d.js', 3);
  assert.deepEqual(sub.nodes.map(n => n.id), ['sub/d.js']);
});

test('shortestPath finds undirected route', () => {
  const r = shortestPath(graph, 'a.js', 'sub/c.js');
  assert.ok(r.path.length > 0);
  assert.equal(r.path[0], 'a.js');
  assert.equal(r.path[r.path.length - 1], 'sub/c.js');
});

test('shortestPath returns empty when unreachable', () => {
  const r = shortestPath(graph, 'a.js', 'sub/d.js');
  assert.deepEqual(r.path, []);
});

test('search matches id substring', () => {
  const r = search(graph, 'b.js');
  assert.equal(r.length, 1);
  assert.equal(r[0].id, 'b.js');
});

test('search matches class name', () => {
  const r = search(graph, 'alpha');
  assert.equal(r.length, 1);
  assert.equal(r[0].id, 'a.js');
});

test('search empty query returns empty', () => {
  assert.deepEqual(search(graph, ''), []);
});

test('godNodes sorts by degree', () => {
  const gods = godNodes(graph, 2);
  assert.equal(gods.length, 2);
  // a.js has degree 2, sub/c.js has degree 2, b.js has 2 -> tie, just verify sorted
  for (let i = 1; i < gods.length; i++) {
    assert.ok(gods[i - 1].degree >= gods[i].degree);
  }
});

test('crossModule finds edges spanning dirs', () => {
  const cm = crossModule(graph);
  // a.js -> sub/c.js and b.js -> sub/c.js cross dirs
  assert.equal(cm.length, 2);
  for (const e of cm) {
    assert.notEqual(e.from, e.to);
  }
});

test('query adj handles object-form edges', () => {
  const liveGraph = {
    nodes: graph.nodes,
    edges: graph.edges.map(e => ({
      source: graph.nodes.find(n => n.id === e.source),
      target: graph.nodes.find(n => n.id === e.target)
    }))
  };
  const sub = neighbors(liveGraph, 'a.js', 1);
  assert.ok(sub.nodes.some(n => n.id === 'b.js'));
});
