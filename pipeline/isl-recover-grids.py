"""Reconcile the seven omitted grids. Input: GitHub Actions artifact 16942343964."""
import hashlib,json,sys,zipfile
from pathlib import Path

root=Path('data/verified')
audit=json.loads(Path('data/audits/isl-player-map-coverage-2026-12-16.json').read_text())
archive=Path(sys.argv[1])
assert hashlib.sha256(archive.read_bytes()).hexdigest()==audit['artifact']['sha256']
z=zipfile.ZipFile(archive)
report=json.loads(z.read('acquisition-report.json'))
advanced=json.loads((root/'isl-advanced-spatial-2026-12-16.json').read_text())
missing=audit['notImported']['inconsistentHeatmapMatches']
def read(file):
    raw=z.read(file['file'])
    assert hashlib.sha256(raw).hexdigest()==file['sha256']
    doc=json.loads(raw)
    assert doc['provider_match_id']==k and doc['season']=='2026/27' and doc['competition']=='IND_1_super-league'
    return doc['data']
def grid(row):
    a=[0]*192
    for x,y,v in row['cells']:
        assert 0<=x<16 and 0<=y<12 and int(v)==v and v>0 and not a[16*y+x]
        a[16*y+x]=v
    assert sum(a)==row['actions']
    return a

def side_data(m,t,lu):
    side=t['side']
    assert m[side]['providerId']==t['team']['id']==lu[side+'_team']['id']
    lineup=lu[side]['starters']+lu[side]['subs']
    roster={p['player_id'] for p in lineup}
    field=grid(t)
    all_players=[p for p in h['players'] if p['side']==side]
    remainder=field.copy()
    players=[]
    omitted=[]
    for p in all_players:
        who=p['player']
        pid=who['id']
        assert p['team']['id']==t['team']['id']
        a=grid(p)
        if m['id']=='194641' and pid=='p_4Y33Tn':
            original=next(q for q in all_players if q['player']['id']=='p_2exh3X')
            assert pid not in roster and original['player']['id'] in roster
            assert who['shirt_number']==original['player']['shirt_number'] and who['name']==original['player']['name'] and a==grid(original)
            continue
        remainder=[x-y for x,y in zip(remainder,a)]
        if pid not in roster:
            omitted.append([pid,p['actions']])
            continue
        players.append([pid,who['name'],p['actions'],[[i,v] for i,v in enumerate(a) if v]])
    assert min(remainder)>=0
    return dict(club=m[side]['id'],provider=m[side]['providerId'],actions=t['actions'],field=field,players=players,
                unattributed=sum(remainder),unmatched=omitted)
rows=[]
for m in advanced['matches']:
    if m['id'] not in missing:continue
    k=m['providerMatchId']
    r=next(r for r in report['results'] if r['provider_match_id']==k)
    assert r['date']==m['date'] and r['score']==m['score']
    h=read(r['layers']['heatmaps'])
    lu=read(r['layers']['lineups'])
    assert h['match_id']==lu['match_id']==k and [h['grid'][key] for key in ('length','width','frame')]==[16,12,'acting_ltr']
    assert [t['side'] for t in h['teams']]==['home','away']
    rows.append(dict(id=m['id'],date=m['date'],score=m['score'],provider=k,sides=[side_data(m,t,lu) for t in h['teams']]))
assert sorted(m['id'] for m in rows)==sorted(missing)
doc=dict(schema='fa360.isl-recovered-v1',competition='IND_1_super-league',season='2026/27',artifact=audit['artifact']['id'],matches=rows)
(root/'isl-recovered-grids-2026-12-25.json').write_text(json.dumps(doc,separators=(',',':'),ensure_ascii=False)+'\n')
