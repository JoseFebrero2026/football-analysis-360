import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const room=read('sala-isl.html'),view=read('fa360/abp-view.js');
test('La sala de proyección no carga reproductores externos ni sube archivos',()=>{
 for(const rule of ["default-src 'none'","media-src blob:","connect-src 'none'","form-action 'none'"])assert.ok(room.includes(rule));
 assert.doesNotMatch(room,/<iframe|<script[^>]+src=|fetch\(|localStorage|sessionStorage|youtube\.com/i);
 const ids=[...room.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 assert.match(view,/queue\.filter\(r=>r\.local\?\.file\)/);
 assert.match(room,/e\.source!==parent\|\|e\.origin!==location.origin/);
 assert.match(room,/r\.file instanceof File/);
 assert.match(room,/imported\.length===plan\.length/);
 assert.match(room,/URL\.revokeObjectURL/);
});
test('Se respetan los límites del archivo y los treinta segundos de corte',()=>{
 const valid=vm.runInNewContext(room.match(/const valid=(.+);/)[1]);
 for(const [a,b,ok]of [[0,30,true],[12.3,42.3,true],[.1,30.2,false],[1,1,false],[-2,6,false],[45,51,false],[5,NaN,false],[null,1,false]])assert.equal(valid({a,b,length:50}),ok);
});
test('La entrada de la sala incluye los equipos del catálogo y las cuatro rutas de la liga',()=>{
 const clubs=JSON.parse(read('data/verified/isl-streams.json')).matches.flatMap(m=>[m.home,m.away]);
 const menu=room.match(/<select id="team"[^>]*>(.*?)<\/select>/s)[1];
 assert.deepEqual([...menu.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),[...new Set(clubs)].sort());
 for(const link of ['videoteca-abp.html?source=local&amp;view=goals','videoteca-abp.html?source=local&amp;kind=FromCorner','videoteca-abp.html?source=local&amp;view=abp','partidos-isl.html?view=full&amp;source=local']){
  assert.ok(room.includes('rel="noopener" href="'+link+'"'));
 }
});
