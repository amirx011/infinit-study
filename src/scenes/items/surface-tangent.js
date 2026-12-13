import { add, mul, normalize } from '../project.js';
import { arrow, merge, point, surface } from '../shapes.js';

const SURFACES = {
  saddle: {
    fn: (u, v) => [u, v, 0.45 * (u * u - v * v)],
    du: (u) => 0.9 * u,
    dv: (v) => -0.9 * v,
  },
  paraboloid: {
    fn: (u, v) => [u, v, 0.5 * (u * u + v * v)],
    du: (u) => u,
    dv: (v) => v,
  },
  ripple: {
    fn: (u, v) => [u, v, 0.26 * Math.sin(3 * u) * Math.cos(3 * v)],
    du: (u, v) => 0.78 * Math.cos(3 * u) * Math.cos(3 * v),
    dv: (u, v) => -0.78 * Math.sin(3 * u) * Math.sin(3 * v),
  },
};

const CAMERA = { yaw: 0.72, pitch: 0.3, distance: 3.4, target: [0, 0, 0.05], fov: 0.62 };

export default {
  id: 'surface-tangent',
  title: 'A tangent plane on a curved surface',
  caption:
    'At one point the tangent plane matches both slopes of the surface, so it is the best flat approximation there.',
  alt: 'A curved surface with a flat tangent plane touching it at a marked point and a normal arrow rising from that point.',
  legend: [
    { tone: 'a', label: 'Surface z = f(x, y)' },
    { tone: 'b', label: 'Tangent plane' },
    { tone: 'c', label: 'Normal vector' },
  ],
  params: { surface: 'saddle' },
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const chart = SURFACES[params.surface] || SURFACES.saddle;
    const steps = detail === 'poster' ? 18 : 40;
    const u0 = 0.55;
    const v0 = 0.45;
    const at = chart.fn(u0, v0);
    const normal = normalize([-chart.du(u0, v0), -chart.dv(u0, v0), 1]);
    const tangentU = normalize([1, 0, chart.du(u0, v0)]);
    const tangentV = normalize([0, 1, chart.dv(u0, v0)]);
    const patch = 0.78;

    const plane = {
      positions: [
        add(add(at, mul(tangentU, -patch)), mul(tangentV, -patch)),
        add(add(at, mul(tangentU, patch)), mul(tangentV, -patch)),
        add(add(at, mul(tangentU, patch)), mul(tangentV, patch)),
        add(add(at, mul(tangentU, -patch)), mul(tangentV, patch)),
      ],
      faces: [
        [0, 1, 2],
        [0, 2, 3],
      ],
      tone: 'b',
      opacity: 0.16,
    };

    const grid = surface(chart.fn, {
      u0: -1,
      u1: 1,
      nu: steps,
      v0: -1,
      v1: 1,
      nv: steps,
      tone: 'a',
      opacity: 0.06,
      wireTone: 'grid',
      wireWidth: 1,
    });

    return {
      camera: CAMERA,
      meshes: [...grid.meshes, plane],
      lines: [
        ...grid.lines,
        {
          points: [
            add(add(at, mul(tangentU, -patch)), mul(tangentV, -patch)),
            add(add(at, mul(tangentU, patch)), mul(tangentV, -patch)),
            add(add(at, mul(tangentU, patch)), mul(tangentV, patch)),
            add(add(at, mul(tangentU, -patch)), mul(tangentV, patch)),
            add(add(at, mul(tangentU, -patch)), mul(tangentV, -patch)),
          ],
          tone: 'b',
          width: 1.6,
        },
      ],
      points: [point(at, 'b', 0.07)],
      arrows: [arrow(at, add(at, mul(normal, 0.75)), 'c')],
    };
  },
};
