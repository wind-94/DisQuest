<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import QueueItemRow from './QueueItemRow.svelte';
  import { appState } from '../../state/appState.svelte';
  import { formatSessionTime, sessionState } from '../../state/sessionState.svelte';
</script>

<section class="queue-panel">
  <div class="panel-header">
    <div class="header-left">
      <h1 class="panel-title">Quest Queue</h1>
      <span class="count-pill tabular">
        {sessionState.queueCount} queued
      </span>
    </div>

    <div class="header-actions">
      {#if sessionState.queueCount > 0}
        <button type="button" class="ghost-btn" onclick={() => sessionState.clearQueue()}>
          Clear All
        </button>
      {/if}

      <button
        type="button"
        class="primary-btn"
        class:stop={sessionState.isQueueRunning}
        disabled={!sessionState.isQueueRunning && sessionState.queueCount === 0}
        onclick={() =>
          sessionState.isQueueRunning
            ? sessionState.stopAll()
            : sessionState.startQueue()}
      >
        <Icon name={sessionState.isQueueRunning ? 'stop' : 'play'} size={13} />
        <span>{sessionState.isQueueRunning ? 'Stop Queue' : 'Run Queue'}</span>
      </button>
    </div>
  </div>

  {#if sessionState.primarySession}
    {@const active = sessionState.primarySession}
    <div class="active-banner">
      <div class="active-left">
        <span class="live-dot"></span>
        <span class="active-text">
          Running <strong>{active.name}</strong>
          <span class="active-exe">({active.exeName})</span>
        </span>
      </div>
      <span class="active-timer tabular">
        {formatSessionTime(active)}{active.durationSeconds === null ? ' · ∞' : ''}
      </span>
    </div>
  {/if}

  <div class="panel-body">
    {#if sessionState.queueCount === 0}
      <div class="empty-state">
        <div class="empty-icon">
          <Icon name="queue" size={18} />
        </div>
        <p class="empty-title">Queue is empty</p>
        <p class="empty-sub">Add games from Home to run them back-to-back automatically.</p>
        <button type="button" class="browse-btn" onclick={() => appState.setTab('home')}>
          Browse Games
        </button>
      </div>
    {:else}
      <div class="queue-list" role="list">
        {#each sessionState.queue as item, index (item.id)}
          <QueueItemRow
            {item}
            {index}
            total={sessionState.queue.length}
            onMoveUp={() => sessionState.moveQueueItem(index, -1)}
            onMoveDown={() => sessionState.moveQueueItem(index, 1)}
            onRemove={() => sessionState.removeFromQueue(item.id)}
          />
        {/each}
      </div>
    {/if}
  </div>
</section>

<style>
  .queue-panel {
    flex: 1;
    min-height: 0;
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .panel-header {
    padding: 14px 18px;
    border-bottom: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .panel-title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .count-pill {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--text-muted);
    font-size: 11.5px;
    font-weight: 500;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ghost-btn {
    height: 34px;
    padding: 0 12px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-secondary);
    font-size: 12.5px;
    font-weight: 500;
  }

  .ghost-btn:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .primary-btn {
    height: 34px;
    padding: 0 14px;
    border-radius: var(--radius-sm);
    background: var(--accent-discord);
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .primary-btn:hover:not(:disabled) {
    background: var(--accent-discord-hover);
  }

  .primary-btn.stop {
    background: var(--status-danger);
  }

  .primary-btn.stop:hover {
    background: #dc2626;
  }

  .primary-btn:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .active-banner {
    padding: 10px 18px;
    border-bottom: 1px solid var(--border-subtle);
    background: var(--status-success-soft);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
  }

  .active-left {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }

  .live-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--status-success);
    flex-shrink: 0;
  }

  .active-text {
    font-size: 13px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .active-exe {
    color: var(--text-secondary);
    font-size: 12px;
  }

  .active-timer {
    font-size: 13px;
    font-weight: 600;
    color: var(--status-success);
    flex-shrink: 0;
  }

  .panel-body {
    flex: 1;
    min-height: 0;
    padding: 14px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }

  .queue-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .empty-state {
    flex: 1;
    border: 1px dashed var(--border-default);
    border-radius: var(--radius-md);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 24px;
    text-align: center;
  }

  .empty-icon {
    width: 38px;
    height: 38px;
    border-radius: var(--radius-md);
    background: var(--bg-elevated);
    color: var(--text-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .empty-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .empty-sub {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-muted);
  }

  .browse-btn {
    margin-top: 4px;
    height: 32px;
    padding: 0 14px;
    border-radius: var(--radius-sm);
    background: var(--bg-button);
    color: var(--text-primary);
    font-size: 12.5px;
    font-weight: 500;
  }

  .browse-btn:hover {
    background: var(--bg-button-hover);
  }
</style>
