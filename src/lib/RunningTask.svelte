<script lang="ts">
  // The running entry on its project screen: type the task as you go; the pencil opens the rest.
  import { isPaused, updateEntry } from './data/entries'
  import Icon from './Icon.svelte'
  import { clockTime } from './zone'
  import type { Entry } from './types'
  import { ui } from './ui-state.svelte'

  let { entry }: { entry: Entry } = $props()

  // svelte-ignore state_referenced_locally
  let task = $state(entry.task)
  let timer: ReturnType<typeof setTimeout> | undefined

  const paused = $derived(isPaused(entry))

  function save() {
    clearTimeout(timer)
    if (task.trim() !== entry.task) void updateEntry(entry.id, { task })
  }

  function oninput() {
    clearTimeout(timer)
    timer = setTimeout(save, 600)
  }
</script>

<div class="run" class:paused>
  <div class="small state">
    <span class="dot"></span>{paused ? 'On break' : `Running since ${clockTime(entry.start, entry.tz)}`}
  </div>
  <div class="row">
    <input
      class="input"
      aria-label="Task"
      placeholder="What are you working on?"
      autocomplete="off"
      enterkeyhint="done"
      bind:value={task}
      {oninput}
      onblur={save}
      onkeydown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
    />
    <button class="iconbtn edit" aria-label="Edit running entry" title="Tags, times and notes" onclick={() => ui.openEntry(entry.id)}>
      <Icon name="edit" />
    </button>
  </div>
</div>

<style>
  .run {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 14px;
    background: var(--live-soft);
  }

  .run.paused {
    background: var(--pause-soft);
  }

  .state {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    color: var(--live);
  }

  .paused .state {
    color: var(--pause);
  }

  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
  }

  .row {
    display: flex;
    gap: 8px;
  }

  .row .input {
    flex: 1;
    min-width: 0;
    background: var(--surface);
  }

  .edit {
    flex: none;
    width: 46px;
    height: auto;
    border-radius: 10px;
    background: var(--surface);
    color: var(--accent);
  }
</style>
