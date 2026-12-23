/** Delivers a message from the embedded YouTube player. `opened` counts the videos opened so far. */
export function sendFromYouTube(event: string, info: unknown, opened = 1): void {
  window.dispatchEvent(
    new MessageEvent('message', {
      origin: 'https://www.youtube-nocookie.com',
      data: JSON.stringify({ event, info, id: `chantunes-${opened}` }),
    }),
  );
}
