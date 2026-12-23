export const SIZE = { width: 380, height: 560, minWidth: 280, minHeight: 320 };

export const styles = `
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
