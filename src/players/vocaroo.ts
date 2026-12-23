import type { Player, PlayerEvents, Track } from '../types';
import type { RecordingCommand, RecordingEvent, RecordingMessage } from './vocaroo-embed';

const ORIGIN = 'https://vocaroo.com';

/** Controls Vocaroo's embedded player through the part of ChanTunes that runs inside it. */
export class VocarooPlayer implements Player {
  readonly element = document.createElement('div');
  private frame: HTMLIFrameElement | null = null;
  private sequence = 0;
  private volume = 1;

  constructor(private readonly events: PlayerEvents) {
    this.element.className = 'recording';
    window.addEventListener('message', (event) => this.receive(event));
  }

  load(track: Track): void {
    this.unload();
    this.sequence += 1;
    this.frame = document.createElement('iframe');
    this.frame.allow = 'autoplay';
    this.frame.src = `${ORIGIN}/embed/${track.source}?autoplay=1#${this.frameName}`;
    this.element.append(this.frame);
  }

  play(): void {
    this.send({ type: 'play' });
  }

  pause(): void {
    this.send({ type: 'pause' });
  }

  seek(seconds: number): void {
    this.send({ type: 'seek', value: seconds });
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.send({ type: 'volume', value: volume });
  }

  unload(): void {
    this.frame?.remove();
    this.frame = null;
  }

  private get frameName(): string {
    return `chantunes-${this.sequence}`;
  }

  private send(command: RecordingCommand): void {
    this.frame?.contentWindow?.postMessage({ ...command, frame: this.frameName }, ORIGIN);
  }

  private receive({ origin, data }: MessageEvent<RecordingMessage<RecordingEvent>>): void {
    if (origin !== ORIGIN || !this.frame || data?.frame !== this.frameName) return;
    switch (data.type) {
      case 'ready':
        this.setVolume(this.volume);
        break;
      case 'playing':
        this.events.onPlaying(data.playing);
        break;
      case 'progress':
        this.events.onProgress(data.current, data.duration);
        break;
      case 'ended':
        this.events.onEnded();
        break;
      case 'error':
        this.events.onError('The recording was deleted or has expired.');
        break;
    }
  }
}
