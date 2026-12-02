import { getLeagueData } from './leagueData';
import { getLeagueRosters } from './leagueRosters';
import { waitForAll } from './multiPromise';
import { get } from 'svelte/store';
import { awards } from '$lib/stores';
// AAA-Raymond: past (finished) seasons' league info and brackets are saved in the browser (savedSeasons.js)
import { leagueID } from '$lib/utils/leagueInfo';
import { seasonJson, isFinishedLeague } from '$lib/AAA-Raymond/utils/savedSeasons.js';
// AAA-Raymond (Dec 1): the losers bracket is a consolation bracket from 2026 (champion + last place), a Toilet Bowl before
import { toiletBowlSetting, losersFinish } from '$lib/AAA-Raymond/utils/playoffBracket.js';

export const getAwards = async () => {
	if(get(awards).length) {
		return get(awards);
	}
	const leagueData = await getLeagueData().catch((err) => { console.error(err); });

	let previousSeasonID = leagueData.status == "complete" ? leagueData.league_id : leagueData.previous_league_id;

	const podiums = await getPodiums(previousSeasonID);

	awards.update(() => podiums);

	return podiums;
}

const getPodiums = async (previousSeasonID) => {
	const podiums = [];

	while(previousSeasonID && previousSeasonID != 0) {
		// use the previous season ID to get the previous league, roster, user, and bracket data
		const previousSeasonData = await getPreviousLeagueData(previousSeasonID);

		const {
			losersData,
			winnersData,
			year,
			previousRosters,
			numDivisions,
			playoffRounds,
			toiletRounds,
			leagueMetadata,
			toiletBowl
		} = previousSeasonData;

		previousSeasonID = previousSeasonData.previousSeasonID;

		const divisions = buildDivisionsAndManagers({previousRosters, leagueMetadata, numDivisions});

		// add manager to division obj and convert to array
		const divisionArr = []
		for(const key in divisions) {
			divisionArr.push(divisions[key]);
		}

		const finalsMatch = winnersData.filter(m => m.r == playoffRounds && m.t1_from.w)[0];
		const champion = finalsMatch.w;
		const second = finalsMatch.l;
	
		const runnersUpMatch = winnersData.filter(m => m.r == playoffRounds && m.t1_from.l)[0];
		const third = runnersUpMatch.w;

		// AAA-Raymond: Toilet Bowl seasons give { toilet }, consolation seasons { consolation, last } (losersFinish)
		const losersEnd = toiletBowl
			? { toilet: (losersData.filter(m => m.r == toiletRounds && (!m.t1_from || m.t1_from.w))[0])?.w }
			: losersFinish(losersData, false);

		if(!champion) {
			continue;
		}

		const podium = {
			year,
			champion,
			second,
			third,
			divisions: divisionArr,
			...losersEnd
		}
		podiums.push(podium);
	}
	return podiums;
}

// fetch the previous season's data from sleeper
const getPreviousLeagueData = async (previousSeasonID) => {
	// AAA-Raymond: league info through getLeagueData (saved for past seasons), then the brackets, saved the same way
	const prevLeagueData = await getLeagueData(previousSeasonID);
	const finished = isFinishedLeague(prevLeagueData, leagueID);
	const [rostersData, losersData, winnersData] = await waitForAll(
		getLeagueRosters(previousSeasonID),
		seasonJson(`league/${previousSeasonID}/losers_bracket`, finished),
		seasonJson(`league/${previousSeasonID}/winners_bracket`, finished),
	);

	const year = prevLeagueData.season;

	const previousRosters = rostersData.rosters;

	const numDivisions = prevLeagueData.settings.divisions || 1;

	previousSeasonID = prevLeagueData.previous_league_id;

	const playoffRounds = winnersData[winnersData.length - 1].r
	const toiletRounds = losersData[losersData.length - 1].r

	return {
		losersData,
		winnersData,
		year,
		previousRosters,
		numDivisions,
		previousSeasonID,
		playoffRounds,
		toiletRounds,
		leagueMetadata: prevLeagueData.metadata,
		toiletBowl: toiletBowlSetting(prevLeagueData.settings)
	}
}

// determine division champions and construct previousManagers object
const buildDivisionsAndManagers = ({previousRosters, leagueMetadata, numDivisions}) => {
	const divisions = {};

	for(let i = 1; i <= numDivisions; i++) {
		divisions[i] = {
			name: leagueMetadata ? leagueMetadata[`division_${i}`] : null,
			wins: -1,
			points: -1
		}
	}

	for(const rosterID in previousRosters) {
		const rSettings = previousRosters[rosterID].settings;
        const div = !rSettings.division || rSettings.division > numDivisions ? 1 : rSettings.division;
		if(rSettings.wins > divisions[div].wins || (rSettings.wins == divisions[div].wins && (rSettings.fpts  + rSettings.fpts_decimal / 100)  == divisions[div].points)) {
			divisions[div].points = rSettings.fpts  + rSettings.fpts_decimal / 100;
			divisions[div].wins = rSettings.wins;
			divisions[div].rosterID = rosterID;
		}
	}

	return divisions;
}