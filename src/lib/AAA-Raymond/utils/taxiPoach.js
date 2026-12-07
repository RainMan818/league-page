// What it costs to poach a player off a taxi squad (Players page, Taxi squads, a hidden feature behind ?preview=on,
// Raymond, Dec 6). The league's rule (Constitution > Taxi Squad > Taxi poaching): the offer must include a pick at
// least one round better than the round the player was drafted in; a rookie-draft 1st-rounder takes two 1sts, a
// startup-draft pick takes a 2nd or better, a player picked up off waivers takes a 4th or better.
// Plain functions, no site imports (tested in tests/taxiPoach.test.js).

export const POACH_RULES = { firstRound: 'Two 1sts', startupRound: 2, waiverRound: 4 };

const ordinal = (k) => k + (k % 100 >= 11 && k % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[k % 10] ?? 'th'));

/**
 * Where each player was drafted in this league: { [playerID]: { year, round, startup } }, his latest pick winning.
 * drafts = getPreviousDrafts() (leagueDrafts.js): [{ year, draft: [round][slot] -> { player } }]. The startup draft is
 * the league's oldest draft when it has more rounds than every later one (here 2022, 48 rounds, against 6-round
 * rookie drafts). Auction drafts list players by price, not round, so they're skipped.
 */
export function draftHistory(drafts = []) {
    const list = (drafts ?? []).filter((d) => Array.isArray(d?.draft) && d.draftType !== 'auction');
    const oldest = list.reduce((o, d) => (!o || d.year < o.year ? d : o), null);
    const later = list.filter((d) => d !== oldest);
    const startup = oldest && later.length > 0 && later.every((d) => d.draft.length < oldest.draft.length) ? oldest : null;
    const out = {};
    for (const d of [...list].sort((a, b) => a.year - b.year)) {
        d.draft.forEach((row, i) => {
            for (const cell of row ?? []) {
                if (cell?.player) out[String(cell.player)] = { year: d.year, round: i + 1, startup: d === startup };
            }
        });
    }
    return out;
}

/**
 * The poach price for one player: { label, rank, how }. label = the pick the offer must include ("Two 1sts", "1st",
 * "4th"; any better pick works too); rank sorts by price (0 = two 1sts, then the round, so higher = cheaper);
 * how = where it comes from ("'26 rookie rd 3", "Startup rd 12", "Waivers").
 */
export function poachCost(drafted, rules = POACH_RULES) {
    if (!drafted) return { label: ordinal(rules.waiverRound), rank: rules.waiverRound, how: 'Waivers' };
    if (drafted.startup) return { label: ordinal(rules.startupRound), rank: rules.startupRound, how: `Startup rd ${drafted.round}` };
    const how = `'${String(drafted.year).slice(-2)} rookie rd ${drafted.round}`;
    if (drafted.round <= 1) return { label: rules.firstRound, rank: 0, how };
    return { label: ordinal(drafted.round - 1), rank: drafted.round - 1, how };
}
