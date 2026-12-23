import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const { version, description } = JSON.parse(await readFile('package.json', 'utf8'));
const published = 'https://raw.githubusercontent.com/Zonk-Bonk/chantunes/main/dist';
const logo = await readFile('logo.svg', 'base64');

const header = `// ==UserScript==
// @name         ChanTunes
// @namespace    https://github.com/Zonk-Bonk/ChanTunes
// @version      ${version}
// @description  ${description}
// @icon         data:image/svg+xml;base64,${logo}
// @match        https://boards.4chan.org/*/thread/*
// @match        https://www.youtube-nocookie.com/embed/*
// @match        https://vocaroo.com/embed/*
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @connect      www.youtube.com
// @run-at       document-start
// @updateURL    ${published}/chantunes.meta.js
// @downloadURL  ${published}/chantunes.user.js
// ==/UserScript==
`;

await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  format: 'iife',
  target: 'firefox115',
  charset: 'utf8',
  banner: { js: header },
  outfile: 'dist/chantunes.user.js',
});
await writeFile('dist/chantunes.meta.js', header);
