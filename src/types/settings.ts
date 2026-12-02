import type { DurationPresetKey } from './session';

export interface AppSettings {
  defaultPreset: DurationPresetKey;
  defaultCustomMinutes: number;
  autoCleanTempFiles: boolean;
  autoCheckDiscord: boolean;
  enableLocalRpc: boolean;
}
