import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playerNewsUrl, playerNewsItems } from '../src/lib/AAA-Raymond/utils/playerNews.js';

// trimmed from ESPN's answer for Denzel Ward (ESPN 3915535), Dec 22, 2026
const NOW = Date.parse('2026-12-12T03:33:20Z'); // two days after the latest update
const ANSWER = {
    resultsCount: 3,
    feed: [
        {
            id: 47811,
            type: 'Rotowire',
            headline: 'Ward (quadriceps) does not have an injury designation for Sunday&#39;s game against the Texans.',
            story: '<p>Ward was managing a quad injury during all of Week 10 prep, but he avoided an injury tag.</p>',
            published: '2026-11-13T23:58:33Z',
        },
        {
            id: 48920,
            type: 'Rotowire',
            headline: "Ward recorded six tackles (four solo), an interception on three pass breakups and one fumble recovery in Sunday's 27-10 win over the Bengals.",
            story: '<p>The star cornerback recovered a Samaje Perine fumble on the opening drive.</p>\n<p>The post appeared first on nothing.</p>',
            published: '2026-12-10T03:33:20Z',
        },
        { id: 50850356, type: 'Story', headline: 'Knockout league pickups for Week 16-17', story: '<p>The stars have come out.</p>', published: '2026-12-22T19:15:45Z' },
        { id: 48920, type: 'Rotowire', headline: 'the same update again', published: '2026-12-10T03:33:20Z' },
    ],
};

test('player news address', () => {
    assert.equal(playerNewsUrl(3915535), 'https://site.api.espn.com/apis/fantasy/v2/games/ffl/news/players?playerId=3915535&limit=50');
    assert.equal(playerNewsUrl('12', 5).endsWith('playerId=12&limit=5'), true);
});

test('player news rows: RotoWire only, newest first, plain text, no repeats', () => {
    const rows = playerNewsItems(ANSWER, NOW);
    assert.deepEqual(rows.map((r) => r.id), ['48920', '47811']);
    assert.equal(rows[0].ago, '2d ago');
    assert.match(rows[1].ago, /^Nov 1[34]$/); // a week or more: the date (local time)
    assert.equal(rows[1].headline, "Ward (quadriceps) does not have an injury designation for Sunday's game against the Texans.");
    assert.equal(rows[0].story, 'The star cornerback recovered a Samaje Perine fumble on the opening drive.');
    assert.deepEqual(playerNewsItems({}, NOW), []);
    assert.deepEqual(playerNewsItems(null, NOW), []);
});
