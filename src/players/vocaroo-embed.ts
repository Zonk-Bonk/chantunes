/**
 * Runs inside the embedded Vocaroo player and connects it to the ChanTunes window on the 4chan page.
 * Vocaroo serves recordings only to its own pages, so the audio has to stay in its player.
 */

const PAGE_ORIGIN = 'https://boards.4chan.org';
const FRAME_NAME = /^#(chantunes-\d+)$/;

export type RecordingEvent =
  | { type: 'ready' | 'ended' | 'error' }
  | { type: 'playing'; playing: boolean }
  | { type: 'progress'; current: number; duration: number };

export type RecordingCommand = { type: 'play' | 'pause' } | { type: 'seek' | 'volume'; value: number };

export type RecordingMessage<T> = T & { frame: string };

/** True in the players that ChanTunes opened itself; other embeds on the web are left alone. */
export function isRecordingEmbed(): boolean {
  return location.hostname === 'vocaroo.com' && FRAME_NAME.test(location.hash);
}

export function connectRecording(): void {
  const frame = location.hash.slice(1);
  const observer = new MutationObserver(connectAudio);
  function connectAudio(): void {
    const audio = document.querySelector('audio');
    if (!audio) return;
    observer.disconnect();
    connect(audio, frame);
  }
  observer.observe(document, { childList: true, subtree: true });
  connectAudio();
}

function connect(audio: HTMLAudioElement, frame: string): void {
  const send = (event: RecordingEvent) => window.parent.postMessage({ ...event, frame }, PAGE_ORIGIN);

  window.addEventListener('message', ({ origin, data }: MessageEvent<RecordingMessage<RecordingCommand>>) => {
    if (origin !== PAGE_ORIGIN || data?.frame !== frame) return;
    if (data.type === 'play') audio.play().catch(() => send({ type: 'playing', playing: false }));
    if (data.type === 'pause') audio.pause();
    if (data.type === 'seek') audio.currentTime = data.value;
    if (data.type === 'volume') audio.volume = data.value;
  });

  audio.addEventListener('play', () => send({ type: 'playing', playing: true }));
  // Vocaroo's player reloads the audio after a connection problem, which stops it without a pause event.
  for (const type of ['pause', 'emptied'])
    audio.addEventListener(type, () => send({ type: 'playing', playing: false }));
  audio.addEventListener('ended', () => send({ type: 'ended' }));
  audio.addEventListener('timeupdate', () => {
    send({ type: 'progress', current: audio.currentTime, duration: audio.duration || 0 });
  });
  // Vocaroo's player retries after connection problems on its own.
  const reportMissing = () => {
    if (audio.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) send({ type: 'error' });
  };
  audio.addEventListener('error', reportMissing);
  reportMissing();
  send({ type: 'ready' });
}
