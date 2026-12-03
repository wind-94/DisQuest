import {
  checkDiscordStatus,
  isTauriRuntime,
  listActiveRunners,
  startGameRunner,
  stopAllRunners,
  stopGameRunner
} from '../services/tauriBridge';
import type { DetectableGame } from '../types/game';
import type {
  ActiveSession,
  DiscordConnectionStatus,
  DurationPresetKey,
  QueueItem,
  QueueRunMode
} from '../types/session';

const QUEUE_STORAGE_KEY = 'disquest.queue.v1';

interface PersistedQueueState {
  mode: QueueRunMode;
  items: QueueItem[];
}

function isValidQueueItem(raw: unknown): raw is QueueItem {
  if (!raw || typeof raw !== 'object') return false;
  const item = raw as Record<string, unknown>;
  const validDuration =
    item.durationSeconds === null ||
    (typeof item.durationSeconds === 'number' &&
      Number.isFinite(item.durationSeconds) &&
      item.durationSeconds > 0);
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.gameId === 'string' &&
    item.gameId.length > 0 &&
    typeof item.name === 'string' &&
    item.name.length > 0 &&
    typeof item.exeName === 'string' &&
    item.exeName.length > 0 &&
    typeof item.verified === 'boolean' &&
    validDuration
  );
}

