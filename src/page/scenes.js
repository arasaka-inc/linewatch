// What the globe shows at each step of a story.
import { FACTORIES, PLANT } from '../engine/world.js';
import { rescue, supply } from './routes.js';
import { nearest, trace } from './sphere.js';

const CALM = '#8d959e', BAD = '#ff5646', GOOD = '#58c4a8', NOW = '#ff6a2b';

const place = ({ lat, lon }, label, color, more) => ({ at: [lat, lon], label, color, ...more });
const plant = (color, more) => place(PLANT, PLANT.city, color, more);
const city = (name) => place(FACTORIES[name], name, CALM);

export const HOME = { focus: [[38, 22]], zoom: 1, lines: [], places: [plant(NOW)] };

// `shown`: the city whose way is bright among the options.
export function scene(story, step, shown) {
  const { plan, chosen, ways, facts, outcome } = story;

  // First the delivery that goes wrong, all the way from the factory to the plant. Later the rescue.
  if (!chosen || ['message', 'meaning', 'line'].includes(step)) {
    const legs = supply(plan.from), trip = trace(legs);
    const known = step !== 'message', stops = story.before.stopsAt !== null && step === 'line';
    // Where it went wrong: everything before that point is done, the rest is still ahead.
    const where = facts.what === 'held' ? { ...PLANT, label: 'On hold at the plant' } : story.where;
    const { point, at } = nearest(trip, [where.lat, where.lon]);
    return {
      focus: legs.flatMap(({ path }) => path),
      lines: [{ id: `supply ${plan.from}`, trip, done: at, icons: false }],
      // An icon where the goods are; when the message is understood, the mark takes its place. Goods on hold are in the plant already.
      marks: facts.what === 'held' && !known ? [] : [{ point, ...(known ? { label: where.label, color: BAD } : { kind: plan.sea ? 'ship' : 'truck' }) }],
      places: [plant(stops ? BAD : outcome === 'wait' && !['message', 'meaning'].includes(step) ? GOOD : CALM, { pulse: stops }), city(plan.from)],
    };
  }

  const line = (way, id, more) => ({ id: `${id} ${way.city}`, trip: trace(rescue(way)), ...more });
  const between = (way) => rescue(way).flatMap(({ path }) => path);
  if (step === 'options') {
    const bright = ways.find((way) => way.city === shown), others = ways.filter((way) => way !== bright);
    return {
      focus: between(bright),
      lines: [...others.map((way) => line(way, 'other', { faint: true })), line(bright, 'option', { done: 1 })],
      places: [plant(BAD), ...[bright, ...others].map((way) => city(way.city))],
    };
  }
  const ordered = outcome === 'approved' || (outcome === 'book' && step !== 'decision');
  const refused = outcome === 'refused' || outcome === 'cancelled';
  return {
    focus: between(chosen),
    lines: refused ? [] : [line(chosen, 'rescue', { done: ordered ? 1 : 0 })],
    places: [plant(ordered ? GOOD : BAD, { pulse: step === 'result' }), city(chosen.city)],
  };
}
