<script lang="ts">
  import SearchToolbar from '../home/SearchToolbar.svelte';
  import CatalogPane from '../home/CatalogPane.svelte';
  import SessionPane from '../home/SessionPane.svelte';
</script>

<section class="home-view">
  <SearchToolbar />

  <div class="workspace-grid">
    <CatalogPane />
    <SessionPane />
  </div>
</section>

<style>
  .home-view {
    width: 100%;
    max-width: 1320px;
    margin: 0 auto;
    padding: 14px 24px 16px;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .workspace-grid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1.35fr 1fr;
    grid-template-rows: minmax(0, 1fr);
    gap: 14px;
  }

  @media (max-width: 780px) {
    .workspace-grid {
      grid-template-columns: 1fr;
      grid-template-rows: auto;
    }
  }
</style>
