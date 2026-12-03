<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import { catalogState } from '../../state/catalogState.svelte';
  import { sessionState } from '../../state/sessionState.svelte';
  import type { DetectableGame } from '../../types/game';

  interface Props {
    query: string;
    highlightedIndex: number;
    onAddToList: (game: DetectableGame) => void;
    onAddToQueue: (game: DetectableGame) => void;
  }

  let { query, highlightedIndex, onAddToList, onAddToQueue }: Props = $props();
</script>

<div class="dropdown" role="listbox" aria-label="Search results">
  {#if catalogState.isRefreshing && catalogState.catalogCount === 0}
    <div class="dropdown-empty">
      Downloading Discord game index...
    </div>
  {:else if catalogState.catalogError && catalogState.catalogCount === 0}
    <div class="dropdown-empty">
      {catalogState.catalogError}
    </div>
  {:else if catalogState.catalogCount === 0}
    <div class="dropdown-empty">
      Game index is empty — click Refresh to load Discord games.
    </div>
  {:else if catalogState.searchResults.length === 0}
    <div class="dropdown-empty">
      No games found matching "{query.trim()}"
    </div>
  {:else}
    {#each catalogState.searchResults as game, index (game.id)}
      {@const inList = catalogState.isInMyList(game.id)}
      {@const inQueue = sessionState.isQueued(game.id)}
      <div
        role="option"
        aria-selected={index === highlightedIndex}
        class="result-row"
        class:highlighted={index === highlightedIndex}
      >
        <button
          type="button"
          class="result-main"
          onclick={() => onAddToList(game)}
        >
          <span class="result-title">
            <span class="result-name">{game.name}</span>
            {#if game.verified}
              <Icon name="verified" size={13} />
            {/if}
          </span>
          <span class="result-exe">{catalogState.getPrimaryExe(game)}</span>
        </button>

        <div class="result-actions">
          <button
            type="button"
            class="action-pill list-pill"
            class:done={inList}
            onclick={() => onAddToList(game)}
          >
            <Icon name={inList ? 'check' : 'plus'} size={12} />
            <span>{inList ? 'In List' : 'Add to List'}</span>
          </button>

          <button
            type="button"
            class="action-pill queue-pill"
            class:done={inQueue}
            onclick={() => onAddToQueue(game)}
          >
            <Icon name={inQueue ? 'check' : 'plus'} size={12} />
            <span>{inQueue ? 'Queued' : 'Add to Queue'}</span>
          </button>
        </div>
      </div>
    {/each}
  {/if}
</div>

<style>
  .dropdown {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 40;
    max-height: 320px;
    overflow-y: auto;
    padding: 6px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-default);
    background: var(--bg-surface);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .dropdown-empty {
    padding: 18px 12px;
    text-align: center;
    font-size: 13px;
    color: var(--text-muted);
  }

  .result-row {
    width: 100%;
    padding: 6px 8px;
    border-radius: var(--radius-sm);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    transition: background var(--transition-fast);
  }

  .result-row:hover,
  .result-row.highlighted {
    background: var(--bg-elevated);
  }

  .result-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
    text-align: left;
    padding: 2px 4px;
  }

  .result-title {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .result-name {
    font-size: 13.5px;
    font-weight: 500;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result-exe {
    font-size: 11.5px;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .action-pill {
    height: 27px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    font-size: 12px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .list-pill {
    background: var(--accent-soft);
    color: var(--accent-primary);
  }

  .list-pill:hover:not(.done) {
    background: rgba(88, 101, 242, 0.24);
  }

  .queue-pill {
    background: var(--bg-button);
    color: var(--text-primary);
  }

  .queue-pill:hover:not(.done) {
    background: var(--bg-button-hover);
  }

  .action-pill.done {
    background: var(--status-success-soft);
    color: var(--status-success);
  }
</style>
