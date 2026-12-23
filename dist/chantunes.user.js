// ==UserScript==
// @name         ChanTunes
// @namespace    https://github.com/Zonk-Bonk/ChanTunes
// @version      0.5.0
// @description  Userscript that plays the music linked in 4chan threads, with a button in the 4chan-neXT header.
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg2NCA2NCkgc2NhbGUoMS44NSkiPjxwYXRoIHRyYW5zZm9ybT0icm90YXRlKDQ1KSIgZmlsbD0iIzNCOUU0NCIgZD0iTTAtMkMtNS04LTE1LTEzLTE1LTIzQy0xNS0zMC0xMS0zNC03LTM0Qy0zLTM0LTEtMzEgMC0yNkMxLTMxIDMtMzQgNy0zNEMxMS0zNCAxNS0zMCAxNS0yM0MxNS0xMyA1LTggMC0yWiIvPjxwYXRoIHRyYW5zZm9ybT0icm90YXRlKDEzNSkiIGZpbGw9IiM1RTM4OUUiIGQ9Ik0wLTJDLTUtOC0xNS0xMy0xNS0yM0MtMTUtMzAtMTEtMzQtNy0zNEMtMy0zNC0xLTMxIDAtMjZDMS0zMSAzLTM0IDctMzRDMTEtMzQgMTUtMzAgMTUtMjNDMTUtMTMgNS04IDAtMloiLz48cGF0aCB0cmFuc2Zvcm09InJvdGF0ZSgyMjUpIiBmaWxsPSIjM0I5RTQ0IiBkPSJNMC0yQy01LTgtMTUtMTMtMTUtMjNDLTE1LTMwLTExLTM0LTctMzRDLTMtMzQtMS0zMSAwLTI2QzEtMzEgMy0zNCA3LTM0QzExLTM0IDE1LTMwIDE1LTIzQzE1LTEzIDUtOCAwLTJaIi8+PHBhdGggdHJhbnNmb3JtPSJyb3RhdGUoMzE1KSIgZmlsbD0iIzVFMzg5RSIgZD0iTTAtMkMtNS04LTE1LTEzLTE1LTIzQy0xNS0zMC0xMS0zNC03LTM0Qy0zLTM0LTEtMzEgMC0yNkMxLTMxIDMtMzQgNy0zNEMxMS0zNCAxNS0zMCAxNS0yM0MxNS0xMyA1LTggMC0yWiIvPjwvZz48ZyBmaWxsPSIjZmZmIiBzdHJva2U9IiMzYjI2NTYiIHN0cm9rZS13aWR0aD0iMTIiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHBhaW50LW9yZGVyPSJzdHJva2UiPjxwYXRoIGQ9Ik01OCAyMmgxMGMyIDE0IDIyIDE4IDIyIDM3IDAgNy0zIDEzLTcgMTcgMS0xNC02LTIwLTE1LTIzdjMyYzAgOS04IDE1LTE3IDE1LTggMC0xNC00LTE0LTExIDAtOCA4LTE0IDE3LTE0IDEuNSAwIDMgMCA0IC41eiIvPjwvZz48L3N2Zz4K
// @match        https://boards.4chan.org/*/thread/*
// @match        https://www.youtube-nocookie.com/embed/*
// @match        https://vocaroo.com/embed/*
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @connect      www.youtube.com
// @run-at       document-start
// @updateURL    https://raw.githubusercontent.com/Zonk-Bonk/chantunes/main/dist/chantunes.meta.js
// @downloadURL  https://raw.githubusercontent.com/Zonk-Bonk/chantunes/main/dist/chantunes.user.js
// ==/UserScript==

