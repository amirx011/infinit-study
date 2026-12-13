// Guards the demo layer: every scene builds, every camera frames its geometry,
// every poster stays offline, and the article catalogue stays in sync.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { IDS, SCENES, buildScene } from '../src/scenes/registry.js';
import { cameraBasis, project } from '../src/scenes/project.js';
import { renderSvg } from '../src/scenes/svg.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const data = JSON.parse(fs.readFileSync(path.join(site, 'articles.json'), 'utf8'));

const WIDTH = 720;
const HEIGHT = 440;
const MARGIN = 0.86;

function pointsOf(geometry) {
  const points = [];
  for (const entry of geometry.lines || []) points.push(...entry.points);
  for (const entry of geometry.meshes || []) points.push(...entry.positions);
  for (const entry of geometry.points || []) points.push(entry.at);
  for (const entry of geometry.arrows || []) points.push(entry.from, entry.to);
  return points;
}

function walk(value, visit) {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) walk(item, visit);
  } else {
    visit(value);
  }
}

test('scene registry matches the article catalogue', () => {
  const demos = data.articles.filter((article) => article.demo);
  assert.equal(data.articles.length, 25, 'the study library keeps 25 articles');
  assert.equal(demos.length, 12, 'twelve articles carry a demo');
  assert.equal(new Set(IDS).size, IDS.length, 'scene ids are unique');

  for (const article of demos) {
    assert.ok(article.demo.scene, `${article.id} names a scene`);
    assert.ok(SCENES[article.demo.scene], `${article.id} points at a registered scene`);
    assert.match(
      article.demo.placement || 'after-theory',
      /^(after-theory|after-example:\d+)$/,
      `${article.id} uses a supported placement`,
    );
    if (article.demo.placement?.startsWith('after-example:')) {
      const index = Number(article.demo.placement.split(':')[1]);
      assert.ok(
        index >= 0 && index < article.examples.length,
        `${article.id} places the demo after an existing example`,
      );
    }
  }

  const used = new Set(demos.map((article) => article.demo.scene));
  assert.deepEqual([...used].sort(), [...IDS].sort(), 'every registered scene is used');
});

test('every scene builds finite geometry for poster and live detail', () => {
  for (const id of IDS) {
    for (const detail of ['poster', 'live']) {
      const geometry = buildScene(id, {}, detail);
      const points = pointsOf(geometry);
      assert.ok(points.length > 0, `${id} (${detail}) draws something`);
      for (const p of points) {
        assert.equal(p.length, 3, `${id} points are three-dimensional`);
        for (const value of p) {
          assert.ok(Number.isFinite(value), `${id} has a finite coordinate`);
        }
      }
      for (const entry of geometry.lines || []) {
        assert.ok(entry.points.length >= 2, `${id} lines carry at least two points`);
      }
    }
  }
});

test('scene parameters stay serialisable and overridable', () => {
  for (const article of data.articles) {
    if (!article.demo) continue;
    const params = article.demo.params || {};
    assert.deepEqual(JSON.parse(JSON.stringify(params)), params);
    const geometry = buildScene(article.demo.scene, params, 'poster');
    assert.ok(pointsOf(geometry).length > 0, `${article.id} builds with its own params`);
  }
});

test('the fitted camera frames the whole scene', () => {
  const low = WIDTH / 2 - (WIDTH / 2) * MARGIN - 1;
  const highX = WIDTH / 2 + (WIDTH / 2) * MARGIN + 1;
  const top = HEIGHT / 2 - (HEIGHT / 2) * MARGIN - 1;
  const bottom = HEIGHT / 2 + (HEIGHT / 2) * MARGIN + 1;

  for (const id of IDS) {
    const geometry = buildScene(id, {}, 'poster');
    const basis = cameraBasis(geometry.camera);
    for (const p of pointsOf(geometry)) {
      const q = project(p, basis, WIDTH, HEIGHT);
      assert.ok(q, `${id} keeps every point in front of the camera`);
      assert.ok(q.x >= low && q.x <= highX, `${id} fits horizontally (${q.x.toFixed(1)})`);
      assert.ok(q.y >= top && q.y <= bottom, `${id} fits vertically (${q.y.toFixed(1)})`);
    }
  }
});

test('posters are offline SVG with no external references', () => {
  for (const id of IDS) {
    const svg = renderSvg(buildScene(id, {}, 'poster'));
    assert.match(svg, /^<svg [^>]*viewBox="0 0 720 440"/);
    assert.match(svg, /var\(--demo-/);
    assert.doesNotMatch(svg, /https?:\/\//);
    assert.doesNotMatch(svg, /<image|xlink:href/);
    assert.equal(svg, renderSvg(buildScene(id, {}, 'poster')), `${id} renders deterministically`);
  }
});

test('the built document has no runtime network references', () => {
  const file = path.join(site, 'index.html');
  if (!fs.existsSync(file)) return;
  const html = fs.readFileSync(file, 'utf8');
  assert.match(html, /window\.STUDY_DATA=/);
  assert.match(html, /window\.__INFINIT_SCENES__/);
  assert.doesNotMatch(html, /<(script|img|link|iframe)[^>]+(src|href)="https?:\/\//i);
  assert.ok(Buffer.byteLength(html) <= 2.2 * 1024 * 1024, 'HTML stays under 2.2 MiB');
});
