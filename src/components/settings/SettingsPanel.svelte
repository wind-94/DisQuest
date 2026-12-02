<script lang="ts">
  import MinutesStepper from '../ui/MinutesStepper.svelte';
  import SettingToggleRow from './SettingToggleRow.svelte';
  import { catalogState } from '../../state/catalogState.svelte';
  import { settingsState } from '../../state/settingsState.svelte';
  import type { DurationPresetKey } from '../../types/session';

  const presets: { key: DurationPresetKey; label: string }[] = [
    { key: '16m30s', label: '16m 30s' },
    { key: '30m', label: '30m' },
    { key: 'infinite', label: 'Infinite' },
    { key: 'custom', label: 'Custom' }
  ];
</script>

<div class="settings-layout">
  <section class="settings-card">
    <div class="card-head">
      <div>
        <h2 class="card-title">Default Duration</h2>
        <p class="card-sub">Preset selected automatically when DisQuest launches.</p>
      </div>
      {#if settingsState.values.defaultPreset === 'custom'}
        <MinutesStepper
          value={settingsState.values.defaultCustomMinutes}
          ariaLabel="Default custom minutes"
          onChange={(minutes) => settingsState.setDefaultCustomMinutes(minutes)}
        />
      {/if}
    </div>

    <div class="preset-row">
      {#each presets as item}
        <button
          type="button"
          class="preset-btn tabular"
          class:active={settingsState.values.defaultPreset === item.key}
          onclick={() => settingsState.setDefaultPreset(item.key)}
        >
          {item.label}
        </button>
      {/each}
    </div>
  </section>

  <section class="settings-card">
    <div class="card-head">
      <div>
        <h2 class="card-title">Runner &amp; Behavior</h2>
        <p class="card-sub">Control cleanup and Discord client detection.</p>
      </div>
    </div>

    <div class="toggle-list">
      <SettingToggleRow
        title="Auto-clean temporary executables"
        description="Remove generated dummy folders and terminate child processes when stopped or closed."
        checked={settingsState.values.autoCleanTempFiles}
        onToggle={() => settingsState.toggleSetting('autoCleanTempFiles')}
      />
      <SettingToggleRow
        title="Auto-check Discord client status"
        description="Periodically verify whether Discord is running in the background."
        checked={settingsState.values.autoCheckDiscord}
        onToggle={() => settingsState.toggleSetting('autoCheckDiscord')}
      />
      <SettingToggleRow
        title="Local Discord RPC (IPC)"
        description="Send SET_ACTIVITY over discord-ipc-0 alongside the dummy process. Leave off for pure OS process detection."
        checked={settingsState.values.enableLocalRpc}
        onToggle={() => settingsState.toggleSetting('enableLocalRpc')}
      />
    </div>
  </section>

  <section class="settings-card">
    <div class="cache-row">
      <div class="cache-info">
        <h2 class="card-title">Portable Catalog Cache</h2>
        <p class="card-sub tabular">
          {catalogState.catalogCount.toLocaleString()} games indexed · Last updated {catalogState.lastUpdatedLabel}
          {settingsState.cacheClearedAt ? ` · Cleared at ${settingsState.cacheClearedAt}` : ''}
        </p>
        {#if catalogState.cachePath}
          <p class="cache-path">{catalogState.cachePath}</p>
        {/if}
      </div>

      <div class="cache-actions">
        <button type="button" class="secondary-btn" onclick={() => void settingsState.clearCache()}>
          Clear Cache
        </button>
        <button type="button" class="secondary-btn" onclick={() => settingsState.resetDefaults()}>
          Reset Defaults
        </button>
      </div>
    </div>
  </section>
</div>

<style>
  .settings-layout {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow-y: auto;
    padding-bottom: 4px;
  }

  .settings-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .card-title {
    margin: 0 0 2px;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .card-sub {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-secondary);
  }

  .preset-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }

  .preset-btn {
    height: 34px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-secondary);
    font-size: 12.5px;
    font-weight: 500;
    transition: background var(--transition-fast), color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .preset-btn:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .preset-btn.active {
    background: var(--accent-soft);
    border-color: var(--accent-discord);
    color: var(--text-primary);
  }

  .toggle-list {
    display: flex;
    flex-direction: column;
  }

  .cache-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }

  .cache-info {
    min-width: 0;
    flex: 1;
  }

  .cache-path {
    margin: 4px 0 0;
    font-size: 11.5px;
    color: var(--text-muted);
    word-break: break-all;
  }

  .cache-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .secondary-btn {
    height: 34px;
    padding: 0 13px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    color: var(--text-primary);
    font-size: 12.5px;
    font-weight: 500;
  }

  .secondary-btn:hover {
    background: var(--bg-elevated);
  }
</style>
