#!/usr/bin/env node
/* Collect candidate evidence with the existing protected provider credential.
 * Raw responses are review artefacts, never automatically promoted to the UI.
 * Match identities and per-layer failures are preserved independently.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {finishedMatches} from './pitchapi-isl.mjs';
import {normalizeHeatmap} from './isl-acquire-player-samples.mjs';

const API = 'https://api.pitchapi.dev/v1';
const LEAGUE = 'l_1qpFVw', SEASON = '2026/27';
const CALENDAR = '/leagues/'+LEAGUE+'/matches?season=2026%2F2027&status=played';
export const LAYERS = Object.freeze({shots:'shots', heatmaps:'heatmaps?frame=acting_ltr',
  players:'players', lineups:'lineups', events:'events', network:'advanced/network', advancedPlayers:'advanced/players'});
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const whole = value => Number.isSafeInteger(value) && value >= 0;
const providerId = (id, prefix) => typeof id === 'string' && new RegExp('^'+prefix+'_[A-Za-z0-9]+$').test(id);
const dateOf = match => match.date ?? match.time_utc?.slice(0,10);
const hash = value => createHash('sha256').update(value).digest('hex');
const canonical = (name,providerTeamId) => name==='Mohun Bagan SG' && providerTeamId==='t_3p0lpu' ? 'Mohun Bagan Super Giant' : ({'Northeast United FC':'NorthEast United FC','Churchill Brothers':'Churchill Brothers SC',
  'SC Delhi':'Sporting Club Delhi','Sporting Club Delhi FC':'Sporting Club Delhi','Inter Kashi FC':'Inter Kashi',
  'FC GOA':'FC Goa'})[name] ?? name;
const matchKey = (date,home,away,homeProviderId,awayProviderId) => JSON.stringify([date,canonical(home,homeProviderId),canonical(away,awayProviderId)]);
const assert = (ok, message) => {if (!ok) throw Error(message)};

export function reconcile(calendar, baseline, now) {
  assert(baseline?.schema === 'fa360.isl-acquisition-baseline-v1' && baseline.competition === 'IND_1_super-league' &&
    baseline.season === SEASON && Array.isArray(baseline.matches), 'Invalid current-season baseline');
  const keys = new Map(), seenProvider = new Set();
  for (const match of baseline.matches) {
    const key = matchKey(match.date,match.home,match.away);
    assert(!keys.has(key) && typeof match.date === 'string' && /^202[67]-\d\d-\d\d$/.test(match.date) &&
      Number.isFinite(Date.parse(match.date)) && new Date(match.date).toISOString().slice(0,10) === match.date &&
      match.date <= now.slice(0,10) && typeof match.home === 'string' && typeof match.away === 'string' &&
      match.home !== match.away && Array.isArray(match.score) && match.score.length === 2 && match.score.every(whole) &&
      (match.official_match_id === null || /^[1-9]\d{4,14}$/.test(match.official_match_id)), 'Invalid or duplicate baseline match');
    keys.set(key,match);
  }
  const mapped=[], excluded=[];
  for (const m of finishedMatches(calendar)) {
    const key = matchKey(dateOf(m),m.home_team.name,m.away_team.name,m.home_team.id,m.away_team.id), target = keys.get(key);
    assert(!seenProvider.has(key), 'Ambiguous provider match identity');
    seenProvider.add(key);
    if (dateOf(m) > now.slice(0,10)) {excluded.push({provider_match_id:m.id,status:'future_finished_match'});continue}
    if (!target) {excluded.push({provider_match_id:m.id,status:'not_in_baseline'});continue}
    if (target.score[0] !== m.score_home || target.score[1] !== m.score_away) {
      excluded.push({provider_match_id:m.id,status:'score_conflict'});continue;
    }
    mapped.push({match:m,baseline:target});
  }
  const mappedKeys = new Set(mapped.map(x=>matchKey(x.baseline.date,x.baseline.home,x.baseline.away)));
  return {mapped,excluded,unmatched:baseline.matches.filter(x=>!mappedKeys.has(matchKey(x.date,x.home,x.away)))};
}

/** Basic identity/shape checks deliberately do not certify every metric. */
export function inspectLayer(layer, data, match) {
  const teams=[match.home_team.id,match.away_team.id];
  if (layer === 'players') {
    assert(Array.isArray(data), 'Player-stat response is not an array');
    const seen=new Set();
    for (const row of data) {
      assert(providerId(row?.player?.id,'p') && typeof row.player.name === 'string' && teams.includes(row.team_id) &&
        !seen.has(row.player.id) && (record(row.stats) || Array.isArray(row.stats)), 'Player identity/stat shape mismatch');
      seen.add(row.player.id);
    }
    return {records:data.length,metric_validation:'pending'};
  }
  assert(record(data) && data.match_id === match.id, 'Response belongs to another match');
  if (layer === 'shots') {
    assert(Array.isArray(data.periods) && data.periods.length > 0, 'Shot periods absent');
    const seen=new Set(),periods=new Set();let records=0;
    for (const period of data.periods) {
      assert(typeof period?.period === 'string' && !periods.has(period.period) && Array.isArray(period.shots), 'Invalid shot period');
      periods.add(period.period);
      for (const shot of period.shots) {
        assert(providerId(shot?.id,'s') && !seen.has(shot.id) && teams.includes(shot.team_id) &&
          Number.isFinite(shot.x) && shot.x>=0 && shot.x<=105 && Number.isFinite(shot.y) && shot.y>=0 && shot.y<=68,
          'Invalid shot identity or coordinates');
        seen.add(shot.id);records++;
      }
    }
    return {records,coordinate_validation:'105x68_source_metres',metric_validation:'pending'};
  }
  if (layer === 'heatmaps') {
    assert(data.grid?.length === 16 && data.grid.width === 12 && data.grid.frame === 'acting_ltr' &&
      Array.isArray(data.teams) && (Array.isArray(data.players) || data.teams.every(t=>Array.isArray(t.players))), 'Heatmap grid contract mismatch');
    return {records:Array.isArray(data.players)?data.players.length:data.teams.reduce((n,t)=>n+t.players.length,0),metric_validation:'pending'};
  }
  if (layer === 'network') {
    assert(Array.isArray(data.networks), 'Network list absent');
    const seenTeams=new Set();let records=0;
    for (const graph of data.networks) {
      assert(teams.includes(graph?.team?.id) && !seenTeams.has(graph.team.id) && Array.isArray(graph.nodes) &&
        Array.isArray(graph.edges) && typeof graph.window?.kind === 'string', 'Network team/window mismatch');
      seenTeams.add(graph.team.id);
      const ids=new Set(graph.nodes.map(n=>n.player?.id));
      assert(ids.size===graph.nodes.length && [...ids].every(id=>providerId(id,'p')), 'Duplicate/invalid network player');
      for (const edge of graph.edges) assert(ids.has(edge.from?.id) && ids.has(edge.to?.id) && whole(edge.passes), 'Invalid network edge');
      records+=graph.edges.length;
    }
    return {records,metric_validation:'pending',receivers:'provider_inferred',window:'provider_window_preserved',coordinate_frame:'unverified'};
  }
  return {records:null,metric_validation:'pending'};
}

