import type { Track } from './types';

const SOUND_TAG = /(.*?)[[({](?:audio|sound)[ =:|$](.*?)[\])}]/gi;
const YOUTUBE_URL = /(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s<>"']+/gi;
const VIDEO_ID = /^[\w-]{11}$/;

// Files are fetched from these hosts without asking, so the list is limited to known file hosts.
const ALLOWED_HOSTS = ['4cdn.org', 'catbox.moe', 'dmca.gripe', 'lewd.se', 'pomf.cat', 'zz.ht', 'zz.fo'];

type ParsedTrack = Pick<Track, 'id' | 'kind' | 'source' | 'title' | 'start'>;

/** Parses `90`, `90s` and `1h2m3s` into seconds. */
export function parseStart(value: string | null): number {
  const match = value?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!match) return 0;
  const [, hours = '0', minutes = '0', seconds = '0'] = match;
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

export function parseYouTubeUrl(text: string): ParsedTrack | null {
  let url: URL;
  try {
    url = new URL(/^https?:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }

  const [first = '', second = ''] = url.pathname.split('/').filter(Boolean);
  const pathId = ['shorts', 'embed', 'live', 'v'].includes(first) ? second : '';
  const candidate = url.hostname.endsWith('youtu.be') ? first : (url.searchParams.get('v') ?? pathId);
  const videoId = candidate.slice(0, 11);

  if (VIDEO_ID.test(videoId) && videoId !== 'videoseries') {
    const start = parseStart(url.searchParams.get('t') ?? url.searchParams.get('start'));
    return { id: `yt:${videoId}`, kind: 'youtube', source: videoId, title: `YouTube: ${videoId}`, start };
  }

  const list = url.searchParams.get('list')?.match(/^[\w-]+/)?.[0];
  if (list) {
    return { id: `ytl:${list}`, kind: 'youtube-playlist', source: list, title: 'YouTube playlist', start: 0 };
  }
  return null;
}

export function findYouTubeLinks(text: string): ParsedTrack[] {
  return [...text.matchAll(YOUTUBE_URL)].flatMap(([url]) => parseYouTubeUrl(url) ?? []);
}

export function isAllowedHost(hostname: string): boolean {
  return ALLOWED_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

export function findSounds(filename: string): ParsedTrack[] {
  return [...filename.matchAll(SOUND_TAG)].flatMap(([, name = '', encoded = '']) => {
    try {
      const decoded = decodeURIComponent(encoded);
      const url = new URL(/^https?:\/\//i.test(decoded) ? decoded : `https://${decoded.replace(/^\/\//, '')}`);
      url.protocol = 'https:';
      if (!isAllowedHost(url.hostname)) return [];
      const title = name.trim() || url.pathname.split('/').pop() || url.hostname;
      return [{ id: `sound:${url.href}`, kind: 'sound' as const, source: url.href, title, start: 0 }];
    } catch {
      return [];
    }
  });
}

/**
 * Returns the text of a post with links written out in full.
 * 4chan splits long URLs with <wbr>, and 4chan-neXT replaces link text with video titles.
 */
export function readMessage(node: Node): string {
  let text = '';
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      text += child.nodeValue ?? '';
    } else if (child instanceof HTMLBRElement) {
      text += '\n';
    } else if (child instanceof HTMLAnchorElement && /youtu\.?be/i.test(child.href)) {
      text += `\n${child.href}\n`;
    } else if (child instanceof HTMLElement && !child.matches('.inline, .inlined, iframe')) {
      text += readMessage(child);
    }
  }
  return text;
}

function readFilename(post: Element): string {
  const full = post.querySelector('.fileText .fnfull')?.textContent;
  if (full) return full;
  const link = post.querySelector<HTMLAnchorElement>('.fileText > a, .fileText .file-info > a');
  return post.querySelector<HTMLElement>('.fileText')?.title || link?.title || link?.textContent || '';
}

export function parsePost(post: Element): Track[] {
  const postId = post.id.replace(/^p/, '');
  const thumb = post.querySelector<HTMLAnchorElement>('a.fileThumb');
  const image = /\.(?:webm|mp4)$/i.test(thumb?.href ?? '') ? thumb?.querySelector('img')?.src : thumb?.href;
  const message = post.querySelector('.postMessage');

  return [
    ...findSounds(readFilename(post)).map((sound) => ({ ...sound, postId, image })),
    ...(message ? findYouTubeLinks(readMessage(message)) : []).map((video) => ({ ...video, postId })),
  ];
}
