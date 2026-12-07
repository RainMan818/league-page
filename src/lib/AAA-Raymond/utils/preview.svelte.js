// Whether this browser sees the hidden features (the secret ?preview=on switch, utils/previewSwitch.js). Off until
// Shared/PreviewSwitch.svelte (mounted in src/routes/+layout.svelte) applies the address / saved choice.
export const preview = $state({ on: false });
