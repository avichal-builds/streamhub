'use client';

import { useEffect, useRef } from 'react';
import { useCurrentTrack, usePlayer } from '@/lib/player';
import { showToast } from './toast';

const MAX_FAILURES = 3;

/** The one <audio> element. Follows the player state and reports back what really happens. */
export function PlayerAudio() {
  const ref = useRef<HTMLAudioElement>(null);
  const failures = useRef(0);
  const track = useCurrentTrack();
  const { playing, seeks, volume } = usePlayer();
  const url = track?.streamUrl;

  // Declared before the play effect, so a jump happens before playback starts.
  useEffect(() => {
    const audio = ref.current;
    if (audio && url) audio.currentTime = usePlayer.getState().position;
  }, [seeks, url]);

  useEffect(() => {
    const audio = ref.current;
    if (!audio || !url) return;
    if (!playing) return audio.pause();
    if (audio.error) audio.load();
    audio.play().catch((error: DOMException) => {
      // Load failures arrive through onError; AbortError only means the track changed.
      if (error.name === 'NotAllowedError') usePlayer.setState({ playing: false });
    });
  }, [playing, seeks, url]);

  useEffect(() => {
    if (ref.current) ref.current.volume = volume;
  }, [volume]);

  // Lock screen, headset and keyboard media keys.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: track.artworkUrls.map((src) => ({ src, sizes: '480x480' })),
    });
  }, [track]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const { next, previous, seek } = usePlayer.getState();
    const session = navigator.mediaSession;
    session.setActionHandler('play', () => usePlayer.setState({ playing: true }));
    session.setActionHandler('pause', () => usePlayer.setState({ playing: false }));
    session.setActionHandler('nexttrack', next);
    session.setActionHandler('previoustrack', previous);
    session.setActionHandler('seekto', (e) => seek(e.seekTime ?? 0));
  }, []);

  const failed = () => {
    if (!track) return;
    failures.current += 1;
    const { queue, next } = usePlayer.getState();
    usePlayer.setState({ buffering: false });
    if (!usePlayer.getState().playing) return;
    if (failures.current >= MAX_FAILURES || queue.length < 2) {
      failures.current = 0;
      usePlayer.setState({ playing: false });
      showToast('Music can’t be played right now');
    } else {
      showToast(`Skipped ${track.title}: it can’t be played`);
      next();
    }
  };

  return (
    <audio
      ref={ref}
      src={url}
      preload="auto"
      onTimeUpdate={(e) => {
        // Ignore the jump back to zero while a new position is still loading.
        if (!e.currentTarget.seeking) usePlayer.setState({ position: e.currentTarget.currentTime });
      }}
      onWaiting={() => usePlayer.setState({ buffering: true })}
      onPlaying={() => {
        failures.current = 0;
        usePlayer.setState({ buffering: false });
      }}
      // The browser can pause by itself, for example when headphones are unplugged.
      onPause={(e) => {
        const { paused, ended, error } = e.currentTarget;
        if (paused && !ended && !error) usePlayer.setState({ playing: false, buffering: false });
      }}
      onEnded={() => usePlayer.getState().trackEnded()}
      onError={failed}
    />
  );
}
