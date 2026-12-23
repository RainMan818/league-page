// AAA-Raymond: the league comes from the request (?league=, a visitor's own league from Settings), else the deployed
// one; projections are scored with that league's settings
import { deployedLeagueID } from "$lib/utils/leagueInfo"
import { leagueFromRequest } from "$lib/AAA-Raymond/utils/leagueOverride.js"
import { round } from "$lib/utils/helperFunctions/universalFunctions"
import { waitForAll } from "$lib/utils/helperFunctions/multiPromise"
import { json, error } from '@sveltejs/kit';
import { computePlayersHelper } from "$lib/AAA-Raymond/utils/fetchPlayersUtils";
// AAA-Raymond: fill a missing opponent from that week's schedule (utils/playerSchedule.js)
import { weekSchedule, opponentFor } from "$lib/AAA-Raymond/utils/playerSchedule.js";

export async function GET({ url, setHeaders }) {
    const leagueID = leagueFromRequest(url, deployedLeagueID);
    // get NFL state from sleeper (week and year)
    const [nflStateRes, leagueDataRes, playoffsRes] = await waitForAll(
        fetch(`https://api.sleeper.app/v1/state/nfl`, {compress: true}),
        fetch(`https://api.sleeper.app/v1/league/${leagueID}`, {compress: true}),
        fetch(`https://api.sleeper.app/v1/league/${leagueID}/winners_bracket`, {compress: true}),
    )
    
    const [nflState, leagueData, playoffs] = await waitForAll(
        nflStateRes.json(),
        leagueDataRes.json(),
        playoffsRes.json(),
    )

	let year = nflState.league_season;
    const regularSeasonLength = leagueData.settings.playoff_week_start - 1;
    const playoffLength = playoffs.pop().r;
    const fullSeasonLength = regularSeasonLength + playoffLength;

    const resPromises = [
        fetch(`https://api.sleeper.app/v1/players/nfl`, {compress: true})
    ];

    for(let week = 1; week <= fullSeasonLength + 3; week++) {
        resPromises.push(
            fetch(`https://api.sleeper.app/projections/nfl/${year}/${week}?season_type=regular&position[]=DB&position[]=DEF&position[]=DL&position[]=FLEX&position[]=IDP_FLEX&position[]=K&position[]=LB&position[]=QB&position[]=RB&position[]=REC_FLEX&position[]=SUPER_FLEX&position[]=TE&position[]=WR&position[]=WRRB_FLEX&order_by=ppr`, {compress: true})
        );
    }
	
	const responses = await waitForAll(...resPromises);

    const resJSONs = [];
    for(const res of responses) {
        if(!res.ok) {
            throw error(500, "No luck");
        }
        resJSONs.push(res.json());
    }

    const weeklyData = await waitForAll(...resJSONs);

    const playerData = weeklyData.shift(); // first item is all player data, remaining items are weekly data for projections

    const scoringSettings = leagueData.scoring_settings;

    // AAA-Raymond: the CDN keeps each league's answer for an hour (about 25 Sleeper requests per build), so visitors
    // trying their own league on Settings can't pile requests onto Sleeper; browsers keep their copy 24h themselves
    setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' });
    return json(computePlayers(playerData, weeklyData, scoringSettings));
}

const computePlayers = (playerData, weeklyData, scoringSettings) => {
    const computedPlayers = {};

    // create non weekly dependent player info
    for(const id in playerData) {
        const projPlayer = playerData[id];
        const player = {
            // injury_notes: projPlayer.injury_notes,
            fn: projPlayer.first_name,
            ln: projPlayer.last_name,
            pos: projPlayer.position,
            ...computePlayersHelper(projPlayer)
        };
        if(projPlayer.team) {
            player.t = projPlayer.team;
            player.wi = {};
        }
        if(projPlayer.team && projPlayer.injury_status) {
            player.is = projPlayer.injury_status;
        }
        // AAA-Raymond: ESPN's player ID, for the player card's News tab (utils/playerNews.js)
        if(projPlayer.espn_id) {
            player.e = String(projPlayer.espn_id);
        }

        computedPlayers[id] = player;
    }

    // add weekly projections
    for(let week = 1; week <= weeklyData.length; week++) {
        // AAA-Raymond: that week's NFL schedule, for players whose own entry has no opponent
        const schedule = weekSchedule(weeklyData[week - 1]);
        for(const player of weeklyData[week - 1]) {
            const id = player.player_id;
            
            // check if the player is active in the NFL
            if(computedPlayers[id] == null || !computedPlayers[id].wi) continue;

            computedPlayers[id].wi[week] = {
                p: calculateProjection(player.stats, scoringSettings),
                o: opponentFor(player, schedule, computedPlayers[id].t)
            }
        }
    }

    computedPlayers["OAK"] = computedPlayers["LV"];
    return computedPlayers;
}

const calculateProjection = (projectedStats, scoreSettings) => {
    let score = 0
    for(const stat in projectedStats) {
        const multiplier = scoreSettings[stat] ? scoreSettings[stat] : 0;
        score += projectedStats[stat] * multiplier;
    }
    return round(score);
}