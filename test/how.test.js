import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES, play } from '../src/engine/cases.js';
import { RULES } from '../src/engine/decide.js';
import { answer } from '../src/engine/story.js';
import { euros, percent } from '../src/engine/words.js';
import { chart } from '../src/page/how.js';

const lit = (story) => [...chart(story).matchAll(/class="box lit"><b>([^<]+)/g)].map(([, title]) => title);

test('the chart lights the way the story took', () => {
  for (const item of CASES) {
    for (let seed = 0; seed < 200; seed++) {
      const story = play(item, seed), html = chart(story), end = lit(story).at(-1);
      assert.equal(end, { book: 'All yes', ask: 'Any no', wait: 'Yes' }[story.outcome], item.id);
      assert.equal(/class="check no"/.test(html), story.outcome === 'ask', item.id);
      assert.doesNotMatch(html, /undefined|null|NaN/);
    }
  }
  assert.equal(lit(answer(play(CASES[0], 1), 'cancelled')).at(-1), 'All yes');
});

test('without a story nothing is lit, and the numbers are those of the rules', () => {
  const html = chart(null);
  assert.deepEqual(lit(null), []);
  assert.doesNotMatch(html, /undefined|null|NaN/);
  for (const number of [euros(RULES.maxCost), percent(RULES.minOnTime), `${RULES.minStockHours} hours`]) assert.ok(html.includes(number));
});
