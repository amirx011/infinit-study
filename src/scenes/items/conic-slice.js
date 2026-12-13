import { circle, line, merge, planePatch, point, surface } from '../shapes.js';

const CAMERA = { yaw: 0.78, pitch: 0.22, distance: 6.4, target: [0, 0, 0.05], fov: 0.62 };
const HEIGHT = 1.7;
const OFFSET = 0.72;

const KINDS = {
  ellipse: 0.55,
  parabola: 1,
  hyperbola: 1.45,
};

export default {
  id: 'conic-slice',
  title: 'Cutting a cone with a plane',
  caption:
    'One cone, one plane: the tilt of the plane decides whether the section is an ellipse, a parabola or a hyperbola.',
  alt: 'A double cone crossed by a tilted plane, with the intersection curve drawn on the cone.',
  legend: [
    { tone: 'a', label: 'Cone' },
    { tone: 'b', label: 'Section curve' },
    { tone: 'muted', label: 'Cutting plane' },
  ],
  params: { kind: 'ellipse' },
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const m = KINDS[params.kind] ?? KINDS.ellipse;
    const segments = detail === 'poster' ? 32 : 64;
    const rings = [-1.7, -1.3, -0.9, -0.5, 0.5, 0.9, 1.3, 1.7];
    const parts = [];

    for (const z of rings) {
      parts.push(
        circle([0, 0, z], [1, 0, 0], [0, 1, 0], Math.abs(z), segments, 'grid', { width: 1 }),
      );
    }
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      parts.push(line([[0, 0, 0], [HEIGHT * x, HEIGHT * y, HEIGHT]], 'grid', { width: 1 }));
      parts.push(line([[0, 0, 0], [-HEIGHT * x, -HEIGHT * y, -HEIGHT]], 'grid', { width: 1 }));
    }

    const plane = surface((x, y) => [x, y, m * x + OFFSET], {
      u0: -1.9,
      u1: 1.9,
      nu: 10,
      v0: -1.6,
      v1: 1.6,
      nv: 8,
      tone: 'muted',
      opacity: 0.1,
      wire: false,
    });
    plane.lines.push(
      ...planePatch([0, 0, OFFSET], [1, 0, m], [0, 1, 0], 1.9, 1.6, 'muted', {
        fill: false,
        width: 1,
        dash: '5 5',
      }).lines,
    );

    const samples = detail === 'poster' ? 260 : 520;
    let run = [];
    const runs = [];
    for (let i = 0; i <= samples; i += 1) {
      const angle = (i / samples) * Math.PI * 2;
      const denominator = 1 - m * Math.cos(angle);
      const radius = Math.abs(denominator) < 1e-3 ? Infinity : OFFSET / denominator;
      if (!Number.isFinite(radius) || Math.abs(radius) > 2.05) {
        if (run.length > 2) runs.push(run);
        run = [];
        continue;
      }
      run.push([radius * Math.cos(angle), radius * Math.sin(angle), radius]);
    }
    if (run.length > 2) runs.push(run);

    const section = runs.map((points) => line(points, 'b', { width: 2.6 }));

    return merge(
      ...parts,
      plane,
      { lines: section, points: [point([0, 0, 0], 'muted', 0.03)] },
    );
  },
};
