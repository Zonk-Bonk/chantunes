import { beforeEach, describe, expect, it } from 'vitest';
import { Playlist } from '../src/playlist';
import type { RepeatMode } from '../src/settings';
import type { Track } from '../src/types';

const track = (id: string): Track => ({ id, kind: 'youtube', source: id, title: id, postId: '1', start: 0 });

describe('Playlist', () => {
  let playlist: Playlist;
  let modes: { shuffle: boolean; repeat: RepeatMode };
  const [a, b, c] = [track('a'), track('b'), track('c')];

  beforeEach(() => {
    modes = { shuffle: false, repeat: 'all' };
    playlist = new Playlist(modes);
    playlist.add([a, b, c]);
  });

  it('adds every track once', () => {
    expect(playlist.add([track('a'), track('d')]).map(({ id }) => id)).toEqual(['d']);
  });

  it('wraps around, unless repeat is off', () => {
    playlist.select(c);
    expect(playlist.next(true)).toBe(a);
    modes.repeat = 'none';
    expect(playlist.next(true)).toBeNull();
    expect(playlist.next()).toBe(a);
  });

  it('skips failed tracks and stops when all have failed', () => {
    modes.repeat = 'one';
    playlist.select(a);
    playlist.markFailed(a);
    playlist.markFailed(b);
    expect(playlist.next(true)).toBe(c);
    playlist.markFailed(c);
    expect(playlist.next(true)).toBeNull();
  });

  it('plays every track once per shuffle round', () => {
    modes.shuffle = true;
    const seen = new Set<string>();
    for (let i = 0; i < 3; i += 1) {
      const next = playlist.next()!;
      playlist.select(next);
      seen.add(next.id);
    }
    expect(seen.size).toBe(3);
  });

  it('goes back through the history', () => {
    playlist.select(a);
    playlist.select(c);
    expect(playlist.previous()).toBe(a);
  });

  it('stops after one shuffle round when repeat is off', () => {
    modes.shuffle = true;
    modes.repeat = 'none';
    for (const track of [a, b, c]) playlist.select(track);
    expect(playlist.next(true)).toBeNull();
    expect(playlist.next()).not.toBeNull();
  });

  it('skips failed tracks when going back', () => {
    playlist.select(a);
    playlist.select(b);
    playlist.markFailed(b);
    playlist.select(c);
    expect(playlist.previous()).toBe(a);
  });
});
