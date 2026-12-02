<script lang="ts">
  interface Props {
    title: string;
    description: string;
    checked: boolean;
    onToggle: () => void;
  }

  let { title, description, checked, onToggle }: Props = $props();
</script>

<div class="toggle-row">
  <div class="toggle-text">
    <span class="toggle-title">{title}</span>
    <span class="toggle-desc">{description}</span>
  </div>

  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={title}
    class="switch"
    class:checked
    onclick={onToggle}
  >
    <span class="thumb"></span>
  </button>
</div>

<style>
  .toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 11px 0;
    border-bottom: 1px solid var(--border-subtle);
  }

  .toggle-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  .toggle-row:first-child {
    padding-top: 0;
  }

  .toggle-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .toggle-title {
    font-size: 13.5px;
    font-weight: 500;
    color: var(--text-primary);
  }

  .toggle-desc {
    font-size: 12px;
    color: var(--text-muted);
  }

  .switch {
    width: 38px;
    height: 22px;
    flex-shrink: 0;
    border-radius: 999px;
    padding: 2px;
    background: var(--bg-button);
    border: 1px solid var(--border-default);
    display: inline-flex;
    align-items: center;
    transition: background var(--transition-fast), border-color var(--transition-fast);
  }

  .switch.checked {
    background: var(--accent-discord);
    border-color: var(--accent-discord);
  }

  .thumb {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #ffffff;
    transform: translateX(0);
    transition: transform var(--transition-fast);
  }

  .switch.checked .thumb {
    transform: translateX(16px);
  }
</style>
