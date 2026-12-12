// Mass-transit stations near the site. OSM railway=station nodes, bbox 13.77–13.83 N, 100.55–100.60 E,
// fetched from Overpass on 2026-12-12 (lat, lon). Used for the 2013 plan's "within 500 m of a station" exceptions.
export const STATIONS: { name: string; line: string; lat: number; lon: number }[] = [
  { name: 'Ratchadaphisek', line: 'MRT Blue', lat: 13.7990048, lon: 100.5745559 },
  { name: 'Sutthisan', line: 'MRT Blue', lat: 13.7894929, lon: 100.5740802 },
  { name: 'Huai Khwang', line: 'MRT Blue', lat: 13.7786878, lon: 100.5735662 },
  { name: 'Lat Phrao', line: 'MRT Blue', lat: 13.806503, lon: 100.5728702 },
  { name: 'Lat Phrao', line: 'MRT Yellow', lat: 13.8069826, lon: 100.5747847 },
  { name: 'Phawana', line: 'MRT Yellow', lat: 13.8001638, lon: 100.5841952 },
  { name: 'Chok Chai 4', line: 'MRT Yellow', lat: 13.7944253, lon: 100.5944302 },
  { name: 'Phahon Yothin', line: 'MRT Blue', lat: 13.8128808, lon: 100.5614634 },
  { name: 'Chatuchak Park', line: 'MRT Blue', lat: 13.8029643, lon: 100.5532845 },
  { name: 'Mo Chit', line: 'BTS Sukhumvit', lat: 13.8025991, lon: 100.5537913 },
  { name: 'Ha Yaek Lat Phrao', line: 'BTS Sukhumvit', lat: 13.8166807, lon: 100.5620359 },
  { name: 'Phahonyothin 24', line: 'BTS Sukhumvit', lat: 13.8241206, lon: 100.5664253 },
  { name: 'Ratchayothin', line: 'BTS Sukhumvit', lat: 13.8297477, lon: 100.5697222 },
];
