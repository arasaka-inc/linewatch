// Every way to bring parts to the plant: by truck, by express truck or by plane, from each factory that makes them.
// Times are hours from now.
import { FACTORIES, PARTS, PLANT, kilometres } from './world.js';
import { random } from './random.js';

const ROAD_DETOUR = 1.3; // a road is about this much longer than the straight line
const TRIALS = 400;

export function rescues({ part, quantity, deadline, hourNow, avoid, seed }) {
  const { kg, value, dangerous } = PARTS[part];
  const load = kg * quantity;
  const found = [];
  for (const [index, [city, factory]] of Object.entries(FACTORIES).entries()) {
    if (!factory.makes.includes(part) || city === avoid) continue;
    const chance = random(seed + index);
    const pack = { name: 'pack', hours: chance.between(3, 7), risk: 0.05, delay: 3 };
    const km = kilometres(factory, PLANT);
    if (factory.europe) {
      const vehicles = Math.ceil(load / 22_000);
      const driving = (km * ROAD_DETOUR) / 70;
      const price = km * ROAD_DETOUR * vehicles * 1.5;
      const drive = (hours) => [pack, { name: 'drive', hours, risk: 0.12, delay: 3 }];
      // One driver may drive 9 hours a day and then has to rest. Two drivers take turns.
      found.push({ city, by: 'truck', vehicles, cost: 200 + price, legs: drive(driving + 15 * Math.floor(driving / 9)) });
      found.push({ city, by: 'express', vehicles, cost: 400 + price * 1.7, legs: drive(driving * 1.1) });
    }
    if (load <= 60_000) {
      const customs = factory.europe ? 0 : value * quantity * 0.04 + 250;
      const freight = Math.max(900, load * (2.2 + km / 2000)) * (dangerous ? 1.4 : 1);
      found.push({
        city, by: 'plane', vehicles: 1, cost: 900 + freight + customs,
        legs: [
          pack,
          { name: 'to the airport', hours: 2, risk: 0.1, delay: 2 },
          { name: 'fly', hours: 1 + km / 800, leaves: factory.flight, checkIn: dangerous ? 10 : 5, risk: 0.12, delay: 3 },
          { name: factory.europe ? 'unload' : 'customs', hours: factory.europe ? 3 : 8, risk: 0.12, delay: 4 },
          { name: 'to the plant', hours: 1, risk: 0.05, delay: 1 },
        ],
      });
    }
  }
  return found.map((way, index) => {
    const chance = random(seed * 31 + index);
    let inTime = 0;
    for (let i = 0; i < TRIALS; i++) if (travel(way.legs, hourNow, chance) <= deadline) inTime++;
    return {
      ...way,
      cost: Math.round(way.cost / 100) * 100,
      arrives: travel(way.legs, hourNow),
      onTime: Math.min(0.99, inTime / TRIALS), // nothing on a road is certain
    };
  });
}

// When a trip ends. With `chance`, some legs are delayed; a truck that misses the plane waits for the next day's.
function travel(legs, hourNow, chance) {
  let time = 0;
  for (const leg of legs) {
    if (leg.leaves !== undefined) {
      const ready = hourNow + time + leg.checkIn;
      time = ready + ((((leg.leaves - ready) % 24) + 24) % 24) - hourNow;
    }
    time += leg.hours;
    if (chance && chance.next() < leg.risk) time += -Math.log(1 - chance.next()) * leg.delay;
  }
  return time;
}
