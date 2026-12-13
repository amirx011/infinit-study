import { add, cross, dot, length, mul, normalize } from '../project.js';
import { arrow, line, merge, planePatch, point } from '../shapes.js';

const CAMERA = { yaw: 0.7, pitch: 0.28, distance: 4.4, target: [0.55, 0.5, 0.3], fov: 0.62 };

export const V1 = [1.3, 0.15, 0.1];
export const V2 = [0.25, 1.2, 0.15];
export const V3 = [0.85, 0.8, 0.95];

export default {
  id: 'span-plane',
  title: 'Two vectors span a plane',
  caption:
    'Every linear combination of the two vectors stays in their plane; the third vector leaves it, so the three are independent.',
  alt: 'Two arrows spanning a shaded plane, a third arrow rising out of the plane, and its dashed projection onto the plane.',
  legend: [
    { tone: 'b', label: 'v1' },
    { tone: 'c', label: 'v2' },
    { tone: 'd', label: 'v3 and its projection' },
  ],
  params: { vectors: [V1, V2, V3] },
  camera: CAMERA,

  build(params = {}) {
    const source = Array.isArray(params.vectors) && params.vectors.length === 3 ? params.vectors : [V1, V2, V3];
    const [v1, v2, v3] = source.map((v) => (Array.isArray(v) && v.length === 3 ? v : [0, 0, 0]));
    const normal = normalize(cross(v1, v2));
    const projection = add(v3, mul(normal, -dot(v3, normal)));

    const unitU = normalize(v1);
    const unitV = normalize(v2);
    const halfU = length(v1) * 1.08;
    const halfV = length(v2) * 1.08;

    const sheet = planePatch([0, 0, 0], unitU, unitV, halfU, halfV, 'a', {
      opacity: 0.1,
      width: 1.2,
      dash: '5 5',
    });

    const grid = [];
    for (const fraction of [-0.75, -0.375, 0.375, 0.75]) {
      const alongU = mul(unitU, halfU * fraction);
      const alongV = mul(unitV, halfV * fraction);
      grid.push(
        line([add(alongU, mul(unitV, -halfV)), add(alongU, mul(unitV, halfV))], 'grid', { width: 1 }),
        line([add(alongV, mul(unitU, -halfU)), add(alongV, mul(unitU, halfU))], 'grid', { width: 1 }),
      );
    }

    return merge(sheet, {
      lines: grid,
      points: [point(projection, 'd', 0.05)],
      arrows: [arrow([0, 0, 0], v1, 'b'), arrow([0, 0, 0], v2, 'c'), arrow([0, 0, 0], v3, 'd')],
    }, {
      lines: [
        line([v3, projection], 'd', { width: 1.3, dash: '5 4' }),
        line([[0, 0, 0], projection], 'd', { width: 1.1, dash: '2 4' }),
      ],
    });
  },
};
