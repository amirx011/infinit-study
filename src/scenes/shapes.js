/* Small geometry builders shared by every scene.
 *
 * A scene returns plain data, never a renderer object:
 *   { camera, lines, meshes, points, arrows }
 * so the build can project it to SVG and the runtime can hand it to three.js. */

import { add, cross, mul, normalize, sub } from './project.js';

export function empty() {
  return { lines: [], meshes: [], points: [], arrows: [] };
}

export function merge(...parts) {
  const out = empty();
  for (const part of parts) {
    if (!part) continue;
    // A stroke carries a point list; a bundle carries the other four arrays.
    if (Array.isArray(part.points) && Array.isArray(part.points[0])) {
      out.lines.push({ width: 2, ...part });
      continue;
    }
    out.lines.push(...(part.lines || []));
    out.meshes.push(...(part.meshes || []));
    out.points.push(...(part.points || []));
    out.arrows.push(...(part.arrows || []));
  }
  return out;
}

export function line(points, tone = 'a', options = {}) {
  return { points, tone, width: options.width ?? 2, dash: options.dash || null };
}

/** Samples fn(t) into a polyline. */
export function curve(fn, t0, t1, count, tone = 'a', options = {}) {
  const points = [];
  for (let i = 0; i <= count; i += 1) {
    points.push(fn(t0 + ((t1 - t0) * i) / count));
  }
  return line(points, tone, options);
}

/** A quad grid over a parametric surface, with optional wire lines. */
export function surface(fn, options) {
  const { u0, u1, nu, v0, v1, nv } = options;
  const tone = options.tone || 'a';
  const positions = [];
  const rows = [];
  for (let i = 0; i <= nu; i += 1) {
    const u = u0 + ((u1 - u0) * i) / nu;
    const row = [];
    for (let j = 0; j <= nv; j += 1) {
      const v = v0 + ((v1 - v0) * j) / nv;
      const p = fn(u, v);
      positions.push(p);
      row.push(p);
    }
    rows.push(row);
  }
  const faces = [];
  for (let i = 0; i < nu; i += 1) {
    for (let j = 0; j < nv; j += 1) {
      const a = i * (nv + 1) + j;
      const b = a + 1;
      const c = a + nv + 1;
      const d = c + 1;
      faces.push([a, c, b], [b, c, d]);
    }
  }
  const out = empty();
  out.meshes.push({ positions, faces, tone, opacity: options.opacity ?? 0.1 });
  if (options.wire !== false) {
    const wireTone = options.wireTone || 'grid';
    const width = options.wireWidth ?? 1;
    for (const row of rows) out.lines.push(line(row, wireTone, { width }));
    for (let j = 0; j <= nv; j += 1) {
      out.lines.push(line(rows.map((row) => row[j]), wireTone, { width }));
    }
  }
  return out;
}

/** A flat quad centred at `center`, spanned by `axisU` and `axisV`. */
export function planePatch(center, axisU, axisV, halfU, halfV, tone = 'b', options = {}) {
  const corners = [
    add(add(center, mul(axisU, -halfU)), mul(axisV, -halfV)),
    add(add(center, mul(axisU, halfU)), mul(axisV, -halfV)),
    add(add(center, mul(axisU, halfU)), mul(axisV, halfV)),
    add(add(center, mul(axisU, -halfU)), mul(axisV, halfV)),
  ];
  const out = empty();
  if (options.fill !== false) {
    out.meshes.push({
      positions: corners,
      faces: [[0, 1, 2], [0, 2, 3]],
      tone,
      opacity: options.opacity ?? 0.14,
    });
  }
  out.lines.push(line([...corners, corners[0]], tone, { width: options.width ?? 1.5, dash: options.dash }));
  return out;
}

/** Circle of radius r in the plane spanned by u and v. */
export function circle(center, u, v, radius, segments, tone = 'c', options = {}) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(
      add(center, add(mul(u, radius * Math.cos(angle)), mul(v, radius * Math.sin(angle)))),
    );
  }
  return line(points, tone, options);
}

/** Orthonormal frame (u, v) for a plane with unit normal n. */
export function planeFrame(n) {
  const normal = normalize(n);
  const seed = Math.abs(normal[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = normalize(cross(normal, seed));
  return { normal, u, v: cross(normal, u) };
}

/** Insight into the geometry: how far a segment visibly spans. */
export function segment(from, to, tone = 'grid', options = {}) {
  return line([from, to], tone, options);
}

export function point(at, tone = 'b', radius = 0.055) {
  return { at, tone, radius };
}

export function arrow(from, to, tone = 'b', width = 2.4) {
  return { from, to, tone, width };
}

/** Sparse box lattice, used to show how a matrix bends a grid. */
export function lattice(half, step, tone = 'grid') {
  const out = empty();
  const ticks = [];
  for (let x = -half; x <= half + 1e-9; x += step) ticks.push(Number(x.toFixed(6)));
  for (const a of ticks) {
    for (const b of ticks) {
      out.lines.push(line([[a, b, -half], [a, b, half]], tone, { width: 1 }));
      out.lines.push(line([[a, -half, b], [a, half, b]], tone, { width: 1 }));
      out.lines.push(line([[-half, a, b], [half, a, b]], tone, { width: 1 }));
    }
  }
  return out;
}

/** Wireframe box edges. */
export function box(half, tone = 'muted', options = {}) {
  const s = half;
  const corners = [
    [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
    [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const out = empty();
  for (const [i, j] of edges) {
    out.lines.push(line([corners[i], corners[j]], tone, { width: options.width ?? 1.2, dash: options.dash }));
  }
  return out;
}

/** Three world axes, short and faint. */
export function axes(extent, tone = 'muted') {
  return {
    lines: [
      line([[-extent, 0, 0], [extent, 0, 0]], tone, { width: 1 }),
      line([[0, -extent, 0], [0, extent, 0]], tone, { width: 1 }),
      line([[0, 0, -extent], [0, 0, extent]], tone, { width: 1 }),
    ],
    meshes: [],
    points: [],
    arrows: [],
  };
}

/** Maps a 3x3 matrix (row major) over a point. */
export function transform(m, p) {
  return [
    m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2],
    m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2],
    m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2],
  ];
}

export function determinant(m) {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

export function sub3(a, b) {
  return sub(a, b);
}
