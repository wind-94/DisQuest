import {
  checkDiscordStatus,
  isTauriRuntime,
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

  discordStatus = $state<DiscordConnectionStatus>(
    isTauriRuntime() ? 'checking' : 'connected'
  );
  discordProcessName = $state<string | null>(null);
  runnerError = $state<string | null>(null);

  activeSessions = $state<ActiveSession[]>([]);
  queue = $state<QueueItem[]>([]);
  queueMode = $state<QueueRunMode>('sequential');
  isQueueRunning = $state(false);

  private ticker: ReturnType<typeof setInterval> | null = null;
  private discordPoll: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (isTauriRuntime()) {
      void this.refreshDiscordStatus();
      this.startDiscordPolling();
    }
  }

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
  }

  syncBehaviorFlags(flags: {
    autoCleanTempFiles: boolean;
    autoCheckDiscord: boolean;
  }): void {
    this.autoCleanTempFiles = flags.autoCleanTempFiles;
    this.autoCheckDiscord = flags.autoCheckDiscord;

    if (isTauriRuntime()) {
      if (this.autoCheckDiscord) {
        void this.refreshDiscordStatus();
        this.startDiscordPolling();
      } else {
        this.stopDiscordPolling();
        this.discordStatus = 'checking';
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
  ): Promise<void> {
    if (this.isGameRunning(game.id)) return;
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
      try {
        await startGameRunner(game.id, exeName);
      } catch (err) {
        this.activeSessions = this.activeSessions.filter((s) => s.gameId !== game.id);
        if (this.activeSessions.length === 0) {
          this.clearTicker();
        }
        this.runnerError = err instanceof Error ? err.message : String(err);
      }
    }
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

    if (isTauriRuntime()) {
      for (const session of queueSessions) {
        await stopGameRunner(session.gameId, this.autoCleanTempFiles).catch(() => {});
      }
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
  }

  removeFromQueue(itemId: string): void {
    this.queue = this.queue.filter((item) => item.id !== itemId);
  }

  moveQueueItem(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (index < 0 || target < 0 || target >= this.queue.length) return;

    const updated = [...this.queue];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    this.queue = updated;
  }

  async clearQueue(): Promise<void> {
    this.queue = [];
    await this.stopQueue();
  }

  startQueue(): void {
    if (this.queue.length === 0) return;
    this.isQueueRunning = true;

    if (this.queueMode === 'parallel') {
      const items = [...this.queue];
      this.queue = [];
      for (const item of items) {
        void this.launchQueueItem(item);
      }
      return;
    }

    void this.advanceQueue();
  }

  private async launchQueueItem(item: QueueItem): Promise<void> {
    const gameStub: DetectableGame = {
      id: item.gameId,
      name: item.name,
      verified: item.verified,
      executables: [{ os: 'win32', name: item.exeName, isLauncher: false }]
    };

    await this.startGame(gameStub, item.exeName, item.durationSeconds, true);
  }

  private async advanceQueue(): Promise<void> {
    const [next, ...rest] = this.queue;
    if (!next) {
      this.isQueueRunning = false;
      if (this.activeSessions.length === 0) {
        this.clearTicker();
      }
      return;
    }

    this.queue = rest;
    await this.launchQueueItem(next);
  }

  private ensureTicker(): void {
    if (this.ticker !== null) return;

    this.ticker = setInterval(() => {
      if (this.activeSessions.length === 0) {
        this.clearTicker();
        return;
      }

      const now = Date.now();
      const finished: ActiveSession[] = [];
      const stillActive: ActiveSession[] = [];

      for (const session of this.activeSessions) {
        const elapsed = Math.floor((now - session.startedAtMs) / 1000);
        if (session.durationSeconds !== null && elapsed >= session.durationSeconds) {
          finished.push(session);
        } else {
          stillActive.push({
            ...session,
            elapsedSeconds: elapsed
          });
        }
      }

      this.activeSessions = stillActive;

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
      }
    }, 250);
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
}

export const sessionState = new SessionState();
