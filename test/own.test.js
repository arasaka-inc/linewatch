import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../src/engine/cases.js';
import { PICKED, ownCase, pieces } from '../src/engine/own.js';
import { answer } from '../src/engine/story.js';
import { FACTORIES, PARTS, PLANT } from '../src/engine/world.js';
import { chart } from '../src/page/how.js';
import { scene } from '../src/page/scenes.js';
import { html } from '../src/page/steps.js';
import { angle, vector } from '../src/page/sphere.js';

const gaps = (picked) => Object.fromEntries(pieces(picked).filter(({ name }) => name).map((gap) => [gap.name, gap]));
const values = (gap) => gap?.options.map(([value]) => value) ?? [undefined];

function* everyChoice() {
  for (const part of values(gaps(PICKED).part)) {
    for (const from of values(gaps({ ...PICKED, part }).from)) {
      for (const what of values(gaps(PICKED).what)) {
        for (const amount of values(gaps({ part, from, what }).amount)) yield { part, from, what, amount };
      }
    }
  }
}

test('every choice gives a full story that starts at the picked factory', () => {
  const outcomes = new Set();
  let count = 0;
  for (const picked of everyChoice()) {
    count++;
    for (let seed = 0; seed < 5; seed++) {
      const { part, from, what, amount } = picked, name = Object.values(picked).join(' ');
      const story = play(ownCase(picked), seed);
      outcomes.add(story.outcome);
      assert.ok(['book', 'ask', 'wait'].includes(story.outcome), name);
      assert.equal(story.facts.part, part, name);
      assert.equal(story.facts.from, from, name);
      assert.equal(story.facts.what, what === 'late by' ? 'late' : what, name);
      if (what === 'late by') assert.equal(story.facts.late, parseInt(amount, 10) * { hour: 1, day: 24, week: 168 }[/hour|day|week/.exec(amount)[0]], name);
      if (what === 'late by' && story.ways) assert.ok(story.ways.every(({ city }) => city !== from), `${name}: what has not left cannot come faster from there`);
      if (what === 'damaged') assert.equal(story.facts.share, { a: 0.25, half: 0.5, all: 1 }[amount.split(' ')[0]], name);

      for (const told of story.outcome === 'ask' ? [answer(story, 'approved'), answer(story, 'refused')] : [story]) {
        const steps = Object.keys(told.titles);
        assert.doesNotMatch([...steps.map((step) => told.titles[step] + html(told, step)), chart(told)].join(), /NaN|undefined|null|Infinity/, name);
        for (const step of steps) {
          const { lines, places } = scene(told, step, told.chosen?.city), labels = places.map(({ label }) => label);
          for (const { id } of lines) assert.ok(labels.includes(PLANT.city) && labels.some((label) => id.endsWith(label)), `${name} ${step}`);
        }
      }
      for (const step of ['message', 'meaning', 'line']) {
        const { lines: [line], marks: [mark] } = scene(story, step), factory = vector([FACTORIES[from].lat, FACTORIES[from].lon]);
        assert.ok(angle(line.trip[0].points[0], factory) < 1e-6 && angle(line.trip.at(-1).points.at(-1), vector([PLANT.lat, PLANT.lon])) < 1e-6, name);
        assert.ok(angle(mark.point, factory) < 1e-6 && line.done === 0, `${name}: the goods are still at the factory`);
      }
    }
  }
  assert.ok(count > 300, `${count} choices`);
  assert.deepEqual([...outcomes].sort(), ['ask', 'book', 'wait']);
});

test('the lists follow the part: its own supplier first, and only factories that make it', () => {
  for (const part of Object.keys(PARTS)) {
    const { from } = gaps({ ...PICKED, part, from: 'nowhere' });
    assert.equal(from.value, PARTS[part].from);
    assert.equal(values(from)[0], PARTS[part].from);
    assert.deepEqual(values(from).toSorted(), Object.keys(FACTORIES).filter((city) => FACTORIES[city].makes.includes(part)).sort());
  }
  assert.equal(gaps({ ...PICKED, what: 'lost' }).amount, undefined);
});
