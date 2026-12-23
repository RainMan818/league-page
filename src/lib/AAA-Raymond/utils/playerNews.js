// Player card News tab (Raymond, Dec 22): a player's RotoWire updates (the same short news Sleeper's app shows), from
// ESPN's public fantasy news feed, which answers browsers directly (no Sleeper requests). The feed is keyed by ESPN's
// player ID, which the site's player list carries as `e` (Sleeper's espn_id, src/routes/api/fetch_players_info).
// Plain functions, no site imports (tested in tests/playerNews.test.js).
import { plainText, timeAgo } from './newsFeed.js';

export const PLAYER_NEWS_URL = 'https://site.api.espn.com/apis/fantasy/v2/games/ffl/news/players';

/** The feed's address for one player (up to `limit` items, newest first; ESPN caps it at 50). */
export const playerNewsUrl = (espnID, limit = 50) => `${PLAYER_NEWS_URL}?playerId=${encodeURIComponent(String(espnID))}&limit=${limit}`;

/**
 * The News tab's rows from the feed's answer, newest first: { id, headline, story, ts, ago }. RotoWire updates only
 * (Raymond's call): the feed also lists ESPN articles that merely mention the player. headline = the update in a
 * sentence, story = RotoWire's analysis under it.
 */
export function playerNewsItems(answer = {}, now = Date.now()) {
    const seen = new Set();
    const out = [];
    for (const item of answer?.feed ?? []) {
        if (item?.type !== 'Rotowire') continue;
        const headline = plainText(item.headline ?? item.description ?? '', 400);
        const id = String(item.id ?? headline);
        if (!headline || seen.has(id)) continue;
        seen.add(id);
        const ts = Date.parse(item.published ?? '') || 0;
        out.push({ id, headline, story: plainText(item.story ?? '', 1200), ts, ago: timeAgo(ts, now) });
    }
    return out.sort((a, b) => b.ts - a.ts);
}
