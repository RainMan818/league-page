// Run with: npm test
import assert from 'assert/strict';
import { test } from 'node:test';
import { rivalryMeetings, rivalrySummary } from '../src/lib/AAA-Raymond/utils/rivalry.js';

// Ian P. (roster 1) vs Derek (roster 4): the real games, plus two other teams on the side
const week = (m, a, b, other = 3) => [
    { roster_id: 1, matchup_id: m, points: a },
    { roster_id: 4, matchup_id: m, points: b },
    { roster_id: other, matchup_id: m + 1, points: 150 },
];
const apart = (a, b) => [{ roster_id: 1, matchup_id: 1, points: a }, { roster_id: 4, matchup_id: 2, points: b }];
const season = (season, weeks, extra = {}) => ({ season, leagueID: `L${season}`, rosterA: 1, rosterB: 4, playoffWeekStart: 15, roundType: 0, weeks, winnersBracket: [], ...extra });

const seasons = [
    season(2026, { 4: apart(200, 210), 5: week(3, 274.68, 224.68), 10: week(2, 120.5, 98.1) }, { current: true, lastScored: 9, liveWeek: 10 }),
    season(2025, { 7: week(5, 238.98, 261.3) }),
    season(2024, { 1: week(1, 217.48, 231.6), 12: week(4, 198.94, 296.6), 15: [{ roster_id: 1, points: 236.38 }, { roster_id: 4, points: 345.98 }] },
        { winnersBracket: [{ m: 1, r: 1, t1: 4, t2: 1, w: 4, l: 1 }, { m: 3, r: 2, t1: 6, t2: 4 }, { m: 6, r: 3, p: 1, t1: 4, t2: 9 }] }),
    season(2023, { 3: week(2, 288.92, 287.84), 14: week(6, 215.68, 279.78), 16: [{ roster_id: 1, points: 344.02 }, { roster_id: 4, points: 240.22 }] },
        { winnersBracket: [{ m: 1, r: 1, t1: 9, t2: 3 }, { m: 3, r: 2, t1: 4, t2: 1, w: 1, l: 4 }, { m: 6, r: 3, p: 1, t1: 1, t2: 12 }] }),
    season(2022, { 9: week(1, 241.38, 227.82), 12: week(3, 230.48, 257.84) }),
    { ...season(2021, { 3: week(1, 1, 2) }), rosterB: null }, // one of them wasn't in the league
];

test('every meeting: regular season and playoff games, newest first, the live week flagged', () => {
    const m = rivalryMeetings(seasons);
    assert.deepEqual(m.map((x) => `${x.season}-${x.week}`), ['2026-10', '2026-5', '2025-7', '2024-15', '2024-12', '2024-1', '2023-16', '2023-14', '2023-3', '2022-12', '2022-9']);
    assert.equal(m[0].live, true);
    assert.equal(m[0].winner, null);
    const qf = m.find((x) => x.season === 2024 && x.kind === 'playoff');
    assert.equal(qf.label, 'Wild Card'); // team 6 had a bye into round 2
    assert.deepEqual([qf.a, qf.b, qf.winner, qf.margin], [236.38, 345.98, 'b', 109.6]);
    assert.equal(m.find((x) => x.season === 2023 && x.kind === 'playoff').label, 'Semifinal');
    assert.ok(!m.some((x) => x.season === 2026 && x.week === 4)); // they played other teams that week
});

test('the series: record, points, streak, biggest and closest (live games not counted)', () => {
    const s = rivalrySummary(rivalryMeetings(seasons));
    assert.equal(s.count, 10);
    assert.deepEqual(s.overall, { a: 4, b: 6, t: 0 });
    assert.deepEqual(s.regular, { a: 3, b: 5, t: 0 });
    assert.deepEqual(s.playoffs, { a: 1, b: 1, t: 0 });
    assert.deepEqual(s.points, { a: 2486.94, b: 2653.66 });
    assert.equal(s.last.season, 2026);
    assert.deepEqual(s.streak, { side: 'a', n: 1 });
    assert.deepEqual(s.snapped, { side: 'b', n: 4 }); // Derek had won 4 in a row
    assert.deepEqual([s.biggest.season, s.biggest.margin], [2024, 109.6]);
    assert.deepEqual([s.closest.season, s.closest.week, s.closest.margin], [2023, 3, 1.08]);
    assert.equal(s.live.week, 10);
});

