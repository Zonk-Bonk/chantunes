import type { Settings } from './settings';
import type { Track } from './types';

export class Playlist {
  readonly tracks: Track[] = [];
  current: Track | null = null;

  private readonly ids = new Set<string>();
  private readonly failed = new Set<Track>();
  private history: Track[] = [];

  constructor(private readonly modes: Pick<Settings, 'shuffle' | 'repeat'>) {}

  /** Adds the tracks that are not in the playlist yet and returns them. */
  add(tracks: Track[]): Track[] {
    const added: Track[] = [];
    for (const track of tracks) {
      if (this.ids.has(track.id)) continue;
      this.ids.add(track.id);
      this.tracks.push(track);
      added.push(track);
    }
    return added;
  }

  select(track: Track): void {
    if (this.current && this.current !== track) this.history.push(this.current);
    this.current = track;
  }

  markFailed(track: Track): void {
    this.failed.add(track);
  }

  markPlayable(track: Track): void {
    this.failed.delete(track);
  }

  /** The track to play next. `automatic` is true when the current track ended by itself. */
  next(automatic = false): Track | null {
    const { repeat, shuffle } = this.modes;
    if (automatic && repeat === 'one' && this.current && this.isPlayable(this.current)) return this.current;

    const mayRestart = !automatic || repeat !== 'none';
    if (shuffle) return this.nextShuffled(mayRestart);

    const following = this.tracks.slice(this.currentIndex + 1).find(this.isPlayable);
    return following ?? (mayRestart ? this.tracks.find(this.isPlayable) : null) ?? null;
  }

  previous(): Track | null {
    const last = this.history.findLastIndex(this.isPlayable);
    if (last >= 0) {
      const [track = null] = this.history.splice(last);
      // Clearing the current track keeps select() from adding it to the history again.
      this.current = null;
      return track;
    }
    const preceding = this.tracks.slice(0, Math.max(0, this.currentIndex)).findLast(this.isPlayable);
    return preceding ?? this.tracks.findLast(this.isPlayable) ?? null;
  }

  private get currentIndex(): number {
    return this.current ? this.tracks.indexOf(this.current) : -1;
  }

  private readonly isPlayable = (track: Track): boolean => !this.failed.has(track);

  private nextShuffled(mayRestart: boolean): Track | null {
    const playable = this.tracks.filter(this.isPlayable);
    const played = new Set([...this.history, this.current]);
    let candidates = playable.filter((track) => !played.has(track));
    if (!candidates.length) {
      if (!mayRestart) return null;
      this.history = [];
      candidates = playable.filter((track) => track !== this.current);
    }
    return candidates[Math.floor(Math.random() * candidates.length)] ?? playable[0] ?? null;
  }
}
