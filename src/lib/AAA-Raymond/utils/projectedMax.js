// Projected max PF on the Matchups page (Raymond, Nov 30, canvas "Matchups: projected max PF" option A): the best
// lineup a team could set from its whole roster (bench included). A player whose NFL game is over counts his actual
// points, one whose game is on counts the higher of his points so far and his projection (so max never drops below
// the team's score), everyone else his projection. So it's a pure projection before kickoff and the week's real
// max PF once every game is done. Every rostered player counts, taxi squad and IR included, as in Sleeper's max PF
// (Sleeper's help: taxi players count "whether they are active or not"). Plain functions, no site imports beyond the
// lineup math (tests/projectedMax.test.js).
import { predictLineup } from './predictOptimalScore.js';

/**
 * Each NFL team's game status for one week from Sleeper's season schedule
 * (api.sleeper.com/schedule/nfl/regular/<season>: [{ week, home, away, status: pre_game | in_game | complete }]).
 */
export function weekGameStatus(schedule, week) {
    const out = {};
    for (const g of schedule ?? []) {
        if (Number(g?.week) !== Number(week)) continue;
        if (g.home) out[g.home] = g.status;
        if (g.away) out[g.away] = g.status;
    }
    return out;
}

/**
 * One team's projected max PF.
 *  entry:   a matchup side { starters, points (starters' points, same order), players, playersPoints }
 *  players: the site's player map ({ pos, positions, t, wi: { [week]: { p: projection } } })
 *  gameOf(team): 'done' | 'live' | 'pre', that NFL team's game this week (players with no team count as done)
 */
export function projectedMax(entry, players, week, leagueData, gameOf) {
    if (!entry || !leagueData?.roster_positions) return null;
    const actual = { ...(entry.playersPoints ?? {}) };
    (entry.starters ?? []).forEach((id, i) => {
        if (id && id !== '0' && entry.points?.[i] != null) actual[id] = entry.points[i];
    });
    const pool = (entry.players ?? []).filter((id) => id && id !== '0').map((id) => {
        const p = players?.[id];
        const game = p?.t ? gameOf(p.t) : 'done';
        const scored = Number(actual[id]) || 0;
        const projected = parseFloat(p?.wi?.[week]?.p) || 0;
        const pts = game === 'done' ? scored : game === 'live' ? Math.max(scored, projected) : projected;
        return { id, pos: p?.pos, positions: p?.positions, wi: { [week]: { p: pts } } };
    });
    return predictLineup(pool, week, leagueData).score;
}

/**
 * Each NFL team's game for a week on the Matchups page ('done' | 'live' | 'pre'): every game is done once Sleeper has
 * scored the week (FINAL), none has started before it (UPCOMING), and the week in progress (LIVE) follows the schedule.
 */
export function gamesFor(status, gameStatus) {
    if (status === 'final') return () => 'done';
    if (status === 'live') {
        return (team) => (gameStatus?.[team] === 'complete' ? 'done' : gameStatus?.[team] === 'in_game' ? 'live' : 'pre');
    }
    return () => 'pre';
}