test('managers who never met', () => {
    const s = rivalrySummary(rivalryMeetings([{ ...seasons[1], rosterB: 1 }]));
    assert.equal(s.count, 0);
    assert.equal(s.streak, null);
    assert.equal(s.biggest, null);
});

test('playoff labels: quarterfinal without byes, placement games by place', () => {
    const s = (bracket, weeks) => [{ season: 2030, leagueID: 'L', rosterA: 1, rosterB: 4, playoffWeekStart: 15, roundType: 0, weeks, winnersBracket: bracket }];
    const pts = (a, b) => [{ roster_id: 1, points: a }, { roster_id: 4, points: b }];
    // 8-team bracket, no byes: round 1 of 3 is a quarterfinal
    const eight = [{ m: 1, r: 1, t1: 1, t2: 4, w: 1, l: 4 }, { m: 5, r: 2, t1_from: { w: 1 }, t2_from: { w: 2 } }, { m: 7, r: 3, p: 1, t1_from: { w: 5 }, t2_from: { w: 6 } }];
    assert.equal(rivalryMeetings(s(eight, { 15: pts(120, 110) }))[0].label, 'Quarterfinal');
    const placement = [{ m: 1, r: 1, t1: 2, t2: 3 }, { m: 3, r: 2, p: 3, t1: 1, t2: 4, w: 4, l: 1 }, { m: 4, r: 2, p: 5, t1: 7, t2: 8 }];
    assert.equal(rivalryMeetings(s(placement, { 16: pts(90, 95) }))[0].label, '3rd place game');
    const fifth = [{ m: 1, r: 1, t1: 2, t2: 3 }, { m: 4, r: 2, p: 5, t1: 1, t2: 4, w: 1, l: 4 }];
    assert.equal(rivalryMeetings(s(fifth, { 16: pts(100, 95) }))[0].label, '5th place game');
});

test('consolation-bracket games (from 2026) count, in the overall record but not the playoff one', () => {
    // 2026: roster 1 beats roster 4 in the consolation final (week 17), after a regular-season loss
    const s2026 = season(2026, { 3: week(2, 200, 250), 17: [{ roster_id: 1, points: 230.5 }, { roster_id: 4, points: 201.25 }] }, {
        consolationBracket: [{ m: 1, r: 1, t1: 1, t2: 9, w: 1, l: 9 }, { m: 3, r: 2, t1: 4, t2: 7, w: 4, l: 7 }, { m: 6, r: 3, p: 1, t1: 1, t2: 4, w: 1, l: 4 }],
        playoffTeams: 6,
    });
    const m = rivalryMeetings([s2026]);
    const cons = m.find((x) => x.kind === 'consolation');
    assert.deepEqual([cons.label, cons.week, cons.a, cons.b, cons.winner], ['Consolation final', 17, 230.5, 201.25, 'a']);
    const sum = rivalrySummary(m);
    assert.deepEqual(sum.overall, { a: 1, b: 1, t: 0 });
    assert.deepEqual(sum.playoffs, { a: 0, b: 0, t: 0 });
    // place games are named by place: p 3 -> 9th, p 5 -> 11th
    const place = rivalryMeetings([{ ...s2026, consolationBracket: [{ m: 7, r: 3, p: 3, t1: 1, t2: 4, w: 4, l: 1 }] }]).find((x) => x.kind === 'consolation');
    assert.equal(place.label, '9th place game');
});
