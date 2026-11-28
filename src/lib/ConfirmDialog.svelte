<script lang="ts">
  // Yes/no question asked through ui.confirm(), e.g. before starting stops a running timer.
  import { Dialog } from 'bits-ui'
  import { ui } from './ui-state.svelte'

  const q = $derived(ui.confirmAsk)

  function answer(ok: boolean) {
    q?.resolve(ok)
    ui.confirmAsk = null
  }
</script>

<Dialog.Root open={!!q} onOpenChange={(o) => !o && answer(false)}>
  <Dialog.Portal>
    <Dialog.Overlay class="scrim" />
    <Dialog.Content class="dialog">
      <Dialog.Title class="dialog-title">{q?.title}</Dialog.Title>
      <Dialog.Description class="muted">{q?.message}</Dialog.Description>
      <div class="confirm-actions">
        <button class="btn" onclick={() => answer(false)}>Cancel</button>
        <button class="btn primary" onclick={() => answer(true)}>{q?.confirm}</button>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  .confirm-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
</style>
