/**
 * Fictional sample content for the design preview.
 * Replaced by the real API in Phases 3 to 5.
 */
import type { Album, Title, Track, Video } from './types';

export const titles: Title[] = [
  {
    id: 'monsoon-line',
    name: 'Monsoon Line',
    kind: 'Series',
    year: 2026,
    genre: 'Thriller',
    rating: 'U/A 13+',
    length: '4 episodes',
    line: 'The last train over the ghats is carrying one passenger too many.',
    about:
      'A night guard on a mountain railway counts 212 tickets and 213 people. With the bridge flooding behind them and the next station dark, she has until sunrise to find out who should not be on board.',
    scene: 'train',
    palette: { sky: ['#06141b', '#0f3a42', '#d98a4b'], ink: '#050b0f', glow: '#ffd27a' },
    episodes: [
      { name: '213', minutes: 48 },
      { name: 'The Guard Van', minutes: 44 },
      { name: 'Tunnel 9', minutes: 51 },
      { name: 'Down Signal', minutes: 57 },
    ],
  },
  {
    id: 'saltwater-kings',
    name: 'Saltwater Kings',
    kind: 'Movie',
    year: 2025,
    genre: 'Drama',
    rating: 'U/A 13+',
    length: '2h 11m',
    line: 'Two brothers, one boat, and a coast that is running out of fish.',
    about:
      'When the catch fails for a third season, the Koli brothers take their father’s boat further out than anyone has gone. What they bring back splits the village in two.',
    scene: 'sea',
    palette: { sky: ['#4a1230', '#c2373f', '#ffb15c'], ink: '#24081d', glow: '#ffe3a6' },
  },
  {
    id: 'the-ninth-lamp',
    name: 'The Ninth Lamp',
    kind: 'Series',
    year: 2026,
    genre: 'Mystery',
    rating: 'U/A 16+',
    length: '3 episodes',
    line: 'Eight lamps are lit every evening. Tonight someone lit nine.',
    about:
      'An archivist cataloguing an abandoned haveli finds that its old ritual never stopped. Each new flame points to a room that is not on the plans.',
    scene: 'lamp',
    palette: { sky: ['#1a0710', '#5b1426', '#e2672d'], ink: '#14050c', glow: '#ffcf70' },
    episodes: [
      { name: 'Inventory', minutes: 42 },
      { name: 'The East Wing', minutes: 46 },
      { name: 'Nine', minutes: 53 },
    ],
  },
  {
    id: 'paper-planets',
    name: 'Paper Planets',
    kind: 'Movie',
    year: 2024,
    genre: 'Family',
    rating: 'U',
    length: '1h 28m',
    line: 'Her school project has its own gravity.',
    about:
      'Ten-year-old Mithu builds a solar system from newspaper and glue. Then the smallest planet starts answering back, and it wants to go home.',
    scene: 'paper',
    palette: { sky: ['#f2dfc0', '#eccfa4', '#e5b98a'], ink: '#24405c', glow: '#e4572e' },
  },
  {
    id: 'dust-and-diesel',
    name: 'Dust & Diesel',
    kind: 'Movie',
    year: 2025,
    genre: 'Drama',
    rating: 'U/A 13+',
    length: '1h 54m',
    line: 'Nine hundred kilometres. One working headlight.',
    about:
      'A retired driver takes one last load across the desert with his granddaughter in the cab. Neither of them has told the other why they said yes.',
    scene: 'truck',
    palette: { sky: ['#d9802e', '#f0b04a', '#f9dc93'], ink: '#4b1d12', glow: '#fff3cf' },
  },
  {
    id: 'quiet-orbit',
    name: 'Quiet Orbit',
    kind: 'Movie',
    year: 2026,
    genre: 'Sci-fi',
    rating: 'U/A 13+',
    length: '2h 04m',
    line: 'Mission control stopped replying eleven days ago.',
    about:
      'Alone at a research post above a ringed planet, an engineer keeps filing daily reports to nobody. On day twelve, one comes back with corrections.',
    scene: 'orbit',
    palette: { sky: ['#03080a', '#07201f', '#0d3b36'], ink: '#020607', glow: '#a8f0cf' },
  },
  {
    id: 'terrace-season',
    name: 'Terrace Season',
    kind: 'Series',
    year: 2025,
    genre: 'Comedy',
    rating: 'U',
    length: '3 episodes',
    line: 'Six families. One rooftop. Zero agreement about the water tank.',
    about:
      'Every January the residents of Shanti Apartments call a truce for the kite festival. It usually lasts until lunch.',
    scene: 'kites',
    palette: { sky: ['#3f6fb0', '#f08a8a', '#ffd0a1'], ink: '#2b1b3d', glow: '#ffe96b' },
    episodes: [
      { name: 'The Tank', minutes: 27 },
      { name: 'Manjha', minutes: 25 },
      { name: 'General Body Meeting', minutes: 31 },
    ],
  },
  {
    id: 'deodar',
    name: 'Deodar',
    kind: 'Movie',
    year: 2024,
    genre: 'Horror',
    rating: 'A',
    length: '1h 39m',
    line: 'The trees are closer than they were yesterday.',
    about:
      'Four surveyors mark a forest for a new road. Each morning their paint has moved to different trees, and the path out is a little shorter.',
    scene: 'forest',
    palette: { sky: ['#0c1420', '#2b4356', '#8fa9ad'], ink: '#060b11', glow: '#ff7a45' },
  },
];

