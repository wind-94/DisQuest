<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import { formatClock } from '../../state/sessionState.svelte';
  import type { QueueItem } from '../../types/session';

  interface Props {
    item: QueueItem;
    index: number;
    total: number;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onRemove: () => void;
  }

  let { item, index, total, onMoveUp, onMoveDown, onRemove }: Props = $props();

  let initials = $derived(
    item.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
  );
</script>

<div class="queue-row" role="listitem">
  <span class="order-num tabular">#{index + 1}</span>
  <span class="avatar">{initials}</span>

  <div class="row-info">
    <div class="title-line">
      <span class="game-name">{item.name}</span>
      {#if item.verified}
        <Icon name="verified" size={13} />
      {/if}
    </div>
    <span class="exe-name">{item.exeName}</span>
  </div>

  <span class="duration-pill tabular">
    {item.durationSeconds === null ? '∞' : formatClock(item.durationSeconds)}
  </span>

  <div class="row-actions">
    <button
      type="button"
      class="icon-btn"
      aria-label="Move up"
      disabled={index === 0}
      onclick={onMoveUp}
    >
      <Icon name="arrow-up" size={13} />
    </button>
    <button
      type="button"
      class="icon-btn"
      aria-label="Move down"
      disabled={index === total - 1}
      onclick={onMoveDown}
    >
      <Icon name="arrow-down" size={13} />
    </button>
    <button
      type="button"
      class="remove-btn"
      onclick={onRemove}
    >
      Remove
    </button>
  </div>
</div>

<style>
  .queue-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
  }

  .order-num {
    width: 24px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .avatar {
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border-radius: var(--radius-sm);
    background: var(--bg-elevated);
    border: 1px solid var(--border-default);
    color: var(--text-secondary);
    font-size: 11.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .row-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .title-line {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .game-name {
    font-size: 13.5px;
    font-weight: 500;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .exe-name {
    font-size: 11.5px;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .duration-pill {
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    background: var(--bg-elevated);
    color: var(--text-secondary);
    font-size: 11.5px;
    font-weight: 500;
    flex-shrink: 0;
  }

  .row-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .icon-btn {
    width: 26px;
    height: 26px;
    border-radius: var(--radius-sm);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary);
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .icon-btn:hover:not(:disabled) {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .icon-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .remove-btn {
    height: 26px;
    padding: 0 9px;
    border-radius: var(--radius-sm);
    font-size: 12px;
    font-weight: 500;
    color: var(--status-danger-soft, #f87171);
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .remove-btn:hover {
    background: rgba(239, 68, 68, 0.14);
    color: #fca5a5;
  }
</style>
