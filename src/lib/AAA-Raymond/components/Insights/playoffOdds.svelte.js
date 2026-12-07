// Whether the homepage shows the playoff odds (read by PlayoffProjection and TeamBreakdown): for everyone when
// config.js SHOW_PLAYOFF_ODDS is on, otherwise only in browsers with the secret preview switch on (?preview=on;
// utils/previewSwitch.js, Shared/PreviewSwitch.svelte). Dec 6: replaces the odds-only ?odds=on switch.
import { SHOW_PLAYOFF_ODDS } from './config.js';
import { preview } from '../../utils/preview.svelte.js';

export const playoffOdds = {
    get show() {
        return SHOW_PLAYOFF_ODDS || preview.on;
    },
};
