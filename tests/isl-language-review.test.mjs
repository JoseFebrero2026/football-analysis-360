import {data} from '../fa360/isl-progression-data.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const catalogue=source('assets/fa360-language.js');
const room=source('sala-isl.html');
test('La sala funciona sin cargar el catálogo de la web ni consultar almacenamiento',()=>{
 const scripts=[...room.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 assert.ok(scripts.length>=2);
 new vm.Script(scripts.join('\n'));
 assert.doesNotMatch(room,/localStorage|<script src=/);
});
test('Los cinco idiomas conservan las cifras y los nombres al cambiar los filtros',()=>{
 for(const l of ['es','en','fr','de','ar']){
  const ctx={document:{documentElement:{}},location:{href:'https://example.org/?lang='+l},URL};
  vm.runInNewContext(catalogue.split('const host=document.createElement')[0]+'globalThis.tr=translate;})();',ctx);
  const text=ctx.tr('631 cortes · 62 de 62 partidos de la selección con cortes');
  assert.deepEqual(text.match(/\d+/g),['631','62','62']);
  assert.equal(text.includes('selección'),l==='es');
  assert.equal(ctx.tr('Altura por líneas')==='Altura por líneas',l==='es');
  for(const metric of data.titles){
   assert.equal(ctx.tr(metric)===metric,l==='es',l+' · '+metric);
   assert.equal(ctx.tr(metric+' /90'),ctx.tr(metric)+' /90');
  }
  assert.ok(ctx.tr('Últimos 6 partidos').includes('6'));
  assert.ok(ctx.tr('Entra por A. Singh en el 52:30.').includes('A. Singh'));
  assert.ok(ctx.tr('Vídeo 00:35:46').includes('00:35:46'));
 }
});
