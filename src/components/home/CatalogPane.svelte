<script lang="ts">
  import GameList from './GameList.svelte';
  import { catalogState } from '../../state/catalogState.svelte';
</script>

<section class="catalog-pane">
  <div class="pane-header">
    <div class="pane-title-group">
      <h2 class="pane-title">Games</h2>
      <span class="count-pill tabular">
        {catalogState.myGames.length}
        {catalogState.myGames.length === 1 ? 'game' : 'games'}
      </span>
    </div>
  </div>

  <div class="pane-body">
    <GameList />
  </div>
</section>

<style>
  .catalog-pane {
    height: 100%;
    min-height: 0;
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .pane-header {
    padding: 13px 16px;
    border-bottom: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
  }

  .pane-title-group {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .pane-title {
    margin: 0;
    font-size: 14px;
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

  .pane-body {
    flex: 1;
    min-height: 0;
    padding: 12px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }
</style>
