"""python3 pipeline/isl-transition-review.py FA360_ISL_Actualizacion_v10_1.zip FA360_ISL_Datos_y_Plataforma_2026-12-25.zip"""
import csv, gzip, io, json, sys, zipfile
from pathlib import Path

out=Path('data/verified')
catalog={f['id']:f for f in json.loads((out/'isl-team-phases-2026-12-22.json').read_text())['matches']}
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
    return [e['event_no'],str(e['team_id']),e['event'],clock(e),p['short_name'] if 'short_name' in p else p['display_name']]
shots={'On Target','Blocked Shot','Off Target'}
records=[]
for m in matches:
    mid=str(m['match_detail']['match_id'])
    f=catalog[mid]
    assert [(str(s['id']),s['score']) for s in m['teams']]==[(s['team'],s['gf']) for s in f['sides']]
    rec=dict(id=mid,ref=refs[mid],clubs=[s['team'] for s in f['sides']],date=f['date'],score=[s['gf'] for s in f['sides']],reviews=[],crosses=[])
    if (refs[mid],0) in grids:
        rec['zones']=[grids[refs[mid],j] for j in range(2)]
        for t,g in zip(m['teams'],rec['zones']):
            for node in g.get('nodes',[]):
                people=[p for p in t['players'] if p['jersey_no']==node[0] and p['minutes_played']>0]
                assert len(people)==1
                node.append(people[0]['short_name'])
    events=m['events']
    for i,e in enumerate(events):
        if e['event']=='Cross':
            p=e['offensive_player']
            x,y=p['player_coordinates']['x'],p['player_coordinates']['y']
            rec['crosses'].append([e['event_no'],str(e['team_id']),str(p['player_id']),p['display_name'],clock(e),e['time']['additional_minutes'],x,y])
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
        rec['reviews'].append(dict(team=team,previous=item(prev),end=item(e)))
    records.append(rec)
assert len(records)==62 and len(set(r['id'] for r in records))==62
doc=dict(schema='fa360.isl-review-v1',season='2026/27',competition='IND_1_super-league',through='2026-12-22',matches=records)
(out/'isl-transition-review-2026-12-22.json').write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')
