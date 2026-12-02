<script lang="ts">
  import Icon from '../ui/Icon.svelte';
  import { appState } from '../../state/appState.svelte';
  import { catalogState } from '../../state/catalogState.svelte';

  let name = $state('');
  let exePath = $state('');
  let appId = $state('');
  let errorMsg = $state('');
  let nameInput = $state<HTMLInputElement | null>(null);

  $effect(() => {
    if (appState.customExeModalOpen) {
      name = '';
      exePath = '';
      appId = '';
      errorMsg = '';
      queueMicrotask(() => nameInput?.focus());
    }
  });

  function handleClose(): void {
    appState.closeCustomExeModal();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && appState.customExeModalOpen) {
      handleClose();
    }
  }

  function handleBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      handleClose();
    }
  }

  function validateRelativeExePath(raw: string): string | null {
    const normalized = raw.trim().replace(/\\/g, '/');
    if (!normalized) {
      return 'Enter an executable name or relative path.';
    }
    if (/^[a-zA-Z]:/.test(normalized) || normalized.startsWith('/')) {
      return 'Enter a relative path or filename (e.g. game.exe or bin/game.exe), not a full drive path.';
    }
    const cleaned = normalized.replace(/^(\.\/)+/, '');
    const segments = cleaned.split('/').filter((seg) => seg.length > 0 && seg !== '.');
    if (segments.length === 0 || segments.some((seg) => seg === '..')) {
      return "Executable path must be a valid relative path without '..'.";
    }
    return null;
  }

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    if (!name.trim()) {
      errorMsg = 'Enter a game name.';
      return;
    }

    const exeError = validateRelativeExePath(exePath);
    if (exeError) {
      errorMsg = exeError;
      return;
    }

    catalogState.addCustomGame(name, exePath, appId);
    handleClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if appState.customExeModalOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={handleBackdropClick}>
    <div
      class="modal-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-exe-title"
    >
      <div class="modal-head">
        <div>
          <h2 id="custom-exe-title" class="modal-title">Add Custom Executable</h2>
          <p class="modal-sub">Add an unlisted game or custom Windows executable path.</p>
        </div>
        <button type="button" class="close-btn" aria-label="Close modal" onclick={handleClose}>
          <Icon name="close" size={14} />
        </button>
      </div>

      <form class="modal-form" onsubmit={handleSubmit}>
        <label class="field">
          <span class="field-label">Game Name</span>
          <input
            bind:this={nameInput}
            type="text"
            class="field-input"
            placeholder="e.g. Marvel Rivals"
            bind:value={name}
          />
        </label>

        <label class="field">
          <span class="field-label">Executable Name / Relative Path</span>
          <input
            type="text"
            class="field-input"
            placeholder="e.g. folder/game.exe or game.exe"
            bind:value={exePath}
          />
        </label>

        <label class="field">
          <span class="field-label">Discord App ID <span class="opt">(Optional)</span></span>
          <input
            type="text"
            class="field-input tabular"
            placeholder="e.g. 1209665818464358430"
            bind:value={appId}
          />
        </label>

        {#if errorMsg}
          <p class="error-text">{errorMsg}</p>
        {/if}

        <div class="modal-actions">
          <button type="button" class="cancel-btn" onclick={handleClose}>Cancel</button>
          <button type="submit" class="submit-btn">Add Game</button>
        </div>
      </form>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: rgba(6, 9, 15, 0.72);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }

  .modal-card {
    width: 100%;
    max-width: 430px;
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-lg);
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .modal-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .modal-title {
    margin: 0 0 3px;
    font-size: 15px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .modal-sub {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-secondary);
  }

  .close-btn {
    width: 28px;
    height: 28px;
    border-radius: var(--radius-sm);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary);
    flex-shrink: 0;
  }

  .close-btn:hover {
    background: var(--bg-elevated);
    color: var(--text-primary);
  }

  .modal-form {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .field-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--text-secondary);
  }

  .opt {
    color: var(--text-muted);
    font-weight: 400;
  }

  .field-input {
    height: 36px;
    padding: 0 12px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-input);
    color: var(--text-primary);
    font-size: 13px;
  }

  .field-input::placeholder {
    color: var(--text-muted);
  }

  .field-input:focus {
    outline: none;
    border-color: var(--border-focus);
  }

  .error-text {
    margin: 0;
    font-size: 12px;
    color: #fca5a5;
  }

  .modal-actions {
    margin-top: 4px;
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .cancel-btn,
  .submit-btn {
    height: 34px;
    padding: 0 14px;
    border-radius: var(--radius-sm);
    font-size: 13px;
    font-weight: 600;
  }

  .cancel-btn {
    background: var(--bg-button);
    color: var(--text-primary);
  }

  .cancel-btn:hover {
    background: var(--bg-button-hover);
  }

  .submit-btn {
    background: var(--accent-discord);
    color: #ffffff;
  }

  .submit-btn:hover {
    background: var(--accent-discord-hover);
  }
</style>