export function makeClient(key,{fetchImpl=fetch, pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}) {
  assert(typeof key === 'string' && key.length>0, 'Protected provider credential missing');
  let requests=0;
  return async endpoint => {
    assert(/^\/(?:leagues|matches)\/[A-Za-z0-9_/?=&%.-]+$/.test(endpoint), 'Unapproved provider path');
    if (++requests>500) {const error=Error('Acquisition request cap reached');error.fatal=true;throw error}
    await pause(125);
    const response=await fetchImpl(API+endpoint,{headers:{'X-API-KEY':key,Accept:'application/json'},
      redirect:'error',signal:AbortSignal.timeout(25000)});
    if ([401,403,429].includes(response.status)) {
      const error=Error('Provider access/quota response '+response.status);error.fatal=true;throw error;
    }
    if (response.status===404) return {status:'unavailable',http_status:404};
    assert(response.ok,'Provider HTTP '+response.status);
    const envelope=await response.json();
    assert(!envelope.error && Object.hasOwn(envelope,'data') && envelope.data!==null,'Invalid provider envelope');
    return {status:'ok',data:envelope.data};
  };
}

export async function collectEvidence({api,baseline,outDir,clock=()=>new Date().toISOString()}) {
  const started=clock();await fs.mkdir(outDir,{recursive:true});
  const calendar=await api(CALENDAR);assert(calendar.status==='ok','Provider calendar unavailable');
  const identity=reconcile(calendar.data,baseline,started);
  const manifest={schema:'fa360.isl-acquisition-evidence-v1',competition:'IND_1_super-league',season:SEASON,
    started_at:started,finished_at:null,status:'running',baseline_results_through:baseline.results_through,
    provider:'PitchAPI',source_base:API,terms_url:'https://pitchapi.dev/terms',terms_reviewed_on:'2026-12-16',
    provider_terms_version:'2026-12-11',publication_status:'candidate_not_published',
    notes:['Acquisition is not publication or proof of full-season coverage.','404 means unavailable; failures remain separate.',
      'Networks infer receivers and preserve the provider window; pitch orientation is not certified.'],
    mapped_matches:identity.mapped.length,excluded:identity.excluded,unmatched_baseline:identity.unmatched,results:[]};
  const save=async(name,value)=>{const bytes=JSON.stringify(value,null,2)+'\n';await fs.writeFile(path.join(outDir,name),bytes);return hash(bytes)};
  await save('provider-calendar.json',{endpoint:API+CALENDAR,fetched_at:clock(),data:calendar.data});
  let fatal=null;
  for (const {match,baseline:target} of identity.mapped) {
    const row={provider_match_id:match.id,official_match_id:target.official_match_id,date:dateOf(match),
      home:match.home_team,away:match.away_team,score:[match.score_home,match.score_away],layers:{}};
    manifest.results.push(row);
    for (const [layer,suffix] of Object.entries(LAYERS)) {
      const endpoint='/matches/'+match.id+'/'+suffix;
      try {
        const response=await api(endpoint);
        if (response.status!=='ok') {row.layers[layer]={status:response.status,http_status:response.http_status??null};continue}
        const fetchedAt=clock(), file=match.id+'-'+layer+'.json';
        const sha256=await save(file,{provider:'PitchAPI',endpoint:API+endpoint,fetched_at:fetchedAt,
          competition:'IND_1_super-league',season:SEASON,provider_match_id:match.id,data:response.data});
        row.layers[layer]={status:'captured',file,sha256};
        Object.assign(row.layers[layer],inspectLayer(layer,response.data,match));
        if (layer==='heatmaps' && target.official_match_id) {
          const normalized=normalizeHeatmap(response.data,{status:'mapped',pitchapi_match_id:match.id,
            official_match_id:target.official_match_id,date:dateOf(match),home:match.home_team.name,away:match.away_team.name,
            home_id:match.home_team.id,away_id:match.away_team.id},fetchedAt);
          const normalizedFile='isl-player-action-heatmaps-'+target.official_match_id+'.json';
          row.layers[layer].normalized_file=normalizedFile;
          row.layers[layer].normalized_sha256=await save(normalizedFile,normalized);
          row.layers[layer].grid_validation='passed';
        }
      } catch(error) {
        row.layers[layer]={...row.layers[layer],status:error.fatal?'access_stopped':'validation_or_request_failed',
          message:String(error.message).slice(0,160)};
        if (error.fatal) {fatal=error;break}
      }
    }
    // Keep an audit checkpoint if the job is interrupted after a later match.
    await save('acquisition-report.json',manifest);
    if (fatal) break;
  }
  manifest.finished_at=clock();manifest.status=fatal?'blocked':manifest.results.length?'completed':'no_matching_matches';
  manifest.coverage=Object.fromEntries(Object.keys(LAYERS).map(layer=>[layer,{captured:manifest.results.filter(r=>r.layers[layer]?.status==='captured').length,
    unavailable:manifest.results.filter(r=>r.layers[layer]?.status==='unavailable').length,
    failed:manifest.results.filter(r=>['validation_or_request_failed','access_stopped'].includes(r.layers[layer]?.status)).length}]));
  await save('acquisition-report.json',manifest);
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert(process.env.GITHUB_ACTIONS==='true','Run acquisition in GitHub Actions with the protected credential');
  const [baselinePath,outDir]=process.argv.slice(2);
  assert(baselinePath && outDir,'Usage: acquire-isl-evidence.mjs baseline.json output-directory');
  const baseline=JSON.parse(await fs.readFile(baselinePath,'utf8'));
  const result=await collectEvidence({api:makeClient(process.env.PITCHAPI_API_KEY),baseline,outDir});
  console.log(JSON.stringify({status:result.status,matches:result.results.length,coverage:result.coverage}));
  if (result.status!=='completed') process.exitCode=1;
}
