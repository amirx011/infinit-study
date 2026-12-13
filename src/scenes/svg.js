/* Build-time SVG poster.
 *
 * The poster is generated from the same geometry the runtime renderer uses, so
 * a device without WebGL2 still sees the concept, and the figure prints. All
 * colours are CSS custom properties, so the poster follows the light and dark
 * tokens without a second copy. */

import { cameraBasis, project } from './project.js';

const TONE = {
  a: 'var(--demo-a)',
  b: 'var(--demo-b)',
  c: 'var(--demo-c)',
  d: 'var(--demo-d)',
  grid: 'var(--demo-grid)',
  muted: 'var(--demo-muted)',
  ink: 'var(--ink)',
};

const tone = (name) => TONE[name] || TONE.a;

function round(value) {
  return Math.round(value);
}

function path(points) {
  let out = '';
  for (let i = 0; i < points.length; i += 1) {
    out += `${i === 0 ? 'M' : 'L'}${round(points[i].x)} ${round(points[i].y)}`;
    if (i < points.length - 1) out += ' ';
  }
  return out;
}

/** Drops projected points that sit on top of each other, keeping the last one. */
function thin(points, minimum = 1) {
  const kept = [points[0]];
  for (let i = 1; i < points.length - 1; i += 1) {
    const last = kept[kept.length - 1];
    if (Math.hypot(points[i].x - last.x, points[i].y - last.y) >= minimum) kept.push(points[i]);
  }
  if (points.length > 1) kept.push(points[points.length - 1]);
  return kept;
}

function polygon(points) {
  return points.map((p) => `${round(p.x)},${round(p.y)}`).join(' ');
}

export function renderSvg(geometry, options = {}) {
  const width = options.width ?? 720;
  const height = options.height ?? 440;
  const basis = cameraBasis(geometry.camera || {});
  const focal = height / 2 / Math.tan(basis.fov / 2);
  const projectPoint = (p) => project(p, basis, width, height);

  const parts = [];

  const faces = [];
  for (const mesh of geometry.meshes || []) {
    // Dense translucent surfaces read as wireframes and cost tens of KiB of
    // path data; the fill is only worth drawing when it is few faces or strong.
    if ((mesh.faces || []).length > 120 && (mesh.opacity ?? 0.12) < 0.12) continue;
    const projected = mesh.positions.map(projectPoint);
    for (const face of mesh.faces) {
      const points = face.map((index) => projected[index]);
      if (points.some((p) => !p)) continue;
      const depth = points.reduce((sum, p) => sum + p.depth, 0) / points.length;
      faces.push({ points, depth, mesh });
    }
  }
  faces.sort((left, right) => right.depth - left.depth);
  for (const face of faces) {
    parts.push(
      `<polygon points="${polygon(face.points)}" fill="${tone(face.mesh.tone)}" fill-opacity="${face.mesh.opacity ?? 0.12}" stroke="none"/>`,
    );
  }

  for (const entry of geometry.lines || []) {
    const projected = entry.points.map(projectPoint);
    if (projected.length < 2 || projected.some((p) => !p)) continue;
    const points = thin(projected);
    const dash = entry.dash ? ` stroke-dasharray="${entry.dash}"` : '';
    parts.push(
      `<path d="${path(points)}" stroke="${tone(entry.tone)}" stroke-width="${entry.width ?? 2}"${dash}/>`,
    );
  }

  for (const entry of geometry.arrows || []) {
    const from = projectPoint(entry.from);
    const to = projectPoint(entry.to);
    if (!from || !to) continue;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const span = Math.hypot(dx, dy);
    if (span < 2) continue;
    const ux = dx / span;
    const uy = dy / span;
    const head = Math.min(14, span * 0.4);
    const base = { x: to.x - ux * head, y: to.y - uy * head };
    const wing = head * 0.42;
    parts.push(
      `<path d="M${round(from.x)} ${round(from.y)}L${round(base.x)} ${round(base.y)}" stroke="${tone(entry.tone)}" stroke-width="${entry.width ?? 2.4}"/>`,
      `<polygon points="${round(to.x)},${round(to.y)} ${round(base.x - uy * wing)},${round(base.y + ux * wing)} ${round(base.x + uy * wing)},${round(base.y - ux * wing)}" fill="${tone(entry.tone)}" stroke="none"/>`,
    );
  }

  for (const entry of geometry.points || []) {
    const p = projectPoint(entry.at);
    if (!p) continue;
    const radius = Math.max(2.4, ((entry.radius ?? 0.055) * focal) / p.depth);
    parts.push(
      `<circle cx="${round(p.x)}" cy="${round(p.y)}" r="${round(radius)}" fill="${tone(entry.tone)}" stroke="none"/>`,
    );
  }

  return (
    `<svg class="demo-poster" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" ` +
    `role="presentation" focusable="false" aria-hidden="true" fill="none" ` +
    `stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</svg>`
  );
}
