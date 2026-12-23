import type { Player, PlayerEvents, Track } from '../types';

export class SoundPlayer implements Player {
  readonly element = document.createElement('div');
  private readonly audio = new Audio();
  private readonly image = document.createElement('img');

  constructor(private readonly events: PlayerEvents) {
    this.element.className = 'cover';
    this.image.alt = '';
    this.element.append(this.image);

    this.audio.addEventListener('play', () => events.onPlaying(true));
    this.audio.addEventListener('pause', () => events.onPlaying(false));
    this.audio.addEventListener('ended', () => events.onEnded());
    this.audio.addEventListener('timeupdate', () => {
      events.onProgress(this.audio.currentTime, this.audio.duration || 0);
    });
    this.audio.addEventListener('error', () => {
      if (this.audio.hasAttribute('src')) events.onError('The sound could not be loaded.');
    });
  }

  load(track: Track, start: number): void {
    this.image.hidden = !track.image;
    if (track.image) this.image.src = track.image;
    this.audio.src = track.source;
    this.audio.currentTime = start;
    this.play();
  }

  play(): void {
    this.audio.play().catch((error: DOMException) => {
      if (error.name === 'NotAllowedError') this.events.onPlaying(false);
    });
  }

  pause(): void {
    this.audio.pause();
  }

  seek(seconds: number): void {
    this.audio.currentTime = seconds;
  }

  setVolume(volume: number): void {
    this.audio.volume = volume;
  }

  unload(): void {
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.image.removeAttribute('src');
  }
}
