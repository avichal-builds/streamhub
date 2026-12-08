/** The parts of YouTube's IFrame Player API that we use. https://developers.google.com/youtube/iframe_api_reference */
export interface YoutubePlayer {
  loadPlaylist(ids: string[], index?: number): void;
  playVideoAt(index: number): void;
  nextVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getPlaylist(): string[] | null;
  getPlaylistIndex(): number;
  destroy(): void;
}
interface YoutubeApi {
  Player: new (
    element: HTMLElement,
    options: {
      width: string;
      height: string;
      playerVars: Record<string, string | number>;
      events: { onReady(): void; onStateChange(e: { data: number }): void; onError(): void };
    },
  ) => YoutubePlayer;
}
declare global {
  interface Window {
    YT?: Partial<YoutubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const ENDED = 0;
export const PLAYING = 1;
export const PAUSED = 2;
export const CUED = 5;
let loading: Promise<YoutubeApi> | undefined;

/** Loads YouTube's player script once, and only when somebody opens a song. */
export function loadYoutubeApi(): Promise<YoutubeApi> {
  loading ??= new Promise<YoutubeApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YoutubeApi);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error('YouTube player script failed to load'));
    };
    document.head.append(script);
  });
  return loading;
}
