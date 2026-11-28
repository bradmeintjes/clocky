// App-wide UI state: which sheet is open, the ticking clock, and the toast.

export type EditorMode = 'edit' | 'after' | 'new'

class Ui {
  /** Current time, ticking every second while a timer runs. */
  now = $state(Date.now())

  editorOpen = $state(false)
  editorEntryId = $state<string | null>(null)
  editorProjectId = $state<string | undefined>()
  editorMode = $state<EditorMode>('edit')

  /** Height of the running-timer bar, so toasts sit above it. */
  barHeight = $state(0)

  /** An open yes/no question; answered by ConfirmDialog. */
  confirmAsk = $state<{ title: string; message: string; confirm: string; resolve: (ok: boolean) => void } | null>(null)

  confirm(q: { title: string; message: string; confirm: string }): Promise<boolean> {
    this.confirmAsk?.resolve(false)
    return new Promise((resolve) => (this.confirmAsk = { ...q, resolve }))
  }

  toast = $state<{ message: string; undo?: () => void; id: number } | null>(null)

  openEntry(entryId: string, mode: EditorMode = 'edit') {
    this.editorEntryId = entryId
    this.editorMode = mode
    this.editorOpen = true
  }

  newEntry(projectId?: string) {
    this.editorEntryId = null
    this.editorProjectId = projectId
    this.editorMode = 'new'
    this.editorOpen = true
  }

  showToast(message: string, undo?: () => void) {
    const id = Date.now()
    this.toast = { message, undo, id }
    setTimeout(() => {
      if (this.toast?.id === id) this.toast = null
    }, 6000)
  }
}

export const ui = new Ui()
