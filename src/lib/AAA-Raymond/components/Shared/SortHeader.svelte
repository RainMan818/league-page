<!--
  A column header you click to sort by (Players page tables, Dec 6; logic in utils/tableSort.js): the label, an
  arrow for the sorted column (▼ / ▲, ↕ for the others) and aria-sort. Takes the row's header styles (font, case,
  color); pass `class` to place it in the grid and `note` for a small gray note after the label.
-->
<script>
  let { label, active = false, dir = "desc", onclick, note = "", title = "", class: cls = "" } = $props();
</script>

<span role="columnheader" class="rr-sortHead {cls}" aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
  <button type="button" class:rr-on={active} {onclick} title={title || `Sort by ${label.toLowerCase()}`}>
    <span>{label}{#if note}<small> {note}</small>{/if}</span>
    <span class="rr-arrow" aria-hidden="true">{active ? (dir === "asc" ? "▲" : "▼") : "↕"}</span>
  </button>
</span>

<style>
  button {
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }

  button:hover,
  button.rr-on {
    color: var(--or-pink, #c2185b);
  }

  small {
    letter-spacing: 0;
    text-transform: none;
    font-weight: 400;
    color: var(--or-muted, var(--g999));
  }

  .rr-arrow {
    font-size: 0.6rem;
    opacity: 0.45;
  }

  button.rr-on .rr-arrow {
    opacity: 1;
  }
</style>
