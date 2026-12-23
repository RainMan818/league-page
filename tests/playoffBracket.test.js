// Run with: npm test
import assert from 'assert/strict';
import { test } from 'node:test';
import { buildBracket, reseed, seedOrder, sourceLabel, defaultGame, roundWeeks, toiletBowlSetting, losersBracketName, losersFinish, starterProjections } from '../src/lib/AAA-Raymond/utils/playoffBracket.js';

// the real 2025 brackets (league 1181324955627573248) and playoff scores
const WB = [
    { m: 1, r: 1, l: 3, w: 12, t1: 12, t2: 3 }, { m: 2, r: 1, l: 1, w: 9, t1: 9, t2: 1 },
    { m: 3, r: 2, l: 4, w: 12, t1: 4, t2: 12, t2_from: { w: 1 } }, { m: 4, r: 2, l: 6, w: 9, t1: 6, t2: 9, t2_from: { w: 2 } },
    { p: 5, m: 5, r: 2, l: 1, w: 3, t1: 3, t2: 1, t2_from: { l: 2 }, t1_from: { l: 1 } },
    { p: 1, m: 6, r: 3, l: 12, w: 9, t1: 12, t2: 9, t2_from: { w: 4 }, t1_from: { w: 3 } },
    { p: 3, m: 7, r: 3, l: 4, w: 6, t1: 4, t2: 6, t2_from: { l: 4 }, t1_from: { l: 3 } },
];
const LB = [
    { m: 1, r: 1, l: 2, w: 8, t1: 8, t2: 2 }, { m: 2, r: 1, l: 7, w: 5, t1: 7, t2: 5 },
    { m: 3, r: 2, l: 8, w: 10, t1: 10, t2: 8, t2_from: { w: 1 } }, { m: 4, r: 2, l: 5, w: 11, t1: 11, t2: 5, t2_from: { w: 2 } },
    { p: 5, m: 5, r: 2, l: 7, w: 2, t1: 2, t2: 7, t2_from: { l: 2 }, t1_from: { l: 1 } },
    { p: 1, m: 6, r: 3, l: 10, w: 11, t1: 10, t2: 11, t2_from: { w: 4 }, t1_from: { w: 3 } },
    { p: 3, m: 7, r: 3, l: 8, w: 5, t1: 8, t2: 5, t2_from: { l: 4 }, t1_from: { l: 3 } },
];
const pts = {
    15: { 1: 246.56, 2: 227.84, 3: 199.44, 4: 293.8, 5: 251.54, 6: 219.78, 7: 252.92, 8: 205.48, 9: 302.42, 10: 211.66, 11: 178.92, 12: 206.82 },
    16: { 1: 252.8, 2: 158.42, 3: 269.9, 4: 201.06, 5: 192.92, 6: 252.18, 7: 252.14, 8: 202.64, 9: 254.26, 10: 185.54, 11: 161.82, 12: 243.64 },
    17: { 1: 211.08, 2: 197.34, 3: 276.86, 4: 167.42, 5: 211.62, 6: 167.7, 7: 211.12, 8: 241.8, 9: 221.34, 10: 187.22, 11: 178.02, 12: 202.54 },
};
const weeks = Object.fromEntries(Object.entries(pts).map(([w, byRoster]) => [w, Object.entries(byRoster).map(([r, p]) => ({ roster_id: Number(r), points: p }))]));
// seeds by the league rule (division winners 1-3, records 4-5, points 6; the rest by record then points)
const seeds = { 4: 1, 6: 2, 1: 3, 12: 4, 3: 5, 9: 6, 7: 7, 2: 8, 8: 9, 5: 10, 11: 11, 10: 12 };
const opts = { weeks, playoffWeekStart: 15, seeds };

test('round weeks follow the playoff round type', () => {
    assert.deepEqual(roundWeeks(3, 3, 15, 0), [17]);
    assert.deepEqual(roundWeeks(3, 3, 15, 1), [17, 18]);
    assert.deepEqual(roundWeeks(2, 3, 15, 2), [17, 18]);
    assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
});

