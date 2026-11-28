<script lang="ts">
  // The running timer, the same on every screen. Without a task it offers a task box;
  // once a task is set it collapses to one line, with a quiet edit button.
  import { pause, resume, stop } from './actions'
  import { isPaused, updateEntry } from './data/entries'
  import Icon from './Icon.svelte'
  import { projects, running } from './queries'
  import { formatHM, formatHMS, workedMs } from './time'
  import { ui } from './ui-state.svelte'
  import { clockTime } from './zone'

  const e = $derived($running)
  const p = $derived(e ? $projects?.find((x) => x.id === e.projectId) : undefined)
  const paused = $derived(e ? isPaused(e) : false)
  const breakStart = $derived(e && paused ? e.breaks[e.breaks.length - 1][0] : 0)

  let task = $state('')
  let typing = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  // Follow the saved task (a new timer, or an edit in the entry sheet) unless typing.
  $effect(() => {
    const saved = e?.task ?? ''
    if (!typing) task = saved
  })

  $effect(() => {
    if (!e) ui.barHeight = 0
  })

  // Stay open while typing, so the box doesn't vanish after the first letter is saved.
  const expanded = $derived(!!e && (!e.task || typing))

  function save() {
    clearTimeout(timer)
    if (e && task.trim() !== e.task) void updateEntry(e.id, { task })
  }

  function oninput() {
    clearTimeout(timer)
    timer = setTimeout(save, 600)
  }

  function onblur() {
    save()
    typing = false
  }
</script>

{#if e}
  <div class="timerbar" bind:clientHeight={ui.barHeight}>
    <div class="tb" class:expanded style="--pc:{p?.color ?? 'var(--accent)'}">
      <div class="row">
        <div class="info">
          <small>
            <span class="pulse" class:paused></span><b>{p?.name ?? 'Timer'}</b>
            {#if paused}
              · <span class="onbreak">On break <span class="mono">{formatHM(ui.now - breakStart)}</span></span>
            {:else if expanded}
              · since {clockTime(e.start, e.tz)}
            {:else}
              · {e.task}
            {/if}
          </small>
          <span class="clock mono" aria-label="Worked time">{formatHMS(workedMs(e, ui.now))}</span>
        </div>
        {#if !expanded}
          <button class="tbtn quiet" aria-label="Edit running entry" title="Edit" onclick={() => ui.openEntry(e.id)}><Icon name="edit" /></button>
        {/if}
        {#if paused}
          <button class="tbtn" aria-label="Resume" title="Resume" onclick={resume}><Icon name="play" /></button>
        {:else}
          <button class="tbtn" aria-label="Pause for a break" title="Pause for a break" onclick={pause}><Icon name="pause" /></button>
        {/if}
        <button class="tbtn stop" aria-label="Stop timer" title="Stop" onclick={stop}><Icon name="stop" /></button>
      </div>
      {#if expanded}
        <div class="row">
          <input
            class="task"
            aria-label="Task"
            placeholder="What are you working on?"
            autocomplete="off"
            enterkeyhint="done"
            bind:value={task}
            onfocus={() => (typing = true)}
            {oninput}
            {onblur}
            onkeydown={(ev) => ev.key === 'Enter' && (ev.currentTarget as HTMLInputElement).blur()}
          />
          <button class="tbtn square" aria-label="Edit running entry" title="Tags, times and notes" onclick={() => ui.openEntry(e.id)}>
            <Icon name="edit" />
          </button>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .timerbar {
    position: fixed;
    z-index: 19;
    left: max(10px, env(safe-area-inset-left));
    right: max(10px, env(safe-area-inset-right));
    bottom: calc(var(--tabs-h) + 10px + env(safe-area-inset-bottom));
  }

  .tb {
    position: relative;
    overflow: hidden;
    max-width: 700px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 10px 10px 16px;
    border-radius: var(--r-l);
    background: var(--tb-bg);
    color: var(--tb-fg);
    box-shadow: var(--shadow);
  }

  .tb::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 5px;
    background: var(--pc);
  }

  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
    color: inherit;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .info small {
    max-width: 100%;
    overflow: hidden;
    color: var(--tb-muted);
    font-size: 0.8125rem;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .info b {
    color: var(--tb-fg);
    font-weight: 600;
  }

  .task {
    flex: 1;
    min-width: 0;
    height: 42px;
    padding: 0 12px;
    border: 1px solid rgb(255 255 255 / 0.14);
    border-radius: 10px;
    background: rgb(0 0 0 / 0.25);
    color: var(--tb-fg);
    font: inherit;
    font-size: 1rem;
  }

  .task::placeholder {
    color: var(--tb-muted);
  }

  .task:focus {
    outline: 2px solid var(--tb-clock);
    outline-offset: -1px;
  }

  .onbreak {
    color: var(--pause);
    font-weight: 600;
  }

  .pulse {
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 6px;
    vertical-align: 1px;
    border-radius: 50%;
    background: var(--live);
    animation: pulse 1.6s ease-in-out infinite;
  }

  .pulse.paused {
    background: var(--pause);
    animation: none;
  }

  @keyframes pulse {
    50% {
      opacity: 0.35;
    }
  }

  .clock {
    font-size: 1.35rem;
    font-weight: 700;
    line-height: 1.2;
    color: var(--tb-clock);
  }

  .tbtn {
    width: 42px;
    height: 42px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.1);
    color: var(--tb-fg);
  }

  .tbtn:hover {
    background: rgb(255 255 255 / 0.18);
  }

  .tbtn.quiet {
    background: none;
    color: var(--tb-muted);
  }

  .tbtn.square {
    border-radius: 10px;
    color: var(--tb-clock);
  }

  .tbtn.stop {
    background: var(--tb-fg);
    color: var(--tb-bg);
  }

  @media (max-width: 380px) {
    .clock {
      font-size: 1.1rem;
    }
  }

  @media (min-width: 960px) {
    .timerbar {
      position: sticky;
      top: 12px;
      left: auto;
      right: auto;
      bottom: auto;
      margin-top: 12px;
    }

    .tb {
      max-width: 880px;
    }
  }
</style>
