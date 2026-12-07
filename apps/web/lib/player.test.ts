import type { Track } from '@streamhub/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { usePlayer } from './player';
import { searchSamples } from './search';

const tracks = ['a', 'b', 'c', 'd'].map((id): Track => ({
  id,
  title: id,
  artist: 'Artist',
  seconds: 200,
  genre: null,
  artworkUrls: [],
  streamUrl: '',
  sourceUrl: '',
}));
const s = () => usePlayer.getState();
const ids = () => s().queue.map((t) => t.id);

describe('player', () => {
  beforeEach(() => usePlayer.setState(usePlayer.getInitialState(), true));

  it('starts from the chosen track', () => {
    s().playList(tracks, tracks[2]);
    expect(s()).toMatchObject({ index: 2, playing: true });
  });

  it('stops at the end, or wraps when repeating all', () => {
    s().playList(tracks, tracks[3]);
    s().trackEnded();
    expect(s()).toMatchObject({ index: 0, playing: false });
    s().playList(tracks, tracks[3]);
    s().cycleRepeat();
    s().trackEnded();
    expect(s()).toMatchObject({ index: 0, playing: true });
  });

  it('restarts the audio when a single track repeats', () => {
    s().playList([tracks[0]!]);
    for (const repeat of ['all', 'one'] as const) {
      usePlayer.setState({ repeat, position: 200 });
      const before = s().seeks;
      s().trackEnded();
      expect(s()).toMatchObject({ index: 0, position: 0, playing: true, seeks: before + 1 });
    }
  });

  it('previous restarts first, then goes back', () => {
    s().playList(tracks, tracks[1]);
    s().seek(30);
    s().previous();
    expect(s()).toMatchObject({ index: 1, position: 0 });
    s().previous();
    expect(s().index).toBe(0);
  });

  it('shuffle keeps the current track and can be undone', () => {
    s().playList(tracks, tracks[2]);
    s().toggleShuffle();
    expect(ids()[s().index]).toBe('c');
    expect(ids().sort()).toEqual(['a', 'b', 'c', 'd']);
    s().toggleShuffle();
    expect(ids()).toEqual(['a', 'b', 'c', 'd']);
    expect(s().index).toBe(2);
  });
});

describe('searchSamples', () => {
  it('matches words in any field and nothing for an empty query', () => {
    expect(searchSamples('THRILLER train').titles.map((t) => t.id)).toEqual(['monsoon-line']);
    expect(Object.values(searchSamples('  ')).flat()).toEqual([]);
  });
});
