const PATHS = {
  music: 'M9 3v10.55A4 4 0 1 0 11 17V7h8v6.55A4 4 0 1 0 21 17V3z',
  play: 'M7 4v16l13-8z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  previous: 'M5 5h2.5v14H5zM20 5v14L9 12z',
  next: 'M16.5 5H19v14h-2.5zM4 5v14l11-7z',
  shuffle:
    'M16 3l5 4-5 4V8h-2.2L6.6 18H2v-2h3.6L12.8 6H16zM2 6h4.6l2.1 2.9-1.3 1.7L5.6 8H2zM16 13l5 4-5 4v-3h-3.2l-2.2-3 1.3-1.7L13.8 16H16z',
  repeat: 'M17 2l5 4-5 4V7H6v5H4V5h13zM7 22l-5-4 5-4v3h11v-5h2v7H7z',
  follow:
    'M11 1h2v3.1A8 8 0 0 1 19.9 11H23v2h-3.1A8 8 0 0 1 13 19.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  collapse: 'M4 11h16v2H4z',
  expand: 'M4 5h16v14H4zm2 4v8h12V9z',
  close: 'M5.6 4.2L12 10.6l6.4-6.4 1.4 1.4L13.4 12l6.4 6.4-1.4 1.4L12 13.4l-6.4 6.4-1.4-1.4L10.6 12 4.2 5.6z',
  volume: 'M3 9v6h4l5 5V4L7 9zM14 8.5a4 4 0 0 1 0 7zM14 3.2a9 9 0 0 1 0 17.6v-2.1a7 7 0 0 0 0-13.4z',
} as const;

export type IconName = keyof typeof PATHS;

const SVG = 'http://www.w3.org/2000/svg';

export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
