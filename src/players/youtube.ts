import type { Player, PlayerEvents, Track } from '../types';
import { Embed } from './embed';

const ORIGIN = 'https://www.youtube-nocookie.com';

const enum State {
  Ended = 0,
  Playing = 1,
  Paused = 2,
}

interface Message {
  event?: string;
  id?: string;
  info?: unknown;
}

interface Info {
  playerState?: number;
  currentTime?: number;
  duration?: number;
  playlist?: string[] | null;
  playlistIndex?: number;
}

const ERRORS: Record<number, string> = {
  100: 'The video was removed or is private.',
  101: 'The owner does not allow this video to be embedded.',
  150: 'The owner does not allow this video to be embedded.',
};

/**
 * Controls an embedded YouTube player through the messages of the IFrame API.
 * 4chan's content security policy limits external scripts, so the API script itself is not loaded.
 */
export class YouTubePlayer implements Player {
  private readonly embed = new Embed('video', ORIGIN, (data) => this.receive(data));
  readonly element = this.embed.element;
  private handshake = 0;
  private volume = 1;
  private state = -1;
  private info: Info = {};
  /** The video of a YouTube playlist that played last. */
  private playlistVideo = 'videoseries';

  constructor(private readonly events: PlayerEvents) {}

  load(track: Track, start: number): void {
    this.unload();
    const params = new URLSearchParams({
      enablejsapi: '1',
      autoplay: '1',
      playsinline: '1',
      rel: '0',
      origin: location.origin,
    });
    if (start) params.set('start', String(Math.floor(start)));
    if (track.kind === 'youtube-playlist') params.set('list', track.source);

    if (!start) this.playlistVideo = 'videoseries';
    const path = track.kind === 'youtube-playlist' ? this.playlistVideo : track.source;
    this.embed.open((frame) => {
      frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      // YouTube rejects embeds that do not send a referrer.
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = `${ORIGIN}/embed/${path}?${params}`;
      frame.addEventListener('load', () => this.listen());
    });
  }

  play(): void {
    this.command('playVideo');
  }

  pause(): void {
    this.command('pauseVideo');
  }

  seek(seconds: number): void {
    this.command('seekTo', seconds, true);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.command('setVolume', Math.round(volume * 100));
  }

  unload(): void {
    window.clearInterval(this.handshake);
    this.embed.close();
    this.state = -1;
    this.info = {};
  }

  /** The embed answers only once its own script is ready, so the greeting is repeated until then. */
  private listen(): void {
    window.clearInterval(this.handshake);
    this.handshake = window.setInterval(() => this.post({ event: 'listening' }), 250);
    this.post({ event: 'listening' });
  }

  private command(func: string, ...args: unknown[]): void {
    this.post({ event: 'command', func, args });
  }

  private post(message: object): void {
    this.embed.post(JSON.stringify({ ...message, id: this.embed.id, channel: 'widget' }));
  }

  private receive(data: unknown): void {
    if (typeof data !== 'string') return;
    let message: Message;
    try {
      message = JSON.parse(data) as Message;
    } catch {
      return;
    }
    if (message.id !== this.embed.id) return;
    window.clearInterval(this.handshake);

    switch (message.event) {
      case 'onReady':
        this.command('addEventListener', 'onError');
        this.setVolume(this.volume);
        break;
      case 'onError':
        this.events.onError(ERRORS[Number(message.info)] ?? 'YouTube could not play this video.');
        break;
      case 'initialDelivery':
      case 'infoDelivery':
        if (message.info && typeof message.info === 'object') this.update(message.info);
        break;
    }
  }

  private update(info: Info): void {
    Object.assign(this.info, info);
    this.playlistVideo = this.info.playlist?.[this.info.playlistIndex ?? 0] ?? this.playlistVideo;
    if (info.currentTime !== undefined || info.duration !== undefined) {
      this.events.onProgress(this.info.currentTime ?? 0, this.info.duration ?? 0);
    }
    if (info.playerState === undefined || info.playerState === this.state) return;
    this.state = info.playerState;
    if (this.state === State.Playing) this.events.onPlaying(true);
    if (this.state === State.Paused) this.events.onPlaying(false);
    if (this.state === State.Ended && this.isLastVideo()) this.events.onEnded();
  }

  private isLastVideo(): boolean {
    const { playlist, playlistIndex = 0 } = this.info;
    return !playlist || playlistIndex >= playlist.length - 1;
  }
}