test('the 2025 championship: scores, winner, labels and placement games', () => {
    const v = buildBracket(WB, opts);
    assert.equal(v.winner, '9'); // Sore Losers, the 6 seed
    assert.equal(v.winnerWins, 3);
    assert.equal(v.final.label, 'Championship');
    assert.deepEqual(v.final.sides.map((s) => [s.rosterID, s.seed, s.points, s.won]), [['12', 4, 202.54, false], ['9', 6, 221.34, true]]);
    assert.deepEqual(v.placement.map((g) => [g.label, g.winner]), [['3rd place', '6'], ['5th place', '3']]);
    assert.equal(v.games[1].label, 'Wild Card');
    assert.equal(v.games[3].label, 'Semifinals');
    assert.ok(Object.values(v.games).every((g) => g.status === 'final'));
});

test('tree layout: byes on the outside, each game centred between what feeds it, the champion path lit', () => {
    const v = buildBracket(WB, opts);
    const at = (pred) => v.nodes.find(pred);
    assert.equal(v.leafCount, 4);
    assert.equal(at((n) => n.kind === 'bye' && n.rosterID === '4').center, 0.5); // #1 bye on top
    assert.equal(at((n) => n.m === 1 && n.kind === 'game').center, 1.5);
    assert.equal(at((n) => n.m === 2 && n.kind === 'game').center, 2.5);
    assert.equal(at((n) => n.kind === 'bye' && n.rosterID === '6').center, 3.5); // #2 bye at the bottom
    assert.equal(at((n) => n.m === 3).center, 1);
    assert.equal(at((n) => n.m === 4).center, 3);
    assert.equal(at((n) => n.m === 6).center, 2);
    assert.equal(at((n) => n.m === 6).col, 2);
    const style = (fromCol, fromCenter) => v.lines.find((l) => l.fromCol === fromCol && l.fromCenter === fromCenter).style;
    assert.equal(style(0, 2.5), 'win'); // Sore Losers' quarterfinal
    assert.equal(style(1, 3), 'win');
    assert.equal(style(0, 1.5), 'adv'); // Globo_Gym advanced, but lost the final
    assert.equal(style(0, 0.5), 'dim'); // a bye
});

test('the Toilet Bowl: the lower score moves on, places count from the bottom', () => {
    const v = buildBracket(LB, { ...opts, losers: true, totalTeams: 12 });
    assert.equal(v.losersAdvance, true);
    assert.equal(v.final.label, 'Toilet Bowl');
    assert.equal(v.winner, '11'); // Team Fergilatr finishes last
    assert.deepEqual(v.placement.map((g) => g.label), ['9th place', '7th place']);
    assert.equal(v.games[1].label, 'Round 1');
    assert.equal(losersBracketName(v), 'Toilet Bowl');
});

test('a consolation bracket (from 2026): the higher score moves on, places count up from 7th', () => {
    // the same 2025 bracket shape with no games played: the season's setting decides
    const blank = LB.map(({ w, l, ...m }) => ({ ...m, w: null, l: null }));
    const v = buildBracket(blank, { ...opts, weeks: {}, losers: true, totalTeams: 12, playoffTeams: 6, losersAdvanceDefault: false });
    assert.equal(v.losersAdvance, false);
    assert.equal(v.final.label, 'Consolation final');
    assert.deepEqual(v.placement.map((g) => g.label), ['9th place', '11th place']);
    assert.equal(losersBracketName(v), 'Consolation');
    // Sleeper's setting: playoff_type 0 = Toilet Bowl (2022-2025), 1 = consolation (2026)
    assert.equal(toiletBowlSetting({ playoff_type: 0 }), true);
    assert.equal(toiletBowlSetting({ playoff_type: 1 }), false);
    assert.equal(toiletBowlSetting(undefined), true);
});

