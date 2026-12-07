<!--
  The secret preview switch (no markup; Dec 6, replaces Insights/OddsSwitch.svelte). On every page, in the browser:
  ?preview=on / ?preview=off is remembered in localStorage and removed from the address; otherwise the saved choice
  applies. Turns on every hidden feature (utils/preview.svelte.js). Logic in utils/previewSwitch.js. Mounted once in
  src/routes/+layout.svelte.
-->
<script>
  import { page } from "$app/state";
  import { replaceState } from "$app/navigation";
  import { preview } from "../../utils/preview.svelte.js";
  import { PREVIEW_PARAM, PREVIEW_KEY, LEGACY_ODDS_KEY, resolvePreview, withoutPreviewParam } from "../../utils/previewSwitch.js";

  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null; // blocked storage (private mode): the parameter still works for this page load
    }
  };

  $effect(() => {
    const param = page.url.searchParams.get(PREVIEW_PARAM);
    const { on, save } = resolvePreview({ param, saved: read(PREVIEW_KEY), legacy: read(LEGACY_ODDS_KEY) });
    preview.on = on;
    if (save) {
      try {
        localStorage.setItem(PREVIEW_KEY, save);
        localStorage.removeItem(LEGACY_ODDS_KEY);
      } catch {
        // storage blocked: for this page load only
      }
    }
    if (param == null) return;
    const clean = withoutPreviewParam(page.url.href);
    try {
      replaceState(clean, page.state);
    } catch {
      history.replaceState(history.state, "", clean);
    }
  });
</script>
