import { curve, merge, surface } from '../shapes.js';

const CAMERA = { yaw: 0.86, pitch: 0.44, distance: 4.6, target: [0, 0, 0], fov: 0.62 };
const MAJOR = 1;
const MINOR = 0.4;

const torus = (lift) => (u, v) => [
  (MAJOR + MINOR * lift * Math.cos(v)) * Math.cos(u),
  (MAJOR + MINOR * lift * Math.cos(v)) * Math.sin(u),
  MINOR * lift * Math.sin(v),
];

export default {
  id: 'geodesic',
  title: 'A closed geodesic on a torus',
  caption:
    'A geodesic is a locally shortest path. On a torus each one is the image of a straight line in the flat angle coordinates, so a rational slope closes into a loop.',
  alt: 'A wireframe torus with a single closed geodesic winding several times around both directions.',
  legend: [
    { tone: 'grid', label: 'Torus' },
    { tone: 'b', label: 'Geodesic with winding (2, 3)' },
  ],
  params: { winding: [2, 3] },
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const winding = Array.isArray(params.winding) && params.winding.length === 2 ? params.winding : [2, 3];
    const [p, q] = winding;
    const nu = detail === 'poster' ? 28 : 44;
    const nv = detail === 'poster' ? 14 : 24;

    const sheet = surface(torus(1), {
      u0: 0,
      u1: Math.PI * 2,
      nu,
      v0: 0,
      v1: Math.PI * 2,
      nv,
      tone: 'a',
      opacity: 0.05,
      wireTone: 'grid',
      wireWidth: 1,
    });

    const path = curve((t) => torus(1.02)(p * t, q * t), 0, Math.PI * 2, detail === 'poster' ? 160 : 320, 'b', {
      width: 2.6,
    });

    return merge(sheet, path);
  },
};
