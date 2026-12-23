// The ready-made cases. Each one writes a message with slightly different numbers every time;
// Linewatch then reads it like any other message.
import { random } from './random.js';
import { tell } from './story.js';

// `at`: day of the week and hour the message comes in. `due`: hours until the next delivery, when it matters.
// `where`: the places where it can go wrong, with a label for the globe. One is picked, and the message names the same one.
export const CASES = [
  {
    id: 'ship', where: [{ lat: 22.54, lon: 114.06, label: 'Missed the ship' }],
    from: 'Mei Tan, shipping agent', subject: 'Your container missed the ship', at: [2, 9],
    write: (r) => `Hello,\n\nThe ship left Shenzhen this morning without your container of control units.\n\nThe next ship arrives ${r.whole(8, 11)} days later. I am very sorry.`,
  },
  {
    id: 'truck',
    where: [
      { near: 'near Kassel', lat: 51.31, lon: 9.5 }, { near: 'near Hanover', lat: 52.37, lon: 9.95 }, { near: 'south of Hamburg', lat: 53.2, lon: 10.1 },
    ].map((place) => ({ ...place, label: `Off the road ${place.near}` })),
    from: 'Paolo Neri, truck dispatcher', subject: 'Truck off the road', at: [4, 6],
    write: (r, { near }) => `Hi,\n\nOur truck with your brake discs slid off the road ${near}. The driver is fine.\n\nThe whole load is lost.`,
  },
  {
    id: 'pallets', where: [{ lat: 51.05, lon: 3.72, label: 'Water damage' }],
    from: 'Lotte Maes, warehouse', subject: 'Water damage', at: [1, 13], due: [8, 14],
    write: (r) => `Hello,\n\nA pipe burst in our warehouse last night. ${r.whole(24, 31)} of 36 pallets of windscreens are damaged.\n\nThe others are on their way to you.`,
  },
  {
    id: 'port', where: [{ lat: 52.1, lon: 3.4, label: 'Waits outside Rotterdam' }],
    from: 'Joris Bakker, port office', subject: 'Port closed', at: [3, 10],
    write: (r) => `Dear customer,\n\nThe port of Rotterdam is closed by a strike. Your wheels from Shanghai are on a ship outside.\n\nWe expect them to be ${r.whole(7, 10)} days late.`,
  },
  {
    id: 'hold', from: 'Sara Lind, incoming inspection', subject: 'Gearboxes on hold', at: [2, 14], due: [120, 140],
    write: (r) => `Hi,\n\nWe found small cracks in the new batch.\n\n${(r.whole(76, 82) * 50).toLocaleString('en')} gearboxes are on quality hold. Please do not count on them.`,
  },
  {
    id: 'airbags', where: [{ lat: 46.17, lon: 20.75, label: 'Stopped at the border' }],
    from: 'Radu Ionescu, customs broker', subject: 'Airbags stopped', at: [1, 8], due: [24, 36],
    write: (r) => `Hello,\n\nThe truck with your airbags is stuck at the Hungarian border. One paper was wrong.\n\nIt will be ${r.whole(4, 6)} days late.`,
  },
  {
    id: 'factory', where: [{ lat: 48.78, lon: 9.18, label: 'Machine down' }],
    from: 'Jonas Weber, engine factory', subject: 'Machine down', at: [3, 7], due: [34, 42],
    write: (r) => `Hello,\n\nOur main machine broke down last night and we cannot finish your engines.\n\nThe next delivery will be ${r.whole(6, 8)} days late.`,
  },
  {
    id: 'bolts', where: [{ lat: 51.1, lon: 17.03, label: 'Broken down near Wroclaw' }],
    from: 'Ewa Nowak, truck dispatcher', subject: 'Small delay', at: [5, 11],
    write: (r) => `Hi,\n\nBad news. Our truck with your bolts broke down near Wroclaw.\n\nThe bolts will be ${r.whole(20, 40)} hours late.`,
  },
];

export function play({ id, from, subject, at: [day, hour], write, due, where }, seed) {
  const chance = random(seed);
  const now = new Date(Date.UTC(2027, 0, 3 + day, hour, chance.whole(1, 58))); // 3 January 2027 is a Sunday
  const place = where && chance.pick(where);
  return { id, from, subject, where: place, ...tell({ text: write(chance, place), now, seed, due }) };
}
