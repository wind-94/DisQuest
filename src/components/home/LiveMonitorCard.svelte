<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import { catalogState } from '../../state/catalogState.svelte';
  import { formatClock, formatSessionTime, sessionState } from '../../state/sessionState.svelte';

  let selected = $derived(catalogState.selectedGame);
  let selectedSession = $derived(
    selected ? sessionState.getSession(selected.id) : null
  );

  let isInfinite = $derived(selectedSession?.durationSeconds === null);

  let displayTime = $derived.by(() => {
    if (!selectedSession) return '00:00';
    return formatSessionTime(selectedSession);
  });

  let displaySub = $derived.by(() => {
    if (!selectedSession) return '';
    if (selectedSession.durationSeconds === null) return 'Infinite · Runs until stopped';
    return `${formatClock(selectedSession.elapsedSeconds)} / ${formatClock(selectedSession.durationSeconds)}`;
  });

  let progressPercent = $derived.by(() => {
    if (!selectedSession) return 0;
    if (selectedSession.durationSeconds === null) return 100;
    return Math.min(
      100,
      (selectedSession.elapsedSeconds / selectedSession.durationSeconds) * 100
    );
  });
</script>

<div class="card monitor-card">
  <div class="card-head">
    <div class="head-left">
      <h2 class="card-title">Live Monitor</h2>
      {#if sessionState.activeCount > 0}
        <span class="active-pill tabular">{sessionState.activeCount} running</span>
      {/if}
    </div>

    {#if sessionState.activeCount > 1}
      <button type="button" class="stop-all-btn" onclick={() => sessionState.stopAll()}>
        Stop All
      </button>
    {:else}
      <Icon name="clock" size={14} />
    {/if}
  </div>

  <div class="timer-block">
    <div class="timer-row">
      <div class="timer-display tabular" class:active={selectedSession !== null}>
        {displayTime}
      </div>
      {#if displaySub}
        <span class="timer-sub tabular">{displaySub}</span>
      {/if}
    </div>

    <div class="progress-track">
      <div
        class="progress-fill"
        class:infinite={isInfinite}
        style="width: {progressPercent}%"
      ></div>
    </div>
  </div>

  <div class="meta-list">
    <div class="meta-row">
      <span class="meta-key">Discord Client</span>
      <span class="meta-val" class:ok={sessionState.discordStatus === 'connected'}>
        {sessionState.discordStatus === 'connected'
          ? sessionState.discordProcessName
            ? `Connected (${sessionState.discordProcessName})`
            : 'Connected'
          : sessionState.discordStatus === 'checking'
            ? 'Checking'
            : sessionState.discordStatus === 'disabled'
              ? 'Auto-check off'
              : 'Not running'}
      </span>
    </div>
    <div class="meta-row">
      <span class="meta-key">Dummy Process</span>
      <span class="meta-val" class:ok={selectedSession !== null}>
        {selectedSession ? 'Running' : 'Not running'}
      </span>
    </div>
    <div class="meta-row">
      <span class="meta-key">Executable</span>
      <span class="meta-val">{catalogState.selectedExeName}</span>
    </div>
  </div>
</div>

<style>
  .card {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    padding: 14px 15px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .monitor-card {
    flex: 1;
    min-height: 0;
  }

  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--text-secondary);
    flex-shrink: 0;
  }

  .head-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .card-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .active-pill {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--status-success-soft);
    color: var(--status-success);
    font-size: 11.5px;
    font-weight: 600;
  }

  .stop-all-btn {
    height: 24px;
    padding: 0 9px;
    border-radius: var(--radius-sm);
    font-size: 11.5px;
    font-weight: 600;
    color: #fca5a5;
    background: rgba(239, 68, 68, 0.14);
  }

  .stop-all-btn:hover {
    background: rgba(239, 68, 68, 0.24);
  }

  .timer-block {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 9px;
  }

  .timer-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }

  .timer-display {
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--text-primary);
    line-height: 1.1;
  }

  .timer-display.active {
    color: var(--status-success);
  }

  .timer-sub {
    font-size: 11.5px;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .progress-track {
    width: 100%;
    height: 5px;
    border-radius: 999px;
    background: var(--bg-elevated);
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--accent-discord);
    border-radius: 999px;
    transition: width 220ms linear;
  }

  .progress-fill.infinite {
    background: var(--status-success);
    opacity: 0.75;
  }

  .meta-list {
    border-top: 1px solid var(--border-subtle);
    padding-top: 9px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    flex-shrink: 0;
  }

  .meta-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 12.5px;
  }

  .meta-key {
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .meta-val {
    color: var(--text-secondary);
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .meta-val.ok {
    color: var(--status-success);
  }
</style>