test('how a losers bracket ended: Toilet Bowl last place, or consolation champion and last place', () => {
    // 2025's bracket: p 1 final 10 v 11 (11 "won" = last place), p 3 for 9th/10th, p 5 for 7th/8th
    assert.deepEqual(losersFinish(LB, true), { toilet: '11' });
    // read as a consolation bracket: the final's winner is the champion, the p 5 game's loser finishes last
    const p5 = LB.find((m) => m.p === 5);
    assert.deepEqual(losersFinish(LB, false), { consolation: '11', last: String(p5.l) });
    const blank = LB.map(({ w, l, ...m }) => ({ ...m, w: null, l: null }));
    assert.deepEqual(losersFinish(blank, false), { consolation: null, last: null });
});

test('before the playoffs: teams come from the seeds, not Sleeper\'s placeholder', () => {
    // winners: seeds 1..6 = rosters 4, 6, 1, 12, 3, 9 (the 2025 seeding gives Sleeper's own 2025 bracket back)
    const w = reseed(WB, ['4', '6', '1', '12', '3', '9']);
    const g = Object.fromEntries(w.map((m) => [m.m, m]));
    assert.deepEqual([g[1].t1, g[1].t2], ['12', '3']); // #4 v #5
    assert.deepEqual([g[2].t1, g[2].t2].sort(), ['1', '9']); // #3 v #6
    assert.equal(g[3].t1, '4'); // #1 waits for #4 / #5
    assert.equal(g[4].t1, '6');
    assert.equal(g[6].w, null);
    assert.equal(g[5].t1, null); // placement games stay "loser of"
    // losers: seed 1 = the worst team
    const l = Object.fromEntries(reseed(LB, ['10', '11', '5', '8', '2', '7']).map((m) => [m.m, m]));
    assert.deepEqual([l[1].t1, l[1].t2].sort(), ['2', '8']);
    assert.deepEqual([l[2].t1, l[2].t2].sort(), ['5', '7']);
    assert.equal(l[3].t1, '10');
    assert.equal(l[4].t1, '11');
    // shown with no scores, and later rounds say where their teams come from
    const v = buildBracket(w, { playoffWeekStart: 15, seeds, lastScored: 9, liveWeek: null });
    assert.ok(Object.values(v.games).every((x) => x.status === 'upcoming' && x.sides.every((s) => s.points === null)));
    assert.equal(sourceLabel(v.games[3].sides[1], v.games), 'Winner of #4 / #5');
    assert.equal(sourceLabel(v.games[5].sides[0], v.games), 'Loser of #4 / #5');
    assert.equal(sourceLabel(v.games[6].sides[0], v.games), 'Semifinal 1 winner'); // a semifinal team is still TBD
    assert.equal(sourceLabel(v.games[7].sides[1], v.games), 'Semifinal 2 loser');
    assert.equal(defaultGame(v), 1);
});

test('during a playoff week: live games score, later ones wait', () => {
    const live = WB.map((m) => (m.r >= 2 ? { ...m, w: null, l: null, ...(m.r === 3 ? { t1: null, t2: null } : {}) } : m));
    const v = buildBracket(live, { ...opts, weeks: { 15: weeks[15], 16: weeks[16] }, lastScored: 15, liveWeek: 16 });
    assert.equal(v.games[1].status, 'final');
    assert.equal(v.games[3].status, 'live');
    assert.equal(v.games[3].sides[1].points, 243.64);
    assert.equal(v.games[6].status, 'upcoming');
    assert.equal(v.winner, null);
    assert.equal(defaultGame(v), 3);
    assert.ok(v.lines.every((l) => l.style !== 'win'));
});

