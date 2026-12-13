import { add, mul } from '../project.js';
import { curve, line, merge, surface } from '../shapes.js';

const CAMERA = { yaw: 0.64, pitch: 0.3, distance: 6.2, target: [0, -0.2, -0.7], fov: 0.62 };
const FLOOR = -2.55;

const slope = (x, y) => y - 0.9 * x * x;

function advance(state, h) {
  const f = (s) => slope(s[0], s[1]);
  const k1 = f(state);
  const k2 = f(add(state, [h / 2, (k1 * h) / 2]));
  const k3 = f(add(state, [h / 2, (k2 * h) / 2]));
  const k4 = f(add(state, [h, (k3 * h) / 2]));
  return add(state, [h, (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6]);
}

export default {
  id: 'slope-field-3d',
  title: 'A slope field lifted into space',
  caption:
    'The surface shows the slope at every point; each solution curve rides on it, and its shadow below is the ordinary integral curve.',
  alt: 'A curved surface above a plane with several solution curves lying on it and dashed shadows on the floor.',
  legend: [
    { tone: 'grid', label: 'Surface z = f(x, y)' },
    { tone: 'a', label: 'Solution curves on the surface' },
    { tone: 'muted', label: 'Shadows in the xy-plane' },
  ],
  params: { equation: 'y - 0.9x^2' },
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const steps = detail === 'poster' ? 20 : 26;
    const grid = surface((x, y) => [x, y, slope(x, y)], {
      u0: -1.3,
      u1: 1.3,
      nu: steps,
      v0: -1.1,
      v1: 1.1,
      nv: steps,
      tone: 'a',
      opacity: 0.05,
      wireTone: 'grid',
      wireWidth: 1,
    });

    const solutions = [];
    const shadows = [];
    for (const seed of [-1, -0.5, 0, 0.5, 1]) {
      let state = [-1.3, seed];
      const points = [];
      const shadow = [];
      const count = detail === 'poster' ? 70 : 130;
      for (let i = 0; i <= count; i += 1) {
        const [x, y] = state;
        if (Math.abs(y) > 1.3) break;
        const at = [x, y, slope(x, y)];
        points.push(at);
        shadow.push([x, y, FLOOR]);
        state = advance(state, 2.6 / count);
      }
      solutions.push(points);
      shadows.push(shadow);
    }

    const floor = {
      positions: [
        [-1.3, -1.1, FLOOR], [1.3, -1.1, FLOOR], [1.3, 1.1, FLOOR], [-1.3, 1.1, FLOOR],
      ],
      faces: [[0, 1, 2], [0, 2, 3]],
      tone: 'muted',
      opacity: 0.035,
    };

    return merge(grid, {
      meshes: [floor],
      lines: [
        line([[-1.3, -1.1, FLOOR], [1.3, -1.1, FLOOR], [1.3, 1.1, FLOOR], [-1.3, 1.1, FLOOR], [-1.3, -1.1, FLOOR]], 'muted', { width: 1, dash: '4 5' }),
        ...shadows.map((points) => ({ points, tone: 'muted', width: 1, dash: '2 4' })),
        ...solutions.map((points) => ({ points, tone: 'a', width: 2 })),
      ],
    });
  },
};
