import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTORIES, PLANT } from '../src/engine/world.js';
import { CASES, play } from '../src/engine/cases.js';
import { rescue, supply } from '../src/page/routes.js';
import { scene } from '../src/page/scenes.js';
import { angle, nearest, trace, vector } from '../src/page/sphere.js';

const kilometres = (a, b) => 6371 * angle(vector(a), vector(b));
const home = [PLANT.lat, PLANT.lon];

test('every way starts at the factory, ends at the plant, and has no gap', () => {
  for (const [city, { lat, lon, europe }] of Object.entries(FACTORIES)) {
    const ways = [supply(city), rescue({ city, by: 'plane' }), ...(europe ? [rescue({ city, by: 'truck' })] : [])];
    for (const legs of ways) {
      assert.deepEqual(legs[0].path[0], [lat, lon], city);
      assert.deepEqual(legs.at(-1).path.at(-1), home, city);
      legs.slice(1).forEach(({ path }, i) => assert.deepEqual(path[0], legs[i].path.at(-1), city));
      const { at } = trace(legs).at(-1);
      assert.ok(Math.abs(at.at(-1) - 1) < 1e-9, city);
      // No truck goes far in one straight line.
      for (const { kind, path } of legs) if (kind === 'truck') path.slice(1).forEach((p, i) => assert.ok(kilometres(path[i], p) < 420, `${city}: ${path[i]} to ${p}`));
    }
  }
});

test('the mark lies where the message says', () => {
  for (const item of CASES.filter(({ where }) => where)) {
    for (let seed = 0; seed < 20; seed++) {
      const { where, plan, text } = play(item, seed);
      assert.ok(6371 * nearest(trace(supply(plan.from)), [where.lat, where.lon]).away < 30, `${item.id} ${where.label}`);
      // On the first screen the icon of the delivery is there already, where the mark comes one step later.
      const [goods] = scene(play(item, seed), 'message').marks, [mark] = scene(play(item, seed), 'meaning').marks;
      assert.ok(goods.kind && !goods.label && mark.label === where.label);
      assert.deepEqual(goods.point, mark.point);
      if (where.near) assert.ok(text.includes(where.near) && where.label.includes(where.near));
    }
  }
});

test('at every step every line has both its cities', () => {
  for (const item of CASES) {
    const story = play(item, 1);
    for (const step of Object.keys(story.titles)) {
      for (const shown of story.ways?.map(({ city }) => city) ?? [undefined]) {
        const { lines, places } = scene(story, step, shown), labels = places.map(({ label }) => label);
        assert.ok(lines.length && labels.includes(PLANT.city), `${item.id} ${step}`);
        for (const { id } of lines) assert.ok(labels.some((label) => id.endsWith(label)), `${item.id} ${step} ${id}`);
      }
    }
  }
});
