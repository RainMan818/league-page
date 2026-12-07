// The secret preview switch (Dec 6; replaces the Nov 15 ?odds switch): visiting any page with ?preview=on turns on
// every hidden feature in that browser from then on, ?preview=off turns them off again. Hidden features read
// utils/preview.svelte.js: the homepage playoff odds (unless config.js SHOW_PLAYOFF_ODDS is on for everyone) and the
// Players page's "Taxi squads". The choice is kept in localStorage ("rr-preview") and the parameter is taken out of
// the address, so screenshots and copied links don't give it away. Not real security: the site's code is public.
// A browser that had the old odds switch on ("rr-odds" = on) starts with preview on.
// Plain functions, no site imports (tested in tests/previewSwitch.test.js); the site glue is
// Shared/PreviewSwitch.svelte (mounted in src/routes/+layout.svelte).

export const PREVIEW_PARAM = 'preview';
export const PREVIEW_KEY = 'rr-preview';
export const LEGACY_ODDS_KEY = 'rr-odds';

const ON = ['on', '1', 'true', 'yes'];
const OFF = ['off', '0', 'false', 'no'];

/** 'on' | 'off' for a parameter or saved value, null for anything else (missing, typos). */
export function previewValue(raw) {
    const v = String(raw ?? '').trim().toLowerCase();
    if (ON.includes(v)) return 'on';
    if (OFF.includes(v)) return 'off';
    return null;
}

/**
 * Whether hidden features show: the address parameter wins, then the saved choice, then the old odds switch's saved
 * choice. save = the value to remember ('on' / 'off') when the address set one or the old choice carries over.
 */
export function resolvePreview({ param = null, saved = null, legacy = null } = {}) {
    const fromParam = previewValue(param);
    if (fromParam) return { on: fromParam === 'on', save: fromParam };
    const fromSaved = previewValue(saved);
    if (fromSaved) return { on: fromSaved === 'on', save: null };
    const fromLegacy = previewValue(legacy);
    if (fromLegacy) return { on: fromLegacy === 'on', save: fromLegacy };
    return { on: false, save: null };
}

/** The address without the preview parameter (the rest of the query and the hash are kept). */
export function withoutPreviewParam(href) {
    const url = new URL(href);
    url.searchParams.delete(PREVIEW_PARAM);
    return url.toString();
}
