import { add, mul } from '../project.js';
import { arrow, merge, axes } from '../shapes.js';

const CAMERA = { yaw: 0.72, pitch: 0.28, distance: 4.3, target: [0, 0, 0], fov: 0.62 };

export const MATRIX = [
  [-0.3, 1, 0],
  [-1, -0.3, 0],
  [0, 0, -0.6],
];

function field(p, matrix) {
  return [
    matrix[0][0] * p[0] + matrix[0][1] * p[1] + matrix[0][2] * p[2],
    matrix[1][0] * p[0] + matrix[1][1] * p[1] + matrix[1][2] * p[2],
    matrix[2][0] * p[0] + matrix[2][1] * p[1] + matrix[2][2] * p[2],
  ];
}

function step(p, dt, matrix) {
  const k1 = field(p, matrix);
  const k2 = field(add(p, mul(k1, dt / 2)), matrix);
  const k3 = field(add(p, mul(k2, dt / 2)), matrix);
  const k4 = field(add(p, mul(k3, dt)), matrix);
  return add(p, mul(add(add(k1, mul(k2, 2)), add(mul(k3, 2), k4)), dt / 6));
}

export default {
  id: 'phase-portrait',
  title: 'Trajectories of a three-dimensional linear system',
  caption:
    'The matrix turns the xy-plane into a decaying spiral while the third direction decays straight to the origin, so every orbit lands at the same equilibrium.',
  alt: 'Nine curves spiralling inward in a three-dimensional coordinate frame, with small arrows showing the vector field.',
  legend: [
    { tone: 'a', label: 'Trajectory x(t)' },
    { tone: 'grid', label: 'Vector field Ax' },
  ],
  params: { matrix: MATRIX },
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const matrix =
      Array.isArray(params.matrix) && params.matrix.length === 3 ? params.matrix : MATRIX;
    const dt = 0.02;
    const steps = detail === 'poster' ? 260 : 460;
    const parts = [axes(1.25, 'muted')];

    const levels = [-0.9, 0, 0.9];
    const angles = [0.4, 2.5, 4.6];
    let index = 0;
    for (const z of levels) {
      for (const angle of angles) {
        const seed = [0.95 * Math.cos(angle), 0.95 * Math.sin(angle), z];
        const points = [seed];
        let current = seed;
        for (let i = 0; i < steps; i += 1) {
          current = step(current, dt, matrix);
          points.push(current);
        }
        parts.push({ points, tone: ['a', 'b', 'c'][index % 3], width: 2 });
        index += 1;
      }
    }

    const arrows = [];
    for (const z of [-0.9, 0, 0.9]) {
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        const at = [1.12 * Math.cos(angle), 1.12 * Math.sin(angle), z];
        const direction = field(at, matrix);
        arrows.push(arrow(at, add(at, mul(direction, 0.18)), 'grid', 1.4));
      }
    }

    return merge(...parts, { lines: [], arrows });
  },
};
