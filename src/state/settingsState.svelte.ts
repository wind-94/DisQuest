import type { DurationPresetKey } from '../types/session';
import type { AppSettings } from '../types/settings';
import { catalogState } from './catalogState.svelte';
import { sessionState } from './sessionState.svelte';

const STORAGE_KEY = 'disquest.settings.v1';

const DEFAULT_SETTINGS: AppSettings = {
  defaultPreset: '16m30s',
  defaultCustomMinutes: 20,
  autoCleanTempFiles: true,
  autoCheckDiscord: true,
  enableLocalRpc: false
};

function loadInitialSettings(): AppSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      defaultPreset: parsed.defaultPreset ?? DEFAULT_SETTINGS.defaultPreset,
      defaultCustomMinutes: parsed.defaultCustomMinutes ?? DEFAULT_SETTINGS.defaultCustomMinutes,
      autoCleanTempFiles: parsed.autoCleanTempFiles ?? DEFAULT_SETTINGS.autoCleanTempFiles,
      autoCheckDiscord: parsed.autoCheckDiscord ?? DEFAULT_SETTINGS.autoCheckDiscord,
      enableLocalRpc: parsed.enableLocalRpc ?? DEFAULT_SETTINGS.enableLocalRpc
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

class SettingsState {
  values = $state<AppSettings>(loadInitialSettings());
  cacheClearedAt = $state<string | null>(null);

  constructor() {
    this.syncDefaultsToSession();
    this.syncFlagsToSession();
  }

  setDefaultPreset(preset: DurationPresetKey): void {
    this.values.defaultPreset = preset;
    sessionState.setPreset(preset);
    this.persist();
  }

  setDefaultCustomMinutes(minutes: number): void {
    const clamped = Number.isFinite(minutes) ? Math.max(1, Math.min(240, Math.round(minutes))) : 20;
    this.values.defaultCustomMinutes = clamped;
    sessionState.setCustomMinutes(clamped);
    this.persist();
  }

  toggleSetting(key: 'autoCleanTempFiles' | 'autoCheckDiscord' | 'enableLocalRpc'): void {
    this.values[key] = !this.values[key];
    this.syncFlagsToSession();
    this.persist();
  }

  async clearCache(): Promise<void> {
    await catalogState.clearCache();
    this.cacheClearedAt = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  resetDefaults(): void {
    this.values = { ...DEFAULT_SETTINGS };
    this.syncDefaultsToSession();
    this.syncFlagsToSession();
    this.persist();
  }

  private syncDefaultsToSession(): void {
    sessionState.setPreset(this.values.defaultPreset);
    sessionState.setCustomMinutes(this.values.defaultCustomMinutes);
  }

  private syncFlagsToSession(): void {
    sessionState.syncBehaviorFlags({
      autoCleanTempFiles: this.values.autoCleanTempFiles,
      autoCheckDiscord: this.values.autoCheckDiscord,
      enableLocalRpc: this.values.enableLocalRpc
    });
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const settingsState = new SettingsState();
