export interface LabelChannel {
  id: string;
  name: string;
  kind: 'hindi' | 'punjabi' | 'bhakti' | 'movies' | 'podcasts' | 'katha';
  /** Pages of 50 uploads to copy. YouTube lists 20,000 uploads (400 pages) at most. */
  maxPages: number;
  /** Videos with fewer views are not copied. Keeps big channels to what people really watch. */
  minViews?: number;
}

const POPULAR = 100_000;

/** Official channels of music labels and film rights holders, found by handle on 2026-12-07. */
export const LABEL_CHANNELS: LabelChannel[] = [
  { id: 'UCq-Fj5jknLsUf-MWSy4_brA', name: 'T-Series', kind: 'hindi', maxPages: 400 },
  { id: 'UCFFbwnve3yF62-tVXkTyHqg', name: 'Zee Music Company', kind: 'hindi', maxPages: 400 },
  { id: 'UC56gTxNs4f9xZ7Pa2i5xNzg', name: 'Sony Music India', kind: 'hindi', maxPages: 400 },
  { id: 'UC3MLnJtqc_phABBriLRhtgQ', name: 'SonyMusicIndiaVEVO', kind: 'hindi', maxPages: 400 },
  { id: 'UC_A7K2dXFsTMAciGmnNxy-Q', name: 'Saregama Music', kind: 'hindi', maxPages: 400 },
  { id: 'UCJrDMFOdv1I2k8n9oK_V21w', name: 'Tips Official', kind: 'hindi', maxPages: 400 },
  { id: 'UCbTLwN10NoCU4WDzLf1JMOA', name: 'YRF', kind: 'hindi', maxPages: 400 },
  { id: 'UCP6uH_XlsxrXwZQ4DlqbqPg', name: 'Shemaroo Filmi Gaane', kind: 'hindi', maxPages: 400 },
  { id: 'UCtW7qWjpCZ8zps-Cf2NF26w', name: 'Goldmines Gaane', kind: 'hindi', maxPages: 400 },
  { id: 'UCmL1WlDI8UkXDXCXcBQN9CA', name: 'Ultra Bollywood', kind: 'hindi', maxPages: 400 },
  { id: 'UCx5iVAK6xws0urAeHrsZ0wA', name: 'Jjust Music', kind: 'hindi', maxPages: 400 },
  { id: 'UCOsyDsO5tIt-VZ1iwjdQmew', name: 'Speed Records', kind: 'punjabi', maxPages: 300 },
  { id: 'UCxQRUQmsAHA5GMAI4nddx_w', name: 'White Hill Music', kind: 'punjabi', maxPages: 100 },
  { id: 'UClZF7OsrECe3t_ADrjZEh_Q', name: 'Geet MP3', kind: 'punjabi', maxPages: 100 },
  { id: 'UCaayLD9i5x4MmIoVZxXSv_g', name: 'T-Series Bhakti Sagar', kind: 'bhakti', maxPages: 100 },
  // Singers' own channels, checked by subscriber count on 2026-12-11 (no label uploads their songs).
  { id: 'UCdKZJIx4fV0Ag8J-eDW-Yig', name: 'Hamza Malik', kind: 'hindi', maxPages: 3 },
  { id: 'UChpn_qa7689vp9r4bcf6jeQ', name: 'Zain Zohaib', kind: 'hindi', maxPages: 8 },
  { id: 'UCF4uIIqbIy05Cmzx3rRt_8g', name: 'Atif Aslam', kind: 'hindi', maxPages: 4 },
  { id: 'UC7A0P8INcRIbhgFQ1v46Uyg', name: 'Ali Zafar', kind: 'hindi', maxPages: 7 },
  { id: 'UCM1VesJtJ9vTXcMLLr_FfdQ', name: 'Coke Studio Pakistan', kind: 'hindi', maxPages: 18 },
  { id: 'UCzqQvVAkCEFrWI2VOPzFpeg', name: 'Jubin Nautiyal', kind: 'hindi', maxPages: 8 },
  { id: 'UCicMnWThgzNjUmqpd-nUTXQ', name: 'Neha Kakkar', kind: 'hindi', maxPages: 6 },
  { id: 'UC1KonH1j8WMhc5cT6Bp7NtA', name: 'Yo Yo Honey Singh', kind: 'hindi', maxPages: 6 },
  { id: 'UCMXMp3Lc6v6v8dJH5ZGwtqA', name: 'Raftaar', kind: 'hindi', maxPages: 3 },
  { id: 'UCafUh796DToiY2U3s7X_WTw', name: 'Anuv Jain', kind: 'hindi', maxPages: 2 },
  { id: 'UCHUAPEHzyyXrZU3WAHYh9MA', name: 'Talwiinder', kind: 'hindi', maxPages: 3 },
  { id: 'UCV9Mdim99sdyd56EqKJ52fg', name: 'Seedhe Maut', kind: 'hindi', maxPages: 2 },
  { id: 'UCZRdNleCgW-BGUJf-bbjzQg', name: 'Diljit Dosanjh', kind: 'punjabi', maxPages: 8 },
  { id: 'UC3XBkDeCVXCoCofFgfUZXGw', name: 'Karan Aujla', kind: 'punjabi', maxPages: 3 },
  { id: 'UC9ChdqQRCaZmTCwSJ49tcbw', name: 'Sidhu Moose Wala', kind: 'punjabi', maxPages: 3 },
  { id: 'UCsaXTlOmt0o9aGeC_n_r8VQ', name: 'AP Dhillon', kind: 'punjabi', maxPages: 2 },
  // Bhajan and aarti channels, then katha and pravachan channels (long talks, kept as 'podcast').
  // Only videos with 1 lakh views or more (2026-12-11).
  {
    id: 'UCsjMAEPcv7-oNGHtRU9Vg6w',
    name: 'BhaktiPath',
    kind: 'katha',
    maxPages: 45,
    minViews: POPULAR,
  },
  {
    id: 'UCEk1jBxAl6fe-_G37G7huQA',
    name: 'Bhajan Marg',
    kind: 'katha',
    maxPages: 40,
    minViews: POPULAR,
  },
  {
    id: 'UCHq7ZxlzRRXimaBmk5QAxSQ',
    name: 'Devkinandan Thakur Ji',
    kind: 'katha',
    maxPages: 40,
    minViews: POPULAR,
  },
  {
    id: 'UCUCp-8fHFRw50J4eUIMJtNQ',
    name: 'Aastha Bhajan',
    kind: 'bhakti',
    maxPages: 40,
    minViews: POPULAR,
  },
  {
    id: 'UC6vQRTCxutg6fJLUGkDKynQ',
    name: 'Saregama Bhakti',
    kind: 'bhakti',
    maxPages: 60,
    minViews: POPULAR,
  },
  {
    id: 'UC7ZivIYRB0fMSGh-THcTYbw',
    name: 'Shemaroo Bhakti',
    kind: 'bhakti',
    maxPages: 60,
    minViews: POPULAR,
  },
  {
    id: 'UCfzYE5p3KDmRQKUpOLz1_tw',
    name: 'Bhajan India',
    kind: 'bhakti',
    maxPages: 60,
    minViews: POPULAR,
  },
  // Punjabi singers and labels, same rule.
  {
    id: 'UCAUc4uIb7ggcjfwZPupDwrA',
    name: 'Gurdas Maan',
    kind: 'punjabi',
    maxPages: 4,
    minViews: POPULAR,
  },
  {
    id: 'UCpXLDGcGtqkC7MIF5sKYU0w',
    name: 'Babbu Maan',
    kind: 'punjabi',
    maxPages: 12,
    minViews: POPULAR,
  },
  {
    id: 'UC8MyBFjXbTezvZgMTEBFwgA',
    name: 'Guru Randhawa',
    kind: 'punjabi',
    maxPages: 9,
    minViews: POPULAR,
  },
  {
    id: 'UCFLP9dMkuE9uaVMauIf-Neg',
    name: 'Gippy Grewal',
    kind: 'punjabi',
    maxPages: 9,
    minViews: POPULAR,
  },
  {
    id: 'UColNRmGBE3dNzJ89zZZOh2Q',
    name: 'Brown Town Music',
    kind: 'punjabi',
    maxPages: 7,
    minViews: POPULAR,
  },
  {
    id: 'UC783dnzJqf2ghHp_pFLYbGA',
    name: 'Desi Melodies',
    kind: 'punjabi',
    maxPages: 27,
    minViews: POPULAR,
  },
  {
    id: 'UCuFwzKrS0wE43CSkyaHBGiQ',
    name: 'SagaHits',
    kind: 'punjabi',
    maxPages: 40,
    minViews: POPULAR,
  },
  // Podcasts and long talks: videos of 15 minutes to 4 hours, 1 lakh views or more.
  {
    id: 'UCzwCEE_PchiBULMnAJqhGVg',
    name: 'Raj Shamani',
    kind: 'podcasts',
    maxPages: 30,
    minViews: POPULAR,
  },
  {
    id: 'UCPxMZIFE856tbTfdkdjzTSQ',
    name: 'BeerBiceps',
    kind: 'podcasts',
    maxPages: 30,
    minViews: POPULAR,
  },
  {
    id: 'UC2bBsPXFWZWiBmkRiNlz8vg',
    name: 'Abhijit Chavda',
    kind: 'podcasts',
    maxPages: 20,
    minViews: POPULAR,
  },
  {
    id: 'UC5MaEdGrolKRJXFdXgD7RAA',
    name: 'Josh Talks',
    kind: 'podcasts',
    maxPages: 20,
    minViews: POPULAR,
  },
  {
    id: 'UCRzYN32xtBf3Yxsx5BvJWJw',
    name: 'Warikoo',
    kind: 'podcasts',
    maxPages: 20,
    minViews: POPULAR,
  },
  {
    id: 'UCEW_Fg9lQ2VaS7DLVma01Cg',
    name: 'Raw Talks With VK',
    kind: 'podcasts',
    maxPages: 20,
    minViews: POPULAR,
  },
  // Film channels. Only full films are kept from these, not their clips (found 2026-12-08).
  { id: 'UCBOmfqgTZi7yDp4-3Lr_3lA', name: 'Shemaroo Movies', kind: 'movies', maxPages: 100 },
  { id: 'UCF1JIbMUs6uqoZEY1Haw0GQ', name: 'Shemaroo', kind: 'movies', maxPages: 150 },
  { id: 'UCyoXW-Dse7fURq30EWl_CUA', name: 'Goldmines', kind: 'movies', maxPages: 250 },
  { id: 'UCOF23vGxkbhN4wl7ROrgXsA', name: 'Goldmines Bollywood', kind: 'movies', maxPages: 130 },
  { id: 'UCCrw5RBWF9i8VPt4IxL8IsQ', name: 'Goldmines Cineplex', kind: 'movies', maxPages: 100 },
  { id: 'UCu7Hg0f3rxqZ6qs-188ZbjQ', name: 'Goldmines Dishoom', kind: 'movies', maxPages: 100 },
  { id: 'UCYauDsl-rswjQGpA0_-Z9Pw', name: 'Ultra Movie Parlour', kind: 'movies', maxPages: 100 },
  { id: 'UCEKWXRsfUHkan-D_ljU8Asw', name: 'Rajshri', kind: 'movies', maxPages: 120 },
  { id: 'UC3ar28GS6o1p0m_wabfk2zw', name: 'Pen Movies', kind: 'movies', maxPages: 50 },
  { id: 'UCxtwjNPrymSvS4UD_6HgcxQ', name: 'NH Studioz', kind: 'movies', maxPages: 100 },
  { id: 'UCt7_pnSRPKU3bu2GqmgH8gQ', name: 'Wamindia Movies', kind: 'movies', maxPages: 50 },
  { id: 'UCAB29sl-DN4Gq3GL1Cj_OlQ', name: 'B4U Movies', kind: 'movies', maxPages: 50 },
  { id: 'UCu5XOxGxsoKgHDrWc_qksQQ', name: 'B4U Motion Pictures', kind: 'movies', maxPages: 50 },
  { id: 'UCgo7B-9h9MsXXV8B8oQKzgw', name: 'Saregama Movies', kind: 'movies', maxPages: 50 },
];

export const channelIds = (kind: LabelChannel['kind']) =>
  LABEL_CHANNELS.filter((c) => c.kind === kind).map((c) => c.id);
const movieIds = new Set(channelIds('movies'));
export const isMovieChannel = (channelId: string) => movieIds.has(channelId);
const officialIds = new Set(LABEL_CHANNELS.map((c) => c.id));
const podcastIds = new Set([...channelIds('podcasts'), ...channelIds('katha')]);
export const isPodcastChannel = (channelId: string) => podcastIds.has(channelId);
const minViews = new Map(LABEL_CHANNELS.map((c) => [c.id, c.minViews ?? 0]));
export const minViewsOf = (channelId: string) => minViews.get(channelId) ?? 0;
export const isOfficial = (channelId: string) => officialIds.has(channelId);
