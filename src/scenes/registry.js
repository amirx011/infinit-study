/* The demo registry. Pure data plus pure geometry: the build imports this to
 * write posters, the runtime imports it to mount a scene. Nothing here touches
 * the DOM or three.js, so both sides see exactly the same list. */

import conicSlice from './items/conic-slice.js';
import dampedOrbit from './items/damped-orbit.js';
import detVolume from './items/det-volume.js';
import frenetFrame from './items/frenet-frame.js';
import geodesic from './items/geodesic.js';
import matrixGrid from './items/matrix-grid.js';
import phasePortrait from './items/phase-portrait.js';
import projection from './items/projection.js';
import slopeField from './items/slope-field-3d.js';
import solidRevolution from './items/solid-revolution.js';
import spanPlane from './items/span-plane.js';
import surfaceTangent from './items/surface-tangent.js';

import { fitCamera } from './project.js';

const LIST = [
  surfaceTangent,
  frenetFrame,
  conicSlice,
  detVolume,
  matrixGrid,
  spanPlane,
  projection,
  phasePortrait,
  dampedOrbit,
  solidRevolution,
  slopeField,
  geodesic,
];

export const SCENES = {};
for (const scene of LIST) SCENES[scene.id] = scene;

export const IDS = LIST.map((scene) => scene.id);

export function sceneFor(id) {
  return SCENES[id] || null;
}

/** Builds a scene's geometry with a camera fitted to the whole drawing. */
export function buildScene(id, params = {}, detail = 'live') {
  const scene = SCENES[id];
  if (!scene) throw new Error(`unknown scene: ${id}`);
  const geometry = scene.build({ ...scene.params, ...params }, detail);
  return { ...geometry, camera: fitCamera(geometry, geometry.camera || scene.camera) };
}
