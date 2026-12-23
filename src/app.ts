import { INLINED, parsePost } from './parser';
import { SoundPlayer } from './players/sound';
import { VocarooPlayer } from './players/vocaroo';
import { YouTubePlayer } from './players/youtube';
import { Playlist } from './playlist';
import type { Settings } from './settings';
import { TitleLoader } from './titles';
import type { Player, PlayerEvents, Track } from './types';
import { PlayerWindow } from './ui/window';

export class App {
  private readonly playlist: Playlist;
  private readonly titles = new TitleLoader((track) => {
    this.window.updateTitle(track, track === this.playlist.current);
  });
  private readonly window: PlayerWindow;
  private readonly players: Record<Track['kind'], Player>;
  private active: Player | null = null;
  private playing = false;
  private titlesRequested = false;

  constructor(private readonly settings: Settings) {
    this.playlist = new Playlist(settings);
    this.window = new PlayerWindow(settings, {
      onSelect: (track) => this.play(track),
      onPlayPause: () => this.togglePlay(),
      onNext: () => this.play(this.playlist.next()),
      onPrevious: () => this.play(this.playlist.previous()),
      onSeek: (seconds) => this.active?.seek(seconds),
      onVolume: (volume) => this.setVolume(volume),
      onClose: () => this.close(),
    });

    const events: PlayerEvents = {
      onPlaying: (playing) => {
        this.playing = playing;
        this.window.setPlaying(playing);
      },
      onProgress: (current, duration) => this.window.setProgress(current, duration),
      onEnded: () => this.advance(),
      onError: (message) => this.skipFailed(message),
    };
    const youtube = new YouTubePlayer(events);
    this.players = {
      sound: new SoundPlayer(events),
      vocaroo: new VocarooPlayer(events),
      youtube,
      'youtube-playlist': youtube,
    };
    this.setVolume(settings.volume);
  }

  async start(): Promise<void> {
    await this.titles.init();
    this.scan(document.querySelectorAll('.thread .post'));

    const thread = document.querySelector('.thread') ?? document.body;
    new MutationObserver((mutations) => {
      const added = mutations.flatMap((mutation) => [...mutation.addedNodes]);
      for (const node of added) {
        if (!(node instanceof Element)) continue;
        this.scan(node.matches('.post') ? [node] : node.querySelectorAll('.post'));
      }
    }).observe(thread, { childList: true, subtree: true });
  }

  toggle(): void {
    if (this.window.isOpen) {
      this.close();
      return;
    }
    this.window.open();
    // Titles are loaded once the player is used, so threads that are only read cause no requests.
    if (!this.titlesRequested) {
      this.titlesRequested = true;
      this.playlist.tracks.forEach((track) => this.titles.request(track));
    }
  }

  private close(): void {
    this.active?.unload();
    this.active = null;
    this.playlist.current = null;
    this.playing = false;
    this.window.clearTrack();
    this.window.showMessage('');
    this.window.close();
  }

  private scan(posts: Iterable<Element>): void {
    const ownPosts = [...posts].filter((post) => !post.closest(INLINED));
    const added = this.playlist.add(ownPosts.flatMap(parsePost));
    this.window.addTracks(added);
    if (this.titlesRequested) added.forEach((track) => this.titles.request(track));
  }

  private play(track: Track | null, message = ''): void {
    if (!track) return;
    const player = this.players[track.kind];
    if (this.active !== player) this.active?.unload();
    this.active = player;
    if (this.settings.follow && track !== this.playlist.current) this.showPost(track);
    this.playlist.select(track);
    this.playlist.markPlayable(track);
    this.window.showMessage(message);
    this.window.showTrack(track, player.element);
    player.load(track);
  }

  /** Jumps like a click on the post number, without adding an entry to the browser history. */
  private showPost(track: Track): void {
    location.replace(new URL(`#p${track.postId}`, location.href));
  }

  private togglePlay(): void {
    if (!this.active) {
      this.play(this.playlist.next());
    } else if (this.playing) {
      this.active.pause();
    } else {
      this.active.play();
    }
  }

  private advance(message = ''): void {
    const next = this.playlist.next(true);
    if (next) {
      this.play(next, message);
      return;
    }
    this.playing = false;
    this.window.setPlaying(false);
    if (message) this.window.showMessage(message);
  }

  private skipFailed(reason: string): void {
    const track = this.playlist.current;
    if (!track) return;
    this.playlist.markFailed(track);
    this.window.markFailed(track);
    this.advance(`Skipped "${track.title}": ${reason}`);
  }

  private setVolume(volume: number): void {
    new Set(Object.values(this.players)).forEach((player) => player.setVolume(volume));
  }
}
