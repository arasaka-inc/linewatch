import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES, play } from '../src/engine/cases.js';
import { asking, atEnd, back, go, next, start, stepName, steps } from '../src/page/flow.js';

const story = (outcome) => {
  for (const item of CASES) for (let seed = 0; seed < 50; seed++) if (play(item, seed).outcome === outcome) return play(item, seed);
};

for (const outcome of ['ask', 'book', 'wait']) {
  test(`${outcome}: forward to the end, and back from every step`, () => {
    let place = start(story(outcome));
    const seen = [stepName(place)];
    while (!atEnd(place)) {
      place = asking(place) ? go(place, place.step + 1, 'approved') : next(place);
      seen.push(stepName(place));
    }
    assert.deepEqual(seen, steps(place));
    while (place.step) {
      const { step } = place;
      place = back(place);
      assert.equal(place.step, step - 1);
      if (steps(place).indexOf('notice') >= place.step) assert.equal(place.answer, null);
    }
    assert.equal(back(place).step, 0);
  });
}

test('nobody gets past the question to the buyer without an answer', () => {
  const place = start(story('ask')), last = steps(place).length - 1;
  const question = go(place, last);
  assert.ok(asking(question));
  assert.ok(asking(next(question)));
  const refused = go(question, last, 'refused');
  assert.ok(atEnd(refused) && refused.answer === 'refused');
  assert.ok(asking(back(refused)));
});
