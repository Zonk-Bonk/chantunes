export type RepeatMode = 'all' | 'one' | 'none';

export interface Settings {
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  /** Scrolls the page to the post of each new track. */
  follow: boolean;
  collapsed: boolean;
  bounds: { left: number; top: number; width: number; height: number } | null;
}

const KEY = 'settings';
const DEFAULTS: Settings = {
  volume: 0.7,
  shuffle: false,
  repeat: 'all',
  follow: false,
  collapsed: false,
  bounds: null,
};

export async function loadSettings(): Promise<Settings> {
  return { ...DEFAULTS, ...(await GM.getValue<Partial<Settings>>(KEY, {})) };
}

export function saveSettings(settings: Settings): void {
  void GM.setValue(KEY, { ...settings });
}
