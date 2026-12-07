<!--
  The sort for phones, where the tables hide their header row (Players page, Dec 6; logic in utils/tableSort.js): a
  "Sort" menu of the columns and a button that flips the order ("▼ Highest first"). Hidden from 900px up, where the
  column headers sort instead.
-->
<script>
  let { options = [], value, dir = "desc", dirText = "", onpick, onflip, label = "Sort" } = $props();
</script>

<div class="rr-sortMenu">
  <label>
    <span>{label}</span>
    <select {value} onchange={(e) => onpick(e.currentTarget.value)} aria-label="{label} by">
      {#each options as [key, text] (key)}
        <option value={key}>{text}</option>
      {/each}
    </select>
  </label>
  <button type="button" onclick={onflip} aria-label="Flip the order">{dir === "asc" ? "▲" : "▼"} {dirText}</button>
</div>

<style>
  .rr-sortMenu {
    display: none;
    align-items: center;
    gap: 8px;
  }

  @media (max-width: 899.98px) {
    .rr-sortMenu {
      display: flex;
    }
  }

  label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font: 700 0.62rem "Roboto", sans-serif;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--or-cyan, #0b8a9a);
  }

  select,
  button {
    padding: 5px 8px;
    border-radius: 8px;
    border: 1px solid var(--or-table-border, var(--ccc));
    background: var(--or-surface, transparent);
    color: var(--or-text, var(--g111));
    font: 500 0.78rem "Roboto", sans-serif;
  }

  button {
    cursor: pointer;
    white-space: nowrap;
  }
</style>
