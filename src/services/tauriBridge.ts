import { invoke } from '@tauri-apps/api/core';
import type { DetectableGame } from '../types/game';

export interface CatalogStatus {
  totalGames: number;
  cachePath: string;
  hasCache: boolean;
  isStale: boolean;
  lastUpdatedMs: number | null;
}

export interface DiscordStatus {
  running: boolean;
  processName: string | null;
}

export interface RunningProcessInfo {
  gameId: string;
  pid: number;
  exePath: string;
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function getCatalogStatus(): Promise<CatalogStatus> {
  return invoke<CatalogStatus>('get_catalog_status');
}

export async function searchCatalog(query: string, limit = 25): Promise<DetectableGame[]> {
  return invoke<DetectableGame[]>('search_catalog', { query, limit });
}

export async function refreshCatalog(): Promise<CatalogStatus> {
  return invoke<CatalogStatus>('refresh_catalog');
}

export async function clearCatalogCache(): Promise<CatalogStatus> {
  return invoke<CatalogStatus>('clear_catalog_cache');
}

export async function checkDiscordStatus(): Promise<DiscordStatus> {
  return invoke<DiscordStatus>('check_discord_status');
}

export async function startGameRunner(
  gameId: string,
  exeName: string,
  enableRpc = false
): Promise<RunningProcessInfo> {
  return invoke<RunningProcessInfo>('start_game_runner', { gameId, exeName, enableRpc });
}

export async function stopGameRunner(gameId: string, cleanFiles: boolean): Promise<void> {
  await invoke<void>('stop_game_runner', { gameId, cleanFiles });
}

export async function stopAllRunners(cleanFiles: boolean): Promise<void> {
  await invoke<void>('stop_all_runners', { cleanFiles });
}

export async function listActiveRunners(): Promise<RunningProcessInfo[]> {
  return invoke<RunningProcessInfo[]>('list_active_runners');
}
