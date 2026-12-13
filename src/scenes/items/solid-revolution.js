import { circle, curve, line, merge, surface } from '../shapes.js';

const CAMERA = { yaw: 0.5, pitch: 0.32, distance: 5.2, target: [1.55, 0, 0], fov: 0.62 };
const START = 0.2;
const END = 3;
const SLICE = 2;

const profile = (x) => 0.5 + 0.26 * Math.sin(1.55 * x) + 0.09 * x;

export default {
  id: 'solid-revolution',
  title: 'A solid of revolution',
  caption:
    'Rotating a profile around the x-axis sweeps out a solid whose cross-section at x is a disc of area π f(x)².',
  alt: 'A curved profile revolved around a horizontal axis, forming a surface of revolution with one cross-section disc highlighted.',
  legend: [
    { tone: 'b', label: 'Profile y = f(x)' },
    { tone: 'a', label: 'Surface swept out' },
    { tone: 'c', label: 'Cross-section disc' },
  ],
  params: {},
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const nu = detail === 'poster' ? 16 : 28;
    const nv = detail === 'poster' ? 24 : 48;
    const around = (x) => (t) => [x, profile(x) * Math.cos(t), profile(x) * Math.sin(t)];
    const sheet = surface((x, t) => around(x)(t), {
      u0: START,
      u1: END,
      nu,
      v0: 0,
      v1: Math.PI * 2,
      nv,
      tone: 'a',
      opacity: 0.09,
      wireTone: 'grid',
      wireWidth: 1,
    });

    const silhouette = curve((x) => [x, profile(x), 0], START, END, 80, 'b', { width: 2.6 });
    const mirror = curve((x) => [x, -profile(x), 0], START, END, 80, 'b', { width: 1.2 });

    const radius = profile(SLICE);
    const disc = circle([SLICE, 0, 0], [0, 1, 0], [0, 0, 1], radius, 48, 'c', { width: 2 });

    const discFill = (() => {
      const positions = [[SLICE, 0, 0]];
      const segments = 48;
      for (let i = 0; i < segments; i += 1) {
        const angle = (i / segments) * Math.PI * 2;
        positions.push([SLICE, radius * Math.cos(angle), radius * Math.sin(angle)]);
      }
      const faces = [];
      for (let i = 1; i < segments; i += 1) faces.push([0, i, i + 1]);
      faces.push([0, segments, 1]);
      return { positions, faces, tone: 'c', opacity: 0.16 };
    })();

    return merge(sheet, disc, {
      meshes: [discFill],
      lines: [line([[0, 0, 0], [END + 0.4, 0, 0]], 'muted', { width: 1, dash: '5 5' })],
      points: [],
    }, silhouette, mirror);
  },
};
