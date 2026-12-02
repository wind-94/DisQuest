<script lang="ts">
  interface Props {
    value: number;
    min?: number;
    max?: number;
    compact?: boolean;
    ariaLabel?: string;
    onChange: (next: number) => void;
  }

  let {
    value,
    min = 1,
    max = 240,
    compact = false,
    ariaLabel = 'Minutes',
    onChange
  }: Props = $props();

  let draft = $derived(String(value));

  function clamp(num: number): number {
    if (!Number.isFinite(num)) return value;
    return Math.max(min, Math.min(max, Math.round(num)));
  }

  function decrement(): void {
    onChange(clamp(value - 1));
  }

  function increment(): void {
    onChange(clamp(value + 1));
  }

  function handleInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const digitsOnly = input.value.replace(/[^\d]/g, '');
    draft = digitsOnly;
    if (digitsOnly) {
      const parsed = Number(digitsOnly);
      if (parsed >= min && parsed <= max) {
        onChange(parsed);
      }
    }
  }

  function handleBlur(): void {
    const parsed = Number(draft);
    const next = draft === '' ? min : clamp(parsed);
    draft = String(next);
    onChange(next);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      (event.currentTarget as HTMLInputElement).blur();
    }
  }
</script>

<div class="stepper-wrap" class:compact>
  <div class="stepper">
    <button
      type="button"
      class="step-btn"
      aria-label="Decrease minutes"
      disabled={value <= min}
      onclick={decrement}
    >
      −
    </button>

    <input
      type="text"
      inputmode="numeric"
      class="step-input tabular"
      aria-label={ariaLabel}
      value={draft}
      oninput={handleInput}
      onblur={handleBlur}
      onkeydown={handleKeydown}
    />

    <button
      type="button"
      class="step-btn"
      aria-label="Increase minutes"
      disabled={value >= max}
      onclick={increment}
    >
      +
    </button>
  </div>
  <span class="unit">min</span>
</div>

<style>
  .stepper-wrap {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .stepper {
    display: inline-flex;
    align-items: center;
    height: 30px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-default);
    background: var(--bg-canvas);
    overflow: hidden;
  }

  .stepper-wrap.compact .stepper {
    height: 24px;
  }

  .step-btn {
    width: 28px;
    height: 100%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary);
    background: var(--bg-elevated);
    font-size: 14px;
    font-weight: 600;
    line-height: 1;
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .stepper-wrap.compact .step-btn {
    width: 24px;
    font-size: 13px;
  }

  .step-btn:hover:not(:disabled) {
    background: var(--bg-button-hover);
    color: var(--text-primary);
  }

  .step-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .step-input {
    width: 42px;
    height: 100%;
    border: none;
    border-left: 1px solid var(--border-subtle);
    border-right: 1px solid var(--border-subtle);
    background: var(--bg-input);
    color: var(--text-primary);
    font-size: 12.5px;
    font-weight: 600;
    text-align: center;
    padding: 0 4px;
  }

  .stepper-wrap.compact .step-input {
    width: 38px;
    font-size: 12px;
  }

  .step-input:focus {
    outline: none;
    background: var(--bg-elevated);
  }

  .unit {
    font-size: 12px;
    color: var(--text-muted);
  }

  .stepper-wrap.compact .unit {
    font-size: 11.5px;
  }
</style>
