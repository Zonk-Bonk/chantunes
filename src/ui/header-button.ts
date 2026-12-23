import { icon } from './icons';

const ID = 'shortcut-chantunes';

function createLink(onClick: () => void): HTMLAnchorElement {
  const link = document.createElement('a');
  link.href = 'javascript:;';
  link.title = 'ChanTunes';
  link.addEventListener('click', (event) => {
    event.preventDefault();
    onClick();
  });
  return link;
}

/** Adds the music note to the 4chan-neXT (or 4chan X) header. */
export function addHeaderButton(onClick: () => void): boolean {
  if (document.getElementById(ID)) return true;
  const settings = document.getElementById('shortcut-settings');
  if (!settings) return false;

  const link = createLink(onClick);
  const label = document.createElement('span');
  label.className = 'icon--alt-text';
  label.textContent = 'Music';
  const note = icon('music');
  note.style.cssText = 'width: 1em; height: 1em; vertical-align: -.125em';
  link.append(label, note);

  const shortcut = document.createElement('span');
  shortcut.id = ID;
  shortcut.className = 'shortcut brackets-wrap';
  // 4chan-neXT sorts shortcuts by this index when it moves them to the mobile bar; Settings has 820.
  shortcut.dataset.index = '815';
  shortcut.append(link);
  settings.before(shortcut);
  return true;
}

/** Adds [Music] links next to 4chan's own settings links. */
export function addNativeLinks(onClick: () => void): void {
  for (const settings of document.querySelectorAll('#settingsWindowLink, #settingsWindowLinkBot')) {
    const link = createLink(onClick);
    link.textContent = 'Music';
    settings.before(link, '] [');
  }
}
