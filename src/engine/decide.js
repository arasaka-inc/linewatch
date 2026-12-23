// What Linewatch may do alone, and what it has to ask a person.

export const RULES = { maxCost: 25_000, minOnTime: 0.9, minStockHours: 6 };

// The cheapest way that is almost sure to be in time. If there is none, the one with the best chance.
export function choose(ways) {
  const safe = ways.filter((way) => way.onTime >= RULES.minOnTime);
  if (safe.length) return safe.reduce((best, way) => (way.cost < best.cost ? way : best));
  return ways.reduce((best, way) =>
    (way.onTime > best.onTime || (way.onTime === best.onTime && way.arrives < best.arrives) ? way : best));
}

// `book` when every check is true, else `ask`.
export function decide(way, dangerous) {
  const checks = {
    cost: way.cost <= RULES.maxCost,
    onTime: way.onTime >= RULES.minOnTime,
    safe: !dangerous,
  };
  return { action: Object.values(checks).every(Boolean) ? 'book' : 'ask', checks };
}
