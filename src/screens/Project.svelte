<script lang="ts">
  import { liveQuery } from 'dexie'
  import { start } from '../lib/actions'
  import { dayLabel } from '../lib/dates'
  import { db } from '../lib/db'
  import EntryRow from '../lib/EntryRow.svelte'
  import Icon from '../lib/Icon.svelte'
  import ProjectSheet from '../lib/ProjectSheet.svelte'
  import { projectEntries, running, tags } from '../lib/queries'
  import { weekStartDay } from '../lib/settings.svelte'
  import { formatHM, startOfMonth, startOfWeek, workedMs } from '../lib/time'
  import type { Entry } from '../lib/types'
  import Swatch from '../lib/ui/Swatch.svelte'
  import { ui } from '../lib/ui-state.svelte'
  import { dateKey } from '../lib/zone'

  let { id }: { id: string } = $props()

  // The screen is keyed on id by the router, so these are created once per project.
  // svelte-ignore state_referenced_locally
  const project = liveQuery(() => db.projects.get(id))
  // svelte-ignore state_referenced_locally
  const entries = projectEntries(id)

  let editing = $state(false)

  const monthName = new Date().toLocaleDateString(undefined, { month: 'long' })

  const list = $derived($entries ?? [])
  const tagsById = $derived(new Map(($tags ?? []).map((t) => [t.id, t])))
  const p = $derived($project && !$project.deleted ? $project : undefined)
  const run = $derived($running && $running.projectId === id ? $running : undefined)

  const sum = (from: number) => list.filter((e) => e.start >= from).reduce((s, e) => s + workedMs(e, ui.now), 0)
  const week = $derived(sum(startOfWeek(ui.now, weekStartDay())))
  const month = $derived(sum(startOfMonth(ui.now)))

  // Group by the local date of each entry's start, in its own zone. List is newest first.
  const groups = $derived.by(() => {
    const out: { key: string; items: Entry[]; total: number }[] = []
    for (const e of list) {
      if (e.end === null) continue // shown in the bottom bar
      const key = dateKey(e.start, e.tz)
      let g = out[out.length - 1]
      if (!g || g.key !== key) out.push((g = { key, items: [], total: 0 }))
      g.items.push(e)
      g.total += workedMs(e, ui.now)
    }
    return out
  })
</script>

<div class="topbar">
  <a class="iconbtn" href="#/projects" aria-label="Back to projects"><Icon name="back" /></a>
</div>

{#if p}
  <div class="phead" style="--pc:{p.color}">
    <div class="row-between top">
      <div class="title">
        <Swatch name={p.name} color={p.color} size={44} />
        <div class="grow">
          <h1>{p.name}</h1>
          <div class="stats small">
            <b class="mono">{formatHM(week)}</b> this week · <b class="mono">{formatHM(month)}</b> in {monthName}
          </div>
        </div>
      </div>
      <button class="iconbtn" aria-label="Edit project" onclick={() => (editing = true)}><Icon name="edit" /></button>
    </div>
    {#if p.archived}
      <div class="notice">
        <Icon name="archive" />
        <span>This project is archived. Its time still shows up in exports for the periods it covers.</span>
      </div>
    {:else}
      <!-- A running timer lives in the bottom bar only, so here it's just Add time. -->
      <div class="actions">
        {#if !run}
          <button class="btn go big grow" onclick={() => start({ projectId: p.id })}><Icon name="play" /> Start timer</button>
        {/if}
        <button class="btn big addtime" class:grow={!!run} onclick={() => ui.newEntry(p.id)}><Icon name="plus" /> Add time</button>
      </div>
    {/if}
  </div>

  {#each groups as g (g.key)}
    <div class="dsep">
      <b>{dayLabel(g.key, ui.now)}</b>
      <span class="mono">{formatHM(g.total)}</span>
    </div>
    <div class="elist">
      {#each g.items as e (e.id)}
        <EntryRow entry={e} {tagsById} />
      {/each}
    </div>
  {:else}
    {#if $entries}
      <div class="section">
        <div class="empty">
          <h2>No time yet</h2>
          <p class="muted">Start a timer, or use Add time for time you already worked.</p>
        </div>
      </div>
    {/if}
  {/each}

  <ProjectSheet bind:open={editing} project={p} />
{:else if $project !== undefined || $entries}
  <div class="empty">
    <h2>Project not found</h2>
    <a class="btn" href="#/projects">Back to projects</a>
  </div>
{/if}

<style>
  .topbar {
    display: flex;
    align-items: center;
    min-height: 56px;
    padding-block: 14px 6px;
  }

  .phead {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-l);
  }

  .phead::before {
    content: '';
    position: absolute;
    inset: 0 0 auto 0;
    height: 6px;
    background: var(--pc);
  }

  .top {
    align-items: flex-start;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .title h1 {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .title .grow {
    min-width: 0;
  }

  .stats {
    margin-top: 2px;
    color: var(--ink-2);
  }

  .stats b {
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }

  .actions {
    display: flex;
    gap: 10px;
  }

  .actions .grow {
    flex: 1;
  }

  .addtime {
    background: var(--surface-2);
  }

  .dsep {
    position: sticky;
    top: env(safe-area-inset-top);
    z-index: 2;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 18px 4px 6px;
    background: var(--bg);
  }

  .dsep b {
    font-family: var(--f-display);
    font-size: 1rem;
  }

  .dsep .mono {
    font-size: 0.875rem;
    color: var(--ink-2);
  }

  .elist {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-m);
  }

  .empty p {
    margin: 0;
  }
</style>
