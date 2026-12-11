import { HttpException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { Song, SongSearchResult, SongSection } from '@streamhub/shared';
import { StaleCache } from '../../common/stale-cache.js';
import { Prisma, type YoutubeSong } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infra/prisma.service.js';
import { DISCOVER_CATEGORIES } from './discover.js';
import { channelIds } from './youtube.channels.js';
import { YoutubeClient, YoutubeError } from './youtube.client.js';
import { MAX_AGE_MS, YoutubeSyncService } from './youtube-sync.service.js';

type SongRow = Pick<
  YoutubeSong,
  | 'id'
  | 'kind'
  | 'title'
  | 'channel'
  | 'views'
  | 'seconds'
  | 'publishedAt'
  | 'thumbnail'
  | 'thumbnailLarge'
>;

const COLUMNS = Prisma.sql`id, kind, title, channel, views, seconds, published_at AS "publishedAt",
  thumbnail, thumbnail_large AS "thumbnailLarge"`;
/** Must match the index expression in the migration. */
const DOCUMENT = Prisma.sql`to_tsvector('simple'::regconfig, search_text)`;
const OTHER_LANGUAGE =
  '\\m(tamil|telugu|malayalam|kannada|bangla|bengali|marathi|gujarati|bhojpuri|odia|arabic)\\M';

/** Dubbed films name both languages: "Tamil movie in Hindi". */
const IN_HINDI = Prisma.sql`(title !~* ${OTHER_LANGUAGE} OR title ~* 'hindi|हिंदी|हिन्दी')`;

interface Category {
  key: string;
  title: string;
  kind: 'hindi' | 'punjabi' | 'bhakti';
  /** Full-text query; leave out to take everything from the channels. */
  words?: string;
  /** Look in the title only, where tags are too generous. */
  inTitle?: boolean;
}
const CATEGORIES: Category[] = [
  {
    key: 'romantic',
    title: 'Romantic',
    kind: 'hindi',
    words: 'romantic | ishq | pyaar | mohabbat',
  },
  { key: 'nineties', title: '90s hits', kind: 'hindi', words: '90s' },
  { key: 'party', title: 'Party', kind: 'hindi', words: 'party | dance' },
  { key: 'punjabi', title: 'Punjabi', kind: 'punjabi' },
  { key: 'sad', title: 'Sad songs', kind: 'hindi', words: 'sad | dard | bewafa | judaai' },
  {
    key: 'classics',
    title: 'Old is gold',
    kind: 'hindi',
    words: '(kishore <-> kumar) | (mohammed <-> rafi) | (mohd <-> rafi) | (manna <-> dey)',
    inTitle: true,
  },
  { key: 'bhakti', title: 'Bhajan and aarti', kind: 'bhakti' },
];

/** Film titles are matched by pattern, because film tags name everything. */
const MOVIE_CATEGORIES = [
  { key: 'action', title: 'Action', pattern: 'action|एक्शन' },
  { key: 'comedy', title: 'Comedy', pattern: 'comedy|कॉमेडी' },
  { key: 'romance', title: 'Romance', pattern: 'romantic|romance|love story|रोमांटिक' },
  { key: 'south', title: 'South, dubbed in Hindi', pattern: 'dub|डब|south|साउथ' },
  { key: 'thriller', title: 'Thriller and horror', pattern: 'thriller|horror|suspense|थ्रिलर|हॉरर' },
  { key: 'classic', title: 'Classics before 1990', pattern: '\\m19[4-8]\\d\\M' },
];

/** Words people add to a search that are rarely part of a name. */
const FILLER =
  /^(full|movies?|films?|songs?|gaana|gaane|gana|gane|video|hd|4k|मूवी|फिल्म|गाना|गाने)$/i;

/** "sholay full movie" → "sholay". Keeps the text when nothing else would be left. */
export function stripFiller(text: string): string {
  const words = text.split(/\s+/).filter(Boolean);
  const kept = words.filter((word) => !FILLER.test(word));
  return (kept.length ? kept : words).join(' ');
}

const toSong = (row: SongRow): Song => ({
  ...row,
  kind: row.kind as Song['kind'],
  views: Number(row.views),
  publishedAt: row.publishedAt.toISOString(),
});

/** "tum hi h" → "tum & hi & h:*", so a half-typed last word matches. Null when nothing is searchable. */
export function toPrefixQuery(text: string): string | null {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return words.length ? `${words.join(' & ')}:*` : null;
}

const SUGGESTIONS = 8;
/** Common tags that are not worth suggesting. */
const DULL_TERMS = [
  'trending',
  'trend',
  'tips',
  'top',
  'title',
  'singh',
  'love',
  'hindi',
  'bollywood',
  'goldmines',
  'goldmines gaane sune ansune',
];

type Videos = Omit<SongSearchResult, 'shows'>;
type SectionPlan = [key: string, title: string, load: () => Promise<Song[]>];

@Injectable()
export class SongsService {
  private readonly logger = new Logger(SongsService.name);
  private readonly sections = new StaleCache<SongSection[]>(10 * 60_000, 3);
  private readonly liveSearches = new StaleCache<string[]>(24 * 3_600_000, 500);

  constructor(
    private readonly prisma: PrismaService,
    private readonly youtube: YoutubeClient,
    private readonly sync: YoutubeSyncService,
  ) {}

  home(): Promise<SongSection[]> {
    return this.cached('home', [
      ['trending', 'Trending now', () => this.recent(Prisma.sql`views DESC`, 0)],
      ['movies', 'Full movies', () => this.movies()],
      ['new', 'Just added', () => this.recent(Prisma.sql`published_at DESC`, 20_000)],
      ...CATEGORIES.map((c): SectionPlan => [c.key, c.title, () => this.category(c)]),
    ]);
  }

  movieHome(): Promise<SongSection[]> {
    return this.cached('movies', [
      ['popular', 'Popular', () => this.movies()],
      ['new', 'Just added', () => this.newMovies()],
      ...MOVIE_CATEGORIES.map((c): SectionPlan => [c.key, c.title, () => this.movies(c.pattern)]),
    ]);
  }

  /** Podcasts, bhajans and Punjabi songs: channels picked by hand, videos with 1 lakh views or more. */
  explore(): Promise<SongSection[]> {
    const category = (key: string) => CATEGORIES.find((c) => c.key === key)!;
    return this.cached('explore', [
      ['podcasts', 'Podcasts', () => this.mix(this.longTalks('podcasts'), 150, 24)],
      ['new-podcasts', 'New podcasts', () => this.newPodcasts()],
      ['katha', 'Katha and pravachan', () => this.mix(this.longTalks('katha'), 150, 24)],
      ['bhakti', 'Bhajan and aarti', () => this.category(category('bhakti'))],
      ['punjabi', 'Punjabi', () => this.category(category('punjabi'))],
      // Popular in India: videos with 10 lakh views or more, found through YouTube's own lists.
      ...DISCOVER_CATEGORIES.map((c): SectionPlan => [
        `popular-${c.key}`,
        c.title,
        () => this.mix(Prisma.sql`category = ${c.key}`, 100, 24, true),
      ]),
    ]);
  }

  async search(text: string): Promise<Videos> {
    const name = stripFiller(text);
    const run = async (words: string): Promise<Videos> => {
      const [songs, movies, podcasts, videos] = await Promise.all([
        this.find(words, 'song', 60),
        this.find(words, 'movie', 40),
        this.find(words, 'podcast', 30),
        this.find(words, 'video', 30),
      ]);
      return { songs, movies, podcasts, videos };
    };
    // "tum hee ho" and "tum hi ho" are the same song: try the plainer spelling first.
    const plain = name.replace(/ee/gi, 'i').replace(/oo/gi, 'u');
    if (plain !== name && !(await this.hasTitle(name)) && (await this.hasTitle(plain))) {
      return run(plain);
    }
    return run(name);
  }

  /** Names that start with the text, then names containing it, then similar spellings. */
  async suggest(text: string): Promise<string[]> {
    const typed = text.toLowerCase().replace(/\s+/g, ' ');
    const like = typed.replace(/[\\%_]/g, '\\$&');
    const terms = new Set<string>();
    const add = async (match: Prisma.Sql, order = Prisma.sql`score DESC`) => {
      if (terms.size >= SUGGESTIONS) return;
      const rows = await this.prisma.$queryRaw<{ term: string }[]>`
        SELECT term FROM search_terms
        WHERE ${match} AND term NOT IN (${Prisma.join(DULL_TERMS)}) ORDER BY ${order} LIMIT ${SUGGESTIONS}`;
      for (const { term } of rows) if (terms.size < SUGGESTIONS) terms.add(term);
    };
    await add(Prisma.sql`term LIKE ${`${like}%`}`);
    if (typed.length >= 3) await add(Prisma.sql`term LIKE ${`% ${like}%`}`);
    if (typed.length >= 4 && terms.size < 3) {
      await add(
        Prisma.sql`term % ${typed}`,
        Prisma.sql`round(similarity(term, ${typed})::numeric, 1) DESC, score DESC`,
      );
    }
    return [...terms];
  }

  private async hasTitle(text: string): Promise<boolean> {
    const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
    const rows = await this.prisma.$queryRaw<unknown[]>`
      SELECT 1 FROM youtube_songs WHERE title ILIKE ${pattern} AND ${this.listed()} LIMIT 1`;
    return rows.length > 0;
  }

  private async find(text: string, kind: Song['kind'], limit: number): Promise<Song[]> {
    const query = toPrefixQuery(text);
    if (!query) return [];
    // Songs saved from earlier YouTube searches and videos from the popular lists count here.
    // Films from other uploaders stay out, because those are often pirated.
    const open = kind === 'song' || kind === 'video';
    const where = Prisma.sql`kind = ${kind} AND ${open ? this.fresh() : this.listed()}`;
    const rows = await this.prisma.$queryRaw<SongRow[]>`
      SELECT ${COLUMNS} FROM youtube_songs
      WHERE ${DOCUMENT} @@ to_tsquery('simple', ${query}) AND ${where}
      ORDER BY strpos(lower(title), ${text.toLowerCase()}) > 0 DESC,
        to_tsvector('simple', title) @@ to_tsquery('simple', ${query}) DESC, views DESC
      LIMIT ${limit}`;
    if (rows.length >= 5) return rows.map(toSong);

    // Few hits usually means a spelling like "tum hee ho".
    const similar = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL pg_trgm.word_similarity_threshold = 0.55`;
      return tx.$queryRaw<SongRow[]>`
        SELECT ${COLUMNS} FROM youtube_songs
        WHERE ${text} <% title AND ${where}
        ORDER BY round(word_similarity(${text}, title)::numeric, 1) DESC, views DESC
        LIMIT 20`;
    });
    const known = new Set(rows.map((row) => row.id));
    return [...rows, ...similar.filter((row) => !known.has(row.id))].map(toSong);
  }

  /** Asks YouTube itself. Limited to 100 a day for the whole site, so answers are kept for a day. */
  async searchYoutube(text: string): Promise<Song[]> {
    if (!this.youtube.enabled) throw new ServiceUnavailableException();
    try {
      const ids = await this.liveSearches.get(text.toLowerCase().replace(/\s+/g, ' '), async () => {
        const songs = await this.youtube.search(text);
        await this.sync.save(songs);
        return songs.map((song) => song.id);
      });
      return await this.byIds(ids);
    } catch (error) {
      this.logger.warn(`YouTube search failed: ${error instanceof Error ? error.message : error}`);
      if (error instanceof YoutubeError && error.outOfQuota) {
        throw new HttpException(
          { code: 'DAILY_LIMIT', message: 'Today’s YouTube searches are used up' },
          429,
        );
      }
      throw new ServiceUnavailableException();
    }
  }

  async byIds(ids: string[]): Promise<Song[]> {
    const rows = await this.prisma.youtubeSong.findMany({
      where: { id: { in: ids }, refreshedAt: { gt: new Date(Date.now() - MAX_AGE_MS) } },
    });
    const found = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => {
      const row = found.get(id);
      if (!row) return [];
      const { kind, title, channel, views, seconds, publishedAt, thumbnail, thumbnailLarge } = row;
      return toSong({
        id,
        kind,
        title,
        channel,
        views,
        seconds,
        publishedAt,
        thumbnail,
        thumbnailLarge,
      });
    });
  }

  /** Popular songs (or films, for a film) that share a tag (usually the singer or film), in a different order each day. */
  async related(id: string): Promise<Song[]> {
    const song = await this.prisma.youtubeSong.findUnique({ where: { id } });
    if (!song) return [];
    const tags = song.tags.filter((tag) => /[\p{L}\p{N}]/u.test(tag)).slice(0, 6);
    const match = tags.length
      ? Prisma.sql`${DOCUMENT} @@ (${Prisma.join(
          tags.map((tag) => Prisma.sql`phraseto_tsquery('simple', ${tag})`),
          ' || ',
        )})`
      : Prisma.sql`channel_id = ${song.channelId}`;
    return this.mix(
      Prisma.sql`${match} AND kind = ${song.kind} AND id <> ${id}`,
      80,
      24,
      song.category !== null,
    );
  }

  private async cached(name: string, plan: SectionPlan[]): Promise<SongSection[]> {
    const build = async () => {
      const lists = await Promise.all(plan.map(([, , load]) => load()));
      return plan
        .map(([key, title], i) => ({ key, title, songs: lists[i]! }))
        .filter((section) => section.songs.length > 0);
    };
    const sections = await this.sections.get(name, build);
    // Do not remember an empty catalogue: the first sync may be filling it right now.
    return sections.length ? sections : build();
  }

  private movies(pattern = ''): Promise<Song[]> {
    return this.mix(Prisma.sql`kind = 'movie' AND title ~* ${pattern} AND ${IN_HINDI}`, 120, 24);
  }

  /** Long talks from the channels of one kind ('podcasts' or 'katha'). */
  private longTalks(kind: 'podcasts' | 'katha'): Prisma.Sql {
    return Prisma.sql`kind = 'podcast' AND channel_id IN (${Prisma.join(channelIds(kind))})`;
  }

  private async newPodcasts(): Promise<Song[]> {
    const rows = await this.prisma.$queryRaw<SongRow[]>`
      SELECT ${COLUMNS} FROM youtube_songs
      WHERE ${this.longTalks('podcasts')} AND ${this.listed()}
      ORDER BY published_at DESC LIMIT 24`;
    return rows.map(toSong);
  }

  private async newMovies(): Promise<Song[]> {
    const rows = await this.prisma.$queryRaw<SongRow[]>`
      SELECT ${COLUMNS} FROM youtube_songs
      WHERE kind = 'movie' AND ${IN_HINDI} AND ${this.listed()}
      ORDER BY published_at DESC LIMIT 24`;
    return rows.map(toSong);
  }

  private async recent(order: Prisma.Sql, minViews: number): Promise<Song[]> {
    const rows = await this.prisma.$queryRaw<SongRow[]>`
      SELECT ${COLUMNS} FROM youtube_songs
      WHERE kind = 'song' AND channel_id IN (${Prisma.join(channelIds('hindi'))})
        AND published_at > now() - interval '30 days' AND views >= ${minViews}
        AND title !~* ${OTHER_LANGUAGE} AND ${this.listed()}
      ORDER BY ${order} LIMIT 24`;
    return rows.map(toSong);
  }

  private category({ kind, words, inTitle }: Category): Promise<Song[]> {
    const channels = Prisma.sql`kind = 'song' AND channel_id IN (${Prisma.join(channelIds(kind))})`;
    const match = words
      ? Prisma.sql`${channels} AND ${DOCUMENT} @@ to_tsquery('simple', ${words})
          AND (${!inTitle} OR to_tsvector('simple', title) @@ to_tsquery('simple', ${words}))`
      : channels;
    return this.mix(Prisma.sql`${match} AND title !~* ${OTHER_LANGUAGE}`, 150, 24);
  }

  /** Takes the `pool` most viewed matches and shows `limit` of them, reshuffled daily. */
  private async mix(
    where: Prisma.Sql,
    pool: number,
    limit: number,
    anyUploader = false,
  ): Promise<Song[]> {
    const rows = await this.prisma.$queryRaw<SongRow[]>`
      SELECT * FROM (
        SELECT ${COLUMNS} FROM youtube_songs
        WHERE ${where} AND ${anyUploader ? this.fresh() : this.listed()}
        ORDER BY views DESC LIMIT ${pool}
      ) popular
      ORDER BY md5(id || current_date::text) LIMIT ${limit}`;
    return rows.map(toSong);
  }

  /** Songs found through a live YouTube search can come from anyone, so lists leave them out. */
  private listed(): Prisma.Sql {
    return Prisma.sql`official AND ${this.fresh()}`;
  }

  /** Not older than YouTube lets us keep it. */
  private fresh(): Prisma.Sql {
    return Prisma.sql`refreshed_at > ${new Date(Date.now() - MAX_AGE_MS)}`;
  }
}
