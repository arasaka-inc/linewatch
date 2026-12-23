// Points on a ball with radius 1: [x, y, z], y to the north.

export const vector = ([lat, lon]) => {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
};
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (v) => v.map((x) => x / Math.hypot(...v));
export const angle = (a, b) => Math.acos(Math.min(1, dot(unit(a), unit(b))));

// The legs of a trip as fine points along the ground, a plane's in an arc above it.
// `at` says for every point how far along the whole trip it is, 0 to 1.
export function trace(legs) {
  let length = 0;
  const traced = legs.map(({ kind, path }) => {
    const stops = path.map(vector), points = [], at = [];
    const add = (point) => {
      if (points.length) length += Math.hypot(...point.map((x, i) => x - points.at(-1)[i]));
      points.push(point);
      at.push(length);
    };
    stops.slice(1).forEach((b, i) => {
      const a = stops[i], wide = angle(a, b), steps = Math.max(1, Math.ceil(wide * 40));
      for (let k = i ? 1 : 0; k <= steps; k++) {
        const t = k / steps, p = Math.sin((1 - t) * wide) / Math.sin(wide), q = Math.sin(t * wide) / Math.sin(wide);
        const height = kind === 'plane' ? 1 + 0.21 * wide * Math.sin(Math.PI * t) : 1.002;
        add(a.map((x, j) => (x * p + b[j] * q) * height));
      }
    });
    return { kind, points, at };
  });
  return traced.map((leg) => ({ ...leg, at: leg.at.map((x) => x / length) }));
}

// The point of a traced trip nearest to a place, and how far along the trip that is.
export function nearest(trip, place) {
  const target = vector(place);
  let best = { away: Infinity };
  for (const { points, at } of trip) {
    for (let i = 1; i < points.length; i++) {
      for (let t = 0; t <= 1; t += 0.05) {
        const point = points[i - 1].map((x, j) => x + (points[i][j] - x) * t), away = angle(point, target);
        if (away < best.away) best = { point, at: at[i - 1] + (at[i] - at[i - 1]) * t, away };
      }
    }
  }
  return best;
}
