<script lang="ts">
  import SettingsPanel from '../settings/SettingsPanel.svelte';
</script>

<section class="settings-view">
  <SettingsPanel />
</section>

<style>
  .settings-view {
    width: 100%;
    max-width: 1320px;
    margin: 0 auto;
    padding: 14px 24px 16px;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
</style>
