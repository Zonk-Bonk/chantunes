import type { Player, PlayerEvents, Track } from '../types';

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
  readonly element = document.createElement('div');
  private frame: HTMLIFrameElement | null = null;
  private handshake = 0;
  private sequence = 0;
  private volume = 1;
  private state = -1;
  private info: Info = {};

  constructor(private readonly events: PlayerEvents) {
    this.element.className = 'video';
    window.addEventListener('message', (event) => this.receive(event));
  }

  load(track: Track): void {
    this.unload();
    const params = new URLSearchParams({
      enablejsapi: '1',
      autoplay: '1',
      playsinline: '1',
      rel: '0',
      origin: location.origin,
    });
    if (track.start) params.set('start', String(track.start));
    if (track.kind === 'youtube-playlist') params.set('list', track.source);

    const path = track.kind === 'youtube-playlist' ? 'videoseries' : track.source;
    const frame = document.createElement('iframe');
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    // YouTube rejects embeds that do not send a referrer.
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = `${ORIGIN}/embed/${path}?${params}`;
    frame.addEventListener('load', () => this.listen());

    this.sequence += 1;
    this.frame = frame;
    this.element.append(frame);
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
    this.frame?.remove();
    this.frame = null;
    this.state = -1;
    this.info = {};
  }

  private get messageId(): string {
    return `chantunes-${this.sequence}`;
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
    this.frame?.contentWindow?.postMessage(
      JSON.stringify({ ...message, id: this.messageId, channel: 'widget' }),
      ORIGIN,
    );
  }

  private receive({ origin, data }: MessageEvent): void {
    if (origin !== ORIGIN || typeof data !== 'string' || !this.frame) return;
    let message: Message;
    try {
      message = JSON.parse(data) as Message;
    } catch {
      return;
    }
    if (message.id !== this.messageId) return;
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
