import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftHistory, poachCost } from '../src/lib/AAA-Raymond/utils/taxiPoach.js';

// [round][slot] grids like getPreviousDrafts: a 3-round "startup" in 2022, 2-round rookie drafts after it
const grid = (rounds) => rounds.map((row) => row.map((player) => (player ? { player } : undefined)));
const DRAFTS = [
    { year: 2025, draftType: 'linear', draft: grid([['r1a', 'r1b'], ['r2a', 'again']]) },
    { year: 2022, draftType: 'snake', draft: grid([['vet', 'again'], ['x', 'y'], ['late', null]]) },
    { year: 2026, draftType: 'linear', draft: grid([['new1', null], ['new2', 'n3']]) },
];

test('draft history: rookie rounds, the startup draft, the latest pick wins', () => {
    const h = draftHistory(DRAFTS);
    assert.deepEqual(h.r2a, { year: 2025, round: 2, startup: false });
    assert.deepEqual(h.late, { year: 2022, round: 3, startup: true });
    assert.deepEqual(h.again, { year: 2025, round: 2, startup: false }); // picked again in a later draft
    assert.equal(h.nobody, undefined);
    // no startup when the oldest draft isn't bigger than the later ones (a redraft-shaped history)
    assert.equal(draftHistory([DRAFTS[0], DRAFTS[2]]).r2a.startup, false);
    assert.equal(draftHistory([{ year: 2024, draftType: 'auction', draft: grid([['a']]) }]).a, undefined);
});

test('poach cost: one round better than his draft round; two 1sts, startup 2nd, waivers 4th', () => {
    const h = draftHistory(DRAFTS);
    assert.deepEqual(poachCost(h.r1a), { label: 'Two 1sts', rank: 0, how: "'25 rookie rd 1" });
    assert.deepEqual(poachCost(h.r2a), { label: '1st', rank: 1, how: "'25 rookie rd 2" });
    assert.deepEqual(poachCost({ year: 2026, round: 6, startup: false }), { label: '5th', rank: 5, how: "'26 rookie rd 6" });
    assert.deepEqual(poachCost(h.late), { label: '2nd', rank: 2, how: 'Startup rd 3' });
    assert.deepEqual(poachCost(undefined), { label: '4th', rank: 4, how: 'Waivers' });
});
