// Analysis contexts, not a calendar or a list of qualified participants.
// dataAvailable means that this viewer has incorporated match evidence;
// it does not claim complete coverage of the competition or season.
export const ANALYSIS_COMPETITIONS = Object.freeze([
  {id: "IND_1_super-league", name: "Indian Super League", shortName: "ISL", project: "india", kind: "league", dataAvailable: true,
    sourceUrl: "https://www.indiansuperleague.com/schedule-fixtures"},
  {id: "IND_cup_super-cup", name: "AIFF Super Cup", shortName: "AIFF Super Cup", project: "india", kind: "cup", dataAvailable: false,
    sourceUrl: "https://www.the-aiff.com/competitions/super-cup"},
  {id: "AFC_2_champions-league-two", name: "AFC Champions League Two", shortName: "AFC Champions League Two", project: "india", kind: "continental", dataAvailable: false,
    sourceUrl: "https://www.the-aiff.com/article/fc-goa-drawn-with-qadsia-fortis-regar-tadaz-in-afc-challenge-league-group-stage"},
  {id: "AFC_3_challenge-league", name: "AFC Challenge League", shortName: "AFC Challenge League", project: "india", kind: "continental", dataAvailable: false,
    sourceUrl: "https://www.the-aiff.com/article/fc-goa-drawn-with-qadsia-fortis-regar-tadaz-in-afc-challenge-league-group-stage"},
  {id: "LBY_1_premier-league", name: "Premier League de Libia", shortName: "Libia", project: "libya", kind: "league", dataAvailable: false,
    sourceUrl: null}
].map(competition => Object.freeze(competition)));

const BY_ID = new Map(ANALYSIS_COMPETITIONS.map(competition => [competition.id, competition]));
export function getAnalysisCompetition(id) { return BY_ID.get(id) || null; }
