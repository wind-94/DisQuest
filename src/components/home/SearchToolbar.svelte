<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from '../ui/Icon.svelte';
  import SearchResultsDropdown from './SearchResultsDropdown.svelte';
  import { appState } from '../../state/appState.svelte';
  import { catalogState } from '../../state/catalogState.svelte';
  import { sessionState } from '../../state/sessionState.svelte';
  import type { DetectableGame } from '../../types/game';

  let inputEl = $state<HTMLInputElement | null>(null);
  let fieldEl = $state<HTMLDivElement | null>(null);
  let dropdownOpen = $state(false);
  let highlightedIndex = $state(0);

  let hasQuery = $derived(appState.searchQuery.trim().length > 0);
  let searchDebounce: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    const q = appState.searchQuery;
    highlightedIndex = 0;

    if (searchDebounce !== null) {
      clearTimeout(searchDebounce);
      searchDebounce = null;
    }

    if (q.trim().length > 0) {
      dropdownOpen = true;
      searchDebounce = setTimeout(() => {
        void catalogState.runSearch(q);
      }, 40);
    } else {
      catalogState.searchResults = [];
    }

    return () => {
      if (searchDebounce !== null) {
        clearTimeout(searchDebounce);
        searchDebounce = null;
      }
    };
  });

  function addGameToList(game: DetectableGame): void {
    catalogState.addGameToList(game);
    appState.searchQuery = '';
    dropdownOpen = false;
  }

  function addGameToQueue(game: DetectableGame): void {
    const exeName = catalogState.getSelectedExe(game);
    sessionState.enqueueGame(game, exeName);
  }

  function handleInputKeydown(event: KeyboardEvent): void {
    const results = catalogState.searchResults;
    if (!dropdownOpen || results.length === 0) {
      if (event.key === 'Escape') {
        appState.searchQuery = '';
        dropdownOpen = false;
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      highlightedIndex = (highlightedIndex + 1) % results.length;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      highlightedIndex = (highlightedIndex - 1 + results.length) % results.length;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = results[highlightedIndex] ?? results[0];
      if (chosen) addGameToList(chosen);
    } else if (event.key === 'Escape') {
      dropdownOpen = false;
    }
  }

  onMount(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputEl?.focus();
        inputEl?.select();
        if (appState.searchQuery.trim()) dropdownOpen = true;
      }
    };

    const onPointerDown = (event: MouseEvent) => {
      if (fieldEl && !fieldEl.contains(event.target as Node)) {
        dropdownOpen = false;
      }
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onGlobalKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  });
</script>

<div class="toolbar">
  <div class="search-field" bind:this={fieldEl}>
    <span class="search-icon">
      <Icon name="search" size={14} />
    </span>
    <input
      bind:this={inputEl}
      type="text"
      class="search-input"
      placeholder="Search Discord games to add... (Ctrl+K)"
      bind:value={appState.searchQuery}
      onfocus={() => {
        if (hasQuery) dropdownOpen = true;
      }}
      onkeydown={handleInputKeydown}
    />
    {#if appState.searchQuery}
      <button
        type="button"
        class="clear-btn"
        aria-label="Clear search"
        onclick={() => {
          appState.searchQuery = '';
          dropdownOpen = false;
          inputEl?.focus();
        }}
      >
        <Icon name="close" size={12} />
      </button>
    {/if}

    {#if dropdownOpen && hasQuery}
      <SearchResultsDropdown
        query={appState.searchQuery}
        {highlightedIndex}
        onAddToList={addGameToList}
        onAddToQueue={addGameToQueue}
      />
    {/if}
  </div>

  <div class="toolbar-actions">
    <button
      type="button"
      class="tool-btn"
      class:spinning={catalogState.isRefreshing}
      title={`Refresh Discord game index (Last updated: ${catalogState.lastUpdatedLabel})`}
      onclick={() => catalogState.refreshCatalog()}
    >
      <span class="refresh-icon">
        <Icon name="refresh" size={14} />
      </span>
      <span>{catalogState.isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
    </button>
    <button
      type="button"
      class="tool-btn"
      title="Add custom executable"
      onclick={() => appState.openCustomExeModal()}
    >
      <Icon name="plus" size={14} />
      <span>Custom Exe</span>
    </button>
  </div>
</div>

<style>
  .toolbar {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }

  .search-field {
    flex: 1;
    position: relative;
    display: flex;
    align-items: center;
  }

  .search-icon {
    position: absolute;
    left: 13px;
    color: var(--text-muted);
    display: inline-flex;
    pointer-events: none;
  }

  .search-input {
    width: 100%;
    height: 38px;
    padding: 0 34px 0 36px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-default);
    background: var(--bg-input);
    color: var(--text-primary);
    font-size: 13.5px;
    transition: border-color var(--transition-fast), background var(--transition-fast);
  }

  .search-input::placeholder {
    color: var(--text-muted);
  }

  .search-input:focus {
    outline: none;
    border-color: var(--border-focus);
  }

  .clear-btn {
    position: absolute;
    right: 8px;
    width: 24px;
    height: 24px;
    border-radius: var(--radius-sm);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary);
  }

  .clear-btn:hover {
    background: var(--bg-button);
    color: var(--text-primary);
  }

  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .tool-btn {
    height: 38px;
    padding: 0 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-default);
    background: var(--bg-surface);
    color: var(--text-secondary);
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    font-weight: 500;
    transition: background var(--transition-fast), color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .tool-btn:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
    border-color: var(--bg-button-hover);
  }

  .refresh-icon {
    display: inline-flex;
  }

  .tool-btn.spinning .refresh-icon {
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
