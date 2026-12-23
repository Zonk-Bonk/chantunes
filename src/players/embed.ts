/** An embedded player of another site, controlled through messages. */
export class Embed {
  readonly element = document.createElement('div');
  private frame: HTMLIFrameElement | null = null;
  private sequence = 0;

  constructor(
    className: string,
    private readonly origin: string,
    onMessage: (data: unknown) => void,
  ) {
    this.element.className = className;
    window.addEventListener('message', ({ origin, data }: MessageEvent<unknown>) => {
      if (origin === this.origin && this.frame) onMessage(data);
    });
  }

  /** Identifies the open frame, so that messages from closed frames are ignored. */
  get id(): string {
    return `chantunes-${this.sequence}`;
  }

  /** Replaces the open frame. `configure` sets the address and permissions before the frame starts to load. */
  open(configure: (frame: HTMLIFrameElement) => void): void {
    this.close();
    this.sequence += 1;
    this.frame = document.createElement('iframe');
    configure(this.frame);
    this.element.append(this.frame);
  }

  close(): void {
    this.frame?.remove();
    this.frame = null;
  }

  post(message: unknown): void {
    this.frame?.contentWindow?.postMessage(message, this.origin);
  }
}
