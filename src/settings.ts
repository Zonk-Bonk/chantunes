import type { RepeatMode } from './playlist';

export interface Settings {
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  collapsed: boolean;
  bounds: { left: number; top: number; width: number; height: number } | null;
}

const KEY = 'settings';
const DEFAULTS: Settings = { volume: 0.7, shuffle: false, repeat: 'all', collapsed: false, bounds: null };

export async function loadSettings(): Promise<Settings> {
  return { ...DEFAULTS, ...(await GM.getValue<Partial<Settings>>(KEY, {})) };
}

export function saveSettings(settings: Settings): void {
  void GM.setValue(KEY, { ...settings });
}
