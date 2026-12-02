<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import GameRow from './GameRow.svelte';
  import { catalogState } from '../../state/catalogState.svelte';
  import { sessionState } from '../../state/sessionState.svelte';
</script>

{#if catalogState.myGames.length === 0}
  <div class="empty-results">
    <div class="empty-icon">
      <Icon name="gamepad" size={20} />
    </div>
    <p class="empty-title">No games added yet</p>
    <p class="empty-sub">Search above to find a game and add it to your list.</p>
  </div>
{:else}
  <div class="game-list" role="list">
    {#each catalogState.myGames as game (game.id)}
      <GameRow
        {game}
        exeName={catalogState.getSelectedExe(game)}
        selected={catalogState.selectedGameId === game.id}
        running={sessionState.isGameRunning(game.id)}
        onSelect={(id) => catalogState.selectGame(id)}
        onRemove={(id) => {
          if (sessionState.isGameRunning(id)) {
            void sessionState.stopGame(id);
          }
          catalogState.removeGame(id);
        }}
      />
    {/each}
  </div>
{/if}

<style>
  .game-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .empty-results {
    flex: 1;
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
    margin-bottom: 2px;
  }

  .empty-title {
    margin: 0;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .empty-sub {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-muted);
  }
</style>
