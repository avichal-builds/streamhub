export interface DiscoverCategory {
  /** Stored with each video. */
  key: string;
  /** YouTube's own category id. */
  id: string;
  title: string;
}

/**
 * Where YouTube's most-popular list for India is read, once a day each. Travel is missing because YouTube has no list for it in India.
 * A list costs 1 unit a page, so all of them together use well under 100 units a day.
 */
export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  { key: 'entertainment', id: '24', title: 'Entertainment' },
  { key: 'comedy', id: '23', title: 'Comedy' },
  { key: 'vlogs', id: '22', title: 'Vlogs and lifestyle' },
  { key: 'education', id: '27', title: 'Education' },
  { key: 'tech', id: '28', title: 'Science and tech' },
  { key: 'howto', id: '26', title: 'How-to and style' },
  { key: 'news', id: '25', title: 'News' },
  { key: 'sports', id: '17', title: 'Sports' },
  { key: 'gaming', id: '20', title: 'Gaming' },
  { key: 'music', id: '10', title: 'Trending music' },
];

/** 10 lakh views. Below this a video is not copied. */
export const DISCOVER_MIN_VIEWS = 1_000_000;
/** Most videos kept per category, highest views first, so the database stays small. */
export const DISCOVER_KEEP = 300;
/** Pages of 50 read per list. YouTube gives at most 200 per chart. */
export const DISCOVER_PAGES = 4;
