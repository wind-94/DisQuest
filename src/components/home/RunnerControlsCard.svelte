<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import MinutesStepper from '../ui/MinutesStepper.svelte';
  import { catalogState } from '../../state/catalogState.svelte';
  import { sessionState } from '../../state/sessionState.svelte';
  import type { DurationPresetKey } from '../../types/session';

  const presets: { key: DurationPresetKey; label: string }[] = [
    { key: '16m30s', label: '16m 30s' },
    { key: '30m', label: '30m' },
    { key: 'infinite', label: 'Infinite' },
    { key: 'custom', label: 'Custom' }
  ];

  let selected = $derived(catalogState.selectedGame);
  let isSelectedRunning = $derived(
    selected ? sessionState.isGameRunning(selected.id) : false
  );
  let isSelectedQueued = $derived(
    selected ? sessionState.isQueued(selected.id) : false
  );

  function handlePrimaryAction(): void {
    if (!selected) return;

    if (isSelectedRunning) {
      void sessionState.stopGame(selected.id);
    } else {
      void sessionState.startGame(selected, catalogState.selectedExeName);
    }
  }

  function handleAddToQueue(): void {
    if (!selected || isSelectedQueued) return;
    sessionState.enqueueGame(selected, catalogState.selectedExeName);
  }
</script>

<div class="card">
  <div class="card-head">
    <h2 class="card-title">Runner Controls</h2>
    <span class="state-badge" class:running={isSelectedRunning}>
      {isSelectedRunning ? 'Running' : 'Idle'}
    </span>
  </div>

  {#if selected}
    <div class="selected-banner">
      <div class="selected-title-row">
        <span class="selected-name">{selected.name}</span>
        {#if selected.verified}
          <Icon name="verified" size={13} />
        {/if}
      </div>
      <span class="selected-exe">{catalogState.selectedExeName}</span>
    </div>
  {:else}
    <p class="card-sub">Select a game on the left to start simulation.</p>
  {/if}

  <div class="preset-block">
    <div class="preset-head">
      <span class="field-label">Duration</span>
      {#if sessionState.preset === 'custom'}
        <MinutesStepper
          compact
          value={sessionState.customMinutes}
          ariaLabel="Custom minutes"
          onChange={(minutes) => sessionState.setCustomMinutes(minutes)}
        />
      {/if}
    </div>

    <div class="preset-row">
      {#each presets as item}
        <button
          type="button"
          class="preset-btn tabular"
          class:active={sessionState.preset === item.key}
          onclick={() => sessionState.setPreset(item.key)}
        >
          {item.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="action-row">
    <button
      type="button"
      class="primary-btn"
      class:stop={isSelectedRunning}
      disabled={!selected}
      onclick={handlePrimaryAction}
    >
      <Icon name={isSelectedRunning ? 'stop' : 'play'} size={13} />
      <span>{isSelectedRunning ? 'Stop Quest' : 'Start Quest'}</span>
    </button>

    <button
      type="button"
      class="secondary-btn"
      disabled={!selected || isSelectedQueued}
      onclick={handleAddToQueue}
    >
      {#if isSelectedQueued}
        <Icon name="check" size={13} />
        <span>Queued</span>
      {:else}
        <span>Add to Queue</span>
      {/if}
    </button>
  </div>

  {#if sessionState.runnerError}
    <p class="runner-error">{sessionState.runnerError}</p>
  {/if}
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
    flex-shrink: 0;
  }

  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--text-secondary);
  }

  .card-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .state-badge {
    padding: 2px 9px;
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--text-secondary);
    font-size: 11.5px;
    font-weight: 500;
  }

  .state-badge.running {
    background: var(--status-success-soft);
    color: var(--status-success);
  }

  .card-sub {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-secondary);
  }

  .selected-banner {
    padding: 9px 11px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .selected-title-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .selected-name {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .selected-exe {
    font-size: 12px;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .preset-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .preset-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 20px;
  }

  .field-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--text-secondary);
  }

  .preset-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
  }

  .preset-btn {
    height: 30px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-secondary);
    font-size: 12px;
    font-weight: 500;
    transition: background var(--transition-fast), color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .preset-btn:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .preset-btn.active {
    background: var(--accent-soft);
    border-color: var(--accent-discord);
    color: var(--text-primary);
  }

  .action-row {
    display: grid;
    grid-template-columns: 1.3fr 1fr;
    gap: 8px;
  }

  .primary-btn,
  .secondary-btn {
    height: 36px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    transition: background var(--transition-fast), opacity var(--transition-fast);
  }

  .primary-btn {
    background: var(--accent-discord);
    color: #ffffff;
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

  .primary-btn:disabled,
  .secondary-btn:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .secondary-btn {
    background: var(--bg-button);
    color: var(--text-primary);
  }

  .secondary-btn:hover:not(:disabled) {
    background: var(--bg-button-hover);
  }

  .runner-error {
    margin: 0;
    font-size: 12px;
    color: #fca5a5;
  }
</style>
