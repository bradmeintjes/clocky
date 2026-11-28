<script lang="ts">
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import Logo from './Logo.svelte'

  // `back`: show a back arrow to Projects instead of the logo (phone only; the sidebar
  // covers it on desktop). `actions`: buttons on the right (phone only, same reason).
  let { children, back = false, actions }: { children: Snippet; back?: boolean; actions?: Snippet } = $props()
</script>

<div class="topbar">
  {#if back}
    <a class="iconbtn backbtn" href="#/projects" aria-label="Back to projects"><Icon name="back" /></a>
  {:else}
    <span class="logo"><Logo label={false} /></span>
  {/if}
  <div class="title">{@render children()}</div>
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
</div>

<style>
  .topbar {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 56px;
    padding-block: 14px 6px;
  }

  .backbtn {
    margin-left: -10px;
    margin-right: -4px;
  }

  .title {
    flex: 1;
    min-width: 0;
  }

  .actions {
    display: flex;
    gap: 8px;
  }

  @media (min-width: 960px) {
    .topbar {
      padding-top: 24px;
    }

    .logo,
    .backbtn,
    .actions {
      display: none;
    }
  }
</style>