export const albums: Album[] = [
  {
    id: 'verandah',
    name: 'Verandah Tapes',
    artist: 'Neem & Static',
    mood: 'Slow evenings',
    cover: 'waves',
    colors: ['#123c3a', '#f2b84b', '#e4643c'],
  },
  {
    id: 'blue-auto',
    name: 'Blue Auto',
    artist: 'Meter Down',
    mood: 'City driving',
    cover: 'bars',
    colors: ['#1b2a6b', '#f6d14a', '#f26a5a'],
  },
  {
    id: 'first-rain',
    name: 'First Rain, Again',
    artist: 'Petrichor Club',
    mood: 'Rainy days',
    cover: 'rings',
    colors: ['#d7e3dc', '#1f5c57', '#e98a6d'],
  },
  {
    id: 'night-bazaar',
    name: 'Night Bazaar',
    artist: 'Hundred Watt Moon',
    mood: 'Late dance',
    cover: 'tiles',
    colors: ['#2a0f2e', '#ff5d73', '#ffc145'],
  },
  {
    id: 'marigold',
    name: 'Marigold Math',
    artist: 'Odd Tabla',
    mood: 'Focus',
    cover: 'petals',
    colors: ['#7a1f1f', '#ffab2e', '#ffe1a0'],
  },
  {
    id: 'stairwell',
    name: 'Stairwell Choir',
    artist: 'Third Floor Left',
    mood: 'Voices',
    cover: 'steps',
    colors: ['#e8d8c3', '#31456b', '#d4573b'],
  },
];

export const tracks: Track[] = [
  { id: 't1', name: 'Ceiling Fan Lullaby', albumId: 'verandah', seconds: 214 },
  { id: 't2', name: 'Half Fare', albumId: 'blue-auto', seconds: 187 },
  { id: 't3', name: 'Umbrella for Two', albumId: 'first-rain', seconds: 241 },
  { id: 't4', name: 'Neon Jalebi', albumId: 'night-bazaar', seconds: 198 },
  { id: 't5', name: 'Seven and a Half Beats', albumId: 'marigold', seconds: 305 },
  { id: 't6', name: 'Echo, Second Landing', albumId: 'stairwell', seconds: 176 },
  { id: 't7', name: 'Cane Chair', albumId: 'verandah', seconds: 229 },
  { id: 't8', name: 'Flyover at 2 AM', albumId: 'blue-auto', seconds: 263 },
  { id: 't9', name: 'Wet Earth', albumId: 'first-rain', seconds: 202 },
  { id: 't10', name: 'Last Stall Open', albumId: 'night-bazaar', seconds: 221 },
  { id: 't11', name: 'Long Division', albumId: 'marigold', seconds: 278 },
  { id: 't12', name: 'Lift Out of Order', albumId: 'stairwell', seconds: 193 },
];

export const videos: Video[] = [
  {
    id: 'v1',
    name: '72 hours on a cargo boat',
    channel: 'Slow Routes',
    length: '24:10',
    scene: 'sea',
    palette: { sky: ['#0d2b45', '#2d7f93', '#f4d8a0'], ink: '#08202f', glow: '#fff4d6' },
  },
  {
    id: 'v2',
    name: 'Flying kites from 40 rooftops',
    channel: 'Chhat Pe',
    length: '12:47',
    scene: 'kites',
    palette: { sky: ['#1f9aa8', '#8fd3c4', '#fbe9b0'], ink: '#1d3140', glow: '#ff6a4d' },
  },
  {
    id: 'v3',
    name: 'Night walk in a deodar forest, no talking',
    channel: 'Just Outside',
    length: '1:08:32',
    scene: 'forest',
    palette: { sky: ['#101b16', '#31553f', '#a9bd8d'], ink: '#07100b', glow: '#ffe08a' },
  },
  {
    id: 'v4',
    name: 'I drove a truck across the salt flats',
    channel: 'Slow Routes',
    length: '31:05',
    scene: 'truck',
    palette: { sky: ['#6f8fc9', '#c9c4e0', '#fbeef0'], ink: '#2c2b4a', glow: '#ffffff' },
  },
];

export const continueWatching = [
  { titleId: 'the-ninth-lamp', note: 'Episode 2, 19 min left', progress: 0.58 },
  { titleId: 'dust-and-diesel', note: '41 min left', progress: 0.64 },
  { titleId: 'terrace-season', note: 'Episode 1, 6 min left', progress: 0.78 },
  { titleId: 'quiet-orbit', note: '1h 47m left', progress: 0.14 },
];

export const featuredIds = ['monsoon-line', 'saltwater-kings', 'deodar'];
export const genres = [...new Set(titles.map((t) => t.genre))];

function must<T extends { id: string }>(list: T[], id: string): T {
  const found = list.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown sample id: ${id}`);
  return found;
}
export const getTitle = (id: string) => must(titles, id);
export const getAlbum = (id: string) => must(albums, id);
export const getTrack = (id: string) => must(tracks, id);
export const albumTracks = (id: string) => tracks.filter((t) => t.albumId === id);
