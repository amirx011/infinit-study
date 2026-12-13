import { add, mul } from '../project.js';
import { line, merge } from '../shapes.js';

const CAMERA = { yaw: 0.58, pitch: 0.3, distance: 5.6, target: [0, 0, 0], fov: 0.62 };
const ZETA = 0.18;
const SPAN = 14;

const xAxis = (t) => t * 0.26 - 1.95;
const floorZ = -0.98;
const wallX = -2.2;

function acceleration(state) {
  return [state[1], -state[0] - 2 * ZETA * state[1]];
}

function advance(state, dt) {
  const k1 = acceleration(state);
  const k2 = acceleration(add(state, mul(k1, dt / 2)));
  const k3 = acceleration(add(state, mul(k2, dt / 2)));
  const k4 = acceleration(add(state, mul(k3, dt)));
  return add(state, mul(add(add(k1, mul(k2, 2)), add(mul(k3, 2), k4)), dt / 6));
}

export default {
  id: 'damped-orbit',
  title: 'A damped oscillation as a space curve',
  caption:
    'Plot time, displacement and velocity together: the curve winds down in space, and its two shadows are the decaying graph and the phase spiral.',
  alt: 'A three-dimensional curve spiralling down a time axis, with its two shadows drawn on the back and floor walls.',
  legend: [
    { tone: 'a', label: '(t, x, x′)' },
    { tone: 'muted', label: 'Shadows on the walls' },
  ],
  params: { damping: ZETA },
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const zeta = typeof params.damping === 'number' ? params.damping : ZETA;
    const dt = 0.02;
    const steps = detail === 'poster' ? 300 : 700;
    const points = [];
    const shadows = [];
    let state = [1, 0];
    for (let i = 0; i <= steps; i += 1) {
      const t = i * dt;
      const at = [xAxis(t), state[0], state[1] * 1.1];
      points.push(at);
      shadows.push([wallX, at[1], at[2]], [at[0], at[1], floorZ]);
      state = advance(state, dt);
    }

    const phaseShadow = shadows.filter((_, index) => index % 2 === 0);
    const timeShadow = shadows.filter((_, index) => index % 2 === 1);

    const walls = {
      meshes: [
        {
          positions: [
            [wallX, -1.05, -0.98], [wallX, 1.05, -0.98],
            [wallX, 1.05, 0.98], [wallX, -1.05, 0.98],
          ],
          faces: [[0, 1, 2], [0, 2, 3]],
          tone: 'muted',
          opacity: 0.04,
        },
        {
          positions: [
            [wallX, -1.05, floorZ], [1.75, -1.05, floorZ],
            [1.75, 1.05, floorZ], [wallX, 1.05, floorZ],
          ],
          faces: [[0, 1, 2], [0, 2, 3]],
          tone: 'muted',
          opacity: 0.04,
        },
      ],
      lines: [
        line([[wallX, -1.05, -0.98], [wallX, 1.05, -0.98], [wallX, 1.05, 0.98], [wallX, -1.05, 0.98], [wallX, -1.05, -0.98]], 'muted', { width: 1, dash: '4 5' }),
        line([[wallX, -1.05, floorZ], [1.75, -1.05, floorZ], [1.75, 1.05, floorZ], [wallX, 1.05, floorZ], [wallX, -1.05, floorZ]], 'muted', { width: 1, dash: '4 5' }),
      ],
    };

    return merge(
      walls,
      { points: phaseShadow, tone: 'muted', width: 1, dash: '2 4' },
      { points: timeShadow, tone: 'muted', width: 1, dash: '2 4' },
      { points, tone: 'a', width: 2.4 },
    );
  },
};
