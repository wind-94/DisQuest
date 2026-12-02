<script lang="ts">
  import RunnerControlsCard from './RunnerControlsCard.svelte';
  import LiveMonitorCard from './LiveMonitorCard.svelte';
</script>

<aside class="session-pane">
  <RunnerControlsCard />
  <LiveMonitorCard />
</aside>

<style>
  .session-pane {
    height: 100%;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
