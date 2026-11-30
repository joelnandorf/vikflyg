import { launch, step, DEFAULT_PLANE } from './flight.js';
import { MODELS } from './models.js';
import { FLIGHT } from './flightModels.js';
import { airframe, triangulate, shade } from './airframe.js';
import { attachStick } from './controls.js';
import { MODES, scoreFlight, targetXY, bestKey, recordBest } from './score.js';
import { PLACES } from './places.js';

const C = window.Cesium;
const DT = 1 / 120;
const VISUAL_SCALE = 25;   // the real plane is 30 cm: draw it bigger so it can be seen
const $ = id => document.getElementById(id);

// Optional free Cesium ion token (?token=... or saved in this browser) adds terrain + 3D buildings.
const params = new URLSearchParams(location.search);
let token = params.get('token');
try { token = token || localStorage.getItem('cesiumToken'); } catch {}
if (token) C.Ion.defaultAccessToken = token;
$('token').value = token || '';
$('token').addEventListener('change', e => {
  try { localStorage.setItem('cesiumToken', e.target.value.trim()); } catch {}
  location.reload();
});

const viewer = new C.Viewer('globe', {
  baseLayer: new C.ImageryLayer(new C.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' })),
  baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false,
  navigationHelpButton: false, animation: false, timeline: false, fullscreenButton: false,
  infoBox: false, selectionIndicator: false, requestRenderMode: false,
});
viewer.scene.globe.depthTestAgainstTerrain = true;
// the chase camera is code-driven; stop touch/mouse drags from fighting it
viewer.scene.screenSpaceCameraController.enableInputs = false;
if (token) {
  C.createWorldTerrainAsync().then(t => { viewer.terrainProvider = t; }).catch(() => note('Kunde inte ladda terräng (kontrollera token).'));
  C.createOsmBuildingsAsync().then(b => viewer.scene.primitives.add(b)).catch(() => {});
}

function note(msg) { const n = $('note'); n.textContent = msg; n.hidden = !msg; }

// --- the folded model, drawn as real polygons from engine.js (see airframe.js) ---
let model = MODELS[0], plane = DEFAULT_PLANE;
const s = VISUAL_SCALE;
const LIGHT = (() => { const v = [-0.4, -0.3, 0.85], n = Math.hypot(...v); return v.map(c => c / n); })();   // east, north, up
const PAPER = C.Color.fromCssColorString('#f6f7fb'), SHADOW = C.Color.fromCssColorString('#6f7a94');
let frame = null;   // { id, primitive, polys }

function buildPlane() {
  if (frame?.id === model.id) return;
  if (frame) viewer.scene.primitives.remove(frame.primitive);
  const { polys } = airframe(model);
  const instances = polys.map((poly, i) => {
    const { positions, indices } = triangulate(poly.pts);
    const values = new Float64Array(positions);
    return new C.GeometryInstance({
      id: i,
      geometry: new C.Geometry({
        attributes: { position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values }) },
        indices: new Uint16Array(indices),
        primitiveType: C.PrimitiveType.TRIANGLES,
        boundingSphere: C.BoundingSphere.fromVertices(Array.from(values)),
      }),
      attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(PAPER) },
    });
  });
  const primitive = viewer.scene.primitives.add(new C.Primitive({
    geometryInstances: instances,
    appearance: new C.PerInstanceColorAppearance({ flat: true, translucent: false, closed: false }),
    asynchronous: false,
    allowPicking: false,
  }));
  frame = { id: model.id, primitive, polys };
}

const scratchColor = new C.Color();
function placePlane(p, hpr) {
  buildPlane();
  const m = C.Transforms.headingPitchRollToFixedFrame(p, hpr);
  C.Matrix4.multiplyByUniformScale(m, s, m);
  frame.primitive.modelMatrix = m;
  // shade each polygon from its orientation under a fixed light, so banking and pitching show
  const q = C.Quaternion.fromHeadingPitchRoll(hpr), R = C.Matrix3.fromQuaternion(q);
  frame.polys.forEach((poly, i) => {
    const attrs = frame.primitive.getGeometryInstanceAttributes(i);
    if (!attrs) return;                       // primitive not ready on the very first frame
    const n = C.Matrix3.multiplyByVector(R, new C.Cartesian3(...poly.normal), new C.Cartesian3());
    const lit = (shade([n.x, n.y, n.z], LIGHT) - 0.4) / 0.6;
    attrs.color = C.ColorGeometryInstanceAttribute.toValue(C.Color.lerp(SHADOW, PAPER, lit, scratchColor));
  });
}

// --- state ---
const keys = new Set();
const stick = { roll: 0, pitch: 0 };
const coarse = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (coarse) {
  $('touch').classList.add('on');
  document.querySelector('.kbd').hidden = true;
  attachStick($('stick'), $('knob'), v => { stick.roll = v.roll; stick.pitch = v.pitch; });
  $('throwBig').addEventListener('click', () => throwPlane());
}
// on a narrow screen start with the settings folded so the view stays clear
if (innerWidth < 700) $('opts').open = false;
addEventListener('keydown', e => { keys.add(e.code); if (e.code === 'Space') { e.preventDefault(); throwPlane(); } });
addEventListener('keyup', e => keys.delete(e.code));

let mode = MODES[0], scored = false, targetEntities = [], origin,
  place = PLACES[0], enu, state, groundAtLaunch = 0, last = performance.now(), acc = 0;

