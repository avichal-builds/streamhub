export interface Moment {
  id: string;
  /** A film or an episode, not a song */
  long: boolean;
  /** Seconds */
  time: number;
  duration: number;
  /** False when paused or finished */
  playing: boolean;
}

const SAVE_EVERY = 15_000;
/** An ad can hold the film at 0:00 for a while after the jump was asked for. */
const JUMP_WAIT = 90_000;

/**
 * Decides when to jump to where a film was left, and when to save. Songs always start at the
 * beginning, so only the fact that they were played is saved.
 */
export function trackProgress(actions: {
  /** Undefined while the history is still loading */
  resumeAt: (id: string) => number | undefined;
  seek: (seconds: number) => void;
  save: (id: string, position: number) => void;
}) {
  let id = '';
  let decided = false;
  let jump: { to: number; until: number } | null = null;
  let position: number | null = null;
  let saved: number | null = null;
  let savedAt = 0;

  const flush = (now = Date.now()) => {
    if (position === null || position === saved) return;
    saved = position;
    savedAt = now;
    actions.save(id, position);
  };

  const update = (moment: Moment, now = Date.now()) => {
    const { long, time, duration, playing } = moment;
    if (moment.id !== id) {
      flush(now);
      id = moment.id;
      decided = false;
      jump = null;
      position = null;
      saved = null;
    }
    if (!decided) {
      const at = actions.resumeAt(id);
      if (!playing || at === undefined) return;
      decided = true;
      if (long && at > 30 && time < at - 10) {
        jump = { to: at, until: now + JUMP_WAIT };
        actions.seek(at);
        return;
      }
    }
    // Until the jump has happened, the time would overwrite the saved place.
    if (jump && time < jump.to - 10 && now < jump.until) return;
    jump = null;
    if (time < 5) return;
    const finished = duration > 0 && time > duration * 0.95;
    position = long && !finished ? Math.floor(time) : 0;
    if (!playing || saved === null || now - savedAt >= SAVE_EVERY) flush(now);
  };

  return { update, flush };
}
