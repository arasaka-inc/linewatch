import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES, play } from '../src/engine/cases.js';
import { answer } from '../src/engine/story.js';
import { RULES } from '../src/engine/decide.js';

const SEEDS = 1500;
const EXPECTED = { ship: 'book', truck: 'book', pallets: 'book', port: 'book', hold: 'book', airbags: 'ask', factory: 'ask', bolts: 'wait' };

for (const item of CASES) {
  test(`${item.id}: ${SEEDS} sane stories`, () => {
    let usual = 0;
    for (let seed = 0; seed < SEEDS; seed++) {
      const story = play(item, seed * 7919);
      if (story.outcome === EXPECTED[item.id]) usual++;
      check(story, `${item.id} ${seed}`);
      for (const said of { ask: ['approved', 'refused'], book: ['cancelled'] }[story.outcome] ?? []) sane(answer(story, said).titles, `${item.id} ${seed} ${said}`);
    }
    assert.ok(usual >= SEEDS * 0.95, `only ${usual} stories end with "${EXPECTED[item.id]}"`);
  });
}

function sane(words, name) {
  assert.doesNotMatch(JSON.stringify(words), /NaN|undefined|null|Infinity|-\d/, name);
}

function check(story, name) {
  const { plan, before, outcome, ways, chosen, after, quantity } = story;
  sane([story.titles, story.notice], name);
  assert.ok(plan.stock >= 0 && plan.hit > 0 && plan.hit <= plan.batch, name);
  curveIsRight(before, plan, name);
  if (outcome === 'wait') return assert.equal(before.stopsAt, null, name);

  assert.ok(ways.every(({ vehicles }) => Number.isInteger(vehicles) && vehicles > 0), name);
  if (chosen.vehicles > 1) assert.match(story.notice.rows[0][1], new RegExp(`^${chosen.vehicles} (express )?trucks$`), name);
  // The title counts the cards, and every factory has one.
  assert.match(story.titles.options, new RegExp(`^${ways.length} ways? to`), name);
  assert.ok(ways.length <= 4 && new Set(ways.map(({ city }) => city)).size === ways.length, name);
  assert.ok(ways.includes(chosen), name);
  const deadline = before.stopsAt ?? before.lowest.at;
  assert.ok(quantity >= before.short, name);
  for (const way of ways) {
    assert.ok(way.arrives > 0 && way.cost > 0 && way.onTime >= 0 && way.onTime < 1, name);
    // Nothing cheaper was just as safe.
    if (chosen.onTime >= RULES.minOnTime && way.onTime >= RULES.minOnTime) assert.ok(way.cost >= chosen.cost, name);
  }
  const alone = chosen.cost <= RULES.maxCost && chosen.onTime >= RULES.minOnTime && !story.part.dangerous;
  assert.equal(outcome === 'book', alone, name);
  curveIsRight(after, plan, name);
  if (chosen.arrives <= deadline) assert.equal(after.stopped, 0, name);
  assert.ok(after.stopped <= before.stopped, name);
}

// Time goes forward, stock is never below zero, and it falls exactly as fast as the plant uses it.
function curveIsRight({ curve }, { use }, name) {
  for (let i = 1; i < curve.length; i++) {
    const [t0, s0] = curve[i - 1], [t1, s1] = curve[i];
    assert.ok(t1 >= t0 && s1 >= 0, name);
    if (t1 > t0 && s0 > 0) assert.ok(Math.abs(s0 - s1 - use * (t1 - t0)) < 0.01 * use, name);
  }
}

test('the same seed tells the same story, another seed another one', () => {
  assert.deepEqual(play(CASES[0], 5), play(CASES[0], 5));
  assert.notDeepEqual(play(CASES[0], 5).notice, play(CASES[0], 6).notice);
});