PLACES.forEach(p => $('place').add(new Option(p.name, p.id)));
$('place').addEventListener('change', e => { place = PLACES.find(p => p.id === e.target.value); throwPlane(); });
MODELS.forEach(m => $('model').add(new Option(`${m.name} – ${m.flies}`, m.id)));
$('model').addEventListener('change', e => { model = MODELS.find(m => m.id === e.target.value); throwPlane(); });
MODES.forEach(m => $('mode').add(new Option(m.name, m.id)));
$('mode').addEventListener('change', e => { mode = MODES.find(m => m.id === e.target.value); throwPlane(); });
$('throw').addEventListener('click', throwPlane);

// Best scores per place + model + mode, kept in this browser only.
let bests = {};
try { bests = JSON.parse(localStorage.getItem('vikflygBest')) || {}; } catch {}
const saveBests = () => { try { localStorage.setItem('vikflygBest', JSON.stringify(bests)); } catch {} };
const showBest = () => {
  const b = bests[bestKey(place.id, model.id, mode.id)];
  $('best').textContent = b === undefined ? 'inget än' : `${b} ${mode.unit}`;
};

// Landing circle and a tall marker so the target can be seen from the air.
function drawTarget() {
  targetEntities.forEach(e => viewer.entities.remove(e));
  targetEntities = [];
  if (mode.id !== 'target') return;
  const g = targetXY(place.target);
  const p = C.Matrix4.multiplyByPoint(enu, new C.Cartesian3(g.x, g.y, 0), new C.Cartesian3());
  const r = place.target.r;
  targetEntities.push(viewer.entities.add({ position: p, ellipse: { semiMajorAxis: r, semiMinorAxis: r, material: C.Color.RED.withAlpha(0.45), outline: true, outlineColor: C.Color.RED, heightReference: C.HeightReference.CLAMP_TO_GROUND } }));
  targetEntities.push(viewer.entities.add({ position: p, cylinder: { length: 60, topRadius: 1, bottomRadius: 1, material: C.Color.RED, heightReference: C.HeightReference.CLAMP_TO_GROUND } }));
}

async function groundAt(lon, lat) {
  try {
    const [c] = await C.sampleTerrainMostDetailed(viewer.terrainProvider, [C.Cartographic.fromDegrees(lon, lat)]);
    return c.height || 0;
  } catch { return 0; }
}

async function throwPlane() {
  groundAtLaunch = token ? await groundAt(place.lon, place.lat) : 0;
  origin = C.Cartesian3.fromDegrees(place.lon, place.lat, groundAtLaunch);
  enu = C.Transforms.eastNorthUpToFixedFrame(origin);
  const f = FLIGHT[model.id];
  plane = { ...DEFAULT_PLANE, ...f.plane };
  state = launch({ z: groundAtLaunch + place.height, speed: f.throw.speed, gamma: f.throw.gamma, psi: C.Math.toRadians(place.psi) });
  $('tip').textContent = model.throw;
  scored = false;
  drawTarget(); showBest();
  $('goal').textContent = mode.hint;
  note('');
}

function toWorld(st) { return C.Matrix4.multiplyByPoint(enu, new C.Cartesian3(st.x, st.y, st.z - groundAtLaunch), new C.Cartesian3()); }

function render() {
  const p = toWorld(state);
  const hpr = new C.HeadingPitchRoll(C.Math.PI_OVER_TWO - state.psi, state.gamma, state.bank);
  placePlane(p, hpr);
  // chase camera: behind the plane, slightly above, looking along its heading
  viewer.camera.lookAt(p, new C.HeadingPitchRange(state.psi, -0.25, 1.2 * s));
}

function hud() {
  $('alt').textContent = Math.max(0, state.z - groundAtLaunch).toFixed(0) + ' m över start';
  $('spd').textContent = state.v.toFixed(1) + ' m/s';
  $('dst').textContent = Math.hypot(state.x, state.y).toFixed(0) + ' m';
  $('tim').textContent = state.t.toFixed(1) + ' s';
  if (mode.id === 'target') {
    const g = targetXY(place.target);
    $('tgt').textContent = Math.max(0, Math.hypot(g.x - state.x, g.y - state.y) - place.target.r).toFixed(0) + ' m';
  } else $('tgt').textContent = '–';
}

async function tick(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  const kb = {
    pitch: (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0),
    roll: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
  };
  const input = { pitch: Math.max(-1, Math.min(1, kb.pitch + stick.pitch)), roll: Math.max(-1, Math.min(1, kb.roll + stick.roll)) };
  while (state && acc >= DT) {
    // with terrain the ground under the plane is sampled from the globe, otherwise it is flat at 0
    let ground = 0;
    if (token) {
      const c = C.Cartographic.fromCartesian(toWorld(state));
      ground = viewer.scene.globe.getHeight(c) ?? groundAtLaunch;
    }
    state = step(state, input, DT, { plane, wind: place.wind, ground });
    acc -= DT;
  }
  if (state) {
    render(); hud();
    if (state.landed && !scored) {
      scored = true;
      const res = scoreFlight(mode.id, state, place);
      const { best, isNew } = recordBest(bests, bestKey(place.id, model.id, mode.id), res.value);
      if (isNew) saveBests();
      showBest();
      note(`${res.hit ? 'Träff! ' : ''}${res.value} ${mode.unit}${isNew ? ' – nytt rekord!' : ` (rekord ${best})`} · landade efter ${Math.hypot(state.x, state.y).toFixed(0)} m på ${state.t.toFixed(1)} s · mellanslag kastar igen`);
    }
  }
  requestAnimationFrame(tick);
}

throwPlane().then(() => requestAnimationFrame(tick));
