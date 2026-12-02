export type DiscordConnectionStatus = 'connected' | 'disconnected' | 'checking' | 'disabled';

export type DurationPresetKey = '16m30s' | '30m' | 'infinite' | 'custom';

export type QueueRunMode = 'sequential' | 'parallel';

export interface QueueItem {
  id: string;
  gameId: string;
  name: string;
  exeName: string;
  verified: boolean;
  durationSeconds: number | null;
}

export interface ActiveSession {
  gameId: string;
  name: string;
  exeName: string;
  verified: boolean;
  durationSeconds: number | null;
  elapsedSeconds: number;
  startedAtMs: number;
  fromQueue: boolean;
}
