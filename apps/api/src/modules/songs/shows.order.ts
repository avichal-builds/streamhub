/** "S01 E02", "EP12", "Episode 7", "FULL EPISODE! 3960", "एपिसोड 3" → the episode number */
export function episodeNumber(title: string): number | null {
  const match =
    /(?:\bS\d+\s*)EP?\s*(\d{1,4})(?!\d)/i.exec(title) ??
    /(?:\bep(?:isode)?|एपिसोड|\bE)\s*[-.:#|!]*\s*(?:no\.?\s*)?(\d{1,4})(?!\d)/i.exec(title);
  return match ? Number(match[1]) : null;
}

/**
 * Puts a playlist in watching order. Many run newest first or are slightly mixed up, so episode
 * numbers decide. When too few titles have a number, or numbers start again (seasons in one list), the playlist's order stays.
 */
export function inWatchingOrder<T extends { title: string }>(playlist: T[]): T[] {
  const numbers = playlist.map((item) => episodeNumber(item.title));
  const known = numbers.filter((n) => n !== null);
  if (known.length < playlist.length * 0.6 || new Set(known).size < known.length * 0.6) {
    return playlist;
  }
  let trend = 0;
  for (let i = 1; i < known.length; i++) trend += Math.sign(known[i]! - known[i - 1]!);
  const items = playlist.map((item, i) => ({ item, number: numbers[i] ?? null }));
  if (trend < 0) items.reverse();
  // A title without a number ("Season finale") stays behind its neighbour.
  let last = 0;
  return items
    .map(({ item, number }) => ({ item, place: number === null ? last + 0.5 : (last = number) }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
}

/**
 * Joins several playlists of one long serial (channels split them up and upload some episodes
 * twice, or slip in other shows). Each episode number counts once and the first list wins. Titles
 * without a number, or that `belongs` rejects, go.
 */
export function byEpisodeNumber<T extends { title: string }>(
  lists: T[][],
  belongs: (title: string) => boolean = () => true,
): T[] {
  const found = new Map<number, T>();
  for (const item of lists.flat()) {
    if (!belongs(item.title)) continue;
    const number = episodeNumber(item.title);
    if (number !== null && !found.has(number)) found.set(number, item);
  }
  return [...found].sort(([a], [b]) => a - b).map(([, item]) => item);
}
