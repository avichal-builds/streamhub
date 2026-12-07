import { beforeEach, describe, expect, it } from 'vitest';
import { usePlayer } from './player';
import { searchAll } from './search';

const ids = ['t1', 't2', 't3', 't4'];
const s = () => usePlayer.getState();

describe('player', () => {
  beforeEach(() => usePlayer.setState(usePlayer.getInitialState(), true));

  it('starts from the chosen track', () => {
    s().playList(ids, 't3');
    expect(s()).toMatchObject({ index: 2, playing: true });
  });

  it('stops at the end, or wraps when repeating all', () => {
    s().playList(ids, 't4');
    s().next();
    expect(s()).toMatchObject({ index: 0, playing: false });
    s().playList(ids, 't4');
    s().cycleRepeat();
    s().next();
    expect(s()).toMatchObject({ index: 0, playing: true });
  });

  it('moves on when a track ends, but not when repeating one', () => {
    s().playList(ids);
    s().seek(213.5);
    s().tick(1);
    expect(s()).toMatchObject({ index: 1, position: 0 });
    usePlayer.setState({ repeat: 'one', position: 186.5 });
    s().tick(1);
    expect(s()).toMatchObject({ index: 1, position: 0 });
  });

  it('previous restarts first, then goes back', () => {
    s().playList(ids, 't2');
    s().seek(30);
    s().previous();
    expect(s()).toMatchObject({ index: 1, position: 0 });
    s().previous();
    expect(s().index).toBe(0);
  });

  it('shuffle keeps the current track and can be undone', () => {
    s().playList(ids, 't3');
    s().toggleShuffle();
    expect(s().queue[s().index]).toBe('t3');
    expect([...s().queue].sort()).toEqual(ids);
    s().toggleShuffle();
    expect(s()).toMatchObject({ queue: ids, index: 2 });
  });
});

describe('searchAll', () => {
  it('searches across every content type', () => {
    const found = searchAll('RAIN');
    expect(found.titles.map((t) => t.id)).toContain('monsoon-line');
    expect(found.albums.map((a) => a.id)).toEqual(['first-rain']);
  });

  it('finds nothing for an empty query', () => {
    expect(Object.values(searchAll('  ')).flat()).toEqual([]);
  });
});
