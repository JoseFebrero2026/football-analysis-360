import {currentTeam} from './isl-current-results-engine.js';
import {accuracy,record,compareClubs,production,leagueOverview,clubs,clubIds} from './isl-summary.js?v=209d';
import {fixtures,localTime} from './isl-calendar.js';

export async function enableTeams({make,one,tr,lang,link,option,day,labelled,crest,seasonPicker,loadReports,teamLink}){
 const {mountCurrentResults}=await import('./isl-current-results-view.js?v=20261210-daily-context');
 const host=one('#islCurrentResults'),club=one('#currentClub'),section=one('#actual');
 const {state}=mountCurrentResults(host);
 const board=make('div',null,'fa-team');board.setAttribute('data-no-i18n','');
 const archive=make('details',null,'fa-method'),extra=make('summary');
 const heading=section.querySelector('h2'),filters=section.querySelector('.filters');
 const banner=make('div',null,'fa-team-banner');
 banner.append(one('#selectedClubIdentity'),heading);
 section.prepend(banner);
 archive.append(extra,one('.hero'),one('#cobertura'),section.querySelector('.lead'),one('#themeEvidence'));
 section.after(archive);
 filters.children[1].remove();
 const picker=make('div',null,'fa-scope');
 filters.append(picker);
 filters.after(board);
 const initial=new URLSearchParams(location.search);
 let fallback,active='',scope=initial.get('range')||'all',view=initial.get('view')==='tactics'?'tactics':'summary',metric='ppg',others=[];
 const fieldState=initial.get('phase')==='break'?{phase:'break',shots:'break'}:{};
 let fixtureDay=initial.get('matchDate');
 const shortDate=d=>new Intl.DateTimeFormat(lang(),{day:'2-digit',month:'short',timeZone:'UTC'}).format(new Date(d));
 const fmt=n=>n==null?'N/D':n.toLocaleString(lang(),{minimumFractionDigits:2,maximumFractionDigits:2});
 function draw(){
  const data=state.data||fallback;
  extra.textContent=tr('Cobertura y accesos adicionales','Coverage and more','Couverture et accès','Abdeckung und Links','التغطية والروابط');
  heading.textContent=tr('Análisis de equipos','Team analysis','Analyse des équipes','Teamanalyse','تحليل الفرق')+' · ISL 2026/27';
  board.replaceChildren();picker.replaceChildren(seasonPicker());
  if(!data)return;
  const model=leagueOverview(data);
  const t=currentTeam(model,club.value);
  if(!t){
   active='';delete board.dataset.team;others=[];
   window.dispatchEvent(new CustomEvent('fa360-context',{detail:{index:-1,range:'all',day:null}}));
   const choose=make('div',null,'fa-choose');
   for(const team of model.teams){
    const item=link('',teamLink(team.id,team.team));
    item.append(crest(team.team),make('strong',team.team));choose.append(item);
   }
   board.append(choose);return;
  }
  if(t.id!==active){
   if(active){fixtureDay=null;if(!['all','5','3','1'].includes(scope))scope='all'}
   fieldState.player=null;
   others=model.teams.filter(a=>a.id!==t.id).slice(0,2).map(a=>a.id);
   active=t.id;
  }
  board.dataset.team=t.id;
  const span=labelled(make('select'),tr('Partidos','Matches','Matchs','Spiele','المباريات'));
  span.id='fa-scope';
  span.append(option(tr('Todos los partidos','All matches','Tous les matchs','Alle Spiele','جميع المباريات'),'all'));
  for(const n of ['5','3','1'])span.append(option(tr('Últimos','Last','Derniers','Letzte','آخر')+' '+n,n));
  for(const g of [...t.games].reverse())span.append(option(shortDate(g.match.date)+' · '+g.opponent,g.match.id));
  if(fixtureDay){
   const matching=t.games.filter(g=>g.match.date===fixtureDay);
   if(matching.length===1)scope=matching[0].match.id;
  }
  if(![...span.options].some(o=>o.value===scope))scope='all';
  fixtureDay=t.games.find(g=>g.match.id===scope)?.match.date;
  span.value=scope;span.onchange=()=>{fixtureDay=null;scope=span.value;draw();one('#fa-scope').focus({preventScroll:true})};
  picker.prepend(span);
  const url=new URL(location.href);
  if(view==='tactics')url.searchParams.set('view',view);
  else if(url.searchParams.get('view')==='tactics')url.searchParams.delete('view');
  if(fixtureDay)url.searchParams.set('matchDate',fixtureDay);else url.searchParams.delete('matchDate');
  if(!fixtureDay&&scope!=='all')url.searchParams.set('range',scope);else url.searchParams.delete('range');
  if(url.href!==location.href)history.replaceState(history.state,'',url);


  const tabs=make('div',null,'fa-subnav');
  function tab(id,label){
   const b=make('button',label);b.type='button';b.dataset.view=id;b.setAttribute('aria-pressed',String(id===view));
   b.onclick=()=>{view=id;draw();board.querySelector('[data-view='+id+']').focus({preventScroll:true})};
   tabs.append(b);
  }
  tab('summary',tr('Resumen','Overview','Résumé','Übersicht','ملخص'));
  tab('performance',tr('Rendimiento','Performance','Performance','Leistung','الأداء'));
  tab('tactics',tr('Táctica','Tactics','Tactique','Taktik','التكتيك'));
  window.dispatchEvent(new CustomEvent('fa360-context',{detail:{index:clubIds.indexOf(t.id),range:scope,day:fixtureDay||null}}));
  const video=new URLSearchParams({team:t.team,lang:lang()});
  if(['1','3','5'].includes(scope))video.set('scope','last'+scope);
  if(fixtureDay)video.set('matchDate',fixtureDay);
  video.set('source','local');
  tabs.append(link(tr('Plantilla','Squad','Effectif','Kader','التشكيلة')+' ↗','./directorio-jugadores.html?'+new URLSearchParams({squad:t.team,lang:lang(),...(fixtureDay?{matchDate:fixtureDay}:{range:scope})})+'#islCurrentPlayers'),
   link(tr('Balón parado','Set pieces','Phases arrêtées','Standards','الكرات الثابتة')+' ↗','./videoteca-abp.html?'+video));
  tab('compare',tr('Comparativa de rivales','Opponent comparison','Comparaison des adversaires','Gegnervergleich','مقارنة المنافسين'));
  board.append(tabs);
  const single=!['all','5','3','1'].includes(scope);
  const compareScope=single?'all':scope;
  const comparison=view==='compare';
  const basis=comparison?compareScope:scope;
  const r=record(t,basis);
  const note=make('div',null,'fa-section-head');
  const source=link((!state.data?'ISL · ':'')+day(model.date)+' · '+r.played+' '+tr('partidos','matches','matchs','Spiele','مباريات')+' ↗',model.source);
  note.append(source);
  if(single&&comparison)note.append(make('b',tr('Comparativa de temporada','Season comparison','Comparaison de saison','Saisonvergleich','مقارنة الموسم')));
  const next=fixtures(model.matches).future.find(m=>[m.home_id,m.away_id].includes(t.id));
  if(next){
   const nextName=id=>clubs[clubIds.indexOf(id)];
   note.append(make('span',localTime(next.kickoff_utc,'Asia/Kolkata',lang()).join(' · ')+' Delhi · '+nextName(next.home_id)+' – '+nextName(next.away_id),'fa-score fa-next'));
  }
  board.append(note);
  if(!r.played){board.append(make('p','N/D'));return}
  function tacticalStudy(){
   const fields=make('section',null,'fa-tactics');
   board.append(fields);
   const chooseMatch=id=>{
    if(!fields.isConnected||!t.games.some(g=>g.match.id===id))return;
    scope=id;fixtureDay=null;view='tactics';draw();
    one('.fa-tactics')?.scrollIntoView({block:'start'});
   };
   import('./isl-team-fields.js?v=209u').then(({showTactics})=>{
    if(fields.isConnected)return showTactics(fields,{results:data,team:t.id,games:r.games,chooseMatch},{tr,lang,day},fieldState);
   }).catch(error=>{console.error(error);fields.dispatchEvent(new CustomEvent('fa-tactics-error',{bubbles:true,detail:error.stack}));fields.textContent=tr('N/D · No se pudieron cargar los campogramas.','Pitch maps unavailable.','Cartes indisponibles.','Feldkarten fehlen.','الخرائط غير متوفرة.')});
  }
  if(view==='tactics'){tacticalStudy();return}
  const points=tr('Puntos','Points','Points','Punkte','النقاط'),gf=tr('Goles a favor','Goals for','Buts marqués','Tore','له'),ga=tr('Goles en contra','Goals against','Buts encaissés','Gegentore','عليه');
  const titles={ppg:points+' / PJ',gf:gf+' / PJ',ga:ga+' / PJ',winRate:tr('Victorias','Wins','Victoires','Siege','الانتصارات')+' %'};
  const stats=make('div',null,'fa-metrics');
  const kpi=(key,value,detail)=>{
   const card=make('div',null,'fa-card');
   card.append(make('span',key,'fa-caption'),make('strong',value,'fa-value'),make('small',detail));stats.append(card);
  };
  if(comparison){
   for(const [key,label] of Object.entries(titles)){
    const {mean,rows}=compareClubs(model.teams,key,compareScope);
    kpi(label,fmt(r[key]),'#'+rows.find(a=>a.id===t.id).position+' · ISL '+fmt(mean));
   }
  }else{
   kpi(tr('Posición en liga','League position','Rang en ligue','Ligaplatz','الترتيب'),t.rank,'ISL · '+model.teams.length);
   kpi(points,r.points,fmt(r.ppg)+' / PJ');kpi(gf,r.scored,fmt(r.gf)+' / PJ');kpi(ga,r.conceded,fmt(r.ga)+' / PJ');
  }
  const grid=make('div',null,'fa-comparison');
  board.append(stats,grid);
  function card(title){
   const out=make('div',null,'fa-card'),top=make('div',null,'fa-section-head');top.append(make('h3',title));out.append(top);grid.append(out);
   return {out,top};
  }
  function bar(parent,label,value,max,color,mean){
   const line=make('div',null,'fa-bar'),track=make('div'),fill=make('i');
   fill.style.width=(value==null?0:100*value/max)+'%';fill.style.backgroundColor=color;
   track.append(fill);
   if(mean!=null){const guide=make('b');guide.style.left=100*mean/max+'%';track.append(guide)}
   line.append(label,track,make('b',fmt(value)));parent.append(line);
  }
  const accent='var(--club-accent)',neutral='#7893ae';
  function badge(a){
   const label=make('span');label.append(crest(a.team),make('span',a.team));return label;
  }
  if(comparison){
   const ranking=card(tr('Posición frente a la liga','League ranking','Rang en ligue','Ligarang','ترتيب الدوري'));
   const select=labelled(make('select'),tr('Métrica','Metric','Indicateur','Kennzahl','المؤشر'));select.id='fa-metric';
   for(const [k,v] of Object.entries(titles))select.append(option(v,k));
   select.value=metric;select.onchange=()=>{metric=select.value;draw();one('#fa-metric').focus({preventScroll:true})};ranking.top.append(select);
   const {rows,max,mean}=compareClubs(model.teams,metric,compareScope);
   for(const a of rows)bar(ranking.out,badge(a),a[metric],max,a.id===t.id?accent:neutral,mean);
   ranking.out.append(make('small',tr('Media ponderada','Weighted mean','Moyenne pondérée','Gewichteter Schnitt','المتوسط المرجح')+' · ISL '+fmt(mean)));
   const direct=card(tr('Comparación directa','Head to head','Comparaison directe','Direkter Vergleich','مقارنة مباشرة'));
   const controls=make('div',null,'fa-section-head');direct.out.append(controls);
   others.forEach((id,i)=>{
    const s=labelled(make('select'),tr('Rival','Opponent','Adversaire','Gegner','المنافس')+' '+(i+1));s.id='fa-other-'+i;
    for(const a of rows)if(a.id!==t.id&&(a.id===id||!others.includes(a.id)))s.append(option(a.team,a.id));
    s.value=id;s.onchange=()=>{others[i]=s.value;draw();one('#'+s.id).focus({preventScroll:true})};controls.append(s);
   });
   for(const [k,label] of Object.entries(titles)){
    const {rows,max,mean}=compareClubs(model.teams,k,compareScope);
    direct.out.append(make('h4',label+' · ISL '+fmt(mean)));
    [t.id,...others].forEach((id,i)=>{
     const a=rows.find(x=>x.id===id);if(a)bar(direct.out,badge(a),a[k],max,[accent,'#2168ae','#963356'][i],mean);
    });
   }
   return;
  }
  const result=card(tr('Evolución de puntos','Points progression','Évolution des points','Punkteverlauf','تطور النقاط'));
  result.top.append(make('b',r.wins+' '+tr('V','W','V','S','ف')+' · '+r.draws+' '+tr('E','D','N','U','ت')+' · '+r.losses+' '+tr('D','L','D','N','خ')));
  const graph=make('div',null,'fa-curve'),canvas=make('div');
  const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const line=svg('svg'),path=svg('polyline'),dots=[],width=r.played*56;
  canvas.style.minWidth=(48*r.played)+'px';canvas.style.gridTemplateColumns='repeat('+r.played+',1fr)';
  line.setAttribute('viewBox','0 0 '+width+' 120');line.setAttribute('preserveAspectRatio','none');line.setAttribute('aria-hidden','true');
  line.append(path);canvas.append(line);
  let total=0;
  r.games.forEach(({match:m,opponent,points,home},i)=>{
   total+=points;
   const x=i*56+28,y=108-84*total/Math.max(1,r.points);dots.push(x+','+y);
   const circle=svg('circle');for(const [k,v] of Object.entries({cx:x,cy:y,r:3}))circle.setAttribute(k,v);line.append(circle);
   const item=link('',m.source_url);item.target='_blank';item.rel='noopener noreferrer';item.className='fa-game';
   item.title=day(m.date)+' · '+m.home+' '+m.home_goals+'–'+m.away_goals+' '+m.away+' · '+points+' '+pointsLabel();
   const n=make('span',total);n.style.top=(y-23)+'px';
   const score=make('b',m.home_goals+'–'+m.away_goals);score.dataset.points=points;
   item.append(n,crest(opponent),score,make('small',shortDate(m.date)),make('small',home?tr('Local','Home','Dom.','Heim','أرضه'):tr('Fuera','Away','Ext.','Gast','خارج')));
   item.setAttribute('aria-label',item.title+' · '+total+' '+pointsLabel());canvas.append(item);
  });
  function pointsLabel(){return titles.ppg.split(' /')[0]}
  path.setAttribute('points',dots.join(' '));graph.append(canvas);result.out.append(graph);
  const output=card(tr('Producción por partido','Output per match','Production par match','Werte pro Spiel','الإنتاج لكل مباراة'));
  const sides=[tr('A favor','For','Pour','Für','له'),tr('En contra','Against','Contre','Gegen','عليه')];
  const metrics={shots:tr('Remates','Shots','Tirs','Schüsse','التسديدات'),target:tr('A puerta','On target','Cadrés','Aufs Tor','على المرمى'),corners:tr('Córneres','Corners','Corners','Ecken','الركنيات')};
  for(const [key,label] of Object.entries(metrics)){
   const {count,values}=production(r.games,key);
   output.out.append(make('h4',label+' · '+count+'/'+r.played+' PJ'));
   values.forEach((v,i)=>bar(output.out,make('span',sides[i]),v,Math.max(1,...values),i?neutral:accent));
  }
  const precision=accuracy(r.games);
  if(precision.count){
   output.out.append(make('h4',tr('Remates a puerta','Shot accuracy','Tirs cadrés','Schussgenauigkeit','دقة التسديد')+' % · '+precision.count+'/'+r.played+' PJ'));
   precision.values.forEach((v,i)=>bar(output.out,make('span',sides[i]),v,100,i?neutral:accent));
  }
  if(!state.data)output.out.append(make('small',tr('N/D · Las actas de goles no incluyen remates ni córneres','N/A · Goal reports omit shots and corners','N/D · Tirs et corners absents','k. A. · Schüsse und Ecken fehlen','بيانات التسديدات والركنيات غير متاحة')));
  if(view==='summary')tacticalStudy();
  if(view==='performance'){
   const list=make('div',null,'fa-card');
   for(const g of [...r.games].reverse()){
    const m=g.match;
    const row=link(day(m.date)+' · '+m.home+' '+m.home_goals+'–'+m.away_goals+' '+m.away+' ↗',m.source_url);
    row.className='fa-performance';list.append(row);
   }
   board.append(list);
  }
 }
 club.addEventListener('change',()=>{
  const url=new URL(location.href),t=currentTeam({teams:clubs.map((team,i)=>({team,id:clubIds[i]}))},club.value);
  for(const key of ['team','clubId'])url.searchParams.delete(key);
  if(t){url.searchParams.set('team',club.value);url.searchParams.set('clubId',t.id)}
  history.replaceState(history.state,'',url);draw();
 });
 new MutationObserver(draw).observe(host,{childList:true,subtree:true});
 window.addEventListener('fa360-language',draw);draw();
 if(!state.data){fallback=await loadReports();if(!state.data)draw()}
}
