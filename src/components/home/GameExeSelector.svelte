<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '../ui/Icon.svelte';
  import type { DetectableGame, GameExecutable } from '../../types/game';

  interface Props {
    game: DetectableGame;
    selectedExe: string;
    executables: GameExecutable[];
    disabled: boolean;
    onSelectExe: (exeName: string) => void;
  }

  let { game, selectedExe, executables, disabled, onSelectExe }: Props = $props();

  let open = $state(false);
  let containerEl = $state<HTMLDivElement | null>(null);
  let hasMultiple = $derived(executables.length > 1);

  $effect(() => {
    void game.id;
    if (disabled || !hasMultiple) {
      open = false;
    }
  });

  function toggleMenu(): void {
    if (!hasMultiple || disabled) return;
    open = !open;
  }

  function pickOption(exeName: string): void {
    onSelectExe(exeName);
    open = false;
  }

  onMount(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (containerEl && !containerEl.contains(event.target as Node)) {
        open = false;
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        open = false;
      }
    };

    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  });
</script>

<div class="selector-root" bind:this={containerEl}>
  {#if hasMultiple}
    <button
      type="button"
      class="selected-banner interactive"
      class:open
      {disabled}
      aria-haspopup="listbox"
      aria-expanded={open}
      onclick={toggleMenu}
    >
      <div class="banner-text">
        <div class="selected-title-row">
          <span class="selected-name">{game.name}</span>
          {#if game.verified}
            <Icon name="verified" size={13} />
          {/if}
        </div>
        <span class="selected-exe">{selectedExe}</span>
      </div>

      <span class="chevron" class:rotated={open}>
        <Icon name="chevron-down" size={14} />
      </span>
    </button>
  {:else}
    <div class="selected-banner">
      <div class="banner-text">
        <div class="selected-title-row">
          <span class="selected-name">{game.name}</span>
          {#if game.verified}
            <Icon name="verified" size={13} />
          {/if}
        </div>
        <span class="selected-exe">{selectedExe}</span>
      </div>
    </div>
  {/if}

  {#if open && hasMultiple}
    <div class="exe-menu" role="listbox" aria-label="Choose executable">
      {#each executables as exe (exe.name)}
        {@const active = exe.name === selectedExe}
        <button
          type="button"
          role="option"
          aria-selected={active}
          class="exe-option"
          class:active
          onclick={() => pickOption(exe.name)}
        >
          <span class="option-main">
            <span class="option-name">{exe.name}</span>
            {#if exe.isLauncher}
              <span class="launcher-tag">Launcher</span>
            {/if}
          </span>
          {#if active}
            <span class="option-check">
              <Icon name="check" size={13} />
            </span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .selector-root {
    position: relative;
  }

  .selected-banner {
    width: 100%;
    padding: 9px 11px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    text-align: left;
    transition: border-color var(--transition-fast), background var(--transition-fast);
  }

  .selected-banner.interactive:hover:not(:disabled),
  .selected-banner.open {
    border-color: var(--border-focus);
    background: var(--bg-elevated);
  }

  .selected-banner.interactive:disabled {
    cursor: default;
  }

  .banner-text {
    min-width: 0;
    flex: 1;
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
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .selected-exe {
    font-size: 12px;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .chevron {
    flex-shrink: 0;
    color: var(--text-secondary);
    display: inline-flex;
    transition: transform var(--transition-fast), color var(--transition-fast);
  }

  .selected-banner.interactive:hover:not(:disabled) .chevron,
  .selected-banner.open .chevron {
    color: var(--text-primary);
  }

  .chevron.rotated {
    transform: rotate(180deg);
  }

  .exe-menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 30;
    max-height: 190px;
    overflow-y: auto;
    padding: 5px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-default);
    background: var(--bg-surface);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.48);
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .exe-option {
    width: 100%;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    text-align: left;
    color: var(--text-secondary);
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .exe-option:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .exe-option.active {
    background: var(--accent-soft);
    color: var(--text-primary);
  }

  .option-main {
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .option-name {
    font-size: 12.5px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .launcher-tag {
    flex-shrink: 0;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-default);
    color: var(--text-muted);
    font-size: 10.5px;
    font-weight: 500;
  }

  .option-check {
    flex-shrink: 0;
    color: var(--accent-primary);
    display: inline-flex;
  }
</style>
