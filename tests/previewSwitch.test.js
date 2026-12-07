// Run with: npm test
import assert from 'assert/strict';
import { test } from 'node:test';
import { previewValue, resolvePreview, withoutPreviewParam } from '../src/lib/AAA-Raymond/utils/previewSwitch.js';

test('on / off words, anything else is ignored', () => {
    for (const v of ['on', 'ON', ' 1 ', 'true', 'yes']) assert.equal(previewValue(v), 'on');
    for (const v of ['off', '0', 'false', 'No']) assert.equal(previewValue(v), 'off');
    for (const v of [null, undefined, '', 'maybe']) assert.equal(previewValue(v), null);
});

test('the address wins, then the saved choice, then the old odds switch, else off', () => {
    assert.deepEqual(resolvePreview({ param: 'on', saved: 'off' }), { on: true, save: 'on' });
    assert.deepEqual(resolvePreview({ param: 'off', saved: 'on' }), { on: false, save: 'off' });
    assert.deepEqual(resolvePreview({ param: 'typo', saved: 'on' }), { on: true, save: null });
    assert.deepEqual(resolvePreview({ saved: 'off', legacy: 'on' }), { on: false, save: null });
    // a browser that had ?odds=on keeps its hidden features, and the choice moves to the new key
    assert.deepEqual(resolvePreview({ legacy: 'on' }), { on: true, save: 'on' });
    assert.deepEqual(resolvePreview({}), { on: false, save: null });
});

test('the parameter comes out of the address, everything else stays', () => {
    assert.equal(withoutPreviewParam('https://x.dev/players?preview=on&team=3#taxi'), 'https://x.dev/players?team=3#taxi');
    assert.equal(withoutPreviewParam('https://x.dev/?preview=off'), 'https://x.dev/');
});
