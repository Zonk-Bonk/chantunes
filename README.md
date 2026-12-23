# <img src="logo.svg" alt="" width="40" align="top" /> ChanTunes

A userscript that turns 4chan threads into a playlist. It collects the music from a thread and plays it in a small window.

- YouTube links from all posts: videos, shorts, live streams and playlists
- Vocaroo recordings
- Sound posts: files named `title[sound=files.catbox.moe%2Fabc.mp3].png`
- New posts are added while the thread is open
- Shuffle, repeat, seeking and volume
- Follow mode: the page jumps to the post of each new track
- YouTube's own controls appear only while the mouse is over the video
- The close button stops the music and removes the window; after reopening, Play continues at the same position

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install [chantunes.user.js](https://raw.githubusercontent.com/Zonk-Bonk/chantunes/main/dist/chantunes.user.js).

With [4chan-neXT](https://github.com/cercos/4chan-neXT) or 4chan X, a music note appears in the header. Without them, a [Music] link appears next to [Settings] at the top and bottom of the page.

The script also runs inside the players it embeds: on `www.youtube-nocookie.com` to hide YouTube's controls until the mouse is over the video, and on `vocaroo.com` to control the recording.

Videos whose owners do not allow embedding are marked in the playlist and skipped. Sounds are only loaded from known file hosts, listed in [src/parser.ts](src/parser.ts).

## Development

```sh
npm install
npm test
npm run typecheck
npm run build   # writes dist/chantunes.user.js
```

Installed scripts update from `dist/` on `main`. To publish an update, raise the version in `package.json`, build and push.

## Credits

Inspired by [4chan sounds player](https://github.com/rcc11/4chan-sounds-player) by RCC. Released under [CC0 1.0](LICENSE).
