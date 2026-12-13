import { add, dot, length, mul, normalize, sub } from '../project.js';
import { arrow, line, merge, planePatch, point } from '../shapes.js';

const CAMERA = { yaw: 0.68, pitch: 0.26, distance: 4.0, target: [0.6, 0.5, 0.2], fov: 0.62 };

export const U1 = [1.3, 0.15, 0.2];
export const U2 = [0.8, 1.05, 0.3];

export default {
  id: 'projection',
  title: 'Projection and the orthogonal remainder',
  caption:
    'Removing the part of u2 along u1 leaves a vector perpendicular to u1; repeating that step is Gram-Schmidt.',
  alt: 'Two arrows from the origin, the projection of the second onto the first, and the perpendicular remainder forming a rectangle.',
  legend: [
    { tone: 'a', label: 'u1' },
    { tone: 'b', label: 'u2' },
    { tone: 'd', label: 'Projection of u2 on u1' },
    { tone: 'c', label: 'Orthogonal remainder' },
  ],
  params: { vectors: [U1, U2] },
  camera: CAMERA,

  build(params = {}) {
    const source = Array.isArray(params.vectors) && params.vectors.length === 2 ? params.vectors : [U1, U2];
    const [u1, u2] = source.map((v) => (Array.isArray(v) && v.length === 3 ? v : [0, 0, 0]));
    const scale = dot(u2, u1) / Math.max(1e-9, dot(u1, u1));
    const projection = mul(u1, scale);
    const remainder = sub(u2, projection);

    const sheet = planePatch([0, 0, 0], normalize(u1), normalize(remainder), length(u1) * 1.1, length(remainder) * 1.2, 'a', {
      opacity: 0.08,
      width: 1,
      dash: '5 5',
    });

    return merge(sheet, {
      lines: [
        line([projection, u2], 'muted', { width: 1.3, dash: '5 4' }),
        line([[0, 0, 0], projection], 'd', { width: 1.2, dash: '2 4' }),
      ],
      points: [point(projection, 'd', 0.05)],
      arrows: [arrow([0, 0, 0], u1, 'a'), arrow([0, 0, 0], u2, 'b'), arrow([0, 0, 0], remainder, 'c')],
    });
  },
};
