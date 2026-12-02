<script lang="ts">
  import QueuePanel from '../queue/QueuePanel.svelte';
</script>

<section class="queue-view">
  <QueuePanel />
</section>

<style>
  .queue-view {
    width: 100%;
    max-width: 1320px;
    margin: 0 auto;
    padding: 18px 24px 20px;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
</style>
