import { describe, expect, it, vi } from 'vitest';
import { type Moment, trackProgress } from './progress';

const film = (time: number, change: Partial<Moment> = {}): Moment => ({
  id: 'film',
  movie: true,
  time,
  duration: 6000,
  playing: true,
  ...change,
});
function setup(at: number | undefined = 0) {
  const actions = { resumeAt: vi.fn(() => at as number | undefined), seek: vi.fn(), save: vi.fn() };
  return { ...actions, ...trackProgress(actions) };
}

describe('trackProgress', () => {
  it('saves a film early, then every 15 seconds, and when paused', () => {
    const t = setup();
    t.update(film(2), 0);
    expect(t.save).not.toHaveBeenCalled();
    t.update(film(6), 4000);
    t.update(film(12), 10_000);
    expect(t.save.mock.calls).toEqual([['film', 6]]);
    t.update(film(21), 19_000);
    t.update(film(25, { playing: false }), 23_000);
    t.update(film(25, { playing: false }), 25_000);
    expect(t.save.mock.calls.slice(1)).toEqual([
      ['film', 21],
      ['film', 25],
    ]);
  });

  it('jumps once to where the film was left and keeps that place during an ad', () => {
    const t = setup(1800);
    t.update(film(0), 0);
    t.update(film(7), 7000);
    expect(t.seek.mock.calls).toEqual([[1800]]);
    expect(t.save).not.toHaveBeenCalled();
    t.update(film(1801), 9000);
    expect(t.save).toHaveBeenCalledWith('film', 1801);
    t.update(film(20), 30_000); // went back by hand
    expect(t.seek).toHaveBeenCalledTimes(1);
    expect(t.save).toHaveBeenLastCalledWith('film', 20);
  });

  it('waits for the history before deciding', () => {
    const t = setup();
    t.resumeAt.mockReturnValueOnce(undefined).mockReturnValue(900);
    t.update(film(6), 0);
    expect(t.save).not.toHaveBeenCalled();
    t.update(film(8), 2000);
    expect(t.seek).toHaveBeenCalledWith(900);
  });

  it('starts a finished film over next time', () => {
    const t = setup();
    t.update(film(5900), 0);
    expect(t.save).toHaveBeenCalledWith('film', 0);
  });

  it('saves songs once and never jumps in them', () => {
    const t = setup(100);
    const song = { id: 'song', movie: false, duration: 200 };
    for (let s = 0; s < 60; s += 2) t.update(film(s, song), s * 1000);
    expect(t.seek).not.toHaveBeenCalled();
    expect(t.save.mock.calls).toEqual([['song', 0]]);
  });

  it('saves the last place when another video starts', () => {
    const t = setup();
    t.update(film(50), 0);
    t.update(film(58), 8000);
    t.update(film(0, { id: 'next' }), 10_000);
    expect(t.save).toHaveBeenLastCalledWith('film', 58);
  });
});
