// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TitleLoader } from '../src/titles';
import type { Track } from '../src/types';

const track = (id: string): Track => ({
  id: `yt:${id}`,
  kind: 'youtube',
  source: id,
  title: id,
  postId: '1',
  start: 0,
});

describe('TitleLoader', () => {
  const store = new Map<string, unknown>();
  const request = vi.fn<typeof GM.xmlHttpRequest>();

  beforeEach(() => {
    vi.useFakeTimers();
    store.clear();
    request.mockReset();
    vi.stubGlobal('GM', {
      getValue: async (key: string, fallback: unknown) => store.get(key) ?? fallback,
      setValue: async (key: string, value: unknown) => store.set(key, value),
      xmlHttpRequest: request,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function load(tracks: Track[]): Promise<void> {
    const loader = new TitleLoader(() => {});
    await loader.init();
    tracks.forEach((track) => loader.request(track));
    await vi.runAllTimersAsync();
  }

  it('keeps titles for the next visit', async () => {
    request.mockImplementation(({ onload }) => onload({ status: 200, responseText: '{"title":"Song"}' }));
    await load([track('a')]);

    const again = track('a');
    await load([again]);
    expect(again.title).toBe('Song');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('loads the remaining titles when requests fail', async () => {
    const tracks = Array.from({ length: 12 }, (_, index) => track(`video${index}`));
    request.mockImplementation(({ url, onload, onerror, ontimeout }) => {
      if (url.endsWith('video11')) onload({ status: 200, responseText: '{"title":"Last"}' });
      else if (url.endsWith('video0')) onload({ status: 200, responseText: 'no JSON' });
      else if (url.endsWith('video1')) ontimeout();
      else onerror();
    });
    await load(tracks);
    expect(tracks.map(({ title }) => title)).toEqual([...tracks.slice(0, -1).map(({ source }) => source), 'Last']);
  });
});
