/* Vector maths and a fixed camera for the study demos.
 *
 * The same camera serves two renderers: the SVG poster written at build time
 * and the three.js canvas mounted at runtime. Keeping the projection here means
 * a scene is described once, as plain geometry, and both views agree. */

export function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function mul(a, k) {
  return [a[0] * k, a[1] * k, a[2] * k];
}

export function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function length(a) {
  return Math.sqrt(dot(a, a));
}

export function normalize(a) {
  const n = length(a);
  return n < 1e-9 ? [0, 0, 0] : [a[0] / n, a[1] / n, a[2] / n];
}

export function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export const DEFAULT_CAMERA = {
  yaw: 0.72,
  pitch: 0.34,
  distance: 6.2,
  target: [0, 0, 0],
  fov: 0.62,
};

/** Eye, view axes and field of view for a scene camera description. */
export function cameraBasis(camera = {}) {
  const yaw = camera.yaw ?? DEFAULT_CAMERA.yaw;
  const pitch = clamp(camera.pitch ?? DEFAULT_CAMERA.pitch, -1.35, 1.35);
  const distance = camera.distance ?? DEFAULT_CAMERA.distance;
  const target = camera.target || DEFAULT_CAMERA.target;
  const cp = Math.cos(pitch);
  const eye = [
    target[0] + distance * cp * Math.sin(yaw),
    target[1] + distance * Math.sin(pitch),
    target[2] + distance * cp * Math.cos(yaw),
  ];
  const forward = normalize(sub(target, eye));
  let right = cross(forward, [0, 1, 0]);
  right = length(right) < 1e-6 ? [1, 0, 0] : normalize(right);
  return {
    eye,
    target,
    forward,
    right,
    up: cross(right, forward),
    fov: camera.fov ?? DEFAULT_CAMERA.fov,
  };
}

/** Projects a world point to SVG/canvas pixels, or null when behind the eye. */
export function project(point, basis, width, height) {
  const rel = sub(point, basis.eye);
  const depth = dot(rel, basis.forward);
  if (depth <= 0.08) return null;
  const focal = (height / 2) / Math.tan(basis.fov / 2);
  return {
    x: width / 2 + (dot(rel, basis.right) / depth) * focal,
    y: height / 2 - (dot(rel, basis.up) / depth) * focal,
    depth,
  };
}

/** Camera position and look target in three.js terms. */
export function cameraPose(camera = {}) {
  const basis = cameraBasis(camera);
  return { position: basis.eye, target: basis.target, fov: basis.fov };
}

function collectPoints(geometry) {
  const points = [];
  for (const entry of geometry.lines || []) points.push(...entry.points);
  for (const entry of geometry.meshes || []) points.push(...entry.positions);
  for (const entry of geometry.points || []) points.push(entry.at);
  for (const entry of geometry.arrows || []) {
    points.push(entry.from, entry.to);
  }
  return points;
}

export function bounds(geometry) {
  const points = collectPoints(geometry);
  if (!points.length) return { center: [0, 0, 0], radius: 1 };
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of points) {
    for (let i = 0; i < 3; i += 1) {
      if (p[i] < min[i]) min[i] = p[i];
      if (p[i] > max[i]) max[i] = p[i];
    }
  }
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  let radius = 0;
  for (const p of points) radius = Math.max(radius, length(sub(p, center)));
  return { center, radius };
}

/**
 * Distance at which the whole geometry fits the frame.
 *
 * With a fixed yaw, pitch and field of view, a point's screen offset is
 *   |x| * focal / (z + d)
 * for a camera at distance d from the centre, so the smallest d that keeps
 * every point inside the margin is solved directly instead of tuned by hand
 * for each scene.
 */
export function fitCamera(geometry, camera = {}, width = 720, height = 440, margin = 0.86) {
  const { center } = bounds(geometry);
  const fit = {
    yaw: camera.yaw ?? DEFAULT_CAMERA.yaw,
    pitch: camera.pitch ?? DEFAULT_CAMERA.pitch,
    fov: camera.fov ?? DEFAULT_CAMERA.fov,
    target: center,
    distance: 1,
  };
  const basis = cameraBasis(fit);
  const focal = height / 2 / Math.tan(fit.fov / 2);
  const halfWidth = (width / 2) * margin;
  const halfHeight = (height / 2) * margin;

  let distance = 1;
  for (const p of collectPoints(geometry)) {
    const rel = sub(p, center);
    const x = Math.abs(dot(rel, basis.right));
    const y = Math.abs(dot(rel, basis.up));
    const z = dot(rel, basis.forward);
    distance = Math.max(
      distance,
      (x * focal) / halfWidth - z,
      (y * focal) / halfHeight - z,
    );
  }
  fit.distance = Number.isFinite(distance) ? Math.min(40, Math.max(1.2, distance)) : 6;
  return fit;
}
