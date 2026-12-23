import type { Track } from './types';

const CACHE_KEY = 'titles';
const CACHE_LIMIT = 3000;
const PARALLEL_REQUESTS = 4;

/** Loads video titles from YouTube and keeps them across visits. */
export class TitleLoader {
  private readonly queue: Track[] = [];
  private cache: Record<string, string> = {};
  private active = 0;
  private saveTimer = 0;

  constructor(private readonly onTitle: (track: Track) => void) {}

  async init(): Promise<void> {
    this.cache = await GM.getValue<Record<string, string>>(CACHE_KEY, {});
  }

  request(track: Track): void {
    if (track.kind !== 'youtube' && track.kind !== 'youtube-playlist') return;
    const cached = this.cache[track.id];
    if (cached) {
      this.apply(track, cached);
      return;
    }
    this.queue.push(track);
    this.work();
  }

  private work(): void {
    while (this.active < PARALLEL_REQUESTS) {
      const track = this.queue.shift();
      if (!track) return;
      this.active += 1;
      void this.fetchTitle(track).then((title) => {
        this.active -= 1;
        if (title) {
          this.cache[track.id] = title;
          this.apply(track, title);
          this.scheduleSave();
        }
        this.work();
      });
    }
  }

  private apply(track: Track, title: string): void {
    track.title = title;
    this.onTitle(track);
  }

  private fetchTitle(track: Track): Promise<string | null> {
    const page = track.kind === 'youtube' ? `watch?v=${track.source}` : `playlist?list=${track.source}`;
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/${page}`)}`;
    return new Promise((resolve) => {
      GM.xmlHttpRequest({
        method: 'GET',
        url,
        anonymous: true,
        timeout: 15_000,
        onload: ({ status, responseText }) => {
          try {
            resolve(status === 200 ? (JSON.parse(responseText) as { title: string }).title : null);
          } catch {
            resolve(null);
          }
        },
        onerror: () => resolve(null),
        ontimeout: () => resolve(null),
      });
    });
  }

  private scheduleSave(): void {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      const entries = Object.entries(this.cache).slice(-CACHE_LIMIT);
      void GM.setValue(CACHE_KEY, Object.fromEntries(entries));
    }, 1000);
  }
}
