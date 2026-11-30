// Flight characteristics of the three folded models, keyed by the ids in models.js.
// plane: overrides for DEFAULT_PLANE in flight.js. throw: a natural throw for the model
// (speed m/s, gamma rad). shape: rough size in metres, used only to draw the plane.
export const FLIGHT = {
  // Narrow dart: small wing, high trim speed, wants a hard throw.
  pilen: {
    plane: { area: 0.012, clTrim: 0.2, cd0: 0.03, k: 0.35 },
    throw: { speed: 10, gamma: 0.03 },
    shape: { length: 0.28, span: 0.1, keel: 0.03 },
  },
  // Big wing, light loading: slowest and lowest sink rate, wants a gentle throw.
  glidaren: {
    plane: { area: 0.03, clTrim: 0.4, cd0: 0.05, k: 0.25 },
    throw: { speed: 5, gamma: -0.05 },
    shape: { length: 0.3, span: 0.2, keel: 0.02 },
  },
  // Locked fuselage: best glide ratio and calmer controls, so it holds its line throw after throw.
  nakamura: {
    plane: { area: 0.018, clTrim: 0.3, cd0: 0.035, k: 0.28, maxBank: 0.6, pitchAuthority: 0.3 },
    throw: { speed: 7, gamma: 0.1 },
    shape: { length: 0.26, span: 0.14, keel: 0.04 },
  },
};
