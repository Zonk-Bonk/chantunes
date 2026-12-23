// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { YouTubePlayer } from '../src/players/youtube';
import type { Track } from '../src/types';
import { sendFromYouTube } from './youtube-messages';

const PLAYING = 1;
const ENDED = 0;

const track = (kind: Track['kind']): Track => ({ id: 'a', kind, source: 'a', title: 'a', postId: '1', start: 0 });

describe('YouTubePlayer', () => {
  const events = { onPlaying: vi.fn(), onProgress: vi.fn(), onEnded: vi.fn(), onError: vi.fn() };
  let player: YouTubePlayer;

  beforeEach(() => {
    vi.clearAllMocks();
    player = new YouTubePlayer(events);
  });

  afterEach(() => player.unload());

  it('reports the end of a video once', () => {
    player.load(track('youtube'), 0);
    sendFromYouTube('infoDelivery', { playerState: PLAYING });
    sendFromYouTube('infoDelivery', { playerState: ENDED });
    sendFromYouTube('infoDelivery', { playerState: ENDED });
    expect(events.onEnded).toHaveBeenCalledTimes(1);
  });

  it('reports the end of a YouTube playlist only after its last video', () => {
    player.load(track('youtube-playlist'), 0);
    sendFromYouTube('infoDelivery', { playlist: ['a', 'b'], playlistIndex: 0, playerState: PLAYING });
    sendFromYouTube('infoDelivery', { playerState: ENDED });
    expect(events.onEnded).not.toHaveBeenCalled();

    sendFromYouTube('infoDelivery', { playlistIndex: 1, playerState: PLAYING });
    sendFromYouTube('infoDelivery', { playerState: ENDED });
    expect(events.onEnded).toHaveBeenCalledTimes(1);
  });

  it('continues a YouTube playlist at the video that played last', () => {
    player.load(track('youtube-playlist'), 0);
    sendFromYouTube('infoDelivery', { playlist: ['first', 'second'], playlistIndex: 1, playerState: PLAYING });
    player.unload();
    player.load(track('youtube-playlist'), 42.7);
    expect(player.element.querySelector('iframe')!.src).toMatch(/embed\/second\?.*start=42&list=a$/);
  });

  it('ignores late messages from the previous video', () => {
    player.load(track('youtube'), 0);
    player.load(track('youtube'), 0);
    sendFromYouTube('infoDelivery', { playerState: ENDED }, 1);
    expect(events.onEnded).not.toHaveBeenCalled();
  });
});
