import { MOCK_DETECTABLE_GAMES } from '../data/mockGames';
import {
  clearCatalogCache,
  getCatalogStatus,
  isTauriRuntime,
  refreshCatalog as refreshCatalogIpc,
  searchCatalog as searchCatalogIpc
} from '../services/tauriBridge';
import type { DetectableGame, GameExecutable } from '../types/game';
import { appState } from './appState.svelte';

const SAVED_GAMES_KEY = 'disquest.savedGames.v1';
const SELECTED_EXE_KEY = 'disquest.selectedExe.v1';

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

function loadSelectedExes(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SELECTED_EXE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function getWinExeList(game: DetectableGame): GameExecutable[] {
  const winOnly = game.executables.filter((exe) => exe.os === 'win32');
  const source = winOnly.length > 0 ? winOnly : game.executables;
  const seen = new Set<string>();
  const deduped: GameExecutable[] = [];

  for (const exe of source) {
    const key = exe.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(exe);
    }
  }

  deduped.sort((a, b) => Number(a.isLauncher) - Number(b.isLauncher));
  return deduped;
}

function getPrimaryWinExe(game: DetectableGame): string {
  return getWinExeList(game)[0]?.name ?? 'unknown.exe';
}

class CatalogState {
  /** User's personal Games list shown on Home — starts empty until searched & added. */
  myGames = $state<DetectableGame[]>(loadSavedGames());
  selectedGameId = $state<string | null>(null);
  selectedExeByGame = $state<Record<string, string>>(loadSelectedExes());
  isRefreshing = $state(false);
  catalogCount = $state<number>(isTauriRuntime() ? 0 : MOCK_DETECTABLE_GAMES.length);
  cachePath = $state<string>('');
  lastUpdatedMs = $state<number | null>(null);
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

  selectedGameExecutables = $derived.by(() =>
    this.selectedGame ? getWinExeList(this.selectedGame) : []
  );

  selectedExeName = $derived.by(() =>
    this.selectedGame ? this.getSelectedExe(this.selectedGame) : '—'
  );

  lastUpdatedLabel = $derived.by(() => {
    if (this.lastUpdatedMs === null) return 'Not synced yet';
    const date = new Date(this.lastUpdatedMs);
    const now = new Date();
    const sameDay =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();

    const timeText = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (sameDay) return `Today, ${timeText}`;

    const dayText = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${dayText}, ${timeText}`;
  });

  async initBackendCatalog(): Promise<void> {
    try {
      const status = await getCatalogStatus();
      this.catalogCount = status.totalGames;
      this.cachePath = status.cachePath;
      this.lastUpdatedMs = status.lastUpdatedMs;

      if (!status.hasCache || status.totalGames === 0 || status.isStale) {
        void this.refreshCatalog();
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
    if (id in this.selectedExeByGame) {
      const rest = { ...this.selectedExeByGame };
      delete rest[id];
      this.selectedExeByGame = rest;
      this.persistSelectedExes();
    }
    this.persistSavedGames();

    if (this.selectedGameId === id) {
      const next = this.myGames[idx] ?? this.myGames[idx - 1] ?? null;
      this.selectedGameId = next?.id ?? null;
    }
  }

  addCustomGame(name: string, exePath: string, appId?: string): void {
    const cleanName = name.trim();
    const normalizedExe = exePath
      .trim()
      .replace(/\\/g, '/')
      .replace(/^(\.\/)+/, '')
      .replace(/^\/+/, '');
    const exeWithExt = normalizedExe.toLowerCase().endsWith('.exe')
      ? normalizedExe
      : `${normalizedExe}.exe`;

    let id = appId?.trim() || `custom-${Date.now()}`;
    if (!appId?.trim()) {
      while (this.isInMyList(id)) {
        id = `${id}-1`;
      }
    }

    const existing = this.myGames.find((game) => game.id === id);
    if (existing) {
      const hasExe = existing.executables.some(
        (exe) => exe.name.toLowerCase() === exeWithExt.toLowerCase()
      );
      if (!hasExe) {
        const updatedGame: DetectableGame = {
          ...existing,
          executables: [
            ...existing.executables,
            { os: 'win32', name: exeWithExt, isLauncher: false }
          ]
        };
        this.myGames = this.myGames.map((game) => (game.id === id ? updatedGame : game));
        this.persistSavedGames();
      }
      this.setSelectedExe(id, exeWithExt);
      this.selectedGameId = id;
      return;
    }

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

  getSelectedExe(game: DetectableGame): string {
    const custom = this.selectedExeByGame[game.id];
    const options = getWinExeList(game);
    if (custom && options.some((exe) => exe.name === custom)) {
      return custom;
    }
    return options[0]?.name ?? 'unknown.exe';
  }

  setSelectedExe(gameId: string, exeName: string): void {
    this.selectedExeByGame = {
      ...this.selectedExeByGame,
      [gameId]: exeName
    };
    this.persistSelectedExes();
  }

  dismissError(): void {
    this.catalogError = null;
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
      this.lastUpdatedMs = status.lastUpdatedMs;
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
      this.lastUpdatedMs = null;
      return;
    }

    try {
      const status = await clearCatalogCache();
      this.catalogCount = status.totalGames;
      this.cachePath = status.cachePath;
      this.lastUpdatedMs = status.lastUpdatedMs;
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

  private persistSelectedExes(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SELECTED_EXE_KEY, JSON.stringify(this.selectedExeByGame));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const catalogState = new CatalogState();
