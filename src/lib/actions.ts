// Timer actions as the UI uses them: data change plus toast and follow-up sheet.
import { db } from './db'
import { deleteEntry, getRunning, pauseTimer, restoreEntry, resumeTimer, startTimer, stopTimer, type EntryFields } from './data/entries'
import { ui } from './ui-state.svelte'

async function projectName(id: string) {
  return (await db.projects.get(id))?.name ?? 'project'
}

export async function start(fields: EntryFields) {
  // Starting stops the running timer, so ask first.
  const cur = await getRunning()
  if (cur) {
    const ok = await ui.confirm({
      title: `Stop ${await projectName(cur.projectId)}?`,
      message: `Its timer is running. Starting ${await projectName(fields.projectId)} stops it and saves the time so far.`,
      confirm: 'Stop and start',
    })
    if (!ok) return
  }
  await startTimer(fields)
}

export async function stop() {
  const e = await stopTimer()
  // Open straight onto the description, so adding proof of work is one step.
  if (e) ui.openEntry(e.id, 'after')
}

export const pause = () => pauseTimer()
export const resume = () => resumeTimer()

export async function remove(id: string) {
  const e = await deleteEntry(id)
  if (e) ui.showToast('Entry deleted', () => restoreEntry(id))
}
