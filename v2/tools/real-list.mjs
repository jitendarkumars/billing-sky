// The twelve places built at true size from open map data: where the middle of each square is.
export const G = 512, CELL = 32, HALF = G * CELL / 2;
export const REAL = [
  { id: 'jodhpur', name: 'Jodhpur Blue City', sub: 'Marwar, Rajasthan', lat: 26.2978, lon: 73.0185 },
  { id: 'gandikota', name: 'Gandikota Canyon', sub: 'Kadapa, Andhra Pradesh', lat: 14.8133, lon: 78.2875 },
  { id: 'lonar', name: 'Lonar Crater', sub: 'Buldhana, Maharashtra', lat: 19.9765, lon: 76.5080 },
  { id: 'chitrakote', name: 'Chitrakote Falls', sub: 'Bastar, Chhattisgarh', lat: 19.2066, lon: 81.7001 },
  { id: 'bhedaghat', name: 'Bhedaghat Marble Rocks', sub: 'Jabalpur, Madhya Pradesh', lat: 23.1254, lon: 79.8134 },
  { id: 'dzukou', name: 'Dzukou Valley', sub: 'Kohima, Nagaland', lat: 25.5560, lon: 94.0800 },
  { id: 'agatti', name: 'Agatti Island', sub: 'Lakshadweep', lat: 10.8476, lon: 72.1888 },
  { id: 'lamayuru', name: 'Lamayuru Moonland', sub: 'Leh, Ladakh', lat: 34.2829, lon: 76.7742 },
  { id: 'valley-of-flowers', name: 'Valley of Flowers', sub: 'Chamoli, Uttarakhand', lat: 30.7280, lon: 79.6050 },
  { id: 'panchgani', name: 'Panchgani Table Land', sub: 'Satara, Maharashtra', lat: 17.9282, lon: 73.8056 },
  { id: 'neermahal', name: 'Neermahal Lake Palace', sub: 'Melaghar, Tripura', lat: 23.5069, lon: 91.3150 },
  { id: 'reiek', name: 'Reiek', sub: 'Mamit, Mizoram', lat: 23.6993, lon: 92.6069 },
];
/** true size: metres east and south of the middle, from latitude and longitude */
export const toXZ = (p, lat, lon) => [(lon - p.lon) * 111320 * Math.cos(p.lat * Math.PI / 180), (p.lat - lat) * 110574];
export const toLL = (p, x, z) => [p.lat - z / 110574, p.lon + x / (111320 * Math.cos(p.lat * Math.PI / 180))];
