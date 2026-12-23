// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { findMusicLinks, findSounds, parsePost, parseStart, parseYouTubeUrl } from '../src/parser';

function post(message: string, file = ''): Element {
  const node = document.createElement('div');
  node.className = 'post reply';
  node.id = 'p123';
  node.innerHTML = `${file}<blockquote class="postMessage">${message}</blockquote>`;
  return node;
}

describe('parseYouTubeUrl', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://m.youtube.com/watch?list=PL123&v=dQw4w9WgXcQ',
    'youtu.be/dQw4w9WgXcQ?si=abc',
    'https://youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/live/dQw4w9WgXcQ',
  ])('reads the video from %s', (url) => {
    expect(parseYouTubeUrl(url)).toMatchObject({ kind: 'youtube', source: 'dQw4w9WgXcQ' });
  });

  it('reads playlists', () => {
    expect(parseYouTubeUrl('https://www.youtube.com/playlist?list=PL123')).toMatchObject({
      kind: 'youtube-playlist',
      source: 'PL123',
    });
  });

  it('ignores incomplete video IDs', () => {
    expect(parseYouTubeUrl('https://youtube.com/watch?v=zHamgwlQ1y')).toBeNull();
  });
});

describe('parseStart', () => {
  it.each([
    ['90', 90],
    ['90s', 90],
    ['1h2m3s', 3723],
    ['2m', 120],
    ['abc', 0],
    [null, 0],
  ])('%s', (value, seconds) => {
    expect(parseStart(value)).toBe(seconds);
  });
});

describe('findSounds', () => {
  it('decodes the URL and keeps the name', () => {
    expect(findSounds('My song[sound=files.catbox.moe%2Fabc.mp3].png')).toMatchObject([
      { source: 'https://files.catbox.moe/abc.mp3', title: 'My song' },
    ]);
  });

  it('ignores hosts that are not allowed', () => {
    expect(findSounds('x[sound=evilcatbox.moe%2Fa.mp3].png')).toEqual([]);
  });
});

describe('findMusicLinks', () => {
  it('finds Vocaroo and YouTube links in the order of the text', () => {
    const text = 'https://voca.ro/12WqtjLnpj6g https://youtu.be/dQw4w9WgXcQ vocaroo.com/embed/1de8yA3LNe77?autoplay=0';
    expect(findMusicLinks(text)).toMatchObject([
      { kind: 'vocaroo', source: '12WqtjLnpj6g' },
      { kind: 'youtube', source: 'dQw4w9WgXcQ' },
      { kind: 'vocaroo', source: '1de8yA3LNe77' },
    ]);
  });

  it('ignores other Vocaroo pages', () => {
    expect(findMusicLinks('https://vocaroo.com/upload https://vocaroo.com/')).toEqual([]);
  });
});

describe('parsePost', () => {
  it('joins links that 4chan split with <wbr>', () => {
    const tracks = parsePost(
      post('a<br>https://www.youtube.com/watch?v=aJo<wbr>_3B5-1uk<br>https://youtu.be/dQw4w9WgXcQ'),
    );
    expect(tracks.map(({ source }) => source)).toEqual(['aJo_3B5-1uk', 'dQw4w9WgXcQ']);
  });

  it('reads links whose text was replaced by the video title', () => {
    const tracks = parsePost(post('<a href="https://youtu.be/dQw4w9WgXcQ">Some title</a> (embed)'));
    expect(tracks).toMatchObject([{ source: 'dQw4w9WgXcQ', postId: '123' }]);
  });

  it('reads the full filename that 4chan-neXT provides', () => {
    const file =
      '<div class="fileText"><span class="file-info"><a href="#"><span class="fnfull">A[sound=files.catbox.moe%2Fa.mp3].png</span></a></span></div>';
    expect(parsePost(post('', file))).toMatchObject([{ kind: 'sound', title: 'A' }]);
  });
});
