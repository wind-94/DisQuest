<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import { closeWindow, minimizeWindow } from '../../services/windowControls';
</script>

<header class="titlebar" data-tauri-drag-region>
  <div class="title-left" data-tauri-drag-region>
    <Icon name="logo" size={15} />
    <span class="title-text">DisQuest</span>
  </div>

  <div class="window-controls">
    <button
      type="button"
      class="win-btn"
      aria-label="Minimize window"
      onclick={() => minimizeWindow()}
    >
      <Icon name="minimize" size={12} />
    </button>
    <button
      type="button"
      class="win-btn close"
      aria-label="Close window"
      onclick={() => closeWindow()}
    >
      <Icon name="close" size={12} />
    </button>
  </div>
</header>

<style>
  .titlebar {
    height: var(--titlebar-height);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-left: 12px;
    background: var(--bg-titlebar);
    flex-shrink: 0;
  }

  .title-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .title-text {
    font-size: 12px;
    font-weight: 500;
    color: var(--text-secondary);
  }

  .window-controls {
    display: flex;
    align-items: stretch;
    height: 100%;
  }

  .win-btn {
    width: 42px;
    height: 100%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary);
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .win-btn:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .win-btn.close:hover {
    background: var(--status-danger);
    color: #ffffff;
  }
</style>
