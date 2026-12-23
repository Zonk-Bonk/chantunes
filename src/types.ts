export interface Track {
  /** Unique per source, so a link posted twice appears once in the playlist. */
  id: string;
  kind: 'sound' | 'vocaroo' | 'youtube' | 'youtube-playlist';
  /** Audio URL for sounds, otherwise the ID on Vocaroo or YouTube. */
  source: string;
  title: string;
  postId: string;
  /** Start offset in seconds. */
  start: number;
  /** Image shown while a sound plays. */
  image?: string;
}

export interface PlayerEvents {
  onPlaying(playing: boolean): void;
  onProgress(current: number, duration: number): void;
  onEnded(): void;
  onError(message: string): void;
}

export interface Player {
  readonly element: HTMLElement;
  /** Plays the track from the given second. */
  load(track: Track, start: number): void;
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  setVolume(volume: number): void;
  /** Stops playback and releases the media. */
  unload(): void;
}
