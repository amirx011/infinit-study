import { add, cross, mul, normalize } from '../project.js';
import { arrow, circle, curve, merge, point } from '../shapes.js';

const CAMERA = { yaw: 0.92, pitch: 0.3, distance: 4.8, target: [0, 0, 0.35], fov: 0.62 };
const A = 1;
const B = 0.22;
const T0 = 2.1;

const helix = (t) => [A * Math.cos(t), A * Math.sin(t), B * t];

export default {
  id: 'frenet-frame',
  title: 'The Frenet frame along a space curve',
  caption:
    'Tangent, principal normal and binormal turn with the curve: the normal points to the centre of curvature, and the binormal completes a right-handed frame.',
  alt: 'A helix with three perpendicular arrows at one point, showing the tangent, normal and binormal directions, and the osculating circle.',
  legend: [
    { tone: 'a', label: 'Space curve' },
    { tone: 'c', label: 'Tangent T' },
    { tone: 'b', label: 'Normal N' },
    { tone: 'd', label: 'Binormal B' },
  ],
  params: { curve: 'helix' },
  camera: CAMERA,

  build(params = {}, detail = 'live') {
    const steps = detail === 'poster' ? 90 : 240;
    const kappa = A / (A * A + B * B);
    const radius = 1 / kappa;

    const at = helix(T0);
    const tangent = normalize([-A * Math.sin(T0), A * Math.cos(T0), B]);
    const normal = [-Math.cos(T0), -Math.sin(T0), 0];
    const binormal = normalize(cross(tangent, normal));

    const center = add(at, mul(normal, radius));
    const osculating = circle(center, tangent, normal, radius, 64, 'muted', {
      width: 1.2,
      dash: '4 5',
    });

    const frame = [
      arrow(at, add(at, mul(tangent, 0.95)), 'c'),
      arrow(at, add(at, mul(normal, 0.95)), 'b'),
      arrow(at, add(at, mul(binormal, 0.75)), 'd'),
    ];

    return merge(
      curve(helix, 0, 5 * Math.PI, steps, 'a', { width: 2.4 }),
      osculating,
      {
        camera: CAMERA,
        lines: [],
        meshes: [],
        points: [point(at, 'b', 0.055)],
        arrows: frame,
      },
    );
  },
};
