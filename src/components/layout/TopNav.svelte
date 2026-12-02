<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import { appState } from '../../state/appState.svelte';
  import { sessionState } from '../../state/sessionState.svelte';
  import type { TopNavItem } from '../../types/navigation';

  const navItems: TopNavItem[] = [
    { id: 'home', label: 'Home' },
    { id: 'queue', label: 'Queue' },
    { id: 'settings', label: 'Settings' }
  ];
</script>

<nav class="topnav" aria-label="Main navigation">
  <div class="topnav-inner">
    <button type="button" class="brand-btn" onclick={() => appState.setTab('home')}>
      <Icon name="logo" size={20} />
      <span class="brand-name">DisQuest</span>
    </button>

    <div class="nav-links">
      {#each navItems as item}
        <button
          type="button"
          class="nav-link"
          class:active={appState.activeTab === item.id}
          onclick={() => appState.setTab(item.id)}
        >
          <span>{item.label}</span>
          {#if item.id === 'queue' && sessionState.queueCount > 0}
            <span class="nav-badge tabular">{sessionState.queueCount}</span>
          {/if}
        </button>
      {/each}
    </div>
  </div>
</nav>

<style>
  .topnav {
    height: var(--topnav-height);
    width: 100%;
    border-bottom: 1px solid var(--border-subtle);
    background: var(--bg-canvas);
    flex-shrink: 0;
  }

  .topnav-inner {
    height: 100%;
    width: 100%;
    max-width: 1320px;
    margin: 0 auto;
    padding: 0 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .brand-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    border-radius: var(--radius-sm);
    padding: 4px 2px;
  }

  .brand-name {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--text-primary);
  }

  .nav-links {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .nav-link {
    height: 30px;
    padding: 0 12px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: color var(--transition-fast), background var(--transition-fast);
  }

  .nav-link:hover {
    color: var(--text-primary);
    background: var(--bg-surface);
  }

  .nav-link.active {
    color: var(--text-primary);
    background: var(--bg-elevated);
  }

  .nav-badge {
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent-primary);
    font-size: 11px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
</style>
