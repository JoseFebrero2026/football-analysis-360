"""python3 pipeline/isl-transition-review.py FA360_ISL_Actualizacion_v10_1.zip FA360_ISL_Datos_y_Plataforma_2026-12-25.zip"""
import csv, gzip, io, json, sys, zipfile
from pathlib import Path

out=Path('data/verified')
catalog={f['id']:f for f in json.loads((out/'isl-team-phases-2026-12-22.json').read_text())['matches']}
fixtures={m['id']:m for m in json.loads((out/'isl-goal-events-2026-12-22.json').read_text())['matches']}
streams=json.loads((out/'isl-streams.json').read_text())
assert streams['season']=='2026/27'
def replay(mid,f):
    m=fixtures[mid]
    assert m['date']==f['date'] and [m['homeGoals'],m['awayGoals']]==[s['gf'] for s in f['sides']]
    found=[v for v in streams['matches'] if v.get('replay') and v.get('video') and
           all(v[k]==m[k] for k in ('date','home','away'))]
    if not found:return None
    assert len(found)==1 and (not found[0]['id'].isdigit() or found[0]['id']==mid)
    return [found[0]['id'],m['home'],m['away']]

with zipfile.ZipFile(sys.argv[1]) as z:
    matches=json.loads(gzip.decompress(z.read('state.json.gz')))['matches']
with zipfile.ZipFile(sys.argv[2]) as z:
    refs={r['partido']:r['stepout_partido'] for r in csv.DictReader(io.StringIO(z.read('partidos.csv').decode('utf-8-sig')),delimiter=';') if r['stepout_partido']}

def unpack(s,n,total):
    a=[int(c,36) for c in s]
    assert len(a)==n and sum((i+1)*v for i,v in enumerate(a))==int(total)
    return a

grids={}
for line in Path('pipeline/isl-stepout-zones.txt').read_text().splitlines():
    ref,side,p,d,u,v=line.split()
    grids[ref,int(side)]=dict(passes=unpack(p,80,u),defence=unpack(d,80,v))
for line in Path('pipeline/isl-stepout-links.txt').read_text().splitlines():
    ref,side,*xy,weights,n,control=line.split()
    weights=unpack(weights,55,control)
    assert len(xy)==11 and sum(bool(v) for v in weights)==int(n)
    grids[ref,int(side)].update(nodes=[list(map(int,p.split('/'))) for p in xy],weights=weights)

# Separate contemporary match reporting from the automatically detected review list.
press={
 ('194665',103):('504','https://khelnow.com/football/indian-football-isl-northeast-united-vs-fc-goa-live'),
 ('194693',116):('498','https://khelnow.com/football/indian-football-isl-2026-27-odisha-fc-vs-kerala-blasters-fc-player-ratings'),
 ('194697',11):('496','https://www.mykhel.com/football/isl-2026-27-fc-goa-outshines-mohun-bagan-at-fatorda-2-1-subhasish-bose-sees-red-at-extra-time-462799.html')
}
def clock(e):
    t=e['time']
    return 60*t['minutes']+t['seconds']
def item(e):
    p=e['offensive_player']
    xy=p.get('player_coordinates') or {}
    return [e['event_no'],str(e['team_id']),e['event'],clock(e),p['short_name'] if 'short_name' in p else p['display_name'],xy.get('x'),xy.get('y')]
shots={'On Target','Blocked Shot','Off Target'}
records=[]
for m in matches:
    mid=str(m['match_detail']['match_id'])
    f=catalog[mid]
    assert [(str(s['id']),s['score']) for s in m['teams']]==[(s['team'],s['gf']) for s in f['sides']]
    rec=dict(id=mid,replay=replay(mid,f),ref=refs[mid],clubs=[s['team'] for s in f['sides']],date=f['date'],score=[s['gf'] for s in f['sides']],reviews=[],crosses=[],shots=[])
    if (refs[mid],0) in grids:
        rec['zones']=[grids[refs[mid],j] for j in range(2)]
        for t,g in zip(m['teams'],rec['zones']):
            for node in g.get('nodes',[]):
                people=[p for p in t['players'] if p['jersey_no']==node[0] and p['minutes_played']>0]
                assert len(people)==1
                node.append(people[0]['short_name'])
    events=m['events']
    for i,e in enumerate(events):
        if e['event']=='Cross' or e['event'] in shots:
            p=e['offensive_player']
            x,y=p['player_coordinates']['x'],p['player_coordinates']['y']
            action=[e['event_no'],str(e['team_id']),str(p['player_id']),p['display_name'],clock(e),e['time']['additional_minutes'],x,y]
            if e['event']=='Cross':
                rec['crosses'].append(action)
            else:
                rec['shots'].append(action+[e['event']])
        if (mid,e['event_no']) in press:
            team,source=press[mid,e['event_no']]
            assert team in rec['clubs'] and (e['event']=='Foul')==(str(e['team_id'])!=team)
            rec['reviews'].append(dict(team=team,end=item(e),source=source,previous=item(events[i-1]) if e['event']=='Foul' else None))
            continue
        if not i or e['event'] not in shots|{'Cross','Foul','Offside'}:continue
        prev=events[i-1]
        if prev['event'] not in {'Cross','On Target','Blocked Shot','Corner'}:continue
        if prev['status_id']!=e['status_id'] or any(v['time']['additional_minutes'] for v in (prev,e)):continue
        if not 1<=clock(e)-clock(prev)<=15:continue
        if any(v['event'] in {'Goal','Goal-Penalty','Own Goal'} and v['status_id']==prev['status_id'] and clock(prev)<=clock(v)<=clock(e) for v in events):continue
        if (prev['team_id']==e['team_id'])!=(e['event']=='Foul'):continue
        team=next(c for c in rec['clubs'] if c!=str(prev['team_id']))
        # A restart or caution can be checked, but neither proves a turnover.
        review=dict(team=team,previous=item(prev),end=item(e))
        after=[v for v in events[i+1:] if v['status_id']==e['status_id']]
        for v in after:
            assert clock(v)>=clock(e)
            if v['event']=='Substitution':continue
            if 'Card' in v['event']:
                if (e['event']=='Foul' and v['event']=='Yellow Card' and v['team_id']==e['team_id']
                        and v['offensive_player']['player_id']==e['offensive_player']['player_id']
                        and not v['time']['additional_minutes'] and clock(v)-clock(e)<=70):
                    review['yellow']=clock(v)
                continue
            review['next']=item(v)[:5]+[v['time']['additional_minutes']]
            break
        rec['reviews'].append(review)
    for team in f['sides']:
        attempts=[e for e in rec['shots'] if e[1]==team['team']]
        assert len(attempts)==team['shots'] and sum(e[-1]=='On Target' for e in attempts)==team['target']
    records.append(rec)
assert len(records)==62 and len(set(r['id'] for r in records))==62
doc=dict(schema='fa360.isl-review-v1',season='2026/27',competition='IND_1_super-league',through='2026-12-22',matches=records)
(out/'isl-transition-review-2026-12-22.json').write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')
