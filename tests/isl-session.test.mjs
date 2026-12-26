import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clipSheet,matchClips,clipName,draft} from '../fa360/isl-clip-request.js';
import {sequences} from '../fa360/goa-sequences.js';
import {data} from '../fa360/isl-progression-data.js';
const ledger=JSON.parse(readFileSync(new URL('../data/verified/isl-goal-events-2026-12-22.json',import.meta.url)));
test('Goa · acta y coordenadas de los goles representados',()=>{
 let n=0,f=0,c=0;
 for(const [key,[so,seq]] of Object.entries(sequences)){
  const [id,idx]=key.split('/'),m=ledger.matches.find(m=>m.id===id),g=m.goals[idx];
  assert.ok(g&&!g.ownGoal&&[m.home,m.away].includes('FC Goa'));
  assert.ok(!['194685','194697'].includes(id)&&key!=='194675/0');
  assert.equal(so,data.matches[id].so);
  assert.ok(seq.length>0&&seq.length<=6);
  assert.ok(seq.at(-1)[1]-seq[0][1]<=12);
  assert.ok(['CS','LS','H'].includes(seq.at(-1)[3]));
  for(const [k,[action,time,name,type,x,y]]of seq.entries()){
   assert.ok(action&&name&&type&&x>=1&&x<=10&&y>=1&&y<=8);
   if(k)assert.ok(time>=seq[k-1][1]&&action>seq[k-1][0]);
  }
  n+=seq.length;
  if(m[g.side]==='FC Goa')f++;else c++;
 }
 assert.deepEqual([n,f,c],[86,14,11]);
});
test('Vídeos · el CSV excluye material local y cada nombre solo se vincula una vez',()=>{
 const a={key:"194635-abc",match:{date:"2026-10-11",home:{name:"FC Goa",id:"1"},away:{name:"Chennaiyin"}},video:"video",teamId:"1",description:'7′ "gol"',times:[130,160]};
 const b={...a,key:"194635-def",local:{name:"private.mp4",url:"blob:secret"}};
 const rows=[a,b,{...a,key:"sin",times:null}];
 const csv=clipSheet(rows);assert.equal(csv.split('\r\n').length,2);
 assert.ok(!csv.includes("private")&&!csv.includes("blob:")&&csv.includes('""gol""'));
 const files=[{name:clipName(a)},{name:clipName(b)},{name:'otro.mp4'},{name:clipName(a)}];
 assert.deepEqual(matchClips(files,rows),[[files[0],a.key]]);
 assert.ok(!draft.includes('194653')&&!draft.includes('194679')&&draft.includes('no cost'));
});
