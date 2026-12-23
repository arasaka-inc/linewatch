// "Write your own": a mail with gaps to pick. Sent, it is a case like the ready-made ones.
import { FACTORIES, PARTS } from './world.js';

export const PICKED = { part: 'engine', from: 'Stuttgart', what: 'late by', amount: '5 days' };

// What can happen, the choices that go with it, and the rest of the mail. The goods are always still at the factory;
// `label` says on the globe what is wrong there.
const WHAT = {
  'late by': { amounts: ['12 hours', '1 day', '2 days', '3 days', '5 days', '1 week', '10 days', '2 weeks'], before: ' ', more: 'They have not left the factory yet.', label: 'Not sent yet' },
  lost: { amounts: [], more: 'There was a fire in our warehouse.', label: 'Warehouse fire' },
  damaged: { amounts: ['a quarter of them', 'half of them', 'all of them'], before: ', ', more: 'A pipe burst in our warehouse.', label: 'Water damage' },
};

// The mail in pieces: words, and gaps { name, label, options: [[value, text]], value }. A choice that no longer fits becomes the first that does.
export function pieces({ part, from, what, amount }) {
  const gap = (name, label, options, value) => ({ name, label, options, value: options.some(([v]) => v === value) ? value : options[0][0] });
  const same = (list) => list.map((value) => [value, value]);
  const { amounts, before, more } = WHAT[what], usual = PARTS[part].from;
  const factories = Object.keys(FACTORIES).filter((city) => FACTORIES[city].makes.includes(part)).sort((a, b) => (b === usual) - (a === usual));
  return [
    'Hello,\n\nThe ', gap('part', 'Part', Object.entries(PARTS).map(([id, { many }]) => [id, many]), part),
    ' from ', gap('from', 'Factory', same(factories), from),
    ' are ', gap('what', 'What happened', same(Object.keys(WHAT)), what),
    ...(amounts.length ? [before, gap('amount', what === 'damaged' ? 'How many' : 'How long', same(amounts), amount)] : []),
    `.\n\n${more}`,
  ];
}

export function ownCase(picked) {
  const mail = pieces(picked), gaps = mail.filter(({ name }) => name);
  const { from, what } = Object.fromEntries(gaps.map(({ name, value }) => [name, value]));
  const text = mail.map((piece) => (piece.name ? piece.options.find(([value]) => value === piece.value)[1] : piece)).join('');
  const { lat, lon } = FACTORIES[from];
  return {
    id: 'own', where: [{ lat, lon, label: WHAT[what].label }],
    from: 'Kim Larsen, supplier', subject: 'A problem with your parts', at: [2, 9],
    write: () => text,
  };
}
