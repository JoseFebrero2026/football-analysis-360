"""Run with the ISL v10.1 zip. Reconcile all non-shot pairs against the original match logs."""
from pathlib import Path
from collections import Counter
import gzip, json, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    doc = json.loads(gzip.decompress(z.read('state.json.gz')))
feed = {str(m['match_detail']['match_id']):m['events'] for m in doc['matches']}
batch = json.loads(Path('data/verified/isl-transition-review-2026-12-22.json').read_text())
def clock(e):
    return e['time']['minutes']*60+e['time']['seconds']
def item(e):
    actor=e.get('offensive_player') or {}
    return [e['event_no'],str(e['team_id']),e['event'],clock(e),actor.get('display_name') or '']
# Scoretab match, minute, fouled team, ISL offender and recipient IDs, labels, recipient's zone.
# This is a separate editorial crosswalk. Never equate the restart taker and the fouled player.
sources=json.loads(Path('data/verified/isl-foul-sources-2026-12-26.json').read_text())
teams={str(m['match_detail']['match_id']):m['teams'] for m in doc['matches']}
def active(match,club,pid,prior):
    team,=[s for s in teams[match] if str(s['id'])==club]
    player,=[p for p in team['players'] if p['id']==pid]
    present=player['is_started']
    for e in prior:
        if str(e['team_id'])!=club:
            continue
        if e['event']=='Substitution':
            if e['substitution']['player_in']['player_id']==pid:
                present=True
            if e['substitution']['player_out']['player_id']==pid:
                present=False
        if e['event'] in ('Red Card','Second Yellow Card') and e['offensive_player']['player_id']==pid:
            present=False
    return player if present else None

result={}
seen=set()
received=Counter()
for f in batch['matches']:
    events=feed[f['id']]
    for row in f['reviews']:
        if row.get('source') or row['end'][2] not in ('Foul','Cross'):
            continue
        key=f['id']+'-'+str(row['end'][0])
        assert key not in seen
        seen.add(key)
        i,=[j for j,e in enumerate(events) if e['event_no']==row['end'][0]]
        first,last=events[i-1:i+1]
        assert item(first)==row['previous'][:5] and item(last)==row['end'][:5]
        assert first['status_id']==last['status_id'] and 0<clock(last)-clock(first)<=15
        data={}
        if key in sources:
            ref,minute,club,offender,target,name,recipient,zone=sources[key]
            assert last['event']=='Foul' and last['offensive_player']['player_id']==offender
            assert club==row['team'] and str(last['team_id'])!=club
            # These two reports label the end of the minute, ISL stamps exactly :00.
            if key in ('194651-38','194688-13'):
                assert clock(last)==60*minute
                assert sum(e['event']=='Foul' and e['status_id']==last['status_id']
                           and abs(clock(e)-clock(last))<=60 for e in events)==1
            else:
                assert clock(last)//60+1==minute
            receiver=active(f['id'],club,target,events[:i])
            assert receiver
            # Season totals or a restart taker cannot identify a recipient. Use the
            # per-match total only as an upper bound on the editorial crosswalk.
            group=(f['id'],club,target)
            received[group]+=1
            assert received[group]<=receiver['events']['fouls_suffered'],key
            assert active(f['id'],str(last['team_id']),offender,events[:i])
            assert name and recipient
            if ref=='kerala':
                assert key=='194653-4' and zone=='unknown'
            else:
                assert zone in ('own','opp','right') and isinstance(ref,int) and ref>0
            data['foul']=[ref,minute,club,recipient,zone,receiver['is_goalkeeper']]
        if i>=2:
            prior=events[i-2]
            if (prior['event'] in ('Corner','Free Kick','Throw-In','Goal Kick') and
                prior['status_id']==first['status_id'] and prior['team_id']==first['team_id'] and
                not prior['time']['additional_minutes'] and 0<=clock(first)-clock(prior)<=15):
                data['restart']=item(prior)
            if (prior['event']=='Cross' and first['event'] in ('On Target','Off Target','Blocked Shot')
                and prior['status_id']==first['status_id'] and prior['team_id']==first['team_id']
                and not prior['time']['additional_minutes'] and 0<=clock(first)-clock(prior)<=15):
                data['delivery']=item(prior)
        intervening=[]
        for action in events[i+1:]:
            assert action['status_id']==last['status_id'] and clock(action)>=clock(last)
            if action['event'] not in ('Substitution','Yellow Card','Red Card','Second Yellow Card'):
                assert item(action)==row['next'][:5]
                break
            if action['event']=='Yellow Card' and clock(action)==row.get('yellow'):
                assert item(action)[1]==item(last)[1] and item(action)[4]==item(last)[4]
                continue
            intervening.append(item(action))
        else:
            raise ValueError(key)
        if intervening:
            data['between']=intervening
        if data:
            result[key]=data
assert len(seen)==108 and set(sources)<=seen
dest=Path('fa360/isl-review-log.js')
dest.write_text('// Generated by pipeline/isl-review-context.py from the official ISL log.\nexport const logContext={\n'+
    ',\n'.join(' '+json.dumps(key)+':'+json.dumps(value,ensure_ascii=False,separators=(',',':')) for key,value in result.items())+'\n};\n')
