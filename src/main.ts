import { App } from './app';
import { hideControlsUntilHover, isEmbed } from './players/youtube-embed';
import { connectRecording, isRecordingEmbed } from './players/vocaroo-embed';
import { loadSettings } from './settings';
import { addHeaderButton, addNativeLinks } from './ui/header-button';

function domReady(): Promise<void> {
  return new Promise((resolve) => {
    if (document.readyState !== 'loading') resolve();
    else document.addEventListener('DOMContentLoaded', () => resolve(), { once: true });
  });
}

async function main(): Promise<void> {
  let toggle = () => {};
  const addButton = () => addHeaderButton(() => toggle());
  // Registered before the first await, because 4chan-neXT fires this event only once.
  document.addEventListener('4chanXInitFinished', addButton);

  await domReady();
  const app = new App(await loadSettings());
  await app.start();
  toggle = () => app.toggle();

  const hasChanX = document.documentElement.classList.contains('fourchan-x');
  if (!addButton() && !hasChanX) addNativeLinks(() => toggle());
}

if (isEmbed()) hideControlsUntilHover();
else if (isRecordingEmbed()) connectRecording();
else if (window.top === window.self) void main();
