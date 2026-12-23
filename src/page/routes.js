// How parts travel on the globe, roughly: a few points along the real roads, ferries, bridges and sea lanes, [lat, lon].
// Simplified from OpenStreetMap roads (© OpenStreetMap contributors, ODbL) and Eurostat's sea lanes (searoute); a few are drawn by hand.
import { FACTORIES, PLANT } from '../engine/world.js';

// The last part of the way north, which many share.
const MALMO = [[55.6, 13.1], [56, 12.8], [56.7, 12.9]]; // off the Øresund bridge or a ferry, along the Swedish coast
const LUBECK = [[53.9, 10.7], [54.3, 10.9], [54.8, 11.5], [55, 12], [55.6, 12.3], ...MALMO]; // the ferry to Denmark, then the bridge
const BERLIN = [[50, 14.5], [50.5, 14], [51, 13.9], [51.1, 13.6], [51.6, 14], [52.3, 13.6], [52.5, 13.8], [52.8, 12.8], [53.1, 12.5], [54.1, 12.1], [55.4, 13.2], ...MALMO.slice(1)]; // Prague, Berlin, the ferry from Rostock
const FREIBURG = [[45.6, 4.8], [46, 5.3], [46.4, 5.3], [46.9, 5.6], [47.1, 5.4], [47.4, 6.7], [48, 7.8], [48.4, 7.8], [49.2, 8.6], [50.4, 8.7], [51.4, 9.6], [51.8, 10.1], [52.1, 10.2], [52.8, 9.7], [53.2, 10.1], [53.5, 10], ...LUBECK]; // Lyon, Frankfurt, Hamburg

const ROADS = {
  Stuttgart: [[49.4, 9.4], [49.8, 10.1], [51, 9.5], [52.1, 10.2], [52.8, 9.7], [53.2, 10.1], [53.5, 10], ...LUBECK],
  Turin: [[45.1, 7], [45, 6.8], [45.3, 6.3], [45.6, 6.3], ...FREIBURG],
  Barcelona: [[41.8, 2.7], [42.1, 2.9], [42.5, 2.8], [43.2, 3], [44, 4.8], ...FREIBURG],
  Bratislava: [[48.7, 17], [49.2, 16.6], [49.6, 15.1], ...BERLIN],
  Katowice: [[50.5, 18], [51, 17], [51.2, 16.1], [51.4, 16.2], [51.9, 15.5], [52.6, 15.5], [53.3, 14.6], [53.6, 14.8], [53.9, 14.2], [55.4, 13.8], ...MALMO],
  Gdansk: [[54.5, 18.6], [56.1, 15.6], [56.9, 14.8], [57.2, 14], [57.7, 12.9]], // the ferry to Karlskrona
  Bucharest: [[44.5, 25.6], [44.9, 24.8], [45.4, 24.3], [45.8, 24.2], [46, 23.5], [45.8, 23.1], [45.9, 22.6], [45.8, 21.4], [46.2, 21.3], [46.3, 20], [47.4, 19.2], [47.7, 18.1], [47.9, 17.2], [48.7, 17], [49.2, 16.6], [49.6, 15.1], ...BERLIN],
  Ghent: [[51.4, 5.4], [51.3, 6.2], [51.6, 7], [52.4, 8], [52.9, 8.3], [53.4, 10], ...LUBECK],
};

// Sea lanes, from the port near the factory to the port of Gothenburg.
const SKAGEN = [[57.4, 8.4], [57.95, 10.6], [57.69, 11.8]];
const SUEZ = [[11.6, 111.1], [1.3, 104.5], [1.1, 103.6], [3.2, 100.6], [5.8, 98.1], [6.5, 90], [5.8, 80.1], [11.1, 59.9], [13.3, 53.6], [12, 45], [12.7, 43.3], [13.7, 42.5], [17.1, 41], [23.6, 37], [28.4, 33.2], [31.7, 32.1], [34.8, 23], [37.5, 11], [37.2, 3.1], [36, -5.8], [36.8, -9.2], [40.8, -10], [43, -9.5], [47.3, -6.7], [48.7, -5.5], [50.8, 1.3], [52.1, 3.4], [53.5, 4.9], ...SKAGEN];
const LANES = {
  Shanghai: [[31.4, 121.6], [30.9, 122.9], [28.6, 122.2], [27.8, 121.3], [24.7, 119.5], [15.7, 113], ...SUEZ],
  Shenzhen: [[22.5, 114.3], [21.5, 114.5], [15.7, 113], ...SUEZ],
  Busan: [[35.1, 129], [34.4, 128.4], [33.3, 127.4], [27.5, 121.9], [24.7, 119.5], [15.7, 113], ...SUEZ],
  Detroit: [[40.5, -73.8], [40.4, -69], [43, -60.6], [45, -55], [46.1, -54], [49.2, -48.3], [53.4, -38.2], [55.1, -32.4], [57.6, -19.5], [58.4, -11.8], [58.7, -3.2], [58.5, -1.5], ...SKAGEN],
};
const TO_THE_PORT = { Detroit: [[41.6, -83.5], [41.4, -81.7], [41.1, -80], [41, -77], [40.9, -75.2]] }; // New York; the others are by the sea

const AIRPORTS = {
  Stuttgart: [48.69, 9.19], Turin: [45.63, 8.72], Barcelona: [41.3, 2.08], Bratislava: [48.11, 16.57], Katowice: [50.47, 19.08], Gdansk: [54.38, 18.47],
  Bucharest: [44.57, 26.09], Ghent: [50.9, 4.48], Shanghai: [31.14, 121.81], Shenzhen: [22.64, 113.81], Busan: [35.18, 128.94], Detroit: [42.21, -83.35],
};
const LANDVETTER = [57.66, 12.29]; // the airport of Gothenburg

const home = [PLANT.lat, PLANT.lon];
const from = (city) => [FACTORIES[city].lat, FACTORIES[city].lon];
const leg = (kind, ...path) => ({ kind, path });

const byRoad = (city) => [leg('truck', from(city), ...ROADS[city], home)];

// The way the plant's own deliveries come: by truck, or from far away by truck, ship and truck.
export function supply(city) {
  const lane = LANES[city];
  return lane ? [leg('truck', from(city), ...(TO_THE_PORT[city] ?? []), lane[0]), leg('ship', ...lane), leg('truck', lane.at(-1), home)] : byRoad(city);
}

// The way a rescue comes: by truck, or by truck, plane and truck.
export function rescue({ city, by }) {
  return by === 'plane' ? [leg('truck', from(city), AIRPORTS[city]), leg('plane', AIRPORTS[city], LANDVETTER), leg('truck', LANDVETTER, home)] : byRoad(city);
}
