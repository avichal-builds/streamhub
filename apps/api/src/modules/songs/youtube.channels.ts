export interface LabelChannel {
  id: string;
  name: string;
  kind: 'hindi' | 'punjabi' | 'bhakti' | 'movies';
  /** Pages of 50 uploads to copy. YouTube lists 20,000 uploads (400 pages) at most. */
  maxPages: number;
}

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
export const isOfficial = (channelId: string) => officialIds.has(channelId);
