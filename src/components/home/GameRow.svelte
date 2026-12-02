<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import type { DetectableGame } from '../../types/game';

  interface Props {
    game: DetectableGame;
    exeName: string;
    selected: boolean;
    running: boolean;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
  }

  let { game, exeName, selected, running, onSelect, onRemove }: Props = $props();

  let initials = $derived(
    game.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
  );
</script>

<div class="game-row" class:selected>
  <button
    type="button"
    class="row-main"
    onclick={() => onSelect(game.id)}
  >
    <span class="avatar">{initials}</span>

    <span class="row-info">
      <span class="title-line">
        <span class="game-name">{game.name}</span>
        {#if game.verified}
          <Icon name="verified" size={13} />
        {/if}
        {#if running}
          <span class="running-badge">Running</span>
        {/if}
      </span>
      <span class="exe-name">{exeName}</span>
    </span>
  </button>

  <button
    type="button"
    class="remove-btn"
    aria-label={`Remove ${game.name}`}
    onclick={() => onRemove(game.id)}
  >
    Remove
  </button>
</div>

<style>
  .game-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 62px;
    padding: 7px 12px 7px 8px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    transition: background var(--transition-fast), border-color var(--transition-fast);
  }

  .game-row:hover {
    background: var(--bg-elevated);
    border-color: var(--border-default);
  }

  .game-row.selected {
    background: var(--accent-soft);
    border-color: var(--accent-discord);
  }

  .row-main {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 13px;
    padding: 4px 6px;
    text-align: left;
  }

  .avatar {
    width: 38px;
    height: 38px;
    flex-shrink: 0;
    border-radius: 7px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-default);
    color: var(--text-secondary);
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .game-row.selected .avatar {
    background: rgba(88, 101, 242, 0.22);
    border-color: rgba(88, 101, 242, 0.45);
    color: var(--text-primary);
  }

  .row-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .title-line {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }

  .game-name {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .running-badge {
    flex-shrink: 0;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--status-success-soft);
    color: var(--status-success);
    font-size: 11px;
    font-weight: 600;
  }

  .exe-name {
    font-size: 12px;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .remove-btn {
    flex-shrink: 0;
    height: 28px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    font-size: 12.5px;
    font-weight: 500;
    color: var(--status-danger-soft, #f87171);
    opacity: 0.85;
    transition: opacity var(--transition-fast), background var(--transition-fast),
      color var(--transition-fast);
  }

  .remove-btn:hover {
    opacity: 1;
    background: rgba(239, 68, 68, 0.14);
    color: #fca5a5;
  }
</style>
