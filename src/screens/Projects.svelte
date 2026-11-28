<script lang="ts">
  import { DATE_LOCALE } from '../lib/dates'
  import { start, stop } from '../lib/actions'
  import Icon from '../lib/Icon.svelte'
  import ProjectSheet from '../lib/ProjectSheet.svelte'
  import TopBar from '../lib/TopBar.svelte'
  import Swatch from '../lib/ui/Swatch.svelte'
  import Switch from '../lib/ui/Switch.svelte'
  import { entriesBetween, projects, running } from '../lib/queries'
  import { weekStartDay } from '../lib/settings.svelte'
  import { addDays, formatHM, HOUR, MIN, startOfWeek, workedMs } from '../lib/time'
  import { ui } from '../lib/ui-state.svelte'

  const weekFrom = startOfWeek(Date.now(), weekStartDay())
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekFrom, i))
  const weekEntries = entriesBetween(weekFrom, addDays(weekFrom, 7))

  let showArchived = $state(false)
  let creating = $state(false)

  const all = $derived($projects ?? [])
  const colorOf = $derived(new Map(all.map((p) => [p.id, p.color])))
  const archivedCount = $derived(all.filter((p) => p.archived).length)
  const visible = $derived(all.filter((p) => showArchived || !p.archived))

  const perProject = $derived.by(() => {
    const m = new Map<string, number>()
    for (const e of $weekEntries ?? []) m.set(e.projectId, (m.get(e.projectId) ?? 0) + workedMs(e, ui.now))
    return m
  })
  const weekTotal = $derived([...perProject.values()].reduce((a, b) => a + b, 0))

  // Stacked bar per day (local days), one segment per project.
  const bars = $derived.by(() => {
    const rows = days.map((d, i) => {
      const to = i < 6 ? days[i + 1] : addDays(d, 1)
      const seg = new Map<string, number>()
      for (const e of $weekEntries ?? []) {
        if (e.start >= d && e.start < to) seg.set(e.projectId, (seg.get(e.projectId) ?? 0) + workedMs(e, ui.now))
      }
      return { d, seg: [...seg.entries()], total: [...seg.values()].reduce((a, b) => a + b, 0) }
    })
    const max = Math.max(8 * HOUR, ...rows.map((r) => r.total))
    return rows.map((r) => ({ ...r, max }))
  })
  const todayIndex = $derived(days.findIndex((d, i) => ui.now >= d && (i === 6 || ui.now < days[i + 1])))
  const range = $derived.by(() => {
    const a = new Date(weekFrom)
    const b = new Date(days[6])
    const end = b.toLocaleDateString(DATE_LOCALE, { day: 'numeric', month: 'short' })
    const start = a.getMonth() === b.getMonth() ? String(a.getDate()) : a.toLocaleDateString(DATE_LOCALE, { day: 'numeric', month: 'short' })
    return `${start} to ${end}`
  })
  const dayName = (t: number) => new Date(t).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)
</script>

