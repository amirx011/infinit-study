import { arrow, line, point, transform } from '../shapes.js';

const CAMERA = { yaw: 0.74, pitch: 0.3, distance: 4.6, target: [0.6, 0.55, 0.45], fov: 0.62 };

const CUBE = {
  corners: [
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
  ],
  edges: [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ],
  faces: [
    [0, 1, 2, 3], [4, 5, 6, 7],
    [0, 1, 5, 4], [1, 2, 6, 5],
    [2, 3, 7, 6], [3, 0, 4, 7],
  ],
};

export const MATRIX = [
  [1.55, 0.15, 0],
  [0.45, 1.1, 0],
  [0.2, 0.35, 0.9],
];

export default {
  id: 'det-volume',
  title: 'A determinant is a volume factor',
  caption:
    'The unit cube is sent to a parallelepiped whose volume is the absolute determinant of the matrix.',
  alt: 'A unit cube drawn faintly next to the slanted parallelepiped its matrix produces, with the three column vectors marked.',
  legend: [
    { tone: 'muted', label: 'Unit cube' },
    { tone: 'a', label: 'Image under A' },
    { tone: 'b', label: 'First column' },
    { tone: 'c', label: 'Second column' },
    { tone: 'd', label: 'Third column' },
  ],
  params: { matrix: MATRIX },
  camera: CAMERA,

  build(params = {}) {
    const matrix =
      Array.isArray(params.matrix) && params.matrix.length === 3 ? params.matrix : MATRIX;
    const corners = CUBE.corners.map((corner) => transform(matrix, corner));

    const unitEdges = CUBE.edges.map(([i, j]) =>
      line([CUBE.corners[i], CUBE.corners[j]], 'muted', { width: 1.1, dash: '4 5' }),
    );
    const imageEdges = CUBE.edges.map(([i, j]) => line([corners[i], corners[j]], 'a', { width: 2 }));

    const columns = [0, 1, 2].map((index) => {
      const unit = [0, 0, 0];
      unit[index] = 1;
      return arrow([0, 0, 0], transform(matrix, unit), ['b', 'c', 'd'][index], 2.6);
    });

    return {
      lines: [...unitEdges, ...imageEdges],
      meshes: [{ positions: corners, faces: CUBE.faces, tone: 'a', opacity: 0.12 }],
      points: [point([0, 0, 0], 'ink', 0.035)],
      arrows: columns,
    };
  },
};
