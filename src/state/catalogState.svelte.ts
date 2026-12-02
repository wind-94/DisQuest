import { MOCK_DETECTABLE_GAMES } from '../data/mockGames';
import {
  clearCatalogCache,
  getCatalogStatus,
  isTauriRuntime,
  refreshCatalog as refreshCatalogIpc,
  searchCatalog as searchCatalogIpc
} from '../services/tauriBridge';
import type { DetectableGame } from '../types/game';
import { appState } from './appState.svelte';

const SAVED_GAMES_KEY = 'disquest.savedGames.v1';

function loadSavedGames(): DetectableGame[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_GAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DetectableGame[]) : [];
  } catch {
    return [];
  }
}

function getPrimaryWinExe(game: DetectableGame): string {
  const nonLauncher = game.executables.find((exe) => exe.os === 'win32' && !exe.isLauncher);
  const fallback = game.executables.find((exe) => exe.os === 'win32') ?? game.executables[0];
  return (nonLauncher ?? fallback)?.name ?? 'unknown.exe';
}

class CatalogState {
  /** User's personal Games list shown on Home — starts empty until searched & added. */
  myGames = $state<DetectableGame[]>(loadSavedGames());
  selectedGameId = $state<string | null>(null);
  isRefreshing = $state(false);
  catalogCount = $state<number>(isTauriRuntime() ? 0 : MOCK_DETECTABLE_GAMES.length);
  cachePath = $state<string>('');
  catalogError = $state<string | null>(null);
  searchResults = $state<DetectableGame[]>([]);

  private searchSeq = 0;

  constructor() {
    this.selectedGameId = this.myGames[0]?.id ?? null;
    if (isTauriRuntime()) {
      void this.initBackendCatalog();
    }
  }

  selectedGame = $derived.by(
    () => this.myGames.find((game) => game.id === this.selectedGameId) ?? null
  );

  selectedExeName = $derived.by(() =>
    this.selectedGame ? getPrimaryWinExe(this.selectedGame) : '—'
  );

  async initBackendCatalog(): Promise<void> {
    try {
      const status = await getCatalogStatus();
      this.catalogCount = status.totalGames;
      this.cachePath = status.cachePath;

      if (!status.hasCache || status.totalGames === 0) {
        await this.refreshCatalog();
      }
    } catch (err) {
      this.catalogError = err instanceof Error ? err.message : String(err);
    }
  }

  async runSearch(rawQuery: string): Promise<void> {
    const query = rawQuery.trim();
    if (!query) {
      this.searchResults = [];
      return;
    }

    const seq = ++this.searchSeq;

    if (!isTauriRuntime()) {
      const lower = query.toLowerCase();
      this.searchResults = MOCK_DETECTABLE_GAMES.filter(
        (game) =>
          game.name.toLowerCase().includes(lower) ||
          game.aliases?.some((alias) => alias.toLowerCase().includes(lower)) ||
          game.executables.some((exe) => exe.name.toLowerCase().includes(lower))
      ).slice(0, 25);
      return;
    }

    try {
      const results = await searchCatalogIpc(query, 25);
      if (seq === this.searchSeq) {
        this.searchResults = results;
      }
    } catch {
      if (seq === this.searchSeq) {
        this.searchResults = [];
      }
    }
  }

  isInMyList(id: string): boolean {
    return this.myGames.some((game) => game.id === id);
  }

  selectGame(id: string): void {
    this.selectedGameId = id;
  }

  addGameToList(game: DetectableGame): void {
    if (!this.isInMyList(game.id)) {
      this.myGames = [game, ...this.myGames];
      this.persistSavedGames();
    }
    this.selectedGameId = game.id;
  }

  removeGame(id: string): void {
    const idx = this.myGames.findIndex((game) => game.id === id);
    if (idx === -1) return;

    this.myGames = this.myGames.filter((game) => game.id !== id);
    this.persistSavedGames();

    if (this.selectedGameId === id) {
      const next = this.myGames[idx] ?? this.myGames[idx - 1] ?? null;
      this.selectedGameId = next?.id ?? null;
    }
  }

  addCustomGame(name: string, exePath: string, appId?: string): void {
    const cleanName = name.trim();
    const normalizedExe = exePath.trim().replace(/\\/g, '/');
    const exeWithExt = normalizedExe.toLowerCase().endsWith('.exe')
      ? normalizedExe
      : `${normalizedExe}.exe`;
    const id = appId?.trim() || `custom-${Date.now()}`;

    const customEntry: DetectableGame = {
      id,
      name: cleanName,
      verified: false,
      executables: [
        {
          os: 'win32',
          name: exeWithExt,
          isLauncher: false
        }
      ]
    };

    this.myGames = [customEntry, ...this.myGames];
    this.selectedGameId = customEntry.id;
    this.persistSavedGames();
  }

  getPrimaryExe(game: DetectableGame): string {
    return getPrimaryWinExe(game);
  }

  async refreshCatalog(): Promise<void> {
    if (this.isRefreshing) return;
    this.isRefreshing = true;
    this.catalogError = null;

    if (!isTauriRuntime()) {
      setTimeout(() => {
        this.isRefreshing = false;
      }, 450);
      return;
    }

    try {
      const status = await refreshCatalogIpc();
      this.catalogCount = status.totalGames;
      this.cachePath = status.cachePath;
      if (appState.searchQuery.trim()) {
        await this.runSearch(appState.searchQuery);
      }
    } catch (err) {
      this.catalogError = err instanceof Error ? err.message : String(err);
    } finally {
      this.isRefreshing = false;
    }
  }

  async clearCache(): Promise<void> {
    if (!isTauriRuntime()) {
      this.catalogCount = 0;
      return;
    }

    try {
      const status = await clearCatalogCache();
      this.catalogCount = status.totalGames;
      this.cachePath = status.cachePath;
      this.searchResults = [];
    } catch (err) {
      this.catalogError = err instanceof Error ? err.message : String(err);
    }
  }

  private persistSavedGames(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SAVED_GAMES_KEY, JSON.stringify(this.myGames));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const catalogState = new CatalogState();
