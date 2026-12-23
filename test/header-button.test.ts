// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const NATIVE_LINKS = '<div class="thread"></div>[<a id="settingsWindowLink">Settings</a>]';
const NEXT_HEADER = '<span id="shortcut-settings"></span>';

const nativeLink = () => document.querySelector<HTMLElement>('a[title="ChanTunes"]:not(#shortcut-chantunes a)');
const headerButton = () => document.querySelector<HTMLElement>('#shortcut-chantunes a');
const isOpen = () => document.querySelector<HTMLElement>('#chantunes')?.hidden === false;

describe('button on the page', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('GM', { getValue: async (_key: string, fallback: unknown) => fallback });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.className = '';
  });

  it('is a [Music] link on plain 4chan', async () => {
    document.body.innerHTML = NATIVE_LINKS;
    await import('../src/main');
    await vi.waitFor(() => expect(document.body.textContent).toContain('[Music] [Settings]'));

    nativeLink()!.click();
    expect(isOpen()).toBe(true);
  });

  it('is only in the header with 4chan-neXT', async () => {
    document.documentElement.className = 'fourchan-x';
    document.body.innerHTML = NATIVE_LINKS + NEXT_HEADER;
    await import('../src/main');
    await vi.waitFor(() => expect(headerButton()).not.toBeNull());

    headerButton()!.click();
    expect(isOpen()).toBe(true);
    expect(nativeLink()).toBeNull();
  });

  it('waits for the header when 4chan-neXT starts later', async () => {
    document.documentElement.className = 'fourchan-x';
    document.body.innerHTML = NATIVE_LINKS;
    await import('../src/main');
    await vi.waitFor(() => expect(document.querySelector('#chantunes')).not.toBeNull());
    expect(headerButton()).toBeNull();

    document.body.insertAdjacentHTML('beforeend', NEXT_HEADER);
    document.dispatchEvent(new Event('4chanXInitFinished'));
    expect(headerButton()).not.toBeNull();
    expect(nativeLink()).toBeNull();
  });
});
