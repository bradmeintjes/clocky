<script lang="ts">
  // A date field that reads day first ("Wed 25 Nov 2026") whatever the device's language.
  // The native date input sits on top, invisible, so tapping it still opens the system picker.
  import { longDate } from '../dates'

  let { id, value = $bindable(''), min, max }: { id?: string; value?: string; min?: string; max?: string } = $props()

  let input: HTMLInputElement

  function open() {
    try {
      input.showPicker()
    } catch {
      /* not supported, or already open: the tap reaches the input itself */
    }
  }
</script>

<div class="date input">
  <span aria-hidden="true">{value ? longDate(value) : 'Pick a date'}</span>
  <input bind:this={input} {id} type="date" bind:value {min} {max} onclick={open} />
</div>

<style>
  .date {
    position: relative;
    display: flex;
    align-items: center;
    overflow: hidden;
    white-space: nowrap;
  }

  .date:focus-within {
    outline: 2px solid var(--accent);
    outline-offset: -1px;
  }

  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    border: 0;
    padding: 0;
    cursor: pointer;
  }
</style>
