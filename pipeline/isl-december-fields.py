"""Rebuild the two spatial supplements from the verified acquisition ZIPs, in order."""
import hashlib,json,sys,zipfile
from pathlib import Path
from collections import Counter
root=Path('data/verified')
old=json.loads((root/'isl-advanced-spatial-2026-12-16.json').read_text())
teams={m[side]['id']:m[side] for m in old['matches'] for side in ('home','away')}
clubs={v['providerId']:k for k,v in teams.items()}
ledger={m['id']:m for m in json.loads((root/'isl-team-phases-2026-12-22.json').read_text())['matches']}
def sha(b):return hashlib.sha256(b).hexdigest()
def field(s):
    grid=[0]*192
    for x,y,v in s['cells']:
        assert 0<=x<16 and 0<=y<12 and v>0 and int(v)==v and not grid[y*16+x]
        grid[y*16+x]=v
    assert sum(grid)==s['actions']
    return grid
def grids(g,lu):
    side=g['side']
    team=g['team']['id']
    assert team==lu[side+'_team']['id']
    active={p['player_id'] for p in lu[side]['starters']+lu[side]['subs']}
    pgrid=field(g)
    rest=pgrid.copy()
    players=[]
    unmatched=[]
    aliases=[]
    for p in h['players']:
        if p['side']!=side:continue
        who=p['player']
        assert p['team']['id']==team
        cells=field(p)
        rest=[a-b for a,b in zip(rest,cells)]
        if who['id'] not in active:
            # Require the exact same club, name and shirt in the starting XI,
            # today's network and at least one previously checked network.
            starts=[q for q in lu[side]['starters'] if (q['name'],str(q['shirt_number']))==(who['name'],str(who['shirt_number']))]
            assert len(starts)==1 and not any(q['player']['id']==starts[0]['player_id'] for q in h['players'])
            ident=(who['id'],who['name'],who['shirt_number'])
            def present(ns):
                return any((node['id'],node['name'],node['shirt'])==ident for n in ns if n['teamId']==clubs[team] for node in n['nodes'])
            assert present(networks) and any(present(m['networks']) for m in old['matches'])
            aliases.append([who['id'],starts[0]['player_id'],who['shirt_number']])
        if p['actions']:players.append([who['id'],who['name'],p['actions'],[[i,v] for i,v in enumerate(cells) if v]])
    assert min(rest)>=0
    return dict(club=clubs[team],provider=team,actions=g['actions'],field=pgrid,players=players,unattributed=sum(rest),unmatched=unmatched,aliases=aliases)
def shot(s,period):
    outcome=s['event_type']
    if s.get('is_own_goal'):flag='O'
    elif outcome=='Goal':flag='G'
    elif s.get('is_saved_off_line'):flag='L'
    elif s.get('is_blocked'):flag='B'
    elif outcome=='AttemptSaved' and s.get('keeper') and s['is_on_target']:flag='S'
    elif outcome in ('Miss','Post'):flag='M'
    else:raise ValueError(s['id'])
    return dict(id=s['id'],teamId=clubs[s['team_id']],playerId=s['player']['id'],playerName=s['player']['name'],x=s['x'],y=s['y'],
                xg=s['expected_goals'],minute=s['minute'],addedMinutes=s.get('minute_added') or None,period=period,outcome=outcome,
                goal=outcome=='Goal',ownGoal=flag=='O',situation=s['situation'],flag=flag)
def network(n):
    w=n['window']
    t=n['team']['id']
    if w['kind']=='full_match':
        assert (mid,clubs[t])==('194688','3234') and w['until_seconds'] is None
        assert not any(e['team_id']==t and e['event_type']=='substitution' for e in read('events')['events'])
    else:assert w['kind']=='first_substitution' and w['until_seconds']>0
    nodes=[dict(id=p['player']['id'],name=p['player']['name'],shirt=p['player']['shirt_number'],x=p.get('avg_x'),y=p.get('avg_y'),
                passes=p['passes'],received=p['passes_received']) for p in n['nodes']]
    links=[{'from':e['from']['id'],'to':e['to']['id'],'count':e['passes']} for e in n['edges']]
    assert len(set((l['from'],l['to']) for l in links))==len(links)
    return dict(teamId=clubs[t],windowKind=w['kind'],windowSeconds=w['until_seconds'],nodes=nodes,links=links,passCount=sum(e['count'] for e in links))
def read(layer):
    entry=row['layers'][layer]
    raw=z.read(entry['file'])
    assert sha(raw)==entry['sha256'] and entry['status']=='captured'
    obj=json.loads(raw)
    assert obj['provider_match_id']==obj['data']['match_id']==pid and obj['season']=='2026/27' and obj['competition']=='IND_1_super-league'
    return obj['data']
archives=[(17878461601,'b61d46abc20001f9ffb92e0eba8cd9807c00139f0f7a6aae83231c50b2dadd8d'),(17878327480,'d327ca50ded922df4854418a4a7757aa7e70489abc17dbdd0cf9a04ed734addf')]
assert len(sys.argv)==3
listed=set()
for (artifact,digest),file in zip(archives,sys.argv[1:]):
    assert sha(Path(file).read_bytes())==digest
    z=zipfile.ZipFile(file)
    report=json.loads(z.read('acquisition-report.json'))
    assert report['status']=='completed' and not report['unmatched_baseline']
    matches=[]
    for row in report['results']:
        pid,mid=row['provider_match_id'],row['official_match_id']
        f=ledger[mid]
        assert f['date']==row['date'] and mid not in listed
        listed.add(mid)
        assert [clubs[row[k]['id']] for k in ('home','away')]==[s['team'] for s in f['sides']]
        assert row['score']==[s['gf'] for s in f['sides']]
        h=read('heatmaps')
        assert [h['grid'][k] for k in ('length','width','frame')]==[16,12,'acting_ltr']
        assert [g['side'] for g in h['teams']]==['home','away']
        lu=read('lineups')
        networks=[network(n) for n in read('network')['networks']]
        sides=[grids(g,lu) for g in h['teams']]
        shots=[shot(s,p['period']) for p in read('shots')['periods'] for s in p['shots']]
        for side,x in zip(f['sides'],sides):
            assert side['team']==x['club']
            attempts=[s for s in shots if s['teamId']==side['team'] and not s['ownGoal']]
            assert len(attempts)==side['shots'],(mid,side['team'],len(attempts),side['shots'])
        provenance={'provider':'PitchAPI',**{key+'Sha256':row['layers'][layer]['sha256'] for key,layer in [('shot','shots'),('network','network'),('heat','heatmaps'),('lineups','lineups')]}}
        matches.append(dict(id=mid,providerMatchId=pid,date=f['date'],home=teams[sides[0]['club']],away=teams[sides[1]['club']],score=row['score'],
                            sourceUrl='https://www.indiansuperleague.com/matchcentre/'+mid,shots=shots,networks=networks,provenance=provenance,sides=sides))
        print(mid,len(shots),[s['unmatched'] for s in sides],sum(n['passCount'] for n in networks))
    doc=dict(schema='fa360.isl-supplement-v1',competition='IND_1_super-league',season='2026/27',artifact=artifact,matches=matches)
    out=root/('isl-spatial-'+str(artifact)+'.json')
    raw=(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n').encode()
    print(out,len(raw),sha(raw))
    out.write_bytes(raw)
assert listed=={m['id'] for m in ledger.values() if m.get('events')}
