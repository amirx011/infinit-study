import {
  BufferGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Line as ThinLine,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { cameraPose } from './project.js';
import { buildScene } from './registry.js';

const TONE_PROPERTY = {
  a: '--demo-a',
  b: '--demo-b',
  c: '--demo-c',
  d: '--demo-d',
  grid: '--demo-grid',
  muted: '--demo-muted',
  ink: '--ink',
};

const FALLBACK = {
  a: '#2f57c8',
  b: '#a94e28',
  c: '#3f7d57',
  d: '#6b4f9e',
  grid: '#cfc7b6',
  muted: '#9a9a95',
  ink: '#181a20',
};

export function supportsWebGL2() {
  try {
    const probe = document.createElement('canvas');
    const context = probe.getContext('webgl2');
    if (!context) return false;
    const lose = context.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (error) {
    return false;
  }
}

function toneColors() {
  const styles = getComputedStyle(document.documentElement);
  const colors = {};
  for (const [tone, property] of Object.entries(TONE_PROPERTY)) {
    const value = styles.getPropertyValue(property).trim();
    colors[tone] = new Color(value || FALLBACK[tone]);
  }
  return colors;
}

function segmentPairs(points) {
  const data = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    data.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  }
  return data;
}

function triangles(faces) {
  const index = [];
  for (const face of faces) {
    for (let i = 1; i < face.length - 1; i += 1) {
      index.push(face[0], face[i], face[i + 1]);
    }
  }
  return index;
}

export function mount(host, id, options = {}) {
  if (!supportsWebGL2()) throw new Error('webgl2 unavailable');

  const scene = new Scene();
  const canvas = document.createElement('canvas');
  canvas.className = 'demo-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  if (options.params && typeof options.params !== 'object') {
    canvas.remove();
    throw new Error('demo params must be an object');
  }

  const reduced = options.reducedMotion ?? false;
  const built = buildScene(id, options.params || {}, 'live');
  const camera = new PerspectiveCamera((built.camera.fov * 180) / Math.PI, 1, 0.05, 200);
  camera.up.set(0, 1, 0);

  const orbit = {
    yaw: built.camera.yaw,
    pitch: built.camera.pitch,
    distance: built.camera.distance,
    target: built.camera.target || [0, 0, 0],
  };
  const pose = cameraPose(built.camera);
  camera.position.fromArray(pose.position);
  camera.lookAt(new Vector3().fromArray(orbit.target));

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  } catch (error) {
    canvas.remove();
    throw error;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearAlpha(0);

  const disposables = [];
  const lineMaterials = [];
  const tracked = [];
  const cache = new Map();
  let colors = toneColors();

  function material(kind, tone, key) {
    const id = `${kind}|${tone}|${key}`;
    if (cache.has(id)) return cache.get(id);
    let created;
    if (kind === 'stroke') {
      created = new LineMaterial({
        color: colors[tone],
        linewidth: key,
        transparent: true,
      });
      created.resolution.set(host.clientWidth || 1, host.clientHeight || 1);
      lineMaterials.push(created);
    } else if (kind === 'fill') {
      created = new MeshBasicMaterial({
        color: colors[tone],
        transparent: true,
        opacity: key,
        side: DoubleSide,
        depthWrite: false,
      });
    } else {
      created = new LineDashedMaterial({
        color: colors[tone],
        dashSize: 0.14,
        gapSize: 0.1,
        transparent: true,
      });
    }
    disposables.push(created);
    tracked.push({ material: created, tone });
    cache.set(id, created);
    return created;
  }

  function addStroke(points, tone, width) {
    if (points.length < 2) return;
    const geometry = new LineSegmentsGeometry();
    geometry.setPositions(segmentPairs(points));
    const object = new LineSegments2(geometry, material('stroke', tone, width));
    object.frustumCulled = false;
    scene.add(object);
    disposables.push(geometry);
  }

  for (const entry of built.lines || []) {
    if (!entry.points || entry.points.length < 2) continue;
    if (entry.dash) {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute(entry.points.flat(), 3));
      const object = new ThinLine(geometry, material('dash', entry.tone, 1));
      object.computeLineDistances();
      scene.add(object);
      disposables.push(geometry);
    } else {
      addStroke(entry.points, entry.tone, entry.width ?? 2);
    }
  }

  for (const entry of built.meshes || []) {
    if (!entry.faces || !entry.faces.length) continue;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(entry.positions.flat(), 3));
    geometry.setIndex(triangles(entry.faces));
    const mesh = new Mesh(geometry, material('fill', entry.tone, entry.opacity ?? 0.12));
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    scene.add(mesh);
    disposables.push(geometry);
  }

  const spheres = new Map();
  for (const entry of built.points || []) {
    const radius = entry.radius ?? 0.055;
    if (!spheres.has(radius)) {
      const geometry = new SphereGeometry(radius, 14, 10);
      spheres.set(radius, geometry);
      disposables.push(geometry);
    }
    const mesh = new Mesh(spheres.get(radius), material('fill', entry.tone, 1));
    mesh.position.fromArray(entry.at);
    scene.add(mesh);
  }

  const up = new Vector3(0, 1, 0);
  for (const entry of built.arrows || []) {
    const from = new Vector3().fromArray(entry.from);
    const to = new Vector3().fromArray(entry.to);
    const direction = to.clone().sub(from);
    const span = direction.length();
    if (span < 1e-6) continue;
    direction.normalize();

    const coneLength = Math.min(span * 0.45, 0.22);
    const cone = new Mesh(
      new ConeGeometry(coneLength * 0.34, coneLength, 14),
      material('fill', entry.tone, 1),
    );
    cone.position.copy(to).addScaledVector(direction, -coneLength / 2);
    cone.quaternion.setFromUnitVectors(up, direction);
    cone.frustumCulled = false;
    scene.add(cone);
    disposables.push(cone.geometry);

    const shaftEnd = to.clone().addScaledVector(direction, -coneLength * 0.9);
    addStroke([from.toArray(), shaftEnd.toArray()], entry.tone, entry.width ?? 2.4);
  }

  let frame = 0;
  let spin = false;
  let visible = true;
  let disposed = false;
  let lastTime = 0;

  function placeCamera() {
    const cp = Math.cos(orbit.pitch);
    camera.position.set(
      orbit.target[0] + orbit.distance * cp * Math.sin(orbit.yaw),
      orbit.target[1] + orbit.distance * Math.sin(orbit.pitch),
      orbit.target[2] + orbit.distance * cp * Math.cos(orbit.yaw),
    );
    camera.lookAt(new Vector3().fromArray(orbit.target));
  }

  function draw() {
    frame = 0;
    if (!disposed) renderer.render(scene, camera);
  }

  function request() {
    if (disposed || frame) return;
    frame = requestAnimationFrame(draw);
  }

  function resize() {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    if (width < 2 || height < 2) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    for (const lineMaterial of lineMaterials) lineMaterial.resolution.set(width, height);
    request();
  }

  function tick(time) {
    if (disposed) return;
    const delta = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0;
    lastTime = time;
    orbit.yaw += delta * 0.3;
    placeCamera();
    renderer.render(scene, camera);
    frame = spin && visible && !disposed ? requestAnimationFrame(tick) : 0;
  }

  function setSpin(next) {
    spin = Boolean(next) && !reduced;
    lastTime = 0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (spin) frame = requestAnimationFrame(tick);
    else request();
  }

  placeCamera();
  resize();

  const pointer = { active: false, x: 0, y: 0 };
  function onPointerDown(event) {
    pointer.active = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
    if (spin) setSpin(false);
  }
  function onPointerMove(event) {
    if (!pointer.active) return;
    orbit.yaw -= (event.clientX - pointer.x) * 0.008;
    orbit.pitch = Math.max(-1.25, Math.min(1.25, orbit.pitch + (event.clientY - pointer.y) * 0.006));
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    placeCamera();
    request();
  }
  function onPointerUp() {
    pointer.active = false;
  }
  function onWheel(event) {
    event.preventDefault();
    orbit.distance = Math.max(1.8, Math.min(18, orbit.distance * (1 + event.deltaY * 0.0012)));
    placeCamera();
    request();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  const intersection = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) request();
    },
    { threshold: 0.05 },
  );
  intersection.observe(host);

  function onVisibility() {
    visible = !document.hidden;
    if (visible) request();
  }
  document.addEventListener('visibilitychange', onVisibility);

  const themeObserver = new MutationObserver(() => {
    colors = toneColors();
    for (const entry of tracked) entry.material.color.copy(colors[entry.tone]);
    request();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  function onContextLost(event) {
    event.preventDefault();
    if (options.onContextLost) options.onContextLost();
  }
  canvas.addEventListener('webglcontextlost', onContextLost);

  host.dataset.live = '1';

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      themeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      for (const disposable of disposables) disposable.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      delete host.dataset.live;
    },
    setSpin,
    reset() {
      orbit.yaw = built.camera.yaw;
      orbit.pitch = built.camera.pitch;
      orbit.distance = built.camera.distance;
      placeCamera();
      request();
    },
  };
}