<TopBar>
  <h1>Projects</h1>
  {#snippet actions()}
    <a class="navbtn" href="#/export"><Icon name="export" />Export</a>
    <a class="navbtn round" href="#/settings" aria-label="Settings"><Icon name="sliders" /></a>
  {/snippet}
</TopBar>

{#if $projects && all.length === 0}
  <div class="section">
    <div class="empty">
      <span class="badge"><Icon name="clock" /></span>
      <h2>Set up your first project</h2>
      <p class="muted">Clocky tracks time against projects. Add one, then start a timer or log time by hand.</p>
      <button class="btn primary" onclick={() => (creating = true)}><Icon name="plus" /> New project</button>
    </div>
  </div>
{:else if $projects}
  <div class="layout">
    <div class="section">
      <div class="weekstrip">
        <div class="weekhead">
          <h3>This week <span class="range">· {range}</span></h3>
          <span class="weektotal mono">{formatHM(weekTotal)}</span>
        </div>
        <div class="days">
          {#each bars as b, i (b.d)}
            <div class="day" class:today={i === todayIndex}>
              <span class="daytotal mono">{b.total >= MIN ? formatHM(b.total) : ''}</span>
              <div class="bar" aria-hidden="true">
                {#each b.seg as [pid, ms] (pid)}
                  <span style="height:{((ms / b.max) * 100).toFixed(1)}%;background:{colorOf.get(pid) ?? 'var(--ink-3)'}"></span>
                {/each}
              </div>
              <span class="dayname">{dayName(b.d)}</span>
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="section">
      <div class="row-between">
        <h3>Your projects</h3>
        <button class="btn ghost sm" onclick={() => (creating = true)}><Icon name="plus" /> New</button>
      </div>
      {#each visible as p (p.id)}
        {@const on = $running?.projectId === p.id}
        <div class="proj" class:archived={p.archived}>
          <a class="open" href="#/project/{p.id}">
            <Swatch name={p.name} color={p.color} />
            <span class="grow">
              <span class="proj-name">{p.name}</span>
              <span class="proj-sub">
                {#if p.archived}
                  Archived
                {:else}
                  {#if on}<span class="live">Running now</span> ·{/if}
                  <span class="mono">{formatHM(perProject.get(p.id) ?? 0)}</span> this week
                {/if}
              </span>
            </span>
          </a>
          {#if !p.archived}
            {#if on}
              <button class="startbtn on" aria-label="Stop timer" onclick={stop}><Icon name="stop" /></button>
            {:else}
              <button class="startbtn" aria-label="Start timer on {p.name}" onclick={() => start({ projectId: p.id })}>
                <Icon name="play" />
              </button>
            {/if}
          {/if}
        </div>
      {/each}
      {#if archivedCount}
        <div class="switchrow">
          <span class="small muted">Show archived ({archivedCount})</span>
          <Switch bind:checked={showArchived} label="Show archived projects" />
        </div>
      {/if}
    </div>
  </div>
{/if}

<ProjectSheet bind:open={creating} oncreated={(p) => (location.hash = `#/project/${p.id}`)} />

<style>
  .navbtn {
    height: 40px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0 14px 0 12px;
    border: 1px solid var(--line);
    border-radius: 20px;
    background: var(--surface);
    color: var(--ink);
    font-size: 0.875rem;
    font-weight: 600;
    text-decoration: none;
  }

  .navbtn.round {
    width: 40px;
    padding: 0;
    justify-content: center;
  }

  .navbtn:hover {
    background: var(--surface-2);
  }

  .badge {
    width: 56px;
    height: 56px;
    border-radius: 16px;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
  }

  .empty p {
    margin: 0;
    max-width: 34ch;
  }

  .weekstrip {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-m);
  }

  .weekhead {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }

  .weekhead h3 {
    margin: 0;
  }

  .range {
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
  }

  .weektotal {
    font-size: 1.375rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
  }

  .day {
    display: flex;
    flex-direction: column;
    gap: 3px;
    text-align: center;
    min-width: 0;
  }

  .daytotal {
    height: 12px;
    font-size: 0.625rem;
    font-weight: 600;
    line-height: 12px;
    color: var(--ink);
  }

  .bar {
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    height: 48px;
    padding: 2px;
    box-sizing: border-box;
    overflow: hidden;
    border-radius: 6px;
    background: var(--surface-2);
  }

  .bar span {
    display: block;
    flex-shrink: 0;
    border-radius: 3px;
  }

  .today .bar {
    box-shadow: inset 0 0 0 1.5px var(--ink);
  }

  .dayname {
    font-size: 0.6875rem;
    color: var(--ink-3);
  }

  .today .dayname {
    color: var(--ink);
    font-weight: 700;
  }

  .proj {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 8px 6px 6px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-m);
  }

  .proj.archived {
    opacity: 0.7;
  }

  .open {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px;
    border-radius: 10px;
    color: var(--ink-3);
    text-decoration: none;
  }

  .open:hover {
    background: var(--surface-2);
  }

  .grow {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .proj-name {
    font-weight: 600;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .proj-sub {
    font-size: 0.8125rem;
  }

  .live {
    color: var(--live);
    font-weight: 600;
  }

  .startbtn {
    width: 44px;
    height: 44px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--go);
    color: var(--go-ink);
  }

  .startbtn.on {
    background: var(--live-soft);
    color: var(--live);
  }

  @media (min-width: 960px) {
    .layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      align-items: start;
    }
  }
</style>
