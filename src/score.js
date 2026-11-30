// Scoring for a finished flight. Pure: no DOM, no storage.
// All scores are "higher is better" so one best-score rule fits every mode.

export const MODES = [
  { id: 'distance', name: 'Längst', unit: 'm', hint: 'Flyg så långt som möjligt från startpunkten.' },
  { id: 'airtime', name: 'Längst tid i luften', unit: 's', hint: 'Håll planet i luften så länge du kan.' },
  { id: 'target', name: 'Träffa målet', unit: 'poäng', hint: 'Landa så nära målcirkeln som möjligt. 100 poäng i mitten.' },
];

/** Target position in metres east/north of the launch point. */
export function targetXY(target) {
  const b = (target.bearing * Math.PI) / 180;
  return { x: target.dist * Math.sin(b), y: target.dist * Math.cos(b) };
}

/** Score a landed flight. final = { x, y, t }, place = { target }. */
export function scoreFlight(modeId, final, place) {
  const dist = Math.hypot(final.x, final.y);
  if (modeId === 'distance') return { value: Math.round(dist), hit: false };
  if (modeId === 'airtime') return { value: Math.round(final.t * 10) / 10, hit: false };
  if (modeId === 'target') {
    const g = targetXY(place.target);
    const miss = Math.hypot(final.x - g.x, final.y - g.y);
    // linear fall-off, reaching 0 at twice the launch-to-target distance
    const value = Math.max(0, Math.round(100 * (1 - miss / (2 * place.target.dist))));
    return { value, hit: miss <= place.target.r, miss };
  }
  throw new Error(`unknown mode ${modeId}`);
}

export const bestKey = (placeId, modelId, modeId) => `${placeId}/${modelId}/${modeId}`;

/** Record a score in a plain {key: best} object. Returns {best, isNew}; mutates store. */
export function recordBest(store, key, value) {
  const prev = store[key];
  const isNew = prev === undefined || value > prev;
  if (isNew) store[key] = value;
  return { best: store[key], isNew };
}
