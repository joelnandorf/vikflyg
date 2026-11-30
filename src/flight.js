// Flight physics for a paper plane: a point-mass glider in a local
// East-North-Up frame (metres, seconds). Pure and deterministic, no DOM.
// Heading psi is measured clockwise from north, gamma is the climb angle.

const G = 9.81;
const RHO = 1.225;

export const DEFAULT_PLANE = {
  mass: 0.005,      // kg, one A4 sheet
  area: 0.02,       // m2 wing area
  clTrim: 0.3,      // lift coefficient when the pitch input is 0
  clMax: 0.9,       // stall limit
  cd0: 0.04,        // zero-lift drag
  k: 0.3,           // induced drag factor (CD = cd0 + k*CL^2)
  maxBank: 0.8,     // rad, bank at full roll input
  bankRate: 3,      // 1/s, how fast the plane follows the bank command
  pitchAuthority: 0.4, // CL change at full pitch input
};

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** A fresh throw: position in metres from the launch point, speed in m/s. */
export function launch({ x = 0, y = 0, z, speed = 8, gamma = 0.05, psi = 0 }) {
  return { x, y, z, v: speed, gamma, psi, bank: 0, t: 0, landed: false };
}

/** Lift and drag coefficients for a given CL command, with a stall penalty. */
export function coefficients(plane, pitch) {
  const want = plane.clTrim + clamp(pitch, -1, 1) * plane.pitchAuthority;
  const cl = clamp(want, 0, plane.clMax);
  const over = Math.max(0, want - plane.clMax);
  return { cl, cd: plane.cd0 + plane.k * cl * cl + over * 2 };
}

/** Steady glide speed and glide ratio at the trim setting. */
export function trim(plane = DEFAULT_PLANE) {
  const { cl, cd } = coefficients(plane, 0);
  return {
    speed: Math.sqrt((2 * plane.mass * G) / (RHO * plane.area * cl)),
    glideRatio: cl / cd,
  };
}

/**
 * Advance one time step. input = { pitch, roll } in -1..1 (pitch > 0 pulls up),
 * wind = { x, y } in m/s, ground = terrain height at the plane in metres.
 * Returns a new state; the old one is untouched.
 */
export function step(s, input, dt, { plane = DEFAULT_PLANE, wind = { x: 0, y: 0 }, ground = 0 } = {}) {
  if (s.landed) return s;
  const { cl, cd } = coefficients(plane, input.pitch ?? 0);
  const v = Math.max(s.v, 0.5);
  const q = 0.5 * RHO * v * v * plane.area;
  const lift = q * cl / plane.mass;
  const drag = q * cd / plane.mass;

  const bank = s.bank + (clamp(input.roll ?? 0, -1, 1) * plane.maxBank - s.bank) * Math.min(1, plane.bankRate * dt);
  const cosG = Math.cos(s.gamma);

  const v2 = Math.max(0, s.v + (-drag - G * Math.sin(s.gamma)) * dt);
  const gamma = clamp(s.gamma + ((lift * Math.cos(bank) - G * cosG) / v) * dt, -1.5, 1.5);
  const psi = s.psi + ((lift * Math.sin(bank)) / (v * Math.max(0.2, cosG))) * dt;

  const x = s.x + (s.v * cosG * Math.sin(s.psi) + wind.x) * dt;
  const y = s.y + (s.v * cosG * Math.cos(s.psi) + wind.y) * dt;
  const z = s.z + s.v * Math.sin(s.gamma) * dt;

  const t = s.t + dt;
  if (z <= ground) return { ...s, x, y, z: ground, v: v2, gamma, psi, bank, t, landed: true };
  return { x, y, z, v: v2, gamma, psi, bank, t, landed: false };
}
