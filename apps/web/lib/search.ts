import { albums, getAlbum, titles, tracks, videos } from './sample-data';

/** Every word of the query must appear somewhere in the item's text. */
export function searchAll(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (...fields: (string | number)[]) => {
    const text = fields.join(' ').toLowerCase();
    return words.length > 0 && words.every((word) => text.includes(word));
  };
  return {
    titles: titles.filter((t) => match(t.name, t.kind, t.genre, t.year, t.line)),
    tracks: tracks.filter((t) => {
      const album = getAlbum(t.albumId);
      return match(t.name, album.name, album.artist, album.mood);
    }),
    albums: albums.filter((a) => match(a.name, a.artist, a.mood)),
    videos: videos.filter((v) => match(v.name, v.channel)),
  };
}
