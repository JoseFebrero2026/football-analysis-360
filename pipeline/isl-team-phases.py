"""Build the public aggregate and event subset from the reviewed FA360 ISL 10.1 package.
Usage from repo root: python3 pipeline/isl-team-phases.py /path/to/package.zip
Only selected match facts are exported. No executable content from the zip is run.
"""
import datetime
import gzip
import json
from pathlib import Path
import sys
import zipfile

ROOT = Path('data/verified')
REPORTS = json.loads((ROOT/'isl-goal-events-2026-12-22.json').read_text())['matches']
ADVANCED = json.loads((ROOT/'isl-advanced-spatial-2026-12-16.json').read_text())['matches']
IDS = {m['id'] for m in ADVANCED}
SOURCES = {row['id']: row for row in REPORTS}

def require(ok, message):
    if not ok:
        raise ValueError(message)

def extract(match, proof):
    detail = match['match_detail']
    mid = str(detail['match_id'])
    report = SOURCES[mid]
    teams = match['teams']
    day = datetime.datetime.strptime(detail['date'], '%m/%d/%Y').date().isoformat()
    require(detail['series']['id'] == 944 and detail['match_stage']=='League' and
            detail['is_completed'] and day == proof['date'] == report['date'], mid)
    require([team['id'] for team in teams] == [proof['home'],proof['away']] and
            [team['score'] for team in teams] == [report['homeGoals'],report['awayGoals']], mid)
    require(proof['source']=='FotMob' and proof['fot'].startswith('https://www.fotmob.com/'), mid)
    item = dict(id=mid, date=day, fotmob=proof['fot'], espn=proof['espn'], sides=[])
    for i, team in enumerate(teams):
        ev = team['stats']['events']
        touch = team['stats']['touches']
        fm, es, check = proof['second'][i],proof['third'][i],proof['detail'][i]
        require(check['tackles']['fm'] == check['tackles']['espn'] and all(
            check['defence']['fm'+k]==check['defence']['espn'+k] for k in ['Clearances','Saves']),mid)
        # Keep the official ledger even when a secondary source uses another definition.
        row = dict(team=str(team['id']),gf=team['score'],shape=team['formation'],
                   possession=team['stats']['possession_percentage'],attempts=touch['total_passes'],
                   completed=touch['good_passes'],crosses=ev['crosses'],shots=ev['shots'],
                   target=ev['shots_on_target'],corners=ev['corner_kicks'],interceptions=touch['interceptions'],
                   penalties=ev['penalty_kicks']['total'],scoredPenalties=ev['penalty_kicks']['goals'],
                   tackles=check['tackles']['fm'],clearances=check['defence']['fmClearances'],
                   saves=check['defence']['fmSaves'],xg=proof['xg'][i])
        row['differences'] = [key for key,other in [('shots','shots'),('target','target'),('attempts','attempted'),
                              ('completed','completed'),('corners','corners')] if row[key]!=fm[other] or row[key]!=es[other]]
        if mid not in IDS:
            require(not row['differences'],mid)
        item['sides'].append(row)
    # Retain event numbers so the shared video review can exclude duplicates
    # and awards without a kick. A missing player is not evidence of a taker.
    item['corners'] = []
    for e in match['events']:
        if e['event'] != 'Corner':
            continue
        p, time = e['offensive_player'], e['time']
        item['corners'].append([e['event_no'],str(e['team_id']),str(p['player_id']) if p['player_id'] else None,
                                p['player_name'] or None,time['minutes'],time['additional_minutes'],time['seconds']])
    for side in item['sides']:
        require(sum(c[1]==side['team'] for c in item['corners'])==side['corners'],mid)
    if mid in IDS:
        return item
    item['events'] = []
    def identity(e):
        return (e['team_id'],e['offensive_player']['player_id'],e['status_id'],e['time'])
    goals = [e for e in match['events'] if e['event'] in ('Goal','Goal-Penalty')]
    own = [e for e in match['events'] if e['event']=='Own Goal']
    for side in item['sides']:
        side['ownAwarded'] = sum(str(e['team_id'])==side['team'] for e in own)
    for e in match['events']:
        if e['event'] not in ('On Target','Off Target','Blocked Shot'):
            continue
        p, time = e['offensive_player'], e['time']
        coord = p['player_coordinates']
        related = [goal for goal in goals if identity(goal)==identity(e)]
        require(len(related)<=1 and (not related or e['event']=='On Target'),mid)
        outcome = {'On Target':'Saved','Off Target':'Miss','Blocked Shot':'Block'}[e['event']]
        if related:
            outcome = 'Penalty' if related[0]['event']=='Goal-Penalty' else 'Goal'
        item['events'].append([e['event_no'],str(e['team_id']),str(p['player_id']),p['player_name'],
                               e['status_id'],time['minutes'],time['additional_minutes'],time['seconds'],
                               outcome,coord['x'],coord['y']])
    for side in item['sides']:
        rows = [e for e in item['events'] if e[1]==side['team']]
        require(len(rows)==side['shots'] and sum(e[8] in ('Goal','Penalty','Saved') for e in rows)==side['target']
                and sum(e[8] in ('Goal','Penalty') for e in rows)+side['ownAwarded']==side['gf'],mid)
    return item

def main():
    with zipfile.ZipFile(sys.argv[1]) as z:
        data = json.loads(gzip.decompress(z.read('state.json.gz')))['matches']
        proof = json.loads(z.read('league_inputs.json'))['games']
    rows = [extract(m,proof[str(m['match_detail']['match_id'])]) for m in data]
    require(len(rows)==len(SOURCES) and {m['id'] for m in rows}==set(SOURCES),'coverage')
    doc = dict(schema='fa360.isl-team-phases-v1',competition='IND_1_super-league',season='2026/27',
               through='2026-12-22',edition='FA360 ISL 10.1',
               cornerFields=['no','club','player','name','minute','added','second'],
               eventFields=['no','club','player','name','half','minute','added','second','result','rawX','rawY'],
               matches=rows)
    (ROOT/'isl-team-phases-2026-12-22.json').write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')

if __name__ == '__main__':
    main()
