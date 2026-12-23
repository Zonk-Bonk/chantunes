import { saveSettings, type RepeatMode, type Settings } from '../settings';
import type { Track } from '../types';
import { icon, type IconName } from './icons';
import { SIZE, styles } from './styles';

export interface WindowActions {
  onSelect(track: Track): void;
  onPlayPause(): void;
  onNext(): void;
  onPrevious(): void;
  onSeek(seconds: number): void;
  onVolume(volume: number): void;
  onClose(): void;
}

/** `next` is the mode that a click on the repeat button selects. */
const REPEAT: Record<RepeatMode, { label: string; next: RepeatMode }> = {
  all: { label: 'Repeat: all', next: 'one' },
  one: { label: 'Repeat: one track', next: 'none' },
  none: { label: 'Repeat: off', next: 'all' },
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

function formatTime(seconds: number): string {
  const total = Math.floor(Number.isFinite(seconds) ? seconds : 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

function iconButton(name: IconName, label: string, onClick: () => void): HTMLButtonElement {
  const button = element('button', '', icon(name));
  button.type = 'button';
  setLabel(button, label);
  button.addEventListener('click', onClick);
  return button;
}

function setLabel(target: HTMLElement, label: string): void {
  target.title = label;
  target.setAttribute('aria-label', label);
}

/** `onInput` runs while the slider moves, `onChange` once it is released. */
function slider(
  label: string,
  max: number,
  step: number,
  onInput: (value: number) => void,
  onChange: (value: number) => void,
): HTMLInputElement {
  const input = element('input');
  input.type = 'range';
  input.min = '0';
  input.max = String(max);
  input.step = String(step);
  setLabel(input, label);
  input.addEventListener('input', () => onInput(Number(input.value)));
  input.addEventListener('change', () => onChange(Number(input.value)));
  return input;
}

export class PlayerWindow {
  private readonly host = document.createElement('div');
  private readonly root: HTMLElement;
  private readonly title = element('span', 'title', 'ChanTunes');
  private readonly stage = element('div', 'stage');
  private readonly message = element('div', 'message');
  private readonly list = element('ul', 'list');
  private readonly empty = element('li', 'empty', 'No music found in this thread yet.');
  private readonly rows = new Map<string, HTMLLIElement>();
  private readonly elapsed = element('span', '', '0:00');
  private readonly duration = element('span', '', '0:00');
  private readonly seekBar: HTMLInputElement;
  private readonly volumeBar: HTMLInputElement;
  private readonly playButton: HTMLButtonElement;
  private readonly shuffleButton: HTMLButtonElement;
  private readonly repeatButton: HTMLButtonElement;
  private readonly followButton: HTMLButtonElement;
  private readonly collapseButton: HTMLButtonElement;
  private currentRow: HTMLLIElement | undefined;

  constructor(
    private readonly settings: Settings,
    private readonly actions: WindowActions,
  ) {
    this.playButton = iconButton('play', 'Play', () => actions.onPlayPause());
    this.shuffleButton = iconButton('shuffle', 'Shuffle', () => this.change({ shuffle: !settings.shuffle }));
    this.repeatButton = iconButton('repeat', 'Repeat', () => this.change({ repeat: REPEAT[settings.repeat].next }));
    this.followButton = iconButton('follow', 'Follow thread', () => this.change({ follow: !settings.follow }));
    this.collapseButton = iconButton('collapse', 'Collapse', () => {
      this.change({ collapsed: !settings.collapsed });
      this.keepOnScreen();
    });
    this.seekBar = slider(
      'Position',
      0,
      1,
      (seconds) => this.showElapsed(seconds),
      (seconds) => actions.onSeek(seconds),
    );
    this.volumeBar = slider(
      'Volume',
      1,
      0.01,
      (volume) => actions.onVolume(volume),
      (volume) => this.change({ volume }),
    );

    const titlebar = element(
      'div',
      'titlebar',
      this.title,
      this.collapseButton,
      iconButton('close', 'Stop and close', () => actions.onClose()),
    );
    const controls = element(
      'div',
      'controls',
      element('div', 'progress', this.elapsed, this.seekBar, this.duration),
      iconButton('previous', 'Previous', () => actions.onPrevious()),
      this.playButton,
      iconButton('next', 'Next', () => actions.onNext()),
      this.shuffleButton,
      this.repeatButton,
      this.followButton,
      element('div', 'volume', icon('volume'), this.volumeBar),
    );

    this.stage.hidden = true;
    this.message.hidden = true;
    this.message.setAttribute('role', 'status');
    this.list.append(this.empty);
    this.root = element(
      'div',
      'window',
      titlebar,
      this.stage,
      controls,
      this.message,
      this.list,
      this.createGrip('left'),
      this.createGrip('right'),
    );
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-label', 'ChanTunes');

    this.host.id = 'chantunes';
    this.host.hidden = true;
    // The shadow root keeps the styles of 4chan and the player apart.
    this.host.attachShadow({ mode: 'open' }).append(element('style', '', styles), this.root);
    document.body.append(this.host);

    this.volumeBar.value = String(settings.volume);
    this.onDrag(titlebar, (x, y, start) => this.moveTo(start.left + x, start.top + y));
    window.addEventListener('resize', () => this.isOpen && this.keepOnScreen());
    this.renderSettings();
  }

  get isOpen(): boolean {
    return !this.host.hidden;
  }

  open(): void {
    this.applyTheme();
    this.host.hidden = false;
    const { bounds } = this.settings;
    if (bounds) {
      this.root.style.width = `${bounds.width}px`;
      this.root.style.height = `${bounds.height}px`;
      this.moveTo(bounds.left, bounds.top);
    } else {
      this.moveTo(window.innerWidth - this.root.offsetWidth - 24, 48);
    }
  }

  close(): void {
    this.host.hidden = true;
  }

  addTracks(tracks: Track[]): void {
    if (tracks.length) this.empty.remove();
    for (const track of tracks) {
      const button = element('button', 'track', track.title);
      button.type = 'button';
      button.title = track.title;
      button.addEventListener('click', () => this.actions.onSelect(track));

      const link = element('a', '', `>>${track.postId}`);
      link.href = `#p${track.postId}`;
      link.title = 'Go to post';

      const row = element('li', '', button, link);
      this.rows.set(track.id, row);
      this.list.append(row);
    }
  }

  updateTitle(track: Track, isCurrent: boolean): void {
    const button = this.rows.get(track.id)?.querySelector<HTMLButtonElement>('.track');
    if (button) button.textContent = button.title = track.title;
    if (isCurrent) this.title.textContent = this.title.title = track.title;
  }

  showTrack(track: Track, media: HTMLElement): void {
    this.updateTitle(track, true);
    this.stage.replaceChildren(media);
    this.stage.hidden = track.kind === 'sound' && !track.image;
    this.stage.classList.toggle('video-active', track.kind !== 'sound');
    this.markCurrent(this.rows.get(track.id));
    this.currentRow?.classList.remove('failed');
    this.currentRow?.scrollIntoView({ block: 'nearest' });
    this.setProgress(0, 0);
  }

  clearTrack(): void {
    this.title.textContent = this.title.title = 'ChanTunes';
    this.stage.replaceChildren();
    this.stage.hidden = true;
    this.markCurrent(undefined);
    this.setProgress(0, 0);
    this.setPlaying(false);
  }

  markFailed(track: Track): void {
    this.rows.get(track.id)?.classList.add('failed');
  }

  showMessage(text: string): void {
    this.message.textContent = text;
    this.message.hidden = !text;
  }

  setPlaying(playing: boolean): void {
    this.playButton.replaceChildren(icon(playing ? 'pause' : 'play'));
    setLabel(this.playButton, playing ? 'Pause' : 'Play');
  }

  setProgress(current: number, duration: number): void {
    this.seekBar.max = String(Math.floor(duration));
    this.duration.textContent = formatTime(duration);
    // The slider stays under the mouse while it is dragged.
    if (this.seekBar.matches(':active')) return;
    this.seekBar.value = String(current);
    this.showElapsed(current);
  }

  private showElapsed(seconds: number): void {
    this.elapsed.textContent = formatTime(seconds);
  }

  private markCurrent(row: HTMLLIElement | undefined): void {
    this.currentRow?.classList.remove('current');
    this.currentRow = row;
    row?.classList.add('current');
  }

  private change(settings: Partial<Settings>): void {
    Object.assign(this.settings, settings);
    this.renderSettings();
    saveSettings(this.settings);
  }

  private renderSettings(): void {
    const { shuffle, repeat, follow, collapsed } = this.settings;
    this.shuffleButton.classList.toggle('off', !shuffle);
    setLabel(this.shuffleButton, shuffle ? 'Shuffle: on' : 'Shuffle: off');
    this.repeatButton.classList.toggle('off', repeat === 'none');
    this.repeatButton.classList.toggle('one', repeat === 'one');
    setLabel(this.repeatButton, REPEAT[repeat].label);
    this.followButton.classList.toggle('off', !follow);
    setLabel(this.followButton, follow ? 'Follow thread: on' : 'Follow thread: off');
    this.root.classList.toggle('collapsed', collapsed);
    this.collapseButton.replaceChildren(icon(collapsed ? 'expand' : 'collapse'));
    setLabel(this.collapseButton, collapsed ? 'Show playlist' : 'Hide playlist');
  }

  /** Takes the colors from the page, so the window follows the active 4chan theme. */
  private applyTheme(): void {
    const reply = document.querySelector('.post.reply') ?? document.body;
    const replyStyle = getComputedStyle(reply);
    const pageStyle = getComputedStyle(document.body);
    const transparent = /^(?:transparent|rgba\(.*, 0\))$/;
    const background = [replyStyle.backgroundColor, pageStyle.backgroundColor].find(
      (color) => !transparent.test(color),
    );
    const link = document.querySelector('.postInfo a, a');

    this.host.style.setProperty('--background', background ?? '#fff');
    this.host.style.setProperty('--text', replyStyle.color);
    this.host.style.setProperty('--border', 'color-mix(in srgb, var(--text) 30%, transparent)');
    this.host.style.setProperty('--accent', link ? getComputedStyle(link).color : replyStyle.color);
  }

  /** Calls `onDrag` with the distance to the start point and the window position at that time. */
  private onDrag(handle: HTMLElement, onDrag: (x: number, y: number, start: DOMRect) => void): void {
    let origin: { x: number; y: number; rect: DOMRect } | null = null;
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || (event.target as Element).closest('button')) return;
      event.preventDefault();
      origin = { x: event.clientX, y: event.clientY, rect: this.root.getBoundingClientRect() };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', (event) => {
      if (origin) onDrag(event.clientX - origin.x, event.clientY - origin.y, origin.rect);
    });
    handle.addEventListener('lostpointercapture', () => {
      origin = null;
      this.saveBounds();
    });
  }

  private createGrip(side: 'left' | 'right'): HTMLElement {
    const grip = element('div', `grip ${side}`);
    this.onDrag(grip, (x, y, start) => {
      const available = side === 'left' ? start.right : window.innerWidth - start.left;
      const width = clamp(side === 'left' ? start.width - x : start.width + x, SIZE.minWidth, available);
      this.root.style.width = `${width}px`;
      this.root.style.height = `${clamp(start.height + y, SIZE.minHeight, window.innerHeight - start.top)}px`;
      if (side === 'left') this.root.style.left = `${start.right - width}px`;
    });
    return grip;
  }

  private moveTo(left: number, top: number): void {
    const maxLeft = Math.max(0, window.innerWidth - this.root.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - this.root.offsetHeight);
    this.root.style.left = `${clamp(left, 0, maxLeft)}px`;
    this.root.style.top = `${clamp(top, 0, maxTop)}px`;
  }

  private keepOnScreen(): void {
    const { left, top } = this.root.getBoundingClientRect();
    this.moveTo(left, top);
  }

  private saveBounds(): void {
    if (!this.isOpen) return;
    const { left, top, width, height } = this.root.getBoundingClientRect();
    const expandedHeight = this.settings.collapsed ? (this.settings.bounds?.height ?? SIZE.height) : height;
    this.change({ bounds: { left, top, width, height: expandedHeight } });
  }
}
