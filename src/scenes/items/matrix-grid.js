import { arrow, box, lattice, line, merge, point, transform } from '../shapes.js';

const CAMERA = { yaw: 0.8, pitch: 0.44, distance: 5.2, target: [0, 0, 0], fov: 0.62 };

export const MATRIX = [
  [1, 0.55, 0],
  [0.2, 1.1, 0],
  [0, 0, 0],
];

const unit = (index) => {
  const vector = [0, 0, 0];
  vector[index] = 1;
  return vector;
};

export default {
  id: 'matrix-grid',
  title: 'What the columns of a matrix do',
  caption:
    'Columns are the images of the axes. When one column collapses, the whole grid is flattened and the matrix drops rank.',
  alt: 'A faint cube lattice next to the same lattice flattened onto a plane by a matrix whose third column is zero, with the images of the three basis vectors drawn.',
  legend: [
    { tone: 'grid', label: 'Original lattice' },
    { tone: 'a', label: 'Transformed lattice' },
    { tone: 'b', label: 'Image of e1' },
    { tone: 'c', label: 'Image of e2' },
    { tone: 'd', label: 'Image of e3 (zero)' },
  ],
  params: { matrix: MATRIX },
  camera: CAMERA,

  build(params = {}) {
    const matrix =
      Array.isArray(params.matrix) && params.matrix.length === 3 ? params.matrix : MATRIX;

    const source = lattice(1, 0.5, 'grid');
    const moved = source.lines.map((entry) =>
      line(entry.points.map((p) => transform(matrix, p)), 'a', { width: 1 }),
    );

    const columns = [0, 1, 2].map((index) =>
      arrow([0, 0, 0], transform(matrix, unit(index)), ['b', 'c', 'd'][index], 2.6),
    );

    return merge(
      source,
      box(1, 'muted', { dash: '4 5', width: 1 }),
      {
        lines: moved,
        points: [point([0, 0, 0], 'd', 0.045)],
        arrows: columns.filter((entry) => {
          const [x, y, z] = entry.to;
          return Math.hypot(x, y, z) > 1e-6;
        }),
      },
    );
  },
};
