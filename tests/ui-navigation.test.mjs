import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {islAreas,languages,navigation,mountNavigation} from '../fa360/ui-navigation.mjs';
const opts={league:'IND_1_super-league',season:'2026/27'};
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('CSU16 · Portada y navegación comparten los seis destinos en cinco idiomas',()=>{
  assert.deepEqual(languages,['es','en','fr','de','ar']);
  for(const lang of languages){
    const menu=navigation({...opts,lang});
    const cards=navigation({...opts,home:true,lang});
    assert.deepEqual(menu.map(x=>x.key),['competition','teams','players','library','scouting','analytics']);
    assert.deepEqual(menu.map(x=>x.href),cards.map(x=>x.href));
    assert.equal(new Set(cards.map(x=>x.href)).size,6);
    for(const item of [...menu,...cards]){
      assert.ok(item.text.trim());
      assert.equal(new URL(item.href,'https://example.org').searchParams.get('lang'),lang);
      assert.doesNotMatch(item.href,/team=|club=|goa/i);
    }
  }
});
test('CSU16 · Páginas y detalles de las seis áreas siguen existiendo',()=>{
  for(const area of islAreas){
    for(const url of [area.href,...Object.values(area.details)]){
      const [path,hash]=url.split('#');
      const html=read(path.split('?')[0]);
      assert.match(html,/<title>/i);
      if(hash)assert.ok(html.includes('id="'+hash+'"')||html.includes('data-tab="'+hash+'"'),url);
    }
  }
});
test('CSU16 · No se mezclan otras ligas, copas o temporadas con la navegación ISL',()=>{
  for(const changes of [{league:'LBY_1_premier-league'},{league:'cup'},{season:'2021/22'}])
    assert.equal(mountNavigation(null,{...opts,...changes}),false);
  const links=navigation({...opts,source:'local',lang:'es-ES'});
  assert.deepEqual(links.filter(x=>x.href.includes('source=local')).map(x=>x.key),['library']);
});
test('CSU16 · La segunda carga sustituye el menú sin duplicarlo',()=>{
  const classes=new Set();
  const nav={ownerDocument:{createElement:()=>({dataset:{},setAttribute(k,v){this[k]=v}})},
    classList:{toggle(k,on){if(on)classes.add(k);else classes.delete(k)}},
    replaceChildren(...links){this.links=links}};
  mountNavigation(nav,{...opts,home:true});
  assert.equal(nav.links[0].textContent,'Análisis de competición');
  mountNavigation(nav,{...opts,lang:'ar',current:'players'});
  assert.equal(nav.links.length,6);
  assert.deepEqual([...classes],['fa-tabs']);
  assert.equal(nav.links.filter(x=>x['aria-current']==='page').length,1);
  assert.equal(nav.links[2].textContent,'اللاعبون');
});

import {areaRoute} from '../fa360/isl-workspace.js';
import {clubs,clubIds,pilotName} from '../fa360/isl-summary.js';
test('CSU16 · 13 clubes y seis módulos mantienen liga, muestra, idiomas e identificadores',()=>{
 for(const lang of languages)for(const [index,name] of clubs.entries()){
  for(const {key,href} of navigation({...opts,lang})){
   const url=new URL(areaRoute(href,key,{index,range:'3'}),'https://example.org');
   const p=url.searchParams;
   assert.deepEqual(['lang','league','season','clubId','range'].map(k=>p.get(k)),[lang,opts.league,opts.season,clubIds[index],'3']);
   if(key==='teams')assert.equal(p.get('team'),pilotName(name));
   if(key==='players'||key==='scouting')assert.equal(p.get('squad'),name);
   if(key==='library')assert.deepEqual([p.get('team'),p.get('scope'),p.get('source')],[name,'last3','local']);
   assert.equal(url.hash,new URL(href,'https://example.org').hash);
   const single=new URL(areaRoute(href,key,{index,day:'2026-12-13'}),'https://example.org');
   assert.equal(single.searchParams.get('matchDate'),'2026-12-13');
   assert(!single.searchParams.has('scope'));
   const neutral=areaRoute(href,key,{index:-1,range:'3',day:'2026-12-13'});
   assert.doesNotMatch(neutral,/team=|clubId=|squad=|matchDate=|range=|scope=/);
  }
 }
});
test('CSU16 · rótulo francés coherente en portada, navegación y analítica',()=>{
 const title=navigation({...opts,lang:'fr'}).find(x=>x.key==='analytics').text;
 assert.equal(title,'Analyses avancées');
 assert.ok(read('fa360/isl-league-analytics-view.mjs').includes('|'+title+'|'));
});
