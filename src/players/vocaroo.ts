import type { Player, PlayerEvents, Track } from '../types';
import { Embed } from './embed';
import type { RecordingCommand, RecordingEvent, RecordingMessage } from './vocaroo-embed';

const ORIGIN = 'https://vocaroo.com';

/** Controls Vocaroo's embedded player through the part of ChanTunes that runs inside it. */
export class VocarooPlayer implements Player {
  private readonly embed = new Embed('recording', ORIGIN, (data) => {
    this.receive(data as RecordingMessage<RecordingEvent> | null);
  });
  readonly element = this.embed.element;
  private volume = 1;
  private start = 0;

  constructor(private readonly events: PlayerEvents) {}

  load(track: Track, start: number): void {
    this.start = start;
    this.embed.open((frame) => {
      frame.allow = 'autoplay';
      frame.src = `${ORIGIN}/embed/${track.source}?autoplay=1#${this.embed.id}`;
    });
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
    this.embed.close();
  }

  private send(command: RecordingCommand): void {
    this.embed.post({ ...command, frame: this.embed.id });
  }

  private receive(message: RecordingMessage<RecordingEvent> | null): void {
    if (message?.frame !== this.embed.id) return;
    switch (message.type) {
      case 'ready':
        this.setVolume(this.volume);
        if (this.start) this.seek(this.start);
        break;
      case 'playing':
        this.events.onPlaying(message.playing);
        break;
      case 'progress':
        this.events.onProgress(message.current, message.duration);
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
