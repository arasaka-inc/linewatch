// Stock over time. Times are hours from now.

// Walks through the deliveries while the line uses `use` parts an hour.
//   stopsAt  when the stock first reaches zero (null: never)
//   lowest   the least stock before that, and when
//   short    how many parts are missing in all to never reach zero
//   stopped  hours the line stands still
//   curve    [time, stock] points to draw
export function forecast({ stock, use, deliveries }) {
  let time = 0, level = stock, wanted = stock; // `wanted` goes below zero: the parts a line that never stops would need
  let stopsAt = null, short = 0, stopped = 0, lowest = { at: 0, level: stock };
  const curve = [[0, stock]];
  for (const { at, quantity } of [...deliveries].sort((a, b) => a.at - b.at)) {
    const used = use * (at - time);
    if (used > level) {
      const empty = time + level / use;
      stopsAt ??= empty;
      stopped += at - empty;
      curve.push([empty, 0]);
    }
    level = Math.max(0, level - used);
    wanted -= used;
    short = Math.max(short, -wanted);
    if (level < lowest.level) lowest = { at: stopsAt ?? at, level };
    curve.push([at, level], [at, level + quantity]);
    level += quantity;
    wanted += quantity;
    time = at;
  }
  return { stopsAt, lowest, short: Math.ceil(short), stopped, curve };
}