// the real 2026 winners bracket on Dec 22 (league 1314319869289717760): week 15 is scored, but Sleeper hasn't recorded
// the wild-card results, so the semifinals still wait on "w of 1 / 2"
const WB26 = [
    { m: 1, r: 1, l: null, w: null, t1: 3, t2: 12 }, { m: 2, r: 1, l: null, w: null, t1: 9, t2: 1 },
    { m: 3, r: 2, l: null, w: null, t1: 4, t2: null, t2_from: { w: 1 } }, { m: 4, r: 2, l: null, w: null, t1: 6, t2: null, t2_from: { w: 2 } },
    { p: 5, m: 5, r: 2, l: null, w: null, t1: null, t2: null, t2_from: { l: 2 }, t1_from: { l: 1 } },
    { p: 1, m: 6, r: 3, l: null, w: null, t1: null, t2: null, t2_from: { w: 4 }, t1_from: { w: 3 } },
    { p: 3, m: 7, r: 3, l: null, w: null, t1: null, t2: null, t2_from: { l: 4 }, t1_from: { l: 3 } },
];
const SEEDS26 = { 4: 1, 6: 2, 1: 3, 3: 4, 12: 5, 9: 6 };
const WEEKS26 = {
    15: [{ roster_id: 3, points: 209.54 }, { roster_id: 12, points: 254.32 }, { roster_id: 9, points: 257.8 }, { roster_id: 1, points: 240.8 }],
    16: [4, 12, 6, 9, 3, 1].map((r) => ({ roster_id: r, points: 0, starters: [`p${r}a`, `p${r}b`, '0'] })),
};
const PLAYERS26 = Object.fromEntries([4, 12, 6, 9, 3, 1].flatMap((r) => [[`p${r}a`, { wi: { 16: { p: String(100 + r) } } }], [`p${r}b`, { wi: { 16: { p: '20.25' } } }]]));

test('a scored round Sleeper has not recorded yet: winners from the score move on, with projections for what is next', () => {
    const projections = starterProjections({ 16: WEEKS26[16] }, PLAYERS26);
    assert.equal(projections[16]['4'], 124.25); // 104 + 20.25 (the empty slot counts 0)
    const v = buildBracket(WB26, { weeks: WEEKS26, playoffWeekStart: 15, seeds: SEEDS26, lastScored: 15, liveWeek: 15, projections });
    assert.deepEqual([v.games[1].winner, v.games[1].loser, v.games[1].inferred], ['12', '3', true]);
    assert.deepEqual([v.games[2].winner, v.games[2].loser], ['9', '1']);
    assert.equal(v.games[1].status, 'final');
    // semifinals: the #1 / #2 byes against the wild-card winners; the 5th-place game gets the losers
    assert.deepEqual(v.games[3].sides.map((sd) => [sd.rosterID, sd.seed, sd.proj, sd.points]), [['4', 1, 124.25, null], ['12', 5, 132.25, null]]);
    assert.deepEqual(v.games[4].sides.map((sd) => sd.rosterID), ['6', '9']);
    assert.deepEqual(v.games[5].sides.map((sd) => sd.rosterID), ['3', '1']);
    assert.equal(v.games[3].status, 'upcoming');
    assert.equal(v.games[1].sides[0].proj, null); // finished games show scores, not projections
    assert.deepEqual(v.final.sides.map((sd) => sd.rosterID), [null, null]); // the final waits on week 16
    assert.equal(sourceLabel(v.final.sides[0], v.games), 'Winner of #1 / #5');
    assert.equal(defaultGame(v), 3); // opens on the next game to be played
    // a recorded result still wins over the score
    const recorded = WB26.map((m) => (m.m === 1 ? { ...m, w: 3, l: 12 } : m));
    assert.equal(buildBracket(recorded, { weeks: WEEKS26, playoffWeekStart: 15, seeds: SEEDS26, lastScored: 15 }).games[3].sides[1].rosterID, '3');
});

test('a Toilet Bowl read from the score: the lower score moves on', () => {
    const lb = [{ m: 1, r: 1, w: null, l: null, t1: 7, t2: 8 }, { p: 1, m: 2, r: 2, w: null, l: null, t1: 5, t2: null, t2_from: { w: 1 } }];
    const wk = { 15: [{ roster_id: 7, points: 150 }, { roster_id: 8, points: 120 }] };
    const v = buildBracket(lb, { weeks: wk, playoffWeekStart: 15, losers: true, lastScored: 15, losersAdvanceDefault: true });
    assert.equal(v.games[1].winner, '8');
    assert.equal(v.games[2].sides[1].rosterID, '8');
    assert.equal(buildBracket(lb, { weeks: wk, playoffWeekStart: 15, losers: true, lastScored: 15, losersAdvanceDefault: false }).games[2].sides[1].rosterID, '7');
});
