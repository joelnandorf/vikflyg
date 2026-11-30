// Turns a folded model into polygons for the 3D view. Pure: no DOM, no Cesium.
// Body frame in metres: x forward (nose at +x), y left, z up, centred on the spine.
// engine.js solids are in millimetres with the nose at -x; the sheets of each stack lie on top of
// each other, so they are all kept and drawn in one flat colour per polygon (no z-fighting visible).
import { build } from './engine.js';

const MM = 0.001;

function normalOf(pts) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const len = Math.hypot(nx, ny, nz);
  return len < 1e-12 ? null : [nx / len, ny / len, nz / len];
}

export function airframe(model) {
  const solid = build(model).F.at(-1).solid;
  const polys = [];
  for (const o of solid) {
    const pts = o.pts.map(([x, y, z]) => [-x * MM, y * MM, z * MM]);
    const normal = pts.length >= 3 ? normalOf(pts) : null;
    if (normal) polys.push({ pts, normal, group: o.grp });
  }
  const all = polys.flatMap(p => p.pts);
  const ext = i => Math.max(...all.map(p => p[i])) - Math.min(...all.map(p => p[i]));
  return { polys, length: ext(0), span: ext(1), height: ext(2) };
}

/** Fan triangulation of a convex polygon: flat positions and indices. */
export function triangulate(pts) {
  const positions = pts.flat();
  const indices = [];
  for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
  return { positions, indices };
}

/** Paper shade 0..1 for a unit normal under a unit light direction; two-sided, never fully dark. */
export function shade(normal, light) {
  const d = Math.abs(normal[0] * light[0] + normal[1] * light[1] + normal[2] * light[2]);
  return 0.4 + 0.6 * Math.min(1, d);
}
