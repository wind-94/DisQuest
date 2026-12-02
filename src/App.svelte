<script lang="ts">
  import Titlebar from './components/layout/Titlebar.svelte';
  import TopNav from './components/layout/TopNav.svelte';
  import HomeView from './components/views/HomeView.svelte';
  import QueueView from './components/views/QueueView.svelte';
  import SettingsView from './components/views/SettingsView.svelte';
  import CustomGameModal from './components/modals/CustomGameModal.svelte';
  import { appState } from './state/appState.svelte';
  import './state/settingsState.svelte';
</script>

<div class="app-frame">
  <Titlebar />
  <TopNav />

  <main class="main-stage">
    {#if appState.activeTab === 'home'}
      <HomeView />
    {:else if appState.activeTab === 'queue'}
      <QueueView />
    {:else}
      <SettingsView />
    {/if}
  </main>

  <CustomGameModal />
</div>

<style>
  .app-frame {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: var(--bg-canvas);
  }

  .main-stage {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
</style>
