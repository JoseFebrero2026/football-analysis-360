import test from 'node:test';
import assert from 'node:assert/strict';
import {excerptCuts,requestsFor} from '../fa360/isl-clip-request.js';
import {goals,actions,broadcasts,recordingCuts} from '../fa360/abp-library.js';

const match={id:'IND_1_super-league_105bcfa4a8697e84fa18',date:'2026-12-22',
 home:{id:'496',name:'FC Goa'},away:{id:'1874',name:'Mohun Bagan Super Giant'}};
const rows=[...goals([match],'496'),...actions([match],'496')];
test('Muestra sintética de 15 min. Mantiene un gol y un córner sin truncar otras jugadas',()=>{
 const cuts=excerptCuts(rows,-1600,900);
 assert.deepEqual(cuts.get(rows[0].key),[475,505]);
 assert.deepEqual(cuts.get(match.id+'-isl3'),[175,203]);
 assert.equal(cuts.size,2);
 assert.throws(()=>recordingCuts(match,-1600,900,goals));
});
test('El partido completo se sigue solicitando hasta sustituir la muestra',()=>{
 const records=new Map([[match.id,{partial:true}]]);
 assert.equal(requestsFor([match],records,broadcasts)[0][0],'194697');
 records.set(match.id,{partial:false});
 assert.equal(requestsFor([match],records,broadcasts).length,0);
});
test('Rechaza desfases erróneos, archivos sin intervalos completos y duraciones inválidas',()=>{
 for(const args of [[NaN,900],[0,0],[1.5,900],[0,Infinity],[0,900],[-2076,29]])
  assert.throws(()=>excerptCuts(rows,...args));
});
test('Admite límites exactos y descarta cortes parciales, vacíos, sin tiempos o de más de 30 s',()=>{
 const items=[[10,40],[9,20],[35,42],[10,41],[10,10],undefined,[12,NaN],[20,18],[10,11,12]].map((times,key)=>({key,times}));
 assert.deepEqual([...excerptCuts(items,-10,31)],[[0,[0,30]]]);
});
