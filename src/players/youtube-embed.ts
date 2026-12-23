/** Runs inside the embedded YouTube player, because the 4chan page cannot style a page of another site. */

// Ads, errors, captions and notices stay visible at all times.
const ALWAYS_VISIBLE = [
  '.html5-video-container',
  '.video-ads',
  '.ytp-caption-window-container',
  '.ytp-cued-thumbnail-overlay',
  '.ytp-error',
  '.ytp-paid-content-overlay',
  '.ytp-spinner',
  '.ytp-unmute',
].join(', ');

const CONTROLS = `#player-controls, .html5-video-player > :not(${ALWAYS_VISIBLE})`;

/** True in the players that ChanTunes opened itself; other embeds on the web are left alone. */
export function isEmbed(): boolean {
  const params = new URLSearchParams(location.search);
  return location.hostname === 'www.youtube-nocookie.com' && params.get('origin') === 'https://boards.4chan.org';
}

export function hideControlsUntilHover(): void {
  const style = document.createElement('style');
  style.textContent = `html:not(:hover) :is(${CONTROLS}) { opacity: 0 !important; }`;
  document.documentElement.append(style);
}