"use strict";
(() => {
  // src/parser.ts
  var SOUND_TAG = /(.*?)[[({](?:audio|sound)[ =:|$](.*?)[\])}]/gi;
  var MUSIC_URL = /(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be|vocaroo\.com|voca\.ro)\/[^\s<>"']+/i;
  var MUSIC_URLS = new RegExp(MUSIC_URL, "gi");
  var VOCAROO_URL = /(?:vocaroo\.com|voca\.ro)\/(?:(?:embed|i)\/)?(\w{10,12})\b/i;
  var VIDEO_ID = /^[\w-]{11}$/;
  var ALLOWED_HOSTS = ["4cdn.org", "catbox.moe", "dmca.gripe", "lewd.se", "pomf.cat", "zz.ht", "zz.fo"];
  var INLINED = ".inline, .inlined";
  function parseStart(value) {
    const match = value?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    if (!match) return 0;
    const [, hours = "0", minutes = "0", seconds = "0"] = match;
    return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  }
  function parseYouTubeUrl(text) {
    let url;
    try {
      url = new URL(/^https?:/i.test(text) ? text : `https://${text}`);
    } catch {
      return null;
    }
    const [first = "", second = ""] = url.pathname.split("/").filter(Boolean);
    const pathId = ["shorts", "embed", "live", "v"].includes(first) ? second : "";
    const candidate = url.hostname.endsWith("youtu.be") ? first : url.searchParams.get("v") ?? pathId;
    const videoId = candidate.slice(0, 11);
    if (VIDEO_ID.test(videoId) && videoId !== "videoseries") {
      const start = parseStart(url.searchParams.get("t") ?? url.searchParams.get("start"));
      return { id: `yt:${videoId}`, kind: "youtube", source: videoId, title: `YouTube: ${videoId}`, start };
    }
    const list = url.searchParams.get("list")?.match(/^[\w-]+/)?.[0];
    if (list) {
      return { id: `ytl:${list}`, kind: "youtube-playlist", source: list, title: "YouTube playlist", start: 0 };
    }
    return null;
  }
  function parseVocarooUrl(url) {
    const id = url.match(VOCAROO_URL)?.[1];
    return id ? { id: `vocaroo:${id}`, kind: "vocaroo", source: id, title: `Vocaroo: ${id}`, start: 0 } : null;
  }
  function findMusicLinks(text) {
    return [...text.matchAll(MUSIC_URLS)].flatMap(([url]) => parseVocarooUrl(url) ?? parseYouTubeUrl(url) ?? []);
  }
  function isAllowedHost(hostname) {
    return ALLOWED_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
  }
  function findSounds(filename) {
    return [...filename.matchAll(SOUND_TAG)].flatMap(([, name = "", encoded = ""]) => {
      try {
        const decoded = decodeURIComponent(encoded);
        const url = new URL(/^https?:\/\//i.test(decoded) ? decoded : `https://${decoded.replace(/^\/\//, "")}`);
        url.protocol = "https:";
        if (!isAllowedHost(url.hostname)) return [];
        const title = name.trim() || url.pathname.split("/").pop() || url.hostname;
        return [{ id: `sound:${url.href}`, kind: "sound", source: url.href, title, start: 0 }];
      } catch {
        return [];
      }
    });
  }
  function readMessage(node) {
    let text = "";
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.nodeValue ?? "";
      } else if (child instanceof HTMLBRElement) {
        text += "\n";
      } else if (child instanceof HTMLAnchorElement && MUSIC_URL.test(child.href)) {
        text += `
${child.href}
`;
      } else if (child instanceof HTMLElement && !child.matches(`${INLINED}, iframe`)) {
        text += readMessage(child);
      }
    }
    return text;
  }
  function readFilename(post) {
    const full = post.querySelector(".fileText .fnfull")?.textContent;
    if (full) return full;
    const link = post.querySelector(".fileText > a, .fileText .file-info > a");
    return post.querySelector(".fileText")?.title || link?.title || link?.textContent || "";
  }
  function parsePost(post) {
    const postId = post.id.replace(/^p/, "");
    const thumb = post.querySelector("a.fileThumb");
    const image = /\.(?:webm|mp4)$/i.test(thumb?.href ?? "") ? thumb?.querySelector("img")?.src : thumb?.href;
    const message = post.querySelector(".postMessage");
    return [
      ...findSounds(readFilename(post)).map((sound) => ({ ...sound, postId, image })),
      ...(message ? findMusicLinks(readMessage(message)) : []).map((link) => ({ ...link, postId }))
    ];
  }

  // src/players/sound.ts
  var SoundPlayer = class {
    constructor(events) {
      this.events = events;
      this.element.className = "cover";
      this.image.alt = "";
      this.element.append(this.image);
      this.audio.addEventListener("play", () => events.onPlaying(true));
      this.audio.addEventListener("pause", () => events.onPlaying(false));
      this.audio.addEventListener("ended", () => events.onEnded());
      this.audio.addEventListener("timeupdate", () => {
        events.onProgress(this.audio.currentTime, this.audio.duration || 0);
      });
      this.audio.addEventListener("error", () => {
        if (this.audio.hasAttribute("src")) events.onError("The sound could not be loaded.");
      });
    }
    events;
    element = document.createElement("div");
    audio = new Audio();
    image = document.createElement("img");
    load(track, start) {
      this.image.hidden = !track.image;
      if (track.image) this.image.src = track.image;
      this.audio.src = track.source;
      this.audio.currentTime = start;
      this.play();
    }
    play() {
      this.audio.play().catch((error) => {
        if (error.name === "NotAllowedError") this.events.onPlaying(false);
      });
    }
    pause() {
      this.audio.pause();
    }
    seek(seconds) {
      this.audio.currentTime = seconds;
    }
    setVolume(volume) {
      this.audio.volume = volume;
    }
    unload() {
      this.audio.pause();
      this.audio.removeAttribute("src");
      this.audio.load();
      this.image.removeAttribute("src");
    }
  };

  // src/players/embed.ts
  var Embed = class {
    constructor(className, origin, onMessage) {
      this.origin = origin;
      this.element.className = className;
      window.addEventListener("message", ({ origin: origin2, data }) => {
        if (origin2 === this.origin && this.frame) onMessage(data);
      });
    }
    origin;
    element = document.createElement("div");
    frame = null;
    sequence = 0;
    /** Identifies the open frame, so that messages from closed frames are ignored. */
    get id() {
      return `chantunes-${this.sequence}`;
    }
    /** Replaces the open frame. `configure` sets the address and permissions before the frame starts to load. */
    open(configure) {
      this.close();
      this.sequence += 1;
      this.frame = document.createElement("iframe");
      configure(this.frame);
      this.element.append(this.frame);
    }
    close() {
      this.frame?.remove();
      this.frame = null;
    }
    post(message) {
      this.frame?.contentWindow?.postMessage(message, this.origin);
    }
  };

  // src/players/vocaroo.ts
  var ORIGIN = "https://vocaroo.com";
  var VocarooPlayer = class {
    constructor(events) {
      this.events = events;
    }
    events;
    embed = new Embed("recording", ORIGIN, (data) => {
      this.receive(data);
    });
    element = this.embed.element;
    volume = 1;
    start = 0;
    load(track, start) {
      this.start = start;
      this.embed.open((frame) => {
        frame.allow = "autoplay";
        frame.src = `${ORIGIN}/embed/${track.source}?autoplay=1#${this.embed.id}`;
      });
    }
    play() {
      this.send({ type: "play" });
    }
    pause() {
      this.send({ type: "pause" });
    }
    seek(seconds) {
      this.send({ type: "seek", value: seconds });
    }
    setVolume(volume) {
      this.volume = volume;
      this.send({ type: "volume", value: volume });
    }
    unload() {
      this.embed.close();
    }
    send(command) {
      this.embed.post({ ...command, frame: this.embed.id });
    }
    receive(message) {
      if (message?.frame !== this.embed.id) return;
      switch (message.type) {
        case "ready":
          this.setVolume(this.volume);
          if (this.start) this.seek(this.start);
          break;
        case "playing":
          this.events.onPlaying(message.playing);
          break;
        case "progress":
          this.events.onProgress(message.current, message.duration);
          break;
        case "ended":
          this.events.onEnded();
          break;
        case "error":
          this.events.onError("The recording was deleted or has expired.");
          break;
      }
    }
  };

  // src/players/youtube.ts
  var ORIGIN2 = "https://www.youtube-nocookie.com";
  var ERRORS = {
    100: "The video was removed or is private.",
    101: "The owner does not allow this video to be embedded.",
    150: "The owner does not allow this video to be embedded."
  };
  var YouTubePlayer = class {
    constructor(events) {
      this.events = events;
    }
    events;
    embed = new Embed("video", ORIGIN2, (data) => this.receive(data));
    element = this.embed.element;
    handshake = 0;
    volume = 1;
    state = -1;
    info = {};
    /** The video of a YouTube playlist that played last. */
    playlistVideo = "videoseries";
    load(track, start) {
      this.unload();
      const params = new URLSearchParams({
        enablejsapi: "1",
        autoplay: "1",
        playsinline: "1",
        rel: "0",
        origin: location.origin
      });
      if (start) params.set("start", String(Math.floor(start)));
      if (track.kind === "youtube-playlist") params.set("list", track.source);
      if (!start) this.playlistVideo = "videoseries";
      const path = track.kind === "youtube-playlist" ? this.playlistVideo : track.source;
      this.embed.open((frame) => {
        frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
        frame.allowFullscreen = true;
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.src = `${ORIGIN2}/embed/${path}?${params}`;
        frame.addEventListener("load", () => this.listen());
      });
    }
    play() {
      this.command("playVideo");
    }
    pause() {
      this.command("pauseVideo");
    }
    seek(seconds) {
      this.command("seekTo", seconds, true);
    }
    setVolume(volume) {
      this.volume = volume;
      this.command("setVolume", Math.round(volume * 100));
    }
    unload() {
      window.clearInterval(this.handshake);
      this.embed.close();
      this.state = -1;
      this.info = {};
    }
    /** The embed answers only once its own script is ready, so the greeting is repeated until then. */
    listen() {
      window.clearInterval(this.handshake);
      this.handshake = window.setInterval(() => this.post({ event: "listening" }), 250);
      this.post({ event: "listening" });
    }
    command(func, ...args) {
      this.post({ event: "command", func, args });
    }
    post(message) {
      this.embed.post(JSON.stringify({ ...message, id: this.embed.id, channel: "widget" }));
    }
    receive(data) {
      if (typeof data !== "string") return;
      let message;
      try {
        message = JSON.parse(data);
      } catch {
        return;
      }
      if (message.id !== this.embed.id) return;
      window.clearInterval(this.handshake);
      switch (message.event) {
        case "onReady":
          this.command("addEventListener", "onError");
          this.setVolume(this.volume);
          break;
        case "onError":
          this.events.onError(ERRORS[Number(message.info)] ?? "YouTube could not play this video.");
          break;
        case "initialDelivery":
        case "infoDelivery":
          if (message.info && typeof message.info === "object") this.update(message.info);
          break;
      }
    }
    update(info) {
      Object.assign(this.info, info);
      this.playlistVideo = this.info.playlist?.[this.info.playlistIndex ?? 0] ?? this.playlistVideo;
      if (info.currentTime !== void 0 || info.duration !== void 0) {
        this.events.onProgress(this.info.currentTime ?? 0, this.info.duration ?? 0);
      }
      if (info.playerState === void 0 || info.playerState === this.state) return;
      this.state = info.playerState;
      if (this.state === 1 /* Playing */) this.events.onPlaying(true);
      if (this.state === 2 /* Paused */) this.events.onPlaying(false);
      if (this.state === 0 /* Ended */ && this.isLastVideo()) this.events.onEnded();
    }
    isLastVideo() {
      const { playlist, playlistIndex = 0 } = this.info;
      return !playlist || playlistIndex >= playlist.length - 1;
    }
  };

  // src/playlist.ts
  var Playlist = class {
    constructor(modes) {
      this.modes = modes;
    }
    modes;
    tracks = [];
    current = null;
    ids = /* @__PURE__ */ new Set();
    failed = /* @__PURE__ */ new Set();
    history = [];
    /** Adds the tracks that are not in the playlist yet and returns them. */
    add(tracks) {
      const added = [];
      for (const track of tracks) {
        if (this.ids.has(track.id)) continue;
        this.ids.add(track.id);
        this.tracks.push(track);
        added.push(track);
      }
      return added;
    }
    select(track) {
      if (this.current && this.current !== track) this.history.push(this.current);
      this.current = track;
    }
    markFailed(track) {
      this.failed.add(track);
    }
    markPlayable(track) {
      this.failed.delete(track);
    }
    /** The track to play next. `automatic` is true when the current track ended by itself. */
    next(automatic = false) {
      const { repeat, shuffle } = this.modes;
      if (automatic && repeat === "one" && this.current && this.isPlayable(this.current)) return this.current;
      const mayRestart = !automatic || repeat !== "none";
      if (shuffle) return this.nextShuffled(mayRestart);
      const following = this.tracks.slice(this.currentIndex + 1).find(this.isPlayable);
      return following ?? (mayRestart ? this.tracks.find(this.isPlayable) : null) ?? null;
    }
    previous() {
      const last = this.history.findLastIndex(this.isPlayable);
      if (last >= 0) {
        const [track = null] = this.history.splice(last);
        this.current = null;
        return track;
      }
      const preceding = this.tracks.slice(0, Math.max(0, this.currentIndex)).findLast(this.isPlayable);
      return preceding ?? this.tracks.findLast(this.isPlayable) ?? null;
    }
    get currentIndex() {
      return this.current ? this.tracks.indexOf(this.current) : -1;
    }
    isPlayable = (track) => !this.failed.has(track);
    nextShuffled(mayRestart) {
      const playable = this.tracks.filter(this.isPlayable);
      const played = /* @__PURE__ */ new Set([...this.history, this.current]);
      let candidates = playable.filter((track) => !played.has(track));
      if (!candidates.length) {
        if (!mayRestart) return null;
        this.history = [];
        candidates = playable.filter((track) => track !== this.current);
      }
      return candidates[Math.floor(Math.random() * candidates.length)] ?? playable[0] ?? null;
    }
  };

  // src/titles.ts
  var CACHE_KEY = "titles";
  var CACHE_LIMIT = 3e3;
  var PARALLEL_REQUESTS = 4;
  var TitleLoader = class {
    constructor(onTitle) {
      this.onTitle = onTitle;
    }
    onTitle;
    queue = [];
    cache = {};
    active = 0;
    saveTimer = 0;
    async init() {
      this.cache = await GM.getValue(CACHE_KEY, {});
    }
    request(track) {
      if (track.kind !== "youtube" && track.kind !== "youtube-playlist") return;
      const cached = this.cache[track.id];
      if (cached) {
        this.apply(track, cached);
        return;
      }
      this.queue.push(track);
      this.work();
    }
    work() {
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
    apply(track, title) {
      track.title = title;
      this.onTitle(track);
    }
    fetchTitle(track) {
      const page = track.kind === "youtube" ? `watch?v=${track.source}` : `playlist?list=${track.source}`;
      const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/${page}`)}`;
      return new Promise((resolve) => {
        GM.xmlHttpRequest({
          method: "GET",
          url,
          anonymous: true,
          timeout: 15e3,
          onload: ({ status, responseText }) => {
            try {
              resolve(status === 200 ? JSON.parse(responseText).title : null);
            } catch {
              resolve(null);
            }
          },
          onerror: () => resolve(null),
          ontimeout: () => resolve(null)
        });
      });
    }
    scheduleSave() {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = window.setTimeout(() => {
        const entries = Object.entries(this.cache).slice(-CACHE_LIMIT);
        void GM.setValue(CACHE_KEY, Object.fromEntries(entries));
      }, 1e3);
    }
  };

  // src/settings.ts
  var KEY = "settings";
  var DEFAULTS = {
    volume: 0.7,
    shuffle: false,
    repeat: "all",
    follow: false,
    collapsed: false,
    bounds: null
  };
  async function loadSettings() {
    return { ...DEFAULTS, ...await GM.getValue(KEY, {}) };
  }
  function saveSettings(settings) {
    void GM.setValue(KEY, { ...settings });
  }

  // src/ui/icons.ts
  var PATHS = {
    music: "M9 3v10.55A4 4 0 1 0 11 17V7h8v6.55A4 4 0 1 0 21 17V3z",
    play: "M7 4v16l13-8z",
    pause: "M6 4h4v16H6zM14 4h4v16h-4z",
    previous: "M5 5h2.5v14H5zM20 5v14L9 12z",
    next: "M16.5 5H19v14h-2.5zM4 5v14l11-7z",
    shuffle: "M16 3l5 4-5 4V8h-2.2L6.6 18H2v-2h3.6L12.8 6H16zM2 6h4.6l2.1 2.9-1.3 1.7L5.6 8H2zM16 13l5 4-5 4v-3h-3.2l-2.2-3 1.3-1.7L13.8 16H16z",
    repeat: "M17 2l5 4-5 4V7H6v5H4V5h13zM7 22l-5-4 5-4v3h11v-5h2v7H7z",
    follow: "M11 1h2v3.1A8 8 0 0 1 19.9 11H23v2h-3.1A8 8 0 0 1 13 19.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
    collapse: "M4 11h16v2H4z",
    expand: "M4 5h16v14H4zm2 4v8h12V9z",
    close: "M5.6 4.2L12 10.6l6.4-6.4 1.4 1.4L13.4 12l6.4 6.4-1.4 1.4L12 13.4l-6.4 6.4-1.4-1.4L10.6 12 4.2 5.6z",
    volume: "M3 9v6h4l5 5V4L7 9zM14 8.5a4 4 0 0 1 0 7zM14 3.2a9 9 0 0 1 0 17.6v-2.1a7 7 0 0 0 0-13.4z"
  };
  var SVG = "http://www.w3.org/2000/svg";
  function icon(name) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "icon");
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", PATHS[name]);
    svg.append(path);
    return svg;
  }

  // src/ui/styles.ts
  var SIZE = { width: 380, height: 560, minWidth: 280, minHeight: 320 };
  var styles = `
:host { all: initial; }
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.window {
  position: fixed; z-index: 1000; display: flex; flex-direction: column;
  width: ${SIZE.width}px; height: ${SIZE.height}px; min-width: ${SIZE.minWidth}px; min-height: ${SIZE.minHeight}px;
  max-width: 100vw; max-height: 100vh; overflow: hidden;
  color: var(--text); background: var(--background); border: 1px solid var(--border);
  border-radius: 6px; box-shadow: 0 6px 24px rgb(0 0 0 / .35);
  font: 13px/1.4 system-ui, sans-serif;
}
.window.collapsed { height: auto !important; min-height: 0; }
.window.collapsed .list, .window.collapsed .grip, .window.collapsed .stage { display: none; }
.window.collapsed .stage.video-active { display: block; }
.titlebar { display: flex; align-items: center; gap: 2px; padding: 4px 4px 4px 10px; cursor: move; touch-action: none; user-select: none; }
.title { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 600; }
button { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; color: inherit; background: none; border: 0; border-radius: 4px; cursor: pointer; font: inherit; }
button:hover { background: color-mix(in srgb, currentColor 15%, transparent); }
button:focus-visible, input:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
button.off { opacity: .4; }
button.one { position: relative; }
button.one::after { content: "1"; position: absolute; right: 3px; bottom: 1px; font-size: 10px; font-weight: 700; }
.icon { width: 16px; height: 16px; }
.stage { flex: none; background: #000; }
.video iframe { display: block; width: 100%; aspect-ratio: 16 / 9; border: 0; }
.recording iframe { display: block; width: 100%; height: 60px; border: 0; background: #fff; }
.cover img { display: block; width: 100%; max-height: 220px; object-fit: contain; }
.controls { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; padding: 4px 6px; border-bottom: 1px solid var(--border); }
.controls .icon { flex: none; }
.progress { display: flex; align-items: center; gap: 8px; width: 100%; padding: 0 4px; font-variant-numeric: tabular-nums; }
.progress input { flex: 1; min-width: 0; }
.volume { display: flex; align-items: center; gap: 4px; margin-left: auto; }
.volume input { width: 80px; }
input[type="range"] { accent-color: var(--accent); cursor: pointer; }
.message { padding: 4px 10px; font-size: 12px; border-bottom: 1px solid var(--border); }
.list { flex: 1; min-height: 0; margin: 0; padding: 0; overflow-y: auto; list-style: none; }
.list li { display: flex; align-items: center; padding-right: 8px; }
.list li:nth-child(even) { background: color-mix(in srgb, currentColor 5%, transparent); }
.list li.current { background: color-mix(in srgb, var(--accent) 30%, transparent); }
.list li.failed .track { opacity: .45; text-decoration: line-through; }
.track { flex: 1; display: block; min-width: 0; width: auto; height: auto; padding: 5px 10px; border-radius: 0; text-align: left; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.list a { flex: none; color: inherit; font-size: 11px; opacity: .65; text-decoration: none; }
.list a:hover { opacity: 1; text-decoration: underline; }
.grip { position: absolute; bottom: 0; width: 16px; height: 16px; touch-action: none; background: linear-gradient(var(--corner), transparent 50%, currentColor 50% 56%, transparent 56% 70%, currentColor 70% 76%, transparent 76%); }
.grip.left { --corner: to bottom left; left: 0; cursor: nesw-resize; }
.grip.right { --corner: to bottom right; right: 0; cursor: nwse-resize; }
.empty { padding: 24px; text-align: center; opacity: .7; }
`;

  // src/ui/window.ts
  var REPEAT = {
    all: { label: "Repeat: all", next: "one" },
    one: { label: "Repeat: one track", next: "none" },
    none: { label: "Repeat: off", next: "all" }
  };
  function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max));
  }
  function formatTime(seconds) {
    const total = Math.floor(Number.isFinite(seconds) ? seconds : 0);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total % 3600 / 60);
    const rest = String(total % 60).padStart(2, "0");
    return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
  }
  function element(tag, className = "", ...children) {
    const node = document.createElement(tag);
    node.className = className;
    node.append(...children);
    return node;
  }
  function iconButton(name, label, onClick) {
    const button = element("button", "", icon(name));
    button.type = "button";
    setLabel(button, label);
    button.addEventListener("click", onClick);
    return button;
  }
  function setLabel(target, label) {
    target.title = label;
    target.setAttribute("aria-label", label);
  }
  function slider(label, max, step, onInput, onChange) {
    const input = element("input");
    input.type = "range";
    input.min = "0";
    input.max = String(max);
    input.step = String(step);
    setLabel(input, label);
    input.addEventListener("input", () => onInput(Number(input.value)));
    input.addEventListener("change", () => onChange(Number(input.value)));
    return input;
  }
  var PlayerWindow = class {
    constructor(settings, actions) {
      this.settings = settings;
      this.actions = actions;
      this.playButton = iconButton("play", "Play", () => actions.onPlayPause());
      this.shuffleButton = iconButton("shuffle", "Shuffle", () => this.change({ shuffle: !settings.shuffle }));
      this.repeatButton = iconButton("repeat", "Repeat", () => this.change({ repeat: REPEAT[settings.repeat].next }));
      this.followButton = iconButton("follow", "Follow thread", () => this.change({ follow: !settings.follow }));
      this.collapseButton = iconButton("collapse", "Collapse", () => {
        this.change({ collapsed: !settings.collapsed });
        this.keepOnScreen();
      });
      this.seekBar = slider(
        "Position",
        0,
        1,
        (seconds) => this.showElapsed(seconds),
        (seconds) => actions.onSeek(seconds)
      );
      this.volumeBar = slider(
        "Volume",
        1,
        0.01,
        (volume) => actions.onVolume(volume),
        (volume) => this.change({ volume })
      );
      const titlebar = element(
        "div",
        "titlebar",
        this.title,
        this.collapseButton,
        iconButton("close", "Stop and close", () => actions.onClose())
      );
      const controls = element(
        "div",
        "controls",
        element("div", "progress", this.elapsed, this.seekBar, this.duration),
        iconButton("previous", "Previous", () => actions.onPrevious()),
        this.playButton,
        iconButton("next", "Next", () => actions.onNext()),
        this.shuffleButton,
        this.repeatButton,
        this.followButton,
        element("div", "volume", icon("volume"), this.volumeBar)
      );
      this.stage.hidden = true;
      this.message.hidden = true;
      this.message.setAttribute("role", "status");
      this.list.append(this.empty);
      this.root = element(
        "div",
        "window",
        titlebar,
        this.stage,
        controls,
        this.message,
        this.list,
        this.createGrip("left"),
        this.createGrip("right")
      );
      this.root.setAttribute("role", "dialog");
      this.root.setAttribute("aria-label", "ChanTunes");
      this.host.id = "chantunes";
      this.host.hidden = true;
      this.host.attachShadow({ mode: "open" }).append(element("style", "", styles), this.root);
      document.body.append(this.host);
      this.volumeBar.value = String(settings.volume);
      this.onDrag(titlebar, (x, y, start) => this.moveTo(start.left + x, start.top + y));
      window.addEventListener("resize", () => this.isOpen && this.keepOnScreen());
      this.renderSettings();
    }
    settings;
    actions;
    host = document.createElement("div");
    root;
    title = element("span", "title", "ChanTunes");
    stage = element("div", "stage");
    message = element("div", "message");
    list = element("ul", "list");
    empty = element("li", "empty", "No music found in this thread yet.");
    rows = /* @__PURE__ */ new Map();
    elapsed = element("span", "", "0:00");
    duration = element("span", "", "0:00");
    seekBar;
    volumeBar;
    playButton;
    shuffleButton;
    repeatButton;
    followButton;
    collapseButton;
    currentRow;
    get isOpen() {
      return !this.host.hidden;
    }
    open() {
      this.applyTheme();
      this.host.hidden = false;
      const { bounds } = this.settings;
      if (bounds) {
        this.root.style.width = `${bounds.width}px`;
        this.root.style.height = `${bounds.height}px`;
        this.moveTo(bounds.left, bounds.top);
      } else {
        this.moveTo(window.innerWidth - this.root.offsetWidth - 24, 48);
      }
    }
    close() {
      this.host.hidden = true;
    }
    addTracks(tracks) {
      if (tracks.length) this.empty.remove();
      for (const track of tracks) {
        const button = element("button", "track", track.title);
        button.type = "button";
        button.title = track.title;
        button.addEventListener("click", () => this.actions.onSelect(track));
        const link = element("a", "", `>>${track.postId}`);
        link.href = `#p${track.postId}`;
        link.title = "Go to post";
        const row = element("li", "", button, link);
        this.rows.set(track.id, row);
        this.list.append(row);
      }
    }
    updateTitle(track, isCurrent) {
      const button = this.rows.get(track.id)?.querySelector(".track");
      if (button) button.textContent = button.title = track.title;
      if (isCurrent) this.title.textContent = this.title.title = track.title;
    }
    showTrack(track, media) {
      this.updateTitle(track, true);
      this.stage.replaceChildren(media);
      this.stage.hidden = track.kind === "sound" && !track.image;
      this.stage.classList.toggle("video-active", track.kind !== "sound");
      this.markCurrent(this.rows.get(track.id));
      this.currentRow?.classList.remove("failed");
      this.currentRow?.scrollIntoView({ block: "nearest" });
      this.setProgress(0, 0);
    }
    clearMedia() {
      this.stage.replaceChildren();
      this.stage.hidden = true;
    }
    markFailed(track) {
      this.rows.get(track.id)?.classList.add("failed");
    }
    showMessage(text) {
      this.message.textContent = text;
      this.message.hidden = !text;
    }
    setPlaying(playing) {
      this.playButton.replaceChildren(icon(playing ? "pause" : "play"));
      setLabel(this.playButton, playing ? "Pause" : "Play");
    }
    setProgress(current, duration) {
      this.seekBar.max = String(Math.floor(duration));
      this.duration.textContent = formatTime(duration);
      if (this.seekBar.matches(":active")) return;
      this.seekBar.value = String(current);
      this.showElapsed(current);
    }
    showElapsed(seconds) {
      this.elapsed.textContent = formatTime(seconds);
    }
    markCurrent(row) {
      this.currentRow?.classList.remove("current");
      this.currentRow = row;
      row?.classList.add("current");
    }
    change(settings) {
      Object.assign(this.settings, settings);
      this.renderSettings();
      saveSettings(this.settings);
    }
    renderSettings() {
      const { shuffle, repeat, follow, collapsed } = this.settings;
      this.shuffleButton.classList.toggle("off", !shuffle);
      setLabel(this.shuffleButton, shuffle ? "Shuffle: on" : "Shuffle: off");
      this.repeatButton.classList.toggle("off", repeat === "none");
      this.repeatButton.classList.toggle("one", repeat === "one");
      setLabel(this.repeatButton, REPEAT[repeat].label);
      this.followButton.classList.toggle("off", !follow);
      setLabel(this.followButton, follow ? "Follow thread: on" : "Follow thread: off");
      this.root.classList.toggle("collapsed", collapsed);
      this.collapseButton.replaceChildren(icon(collapsed ? "expand" : "collapse"));
      setLabel(this.collapseButton, collapsed ? "Show playlist" : "Hide playlist");
    }
    /** Takes the colors from the page, so the window follows the active 4chan theme. */
    applyTheme() {
      const reply = document.querySelector(".post.reply") ?? document.body;
      const replyStyle = getComputedStyle(reply);
      const pageStyle = getComputedStyle(document.body);
      const transparent = /^(?:transparent|rgba\(.*, 0\))$/;
      const background = [replyStyle.backgroundColor, pageStyle.backgroundColor].find(
        (color) => !transparent.test(color)
      );
      const link = document.querySelector(".postInfo a, a");
      this.host.style.setProperty("--background", background ?? "#fff");
      this.host.style.setProperty("--text", replyStyle.color);
      this.host.style.setProperty("--border", "color-mix(in srgb, var(--text) 30%, transparent)");
      this.host.style.setProperty("--accent", link ? getComputedStyle(link).color : replyStyle.color);
    }
    /** Calls `onDrag` with the distance to the start point and the window position at that time. */
    onDrag(handle, onDrag) {
      let origin = null;
      handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.target.closest("button")) return;
        event.preventDefault();
        origin = { x: event.clientX, y: event.clientY, rect: this.root.getBoundingClientRect() };
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener("pointermove", (event) => {
        if (origin) onDrag(event.clientX - origin.x, event.clientY - origin.y, origin.rect);
      });
      handle.addEventListener("lostpointercapture", () => {
        origin = null;
        this.saveBounds();
      });
    }
    createGrip(side) {
      const grip = element("div", `grip ${side}`);
      this.onDrag(grip, (x, y, start) => {
        const available = side === "left" ? start.right : window.innerWidth - start.left;
        const width = clamp(side === "left" ? start.width - x : start.width + x, SIZE.minWidth, available);
        this.root.style.width = `${width}px`;
        this.root.style.height = `${clamp(start.height + y, SIZE.minHeight, window.innerHeight - start.top)}px`;
        if (side === "left") this.root.style.left = `${start.right - width}px`;
      });
      return grip;
    }
    moveTo(left, top) {
      const maxLeft = Math.max(0, window.innerWidth - this.root.offsetWidth);
      const maxTop = Math.max(0, window.innerHeight - this.root.offsetHeight);
      this.root.style.left = `${clamp(left, 0, maxLeft)}px`;
      this.root.style.top = `${clamp(top, 0, maxTop)}px`;
    }
    keepOnScreen() {
      const { left, top } = this.root.getBoundingClientRect();
      this.moveTo(left, top);
    }
    saveBounds() {
      if (!this.isOpen) return;
      const { left, top, width, height } = this.root.getBoundingClientRect();
      const expandedHeight = this.settings.collapsed ? this.settings.bounds?.height ?? SIZE.height : height;
      this.change({ bounds: { left, top, width, height: expandedHeight } });
    }
  };

  // src/app.ts
  var App = class {
    constructor(settings) {
      this.settings = settings;
      this.playlist = new Playlist(settings);
      this.window = new PlayerWindow(settings, {
        onSelect: (track) => this.play(track),
        onPlayPause: () => this.togglePlay(),
        onNext: () => this.play(this.playlist.next()),
        onPrevious: () => this.play(this.playlist.previous()),
        onSeek: (seconds) => this.active?.seek(seconds),
        onVolume: (volume) => this.setVolume(volume),
        onClose: () => this.close()
      });
      const events = {
        onPlaying: (playing) => {
          this.playing = playing;
          this.window.setPlaying(playing);
        },
        onProgress: (current, duration) => {
          if (!this.active) return;
          this.position = current;
          this.window.setProgress(current, duration);
        },
        onEnded: () => {
          this.position = 0;
          this.advance();
        },
        onError: (message) => this.skipFailed(message)
      };
      const youtube = new YouTubePlayer(events);
      this.players = {
        sound: new SoundPlayer(events),
        vocaroo: new VocarooPlayer(events),
        youtube,
        "youtube-playlist": youtube
      };
      this.setVolume(settings.volume);
    }
    settings;
    playlist;
    titles = new TitleLoader((track) => {
      this.window.updateTitle(track, track === this.playlist.current);
    });
    window;
    players;
    active = null;
    playing = false;
    /** Seconds played of the current track, kept while the window is closed. */
    position = 0;
    titlesRequested = false;
    async start() {
      await this.titles.init();
      this.scan(document.querySelectorAll(".thread .post"));
      const thread = document.querySelector(".thread") ?? document.body;
      new MutationObserver((mutations) => {
        const added = mutations.flatMap((mutation) => [...mutation.addedNodes]);
        for (const node of added) {
          if (!(node instanceof Element)) continue;
          this.scan(node.matches(".post") ? [node] : node.querySelectorAll(".post"));
        }
      }).observe(thread, { childList: true, subtree: true });
    }
    toggle() {
      if (this.window.isOpen) {
        this.close();
        return;
      }
      this.window.open();
      if (!this.titlesRequested) {
        this.titlesRequested = true;
        this.playlist.tracks.forEach((track) => this.titles.request(track));
      }
    }
    close() {
      this.active?.unload();
      this.active = null;
      this.playing = false;
      this.window.setPlaying(false);
      this.window.clearMedia();
      this.window.showMessage("");
      this.window.close();
    }
    scan(posts) {
      const ownPosts = [...posts].filter((post) => !post.closest(INLINED));
      const added = this.playlist.add(ownPosts.flatMap(parsePost));
      this.window.addTracks(added);
      if (this.titlesRequested) added.forEach((track) => this.titles.request(track));
    }
    play(track, message = "", start = track?.start ?? 0) {
      if (!track) return;
      const player = this.players[track.kind];
      if (this.active !== player) this.active?.unload();
      this.active = player;
      this.position = start;
      if (this.settings.follow && track !== this.playlist.current) this.showPost(track);
      this.playlist.select(track);
      this.playlist.markPlayable(track);
      this.window.showMessage(message);
      this.window.showTrack(track, player.element);
      player.load(track, start);
    }
    /** Jumps like a click on the post number, without adding an entry to the browser history. */
    showPost(track) {
      location.replace(new URL(`#p${track.postId}`, location.href));
    }
    togglePlay() {
      if (!this.active) {
        const { current } = this.playlist;
        if (current) this.play(current, "", this.position);
        else this.play(this.playlist.next());
      } else if (this.playing) {
        this.active.pause();
      } else {
        this.active.play();
      }
    }
    advance(message = "") {
      const next = this.playlist.next(true);
      if (next) {
        this.play(next, message);
        return;
      }
      this.playing = false;
      this.window.setPlaying(false);
      if (message) this.window.showMessage(message);
    }
    skipFailed(reason) {
      const track = this.playlist.current;
      if (!track) return;
      this.playlist.markFailed(track);
      this.window.markFailed(track);
      this.advance(`Skipped "${track.title}": ${reason}`);
    }
    setVolume(volume) {
      new Set(Object.values(this.players)).forEach((player) => player.setVolume(volume));
    }
  };

  // src/players/youtube-embed.ts
  var ALWAYS_VISIBLE = [
    ".html5-video-container",
    ".video-ads",
    ".ytp-caption-window-container",
    ".ytp-cued-thumbnail-overlay",
    ".ytp-error",
    ".ytp-paid-content-overlay",
    ".ytp-spinner",
    ".ytp-unmute"
  ].join(", ");
  var CONTROLS = `#player-controls, .html5-video-player > :not(${ALWAYS_VISIBLE})`;
  function isEmbed() {
    const params = new URLSearchParams(location.search);
    return location.hostname === "www.youtube-nocookie.com" && params.get("origin") === "https://boards.4chan.org";
  }
  function hideControlsUntilHover() {
    const style = document.createElement("style");
    style.textContent = `html:not(:hover) :is(${CONTROLS}) { opacity: 0 !important; }`;
    document.documentElement.append(style);
  }

  // src/players/vocaroo-embed.ts
  var PAGE_ORIGIN = "https://boards.4chan.org";
  var FRAME_NAME = /^#(chantunes-\d+)$/;
  function isRecordingEmbed() {
    return location.hostname === "vocaroo.com" && FRAME_NAME.test(location.hash);
  }
  function connectRecording() {
    const frame = location.hash.slice(1);
    const observer = new MutationObserver(connectAudio);
    function connectAudio() {
      const audio = document.querySelector("audio");
      if (!audio) return;
      observer.disconnect();
      connect(audio, frame);
    }
    observer.observe(document, { childList: true, subtree: true });
    connectAudio();
  }
  function connect(audio, frame) {
    const send = (event) => window.parent.postMessage({ ...event, frame }, PAGE_ORIGIN);
    window.addEventListener("message", ({ origin, data }) => {
      if (origin !== PAGE_ORIGIN || data?.frame !== frame) return;
      if (data.type === "play") audio.play().catch(() => send({ type: "playing", playing: false }));
      if (data.type === "pause") audio.pause();
      if (data.type === "seek") audio.currentTime = data.value;
      if (data.type === "volume") audio.volume = data.value;
    });
    audio.addEventListener("play", () => send({ type: "playing", playing: true }));
    for (const type of ["pause", "emptied"])
      audio.addEventListener(type, () => send({ type: "playing", playing: false }));
    audio.addEventListener("ended", () => send({ type: "ended" }));
    audio.addEventListener("timeupdate", () => {
      send({ type: "progress", current: audio.currentTime, duration: audio.duration || 0 });
    });
    const reportMissing = () => {
      if (audio.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) send({ type: "error" });
    };
    audio.addEventListener("error", reportMissing);
    reportMissing();
    send({ type: "ready" });
  }

  // src/ui/header-button.ts
  var ID = "shortcut-chantunes";
  function createLink(onClick) {
    const link = document.createElement("a");
    link.href = "javascript:;";
    link.title = "ChanTunes";
    link.addEventListener("click", (event) => {
      event.preventDefault();
      onClick();
    });
    return link;
  }
  function addHeaderButton(onClick) {
    if (document.getElementById(ID)) return true;
    const settings = document.getElementById("shortcut-settings");
    if (!settings) return false;
    const link = createLink(onClick);
    const label = document.createElement("span");
    label.className = "icon--alt-text";
    label.textContent = "Music";
    const note = icon("music");
    note.style.cssText = "width: 1em; height: 1em; vertical-align: -.125em";
    link.append(label, note);
    const shortcut = document.createElement("span");
    shortcut.id = ID;
    shortcut.className = "shortcut brackets-wrap";
    shortcut.dataset.index = "815";
    shortcut.append(link);
    settings.before(shortcut);
    return true;
  }
  function addNativeLinks(onClick) {
    for (const settings of document.querySelectorAll("#settingsWindowLink, #settingsWindowLinkBot")) {
      const link = createLink(onClick);
      link.textContent = "Music";
      settings.before(link, "] [");
    }
  }

  // src/main.ts
  function domReady() {
    return new Promise((resolve) => {
      if (document.readyState !== "loading") resolve();
      else document.addEventListener("DOMContentLoaded", () => resolve(), { once: true });
    });
  }
  async function main() {
    let toggle = () => {
    };
    const addButton = () => addHeaderButton(() => toggle());
    document.addEventListener("4chanXInitFinished", addButton);
    await domReady();
    const app = new App(await loadSettings());
    await app.start();
    toggle = () => app.toggle();
    const hasChanX = document.documentElement.classList.contains("fourchan-x");
    if (!addButton() && !hasChanX) addNativeLinks(() => toggle());
  }
  if (isEmbed()) hideControlsUntilHover();
  else if (isRecordingEmbed()) connectRecording();
  else if (window.top === window.self) void main();
})();
