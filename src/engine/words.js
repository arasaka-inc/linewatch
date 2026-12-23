// Times, amounts and money in words. A date is the plant's wall clock, kept in the UTC fields so no time zone can move it.
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const QUARTER = 900_000;

// `hours` from now as a day and a time: "Thursday 14:15", or "21 January" when it is more than six days away.
export function when(now, hours) {
  const day = new Date(Math.round((+now + hours * 3_600_000) / QUARTER) * QUARTER);
  if (hours > 144) return `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`;
  return `${DAYS[day.getUTCDay()]} ${String(day.getUTCHours()).padStart(2, '0')}:${String(day.getUTCMinutes()).padStart(2, '0')}`;
}

export const weekday = (now, hours) => DAYS[new Date(+now + hours * 3_600_000).getUTCDay()];

export function span(hours) {
  if (hours < 48) return plural(Math.max(1, Math.round(hours)), 'hour');
  return plural(Math.round(hours / 12) / 2, 'day');
}

export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
export const euros = (n) => `€${n.toLocaleString('en')}`;
export const percent = (share) => `${Math.round(share * 100)}%`;

export const capital = (text) => text.replace(/^./, (c) => c.toUpperCase());

const VEHICLES = { truck: 'truck', express: 'express truck', plane: 'plane' };
// "truck", or "13 trucks" when the load needs more than one.
export const transport = ({ by, vehicles }) => (vehicles === 1 ? VEHICLES[by] : plural(vehicles, VEHICLES[by]));
