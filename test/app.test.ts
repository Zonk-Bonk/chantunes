// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app';
import type { Settings } from '../src/settings';
import { sendFromYouTube } from './youtube-messages';

const [FIRST, SECOND, THIRD] = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'] as const;
const NOT_EMBEDDABLE = 150;

function addPost(id: number, video: string, filename = ''): void {
  const post = document.createElement('div');
  post.className = 'post reply';
  post.id = `p${id}`;
  post.innerHTML = `<div class="fileText" title="${filename}"></div><blockquote class="postMessage">https://youtu.be/${video}</blockquote>`;
  document.querySelector('.thread')!.append(post);
}

const host = () => document.querySelector<HTMLElement>('#chantunes')!;
const tracks = () => [...host().shadowRoot!.querySelectorAll<HTMLButtonElement>('.track')];
const button = (label: string) => host().shadowRoot!.querySelector<HTMLButtonElement>(`[title="${label}"]`)!;
const openVideo = () =>
  host()
    .shadowRoot!.querySelector('iframe')
    ?.src.match(/embed\/([\w-]+)/)?.[1];

describe('App', () => {
  let app: App;

  beforeEach(async () => {
    vi.stubGlobal('GM', { getValue: async (_key: string, fallback: unknown) => fallback, xmlHttpRequest: vi.fn() });
    // jsdom has no layout and no media playback.
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    document.body.innerHTML = '<div class="thread"></div>';
    addPost(1, FIRST);
    addPost(2, SECOND);
    const settings: Settings = {
      volume: 0.7,
      shuffle: false,
      repeat: 'all',
      follow: false,
      collapsed: false,
      bounds: null,
    };
    app = new App(settings);
    await app.start();
    app.toggle();
  });

  afterEach(() => {
    button('Stop and close').click();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('stops the music and hides the window when closed', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    addPost(3, THIRD, 'Song[sound=files.catbox.moe%2Fa.mp3].png');
    await vi.waitFor(() => expect(tracks()).toHaveLength(4));
    tracks()[2]!.click();
    const audio = play.mock.contexts[0] as HTMLAudioElement;
    expect(audio.src).toBe('https://files.catbox.moe/a.mp3');

    button('Stop and close').click();
    expect(audio.hasAttribute('src')).toBe(false);
    expect(host().hidden).toBe(true);
  });

  it('opens again after it was closed', () => {
    button('Stop and close').click();
    app.toggle();
    expect(host().hidden).toBe(false);
    expect(tracks()).toHaveLength(2);
  });

  it('continues at the same position after it was closed', () => {
    tracks()[1]!.click();
    sendFromYouTube('infoDelivery', { currentTime: 151, duration: 200 });
    button('Stop and close').click();
    app.toggle();
    expect(openVideo()).toBeUndefined();

    button('Play').click();
    expect(openVideo()).toBe(SECOND);
    expect(host().shadowRoot!.querySelector('iframe')!.src).toContain('start=151');
  });

  it('adds the music of new posts', async () => {
    addPost(3, THIRD);
    await vi.waitFor(() => expect(tracks()).toHaveLength(3));
  });

  it('marks a video that cannot be played and continues with the next one', () => {
    button('Play').click();
    sendFromYouTube('onError', NOT_EMBEDDABLE);
    expect(openVideo()).toBe(SECOND);
    expect(tracks().map((track) => track.closest('li')!.classList.contains('failed'))).toEqual([true, false]);
  });

  it('stops trying when no video can be played', () => {
    button('Play').click();
    sendFromYouTube('onError', NOT_EMBEDDABLE, 1);
    sendFromYouTube('onError', NOT_EMBEDDABLE, 2);
    expect(openVideo()).toBe(SECOND);
    expect(host().shadowRoot!.querySelector('.message')!.textContent).toContain('Skipped');
  });
});
