import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES, play } from '../src/engine/cases.js';
import { read } from '../src/engine/read.js';

const found = (text) => Object.fromEntries(Object.entries(read(text).facts).filter(([, value]) => value !== null));

const MESSAGES = [
  ['The engines from Turin are late by 1 week.', { part: 'engine', from: 'Turin', what: 'late', late: 168 }],
  ['Your seats will be 36 hours late.', { part: 'seat', what: 'late', late: 36 }],
  ['Our truck with your bolts broke down. 2 days, sorry.', { part: 'bolt', what: 'late', late: 48 }],
  ['12 of 40 pallets of windscreens are broken', { part: 'windscreen', what: 'damaged', share: 0.3 }],
  ['The batteries are damaged, a quarter of them.', { part: 'battery', what: 'damaged', share: 0.25 }],
  ['The gearboxes from Detroit are lost.', { part: 'gearbox', from: 'Detroit', what: 'lost' }],
  ['We found cracked parts: 1,400 brake discs are on hold', { part: 'disc', what: 'held', count: 1400 }],
  ['Can you write me a poem about cars?', {}],
];

for (const [text, expected] of MESSAGES) test(text, () => assert.deepEqual(found(text), expected));

test('the ready-made cases are read right, whatever their numbers', () => {
  const expected = {
    ship: { part: 'unit', from: 'Shenzhen', what: 'late' }, truck: { part: 'disc', what: 'lost', share: 1 },
    pallets: { part: 'windscreen', what: 'damaged' }, port: { part: 'wheel', from: 'Shanghai', what: 'late' },
    hold: { part: 'gearbox', what: 'held' }, airbags: { part: 'airbag', what: 'late' },
    factory: { part: 'engine', what: 'late' }, bolts: { part: 'bolt', what: 'late' },
  };
  for (const item of CASES) {
    for (let seed = 0; seed < 50; seed++) {
      const { text, marks } = play(item, seed), facts = found(text);
      const [first, second] = text.match(/\d[\d,]*/g)?.map((number) => Number(number.replace(',', ''))) ?? [];
      const number = {
        late: { late: first * (item.id === 'bolts' ? 1 : 24) }, damaged: { share: first / second }, held: { count: first },
      }[facts.what];
      assert.deepEqual(facts, { ...expected[item.id], ...number }, text);
      let end = 0;
      for (const [a, b] of marks) {
        assert.ok(a >= end && b > a && b <= text.length, text);
        end = b;
      }
    }
  }
});
