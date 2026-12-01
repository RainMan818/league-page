// Run with: npm test
import assert from 'assert/strict';
import { test } from 'node:test';
import { weekGameStatus, projectedMax, gamesFor } from '../src/lib/AAA-Raymond/utils/projectedMax.js';

const leagueData = { roster_positions: ['QB', 'RB', 'FLEX', 'BN', 'BN'] };
const players = {
    q1: { pos: 'QB', t: 'BUF', wi: { 5: { p: '20' } } },
    r1: { pos: 'RB', t: 'BUF', wi: { 5: { p: '15' } } },
    r2: { pos: 'RB', t: 'TB', wi: { 5: { p: '12' } } },
    w1: { pos: 'WR', t: 'TB', wi: { 5: { p: '10' } } },
    w2: { pos: 'WR', t: 'CAR', wi: { 5: { p: '4' } } },
};
// starters q1, r1, w2 (a bad FLEX pick); bench r2, w1
const entry = {
    starters: ['q1', 'r1', 'w2'],
    points: [25, 3, 1],
    players: ['q1', 'r1', 'w2', 'r2', 'w1'],
    playersPoints: { q1: 25, r1: 3, w2: 1, r2: 18, w1: 0 },
};

test('weekly game status by NFL team', () => {
    const schedule = [
        { week: 5, home: 'BUF', away: 'MIA', status: 'complete' },
        { week: 5, home: 'TB', away: 'CAR', status: 'in_game' },
        { week: 6, home: 'BUF', away: 'NE', status: 'pre_game' },
    ];
    assert.deepEqual(weekGameStatus(schedule, 5), { BUF: 'complete', MIA: 'complete', TB: 'in_game', CAR: 'in_game' });
    assert.deepEqual(weekGameStatus(null, 5), {});
});

test('before kickoff: projections only, bench included', () => {
    // QB 20, RB 15, FLEX best of r2 12 / w1 10 / w2 4 -> 12
    assert.equal(projectedMax(entry, players, 5, leagueData, gamesFor('upcoming')), 47);
});

test('finished games count actual points, the rest projections', () => {
    // BUF done: q1 25, r1 3 actual; TB / CAR not started: r2 12, w1 10, w2 4 projected
    // QB 25, RB best of r2 12 / r1 3 -> 12, FLEX best of w1 10 / w2 4 / r1 3 -> 10
    const live = gamesFor('live', { BUF: 'complete', TB: 'pre_game', CAR: 'pre_game' });
    assert.equal(projectedMax(entry, players, 5, leagueData, live), 47);
    // all done: q1 25, r2 18 (bench), FLEX best of r1 3 / w2 1 / w1 0 -> 3
    assert.equal(projectedMax(entry, players, 5, leagueData, gamesFor('final')), 46);
});

test('a game in progress counts the higher of points so far and projection', () => {
    // TB playing: r2 has 18 so far (projected 12) -> 18; w1 0 so far (projected 10) -> 10; CAR not started: w2 4
    // QB q1 20 (BUF not started), RB best of r2 18 / r1 15 -> 18, FLEX r1 15 -> 53
    const live = gamesFor('live', { TB: 'in_game', BUF: 'pre_game', CAR: 'pre_game' });
    assert.equal(projectedMax(entry, players, 5, leagueData, live), 53);
});

test('no lineup slots, no number', () => {
    assert.equal(projectedMax(entry, players, 5, {}, gamesFor('final')), null);
    assert.equal(projectedMax(null, players, 5, leagueData, gamesFor('final')), null);
});
