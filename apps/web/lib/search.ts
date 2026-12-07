import { titles, videos } from './sample-data';

/** Searches the sample movies and videos. Every word must appear somewhere in the item's text. */
export function searchSamples(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (...fields: (string | number)[]) => {
    const text = fields.join(' ').toLowerCase();
    return words.length > 0 && words.every((word) => text.includes(word));
  };
  return {
    titles: titles.filter((t) => match(t.name, t.kind, t.genre, t.year, t.line)),
    videos: videos.filter((v) => match(v.name, v.channel)),
  };
}
