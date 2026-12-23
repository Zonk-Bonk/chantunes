import type { Track } from './types';

export type RepeatMode = 'all' | 'one' | 'none';

export class Playlist {
  readonly tracks: Track[] = [];
  current: Track | null = null;
  shuffle = false;
  repeat: RepeatMode = 'all';

  private readonly byId = new Map<string, Track>();
  private readonly failed = new Set<string>();
  private history: Track[] = [];

  /** Adds the tracks that are not in the playlist yet and returns them. */
  add(tracks: Track[]): Track[] {
    const added: Track[] = [];
    for (const track of tracks) {
      if (this.byId.has(track.id)) continue;
      this.byId.set(track.id, track);
      this.tracks.push(track);
      added.push(track);
    }
    return added;
  }

  get(id: string): Track | undefined {
    return this.byId.get(id);
  }

  select(track: Track): void {
    if (this.current && this.current !== track) this.history.push(this.current);
    this.current = track;
  }

  markFailed(track: Track): void {
    this.failed.add(track.id);
  }

  markPlayable(track: Track): void {
    this.failed.delete(track.id);
  }

  /** The track to play next. `automatic` is true when the current track ended by itself. */
  next(automatic = false): Track | null {
    if (automatic && this.repeat === 'one' && this.current && !this.failed.has(this.current.id)) {
      return this.current;
    }
    const playable = this.tracks.filter((track) => !this.failed.has(track.id));
    if (this.shuffle) return this.nextShuffled(playable);

    const index = this.current ? this.tracks.indexOf(this.current) : -1;
    const following = playable.find((track) => this.tracks.indexOf(track) > index);
    if (following) return following;
    return automatic && this.repeat === 'none' ? null : (playable[0] ?? null);
  }

  previous(): Track | null {
    const last = this.history.pop();
    if (last) {
      // Clearing the current track keeps select() from adding it to the history again.
      this.current = null;
      return last;
    }
    const index = this.current ? this.tracks.indexOf(this.current) : 0;
    return this.tracks[index - 1] ?? this.tracks.at(-1) ?? null;
  }

  private nextShuffled(playable: Track[]): Track | null {
    const played = new Set([...this.history, this.current]);
    let candidates = playable.filter((track) => !played.has(track));
    if (!candidates.length) {
      this.history = [];
      candidates = playable.filter((track) => track !== this.current);
    }
    return candidates[Math.floor(Math.random() * candidates.length)] ?? playable[0] ?? null;
  }
}