function loadPersistedQueue(): PersistedQueueState {
  if (typeof window === 'undefined') {
    return { mode: 'sequential', items: [] };
  }
  try {
    const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return { mode: 'sequential', items: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedQueueState>;
    const mode: QueueRunMode = parsed.mode === 'parallel' ? 'parallel' : 'sequential';
    const seenIds = new Set<string>();
    const items: QueueItem[] = [];
    if (Array.isArray(parsed.items)) {
      for (const entry of parsed.items) {
        if (isValidQueueItem(entry) && !seenIds.has(entry.gameId)) {
          seenIds.add(entry.gameId);
          items.push(entry);
        }
      }
    }
    return { mode, items };
  } catch {
    return { mode: 'sequential', items: [] };
  }
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSessionTime(session: ActiveSession): string {
  if (session.durationSeconds === null) {
    return formatClock(session.elapsedSeconds);
  }
  const rem = Math.max(0, session.durationSeconds - session.elapsedSeconds);
  return formatClock(rem);
}

class SessionState {
  preset = $state<DurationPresetKey>('16m30s');
  customMinutes = $state<number>(20);
  autoCleanTempFiles = $state(true);
  autoCheckDiscord = $state(true);
  enableLocalRpc = $state(false);

  discordStatus = $state<DiscordConnectionStatus>(
    isTauriRuntime() ? 'checking' : 'connected'
  );
  discordProcessName = $state<string | null>(null);
  runnerError = $state<string | null>(null);

  activeSessions = $state<ActiveSession[]>([]);
  private initialQueue = loadPersistedQueue();
  queue = $state<QueueItem[]>(this.initialQueue.items);
  queueMode = $state<QueueRunMode>(this.initialQueue.mode);
  isQueueRunning = $state(false);

  private ticker: ReturnType<typeof setInterval> | null = null;
  private discordPoll: ReturnType<typeof setInterval> | null = null;
  private spawningIds = new Set<string>();
  private isSyncingRunners = false;
  private lastRunnerSyncMs = 0;

  activeCount = $derived(this.activeSessions.length);
  isRunning = $derived(this.activeSessions.length > 0);
  queueCount = $derived(this.queue.length);
  queueActiveSessions = $derived(this.activeSessions.filter((session) => session.fromQueue));

  selectedDurationSeconds = $derived.by<number | null>(() => {
    if (this.preset === '16m30s') return 16 * 60 + 30;
    if (this.preset === '30m') return 30 * 60;
    if (this.preset === 'infinite') return null;
    const clamped = Math.max(1, Math.min(240, Math.round(this.customMinutes || 1)));
    return clamped * 60;
  });

  primarySession = $derived.by(() => this.activeSessions[0] ?? null);

  primaryRemaining = $derived.by(() => {
    if (!this.primarySession) return '00:00';
    return formatSessionTime(this.primarySession);
  });

  isGameRunning(gameId: string): boolean {
    return this.activeSessions.some((session) => session.gameId === gameId);
  }

  getSession(gameId: string): ActiveSession | null {
    return this.activeSessions.find((session) => session.gameId === gameId) ?? null;
  }

  isQueued(gameId: string): boolean {
    return this.queue.some((item) => item.gameId === gameId);
  }

  setPreset(next: DurationPresetKey): void {
    this.preset = next;
  }

  setCustomMinutes(minutes: number): void {
    this.customMinutes = Number.isFinite(minutes) ? Math.max(1, Math.min(240, minutes)) : 20;
  }

  setQueueMode(mode: QueueRunMode): void {
    this.queueMode = mode;
    this.persistQueue();
  }

  syncBehaviorFlags(flags: {
    autoCleanTempFiles: boolean;
    autoCheckDiscord: boolean;
    enableLocalRpc: boolean;
  }): void {
    this.autoCleanTempFiles = flags.autoCleanTempFiles;
    this.autoCheckDiscord = flags.autoCheckDiscord;
    this.enableLocalRpc = flags.enableLocalRpc;

    if (isTauriRuntime()) {
      if (this.autoCheckDiscord) {
        if (this.discordStatus === 'disabled') {
          this.discordStatus = 'checking';
        }
        void this.refreshDiscordStatus();
        this.startDiscordPolling();
      } else {
        this.stopDiscordPolling();
        this.discordStatus = 'disabled';
        this.discordProcessName = null;
      }
    }
  }

  async refreshDiscordStatus(): Promise<void> {
    if (!isTauriRuntime()) return;
    try {
      const status = await checkDiscordStatus();
      this.discordStatus = status.running ? 'connected' : 'disconnected';
      this.discordProcessName = status.processName;
    } catch {
      this.discordStatus = 'disconnected';
      this.discordProcessName = null;
    }
  }

  async startGame(
    game: DetectableGame,
    exeName: string,
    durationOverride?: number | null,
    fromQueue = false
  ): Promise<boolean> {
    if (this.isGameRunning(game.id)) return false;
    this.runnerError = null;

    const targetDuration =
      durationOverride !== undefined ? durationOverride : this.selectedDurationSeconds;

    const nextSession: ActiveSession = {
      gameId: game.id,
      name: game.name,
      exeName,
      verified: game.verified,
      durationSeconds: targetDuration,
      elapsedSeconds: 0,
      startedAtMs: Date.now(),
      fromQueue
    };

    // Optimistic UI update so Start Quest feels instantaneous (0ms)
    this.activeSessions = [...this.activeSessions, nextSession];
    this.ensureTicker();

    if (isTauriRuntime()) {
      this.spawningIds.add(game.id);
      try {
        await startGameRunner(game.id, exeName, this.enableLocalRpc);
        // Handle fast Start -> Stop clicks while spawn was still in flight
        if (!this.isGameRunning(game.id)) {
          await stopGameRunner(game.id, this.autoCleanTempFiles).catch(() => {});
          return false;
        }
      } catch (err) {
        this.activeSessions = this.activeSessions.filter((s) => s.gameId !== game.id);
        if (this.activeSessions.length === 0) {
          this.clearTicker();
        }
        this.runnerError = err instanceof Error ? err.message : String(err);
        return false;
      } finally {
        this.spawningIds.delete(game.id);
      }
    }

    return true;
  }

  async stopGame(gameId: string): Promise<void> {
    const target = this.getSession(gameId);
    this.activeSessions = this.activeSessions.filter((s) => s.gameId !== gameId);

    if (target?.fromQueue) {
      const hasRemainingQueueRuns = this.activeSessions.some((s) => s.fromQueue);
      if (!hasRemainingQueueRuns) {
        this.isQueueRunning = false;
      }
    }

    if (this.activeSessions.length === 0) {
      this.clearTicker();
    }

    if (isTauriRuntime()) {
      try {
        await stopGameRunner(gameId, this.autoCleanTempFiles);
      } catch (err) {
        this.runnerError = err instanceof Error ? err.message : String(err);
      }
    }
  }

  async stopAll(): Promise<void> {
    this.clearTicker();
    this.activeSessions = [];
    this.isQueueRunning = false;

    if (isTauriRuntime()) {
      try {
        await stopAllRunners(this.autoCleanTempFiles);
      } catch (err) {
        this.runnerError = err instanceof Error ? err.message : String(err);
      }
    }
  }

  async stopQueue(): Promise<void> {
    const queueSessions = this.activeSessions.filter((s) => s.fromQueue);
    this.activeSessions = this.activeSessions.filter((s) => !s.fromQueue);
    this.isQueueRunning = false;

    if (this.activeSessions.length === 0) {
      this.clearTicker();
    }

    if (isTauriRuntime() && queueSessions.length > 0) {
      await Promise.all(
        queueSessions.map((session) =>
          stopGameRunner(session.gameId, this.autoCleanTempFiles).catch(() => {})
        )
      );
    }
  }

  enqueueGame(game: DetectableGame, exeName: string): void {
    if (this.isQueued(game.id)) return;

    this.queue = [
      ...this.queue,
      {
        id: `${game.id}-${Date.now()}`,
        gameId: game.id,
        name: game.name,
        exeName,
        verified: game.verified,
        durationSeconds: this.selectedDurationSeconds
      }
    ];
    this.persistQueue();
  }

  removeFromQueue(itemId: string): void {
    this.queue = this.queue.filter((item) => item.id !== itemId);
    this.persistQueue();
  }

  moveQueueItem(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (index < 0 || target < 0 || target >= this.queue.length) return;

    const updated = [...this.queue];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    this.queue = updated;
    this.persistQueue();
  }

  async clearQueue(): Promise<void> {
    this.queue = [];
    this.persistQueue();
    await this.stopQueue();
  }

  startQueue(): void {
    if (this.queue.length === 0) return;
    this.isQueueRunning = true;

    if (this.queueMode === 'parallel') {
      const items = [...this.queue];
      const toLaunch = items.filter((item) => !this.isGameRunning(item.gameId));
      this.queue = [];
      this.persistQueue();

      if (toLaunch.length === 0) {
        this.isQueueRunning = this.activeSessions.some((s) => s.fromQueue);
        return;
      }

      void Promise.all(toLaunch.map((item) => this.launchQueueItem(item))).then(() => {
        if (!this.activeSessions.some((s) => s.fromQueue)) {
          this.isQueueRunning = false;
        }
      });
      return;
    }

    void this.advanceQueue();
  }

  private async launchQueueItem(item: QueueItem): Promise<boolean> {
    const gameStub: DetectableGame = {
      id: item.gameId,
      name: item.name,
      verified: item.verified,
      executables: [{ os: 'win32', name: item.exeName, isLauncher: false }]
    };

    return this.startGame(gameStub, item.exeName, item.durationSeconds, true);
  }

  private async advanceQueue(): Promise<void> {
    while (this.isQueueRunning && this.queue.length > 0) {
      const [next, ...rest] = this.queue;
      if (!next) break;

      this.queue = rest;
      this.persistQueue();

      // Already running (e.g. started manually from Home): keep it running and launch the rest
      if (this.isGameRunning(next.gameId)) {
        continue;
      }

      const started = await this.launchQueueItem(next);
      if (started) {
        return;
      }
    }

    if (!this.activeSessions.some((s) => s.fromQueue)) {
      this.isQueueRunning = false;
    }
    if (this.activeSessions.length === 0) {
      this.clearTicker();
    }
  }

  private ensureTicker(): void {
    if (this.ticker !== null) return;

    this.lastRunnerSyncMs = Date.now();
    this.ticker = setInterval(() => {
      if (this.activeSessions.length === 0) {
        this.clearTicker();
        return;
      }

      const now = Date.now();
      const finished: ActiveSession[] = [];
      const stillActive: ActiveSession[] = [];
      let changed = false;

      for (const session of this.activeSessions) {
        const elapsed = Math.floor((now - session.startedAtMs) / 1000);
        if (session.durationSeconds !== null && elapsed >= session.durationSeconds) {
          finished.push(session);
          changed = true;
        } else if (elapsed !== session.elapsedSeconds) {
          stillActive.push({
            ...session,
            elapsedSeconds: elapsed
          });
          changed = true;
        } else {
          stillActive.push(session);
        }
      }

      if (changed) {
        this.activeSessions = stillActive;
      }

      for (const done of finished) {
        if (isTauriRuntime()) {
          void stopGameRunner(done.gameId, this.autoCleanTempFiles).catch(() => {});
        }
      }

      if (finished.some((s) => s.fromQueue)) {
        if (this.queueMode === 'sequential' && this.isQueueRunning && this.queue.length > 0) {
          void this.advanceQueue();
        } else if (!this.activeSessions.some((s) => s.fromQueue)) {
          this.isQueueRunning = false;
        }
      }

      if (this.activeSessions.length === 0) {
        this.clearTicker();
      } else if (isTauriRuntime() && now - this.lastRunnerSyncMs >= 3000) {
        void this.syncActiveRunners(now);
      }
    }, 250);
  }

  private async syncActiveRunners(now: number): Promise<void> {
    if (this.isSyncingRunners || this.activeSessions.length === 0) return;
    this.isSyncingRunners = true;
    this.lastRunnerSyncMs = now;

    try {
      const active = await listActiveRunners();
      const aliveIds = new Set(active.map((proc) => proc.gameId));
      const checkTime = Date.now();

      const deadSessions = this.activeSessions.filter(
        (session) =>
          checkTime - session.startedAtMs > 2500 &&
          !this.spawningIds.has(session.gameId) &&
          !aliveIds.has(session.gameId)
      );

      if (deadSessions.length === 0) return;

      const deadIds = new Set(deadSessions.map((s) => s.gameId));
      this.activeSessions = this.activeSessions.filter((s) => !deadIds.has(s.gameId));
      this.runnerError = `${deadSessions[0].name} stopped unexpectedly.`;

      for (const dead of deadSessions) {
        void stopGameRunner(dead.gameId, this.autoCleanTempFiles).catch(() => {});
      }

      if (deadSessions.some((s) => s.fromQueue)) {
        if (this.queueMode === 'sequential' && this.isQueueRunning && this.queue.length > 0) {
          void this.advanceQueue();
        } else if (!this.activeSessions.some((s) => s.fromQueue)) {
          this.isQueueRunning = false;
        }
      }

      if (this.activeSessions.length === 0) {
        this.clearTicker();
      }
    } catch {
      // Ignore transient IPC read errors during poll
    } finally {
      this.isSyncingRunners = false;
    }
  }

  private clearTicker(): void {
    if (this.ticker !== null) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }

  private startDiscordPolling(): void {
    if (this.discordPoll !== null) return;
    this.discordPoll = setInterval(() => {
      if (this.autoCheckDiscord) {
        void this.refreshDiscordStatus();
      }
    }, 3000);
  }

  private stopDiscordPolling(): void {
    if (this.discordPoll !== null) {
      clearInterval(this.discordPoll);
      this.discordPoll = null;
    }
  }

  private persistQueue(): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedQueueState = {
        mode: this.queueMode,
        items: this.queue
      };
      window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const sessionState = new SessionState();
