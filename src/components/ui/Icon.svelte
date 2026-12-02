<script lang="ts">
  export type IconName =
    | 'logo'
    | 'verified'
    | 'minimize'
    | 'maximize'
    | 'restore'
    | 'close'
    | 'search'
    | 'refresh'
    | 'plus'
    | 'play'
    | 'stop'
    | 'clock'
    | 'gamepad'
    | 'arrow-up'
    | 'arrow-down'
    | 'chevron-down'
    | 'check'
    | 'queue';

  interface Props {
    name: IconName;
    size?: number;
  }

  let { name, size = 15 }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 16 16"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  aria-hidden="true"
>
  {#if name === 'logo'}
    <rect x="2.2" y="2.2" width="11.6" height="11.6" rx="3.2" stroke="#6c79ff" stroke-width="1.6" />
    <path d="M5.5 8h5M8 5.5v5" stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round" />
  {:else if name === 'verified'}
    <path
      d="M8 1.5l1.7 1.1 2-.2.8 1.9 1.7 1.1-.4 2 .4 2-1.7 1.1-.8 1.9-2-.2L8 14.5l-1.7-1.1-2 .2-.8-1.9-1.7-1.1.4-2-.4-2 1.7-1.1.8-1.9 2 .2L8 1.5Z"
      fill="#5865f2"
    />
    <path
      d="M5.6 8.1l1.6 1.6 3.3-3.4"
      stroke="#ffffff"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else if name === 'minimize'}
    <path d="M3.5 8.5h9" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
  {:else if name === 'maximize'}
    <rect x="3.5" y="3.5" width="9" height="9" rx="1" stroke="currentColor" stroke-width="1.3" />
  {:else if name === 'restore'}
    <rect x="3.2" y="5" width="7.5" height="7.5" rx="1" stroke="currentColor" stroke-width="1.3" />
    <path d="M5.5 3.3h6.2a1 1 0 0 1 1 1v6.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
  {:else if name === 'close'}
    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" />
  {:else if name === 'search'}
    <circle cx="7.2" cy="7.2" r="4.3" stroke="currentColor" stroke-width="1.4" />
    <path d="M10.5 10.5l3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
  {:else if name === 'refresh'}
    <path
      d="M12.8 6.8A5 5 0 1 0 12 11.2M13 3.6v3.2H9.8"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else if name === 'plus'}
    <path d="M8 3.2v9.6M3.2 8h9.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
  {:else if name === 'play'}
    <path d="M4.5 3.4l8 4.6-8 4.6V3.4Z" fill="currentColor" />
  {:else if name === 'stop'}
    <rect x="3.8" y="3.8" width="8.4" height="8.4" rx="1.4" fill="currentColor" />
  {:else if name === 'clock'}
    <circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.4" />
    <path d="M8 5v3.2l2.2 1.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
  {:else if name === 'gamepad'}
    <path
      d="M4.2 5.2h7.6a2.3 2.3 0 0 1 2.25 1.85l.55 2.75a1.85 1.85 0 0 1-3.15 1.65l-1.2-1.15a1.5 1.5 0 0 0-1.05-.45H6.8a1.5 1.5 0 0 0-1.05.45l-1.2 1.15A1.85 1.85 0 0 1 1.4 9.8l.55-2.75A2.3 2.3 0 0 1 4.2 5.2Z"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linejoin="round"
    />
  {:else if name === 'arrow-up'}
    <path
      d="M8 12.2V3.8M4.5 7.2L8 3.8l3.5 3.4"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else if name === 'arrow-down'}
    <path
      d="M8 3.8v8.4M4.5 8.8L8 12.2l3.5-3.4"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else if name === 'chevron-down'}
    <path
      d="M4.2 6.2L8 10l3.8-3.8"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else if name === 'check'}
    <path
      d="M3.6 8.3l2.8 2.8 6-6"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else if name === 'queue'}
    <path d="M3 4.5h10M3 8h10M3 11.5h6.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
  {/if}
</svg>
