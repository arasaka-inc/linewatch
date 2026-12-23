// The made-up plant, its parts, and the factories that can make them. Cities are real, everything else is invented.

export const PLANT = {
  city: 'Gothenburg', lat: 57.71, lon: 11.97,
  carsPerHour: 30,           // one car every two minutes, day and night
  stopCostPerHour: 900_000,  // euros lost for every hour the line stands still
};

// perCar and kg: how many a car needs and what one weighs. value: euros, for customs duty.
// every: hours between deliveries. spare: hours of stock left when the next delivery arrives, from and to.
export const PARTS = {
  engine: { one: 'engine', many: 'engines', perCar: 1, kg: 150, value: 3500, every: 72, spare: [22, 26], from: 'Stuttgart' },
  gearbox: { one: 'gearbox', many: 'gearboxes', perCar: 1, kg: 80, value: 1500, every: 168, spare: [90, 110], from: 'Detroit' },
  wheel: { one: 'wheel', many: 'wheels', perCar: 4, kg: 12, value: 90, every: 168, spare: [90, 110], from: 'Shanghai' },
  disc: { one: 'brake disc', many: 'brake discs', perCar: 4, kg: 8, value: 40, every: 24, spare: [14, 18], from: 'Turin' },
  windscreen: { one: 'windscreen', many: 'windscreens', perCar: 1, kg: 14, value: 120, every: 24, spare: [12, 15], from: 'Ghent' },
  unit: { one: 'control unit', many: 'control units', perCar: 1, kg: 0.8, value: 60, every: 168, spare: [85, 105], from: 'Shenzhen' },
  seat: { one: 'seat', many: 'seats', perCar: 5, kg: 12, value: 150, every: 24, spare: [30, 36], from: 'Gdansk' },
  bolt: { one: 'bolt', many: 'bolts', perCar: 200, kg: 0.02, value: 0.1, every: 168, spare: [300, 360], from: 'Katowice' },
  airbag: { one: 'airbag', many: 'airbags', perCar: 6, kg: 1.2, value: 60, every: 48, spare: [34, 40], from: 'Bucharest', dangerous: true },
  battery: { one: 'battery', many: 'batteries', perCar: 1, kg: 18, value: 160, every: 48, spare: [34, 40], from: 'Katowice', dangerous: true },
};

// europe: a truck can drive to the plant, and there is no customs. flight: the hour the daily cargo plane leaves.
export const FACTORIES = {
  Stuttgart: { lat: 48.78, lon: 9.18, europe: true, flight: 21, makes: ['engine', 'gearbox', 'airbag'] },
  Turin: { lat: 45.07, lon: 7.69, europe: true, flight: 20, makes: ['engine', 'disc', 'wheel'] },
  Barcelona: { lat: 41.39, lon: 2.17, europe: true, flight: 22, makes: ['wheel', 'windscreen', 'seat'] },
  Bratislava: { lat: 48.15, lon: 17.11, europe: true, flight: 19, makes: ['engine', 'gearbox', 'wheel'] },
  Katowice: { lat: 50.26, lon: 19.02, europe: true, flight: 21, makes: ['disc', 'windscreen', 'bolt', 'battery'] },
  Gdansk: { lat: 54.35, lon: 18.65, europe: true, flight: 18, makes: ['seat', 'battery', 'disc'] },
  Bucharest: { lat: 44.43, lon: 26.1, europe: true, flight: 20, makes: ['airbag', 'bolt'] },
  Ghent: { lat: 51.05, lon: 3.72, europe: true, flight: 23, makes: ['windscreen', 'seat'] },
  Shanghai: { lat: 31.23, lon: 121.47, flight: 23, makes: ['wheel', 'windscreen', 'battery'] },
  Shenzhen: { lat: 22.54, lon: 114.06, flight: 2, makes: ['unit', 'battery'] },
  Busan: { lat: 35.18, lon: 129.08, flight: 22, makes: ['unit', 'airbag', 'disc'] },
  Detroit: { lat: 42.33, lon: -83.05, flight: 19, makes: ['engine', 'gearbox', 'unit', 'airbag'] },
};

export function kilometres(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
