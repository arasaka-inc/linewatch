// The whole case, from a message to the notification. Pure: the same text, clock and seed always give the same story.
import { FACTORIES, PARTS, PLANT } from './world.js';
import { random } from './random.js';
import { forecast } from './line.js';
import { rescues } from './rescue.js';
import { RULES, choose, decide } from './decide.js';
import { read } from './read.js';
import { capital, euros, percent, plural, span, transport, when } from './words.js';

const PLAN_HOURS = 28 * 24;
const EXTRA_HOURS = 12; // a rescue brings half a day more than is missing

// `due`: hours until the next delivery, from and to.
export function tell({ text, now, seed, due }) {
  const story = { text, now, ...read(text) };
  const { facts } = story;
  story.part = PARTS[facts.part];
  story.plan = plan(facts, random(seed), due);
  const { stock, use, deliveries } = story.plan;
  story.before = forecast({ stock, use, deliveries });
  if (story.before.stopsAt === null && story.before.lowest.level >= RULES.minStockHours * use) return finish(story, 'wait');

  const deadline = story.before.stopsAt ?? story.before.lowest.at;
  story.quantity = Math.ceil((story.before.short + EXTRA_HOURS * use) / 10) * 10;
  const every = rescues({
    part: facts.part, quantity: story.quantity, deadline, seed,
    hourNow: now.getUTCHours() + now.getUTCMinutes() / 60,
    avoid: /\b(factory|machine)\b/.test(text) ? story.plan.from : null, // what is wrong there holds up new parts too
  });
  // One way for each factory: its best one.
  story.ways = [...new Set(every.map((way) => way.city))]
    .map((city) => choose(every.filter((way) => way.city === city))).sort((a, b) => a.cost - b.cost);
  story.chosen = choose(story.ways);
  for (const way of story.ways) way.verdict = verdict(way, story.chosen, deadline);
  const { action, checks } = decide(story.chosen, story.part.dangerous);
  story.checks = checks;
  story.after = forecast({ stock, use, deliveries: [...deliveries, { at: story.chosen.arrives, quantity: story.quantity }] });
  return finish(story, action);
}

function finish(story, outcome) {
  const told = { ...story, outcome };
  return { ...told, titles: titles(told), notice: notice(told) };
}

// The story after the buyer's answer to the notification: 'approved', 'refused' or 'cancelled'.
export function answer(story, outcome) {
  const told = { ...story, outcome };
  return { ...told, titles: titles(told) };
}

// The plant's plan for this part, and what the message changes in it.
function plan(facts, chance, due) {
  const { perCar, every, spare, from } = PARTS[facts.part];
  const use = perCar * PLANT.carsPerHour;
  const first = due ? chance.between(...due) : chance.between(4, Math.min(40, every * 0.6));
  const batch = use * every;
  let stock = Math.round(use * (first + chance.between(...spare)));
  const deliveries = [];
  for (let at = first + every; at < PLAN_HOURS; at += every) deliveries.push({ at, quantity: batch });

  const base = facts.what === 'held' ? Math.min(stock, batch) : batch;
  const hit = Math.min(base, facts.share !== null ? Math.round(base * facts.share) : facts.count ?? base);
  if (facts.what === 'held') {
    stock -= hit;
    deliveries.push({ at: first, quantity: batch });
  } else {
    deliveries.push({ at: first, quantity: batch - hit });
    if (facts.what === 'late') deliveries.push({ at: first + facts.late, quantity: hit });
  }
  return {
    from: facts.from ?? from, sea: !FACTORIES[facts.from ?? from].europe,
    use, stock, due: first, batch, hit,
    deliveries: deliveries.filter(({ at, quantity }) => quantity > 0 && at < PLAN_HOURS),
  };
}

// Why this way is the one, or why not.
function verdict(way, chosen, deadline) {
  if (way === chosen) return way.onTime >= RULES.minOnTime ? 'Cheapest in time' : 'Best chance';
  if (way.arrives > deadline) return 'Too late';
  if (way.onTime < RULES.minOnTime) return 'Too risky';
  return `${euros(way.cost - chosen.cost)} more`;
}

// --- Words ---

// What the message means, in one sentence.
function meaning({ facts, part, plan }) {
  const all = plan.hit === plan.batch && facts.what !== 'held';
  const goods = all ? `The ${part.many} from ${plan.from}` : plural(plan.hit, part.one, part.many);
  const happened = facts.what === 'held' ? 'on hold' : facts.what === 'late' ? `${span(facts.late)} late` : facts.what;
  return `${goods} are ${happened}.`;
}

// A title for every step of the story, in the order the steps are shown.
function titles(story) {
  const { outcome, part, before, after, chosen, checks, ways } = story;
  const buyer = 'The buyer gets a notification.';
  const told = {
    message: 'A message comes in.',
    meaning: meaning(story),
    line: outcome === 'wait' ? `There are enough ${part.many}.` : capital(`${trouble(story)}.`),
  };
  if (outcome === 'wait') return { ...told, decision: 'The right answer: do nothing.', notice: buyer };
  const small = Object.values(checks).every(Boolean);
  const asks = !checks.safe ? 'Dangerous goods need' : !checks.onTime ? `A ${percent(chosen.onTime)} chance needs` : `${euros(chosen.cost)} needs`;
  const stopped = after.stopped ? `The plant stops for ${span(after.stopped)}, not ${span(before.stopped)}.` : 'The plant keeps running.';
  return {
    ...told,
    options: `${plural(ways.length, 'way')} to bring new ${part.many}.`,
    decision: small ? 'Small and safe. Linewatch orders it.' : `${asks} a person's yes.`,
    notice: small ? buyer : 'You are the buyer. Order it?',
    result: { ask: '', refused: `Nothing is ordered. ${capital(trouble(story))}.`, cancelled: `The order is cancelled. ${capital(trouble(story))}.` }[outcome] ?? stopped,
  };
}

// What happens at the plant when nobody does anything.
function trouble({ before, now, part, plan }) {
  return before.stopsAt !== null ? `the plant stops ${when(now, before.stopsAt)}`
    : `only ${span(before.lowest.level / plan.use)} of ${part.many} left on ${when(now, before.lowest.at)}`;
}

// The notification to the buyer at the plant: what happened, what it means, what Linewatch recommends.
function notice(story) {
  const { outcome, now, part, before, plan: { use }, chosen, quantity, checks } = story;
  if (outcome === 'wait') {
    return { title: 'Nothing to do', text: `${meaning(story)} The stock is enough: at the lowest point there are still ${part.many} for ${span(before.lowest.level / use)}.` };
  }
  const goods = `${plural(quantity, part.one, part.many)} from ${chosen.city}`;
  const why = [
    !checks.safe && 'these are dangerous goods',
    !checks.onTime && `the chance to be in time is below ${percent(RULES.minOnTime)}`,
    !checks.cost && `it costs more than ${euros(RULES.maxCost)}`,
  ].filter(Boolean).join(' and ');
  return {
    title: outcome === 'book' ? `Ordered: ${goods}` : `Order ${goods}?`,
    text: `${meaning(story)} Without new ones, ${trouble(story)}.`,
    rows: [['How', capital(transport(chosen))], ['Price', euros(chosen.cost)], [chosen.vehicles === 1 ? 'Arrives' : 'Arrive', when(now, chosen.arrives)], ['In time', `${percent(chosen.onTime)} sure`]],
    why: why ? `Linewatch asks because ${why}.` : 'Small and safe, so Linewatch ordered it already.',
  };
}
