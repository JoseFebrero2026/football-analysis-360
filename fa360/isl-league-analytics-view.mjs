import {pilotName,clubIds} from './isl-summary.js?v=209d';
import {clubCrest} from './isl-crest.js?v=1';
import {languages} from './ui-navigation.mjs?v=210a';
import {clubs,leagueRows,median,ranking,scatterRows} from './isl-league-analytics.mjs?v=210b';
const league='IND_1_super-league',season='2026/27';
const $=id=>document.getElementById(id);
const lang=()=>document.documentElement.lang.split('-')[0];
const t=s=>s.split('|')[Math.max(0,languages.indexOf(lang()))]||s.split('|')[0];
const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const msg={
 title:'Analítica avanzada|Advanced analytics|Analyses avancées|Erweiterte Analyse|التحليلات المتقدمة',
 filterClub:'Equipo destacado|Highlight club|Club sélectionné|Verein hervorheben|تمييز النادي',
 rival:'Rival|Opponent|Adversaire|Gegner|الخصم',
 venue:'Localía|Venue|Lieu|Spielort|المكان',
 range:'Muestra por equipo|Sample per club|Échantillon par club|Stichprobe pro Verein|عينة لكل ناد',
 all:'Todos|All|Tous|Alle|الكل', home:'Local|Home|Domicile|Heim|ملعبه', away:'Visitante|Away|Extérieur|Auswärts|خارج ملعبه',
 pj:'PJ|MP|MJ|Sp.|مباراة', missing:'Sin muestra|No sample|Pas de données|Keine Stichprobe|لا توجد عينة',
 source:'Actas ISL · FotMob · ESPN|ISL records · FotMob · ESPN|Feuilles ISL · FotMob · ESPN|ISL-Protokolle · FotMob · ESPN|سجلات الدوري · FotMob · ESPN',
 med:'Mediana|Median|Médiane|Median|الوسيط', per:'por partido|per match|par match|pro Spiel|لكل مباراة',
 pair:'Seleccionar club del gráfico|Select club on chart|Sélectionner le club|Verein im Diagramm wählen|اختر النادي من الرسم',
 missingDoc:'No se ha podido validar el archivo de actas. No se muestran estimaciones.|The verified match ledger could not be loaded. No estimates displayed.|Le registre n’a pas été validé. Aucune estimation.|Spieldaten konnten nicht validiert werden. Keine Schätzungen.|تعذر التحقق من سجلات المباريات. لا تقديرات.',
 sample:'Corte de datos|Data cutoff|Date des données|Datenstand|تاريخ البيانات',
 games:'partidos distintos cubiertos|distinct covered matches|matchs distincts couverts|verschiedene erfasste Spiele|مباريات مغطاة',
 last5:'Últimos 5|Last 5|5 derniers|Letzte 5|آخر ٥',last3:'Últimos 3|Last 3|3 derniers|Letzte 3|آخر ٣',last1:'Último|Last|Dernier|Letztes|الأخير',
 methodology:'Método y cobertura|Method and coverage|Méthode et couverture|Methode und Abdeckung|المنهج والتغطية',
 coverage:'Cada valor muestra partidos de su propia muestra. No se mezclan temporadas ni se extrapolan datos. Las medianas ponderan por club, no por partido.|Each value shows its own match sample. Seasons are not mixed, no extrapolation. Medians are by club, not match.|Chaque valeur indique son échantillon. Pas de mélange de saisons ni extrapolation. Médianes par club.|Jeder Wert zeigt seine Stichprobe. Keine Saisons gemischt, keine Hochrechnung. Median pro Verein.|لكل قيمة عينة مباريات خاصة. لا خلط للمواسم أو استقراء. الوسيط حسب النادي.',
 pen:'La finalización excluye penaltis y autogoles a favor. Para contrastar xG se excluyen los partidos con penaltis de cualquiera de los dos clubes; ambos ejes usan esa misma muestra. Los tiros totales conservan su definición de acta.|Finishing excludes penalties and own goals. xG comparison excludes matches with penalties for either club; both axes use that sample. All recorded shots retain their ledger definition.|Finition hors penalties et buts contre son camp. Pour xG, matchs sans penalty des deux clubs, sur les deux axes. Tirs selon le registre.|Abschluss ohne Elfmeter und Eigentore. xG-Vergleich nur Spiele ohne Elfmeter beider Teams, gleiche Stichprobe. Schüsse laut Protokoll.|الإنهاء باستثناء ركلات الجزاء والأهداف العكسية. مقارنة xG تستبعد مباريات ركلات الجزاء لكلا الفريقين.',
 corner:'Córneres corregidos según revisión de actas; centros de todo el partido registrados en el acta, no solo ABP. Las entradas e intercepciones no miden presión ni PPDA.|Corners corrected after ledger review; recorded crosses include all match phases, not set pieces only. Tackles and interceptions do not measure pressing or PPDA.|Corners corrigés ; centres de toutes les phases. Tacles et interceptions ne mesurent pas le pressing.|Korrigierte Eckbälle; Flanken aus allen Spielphasen. Tacklings und Interceptions messen kein Pressing.|الركنيات بعد التصحيح؛ العرضيات تشمل كل مراحل المباراة. الافتكاكات والاعتراضات ليست قياساً للضغط.'
};
const labels={
 attempts:'Pases intentados|Passes attempted|Passes tentées|Passversuche|تمريرات محاولة', completed:'Pases completados|Completed passes|Passes réussies|Angekommene Pässe|تمريرات ناجحة',
 passPct:'Acierto de pase %|Pass accuracy %|Précision %|Passquote %|دقة التمرير ٪',possession:'Posesión %|Possession %|Possession %|Ballbesitz %|استحواذ ٪',
 shots:'Remates totales|All shots|Tirs totaux|Schüsse gesamt|التسديدات',target:'Remates a puerta|Shots on target|Tirs cadrés|Torschüsse|تسديدات على المرمى',goals:'Goles sin penalti ni autogol|Goals excl. penalties and own goals|Buts hors penalties et CSC|Tore ohne Elfmeter und Eigentore|الأهداف دون جزاء أو أهداف عكسية',
 goalsMatched:'Goles (muestra sin penaltis)|Goals (penalty-free sample)|Buts (sans penalty)|Tore (ohne Elfmeter)|أهداف (دون جزاء)',xg:'xG (muestra sin penaltis)|xG (penalty-free sample)|xG (sans penalty)|xG (ohne Elfmeter)|xG (دون جزاء)',
 targetMatched:'A puerta (muestra sin penaltis propios)|On target (no own penalties)|Cadrés (sans penalty propre)|Torschüsse (ohne eigene Elfmeter)|على المرمى (دون جزاء للفريق)',
 goalsTargetMatched:'Goles (muestra sin penaltis propios)|Goals (no own penalties)|Buts (sans penalty propre)|Tore (ohne eigene Elfmeter)|أهداف (دون جزاء للفريق)',
 against:'Goles encajados sin penalti|Non-penalty goals conceded|Buts encaissés hors penalty|Gegentore ohne Elfmeter|أهداف مستقبلة دون جزاء',
 faced:'Remates recibidos|Shots faced|Tirs subis|Schüsse gegen das Team|تسديدات مستقبلة',tackles:'Entradas|Tackles|Tacles|Tacklings|افتكاكات',
 interceptions:'Intercepciones|Interceptions|Interceptions|Abgefangene Pässe|اعتراضات',clearances:'Despejes|Clearances|Dégagements|Klärungen|إبعاد',
 saves:'Paradas|Saves|Arrêts|Paraden|تصديات',corners:'Córneres a favor|Corners for|Corners pour|Eigene Ecken|ركنيات لصالح',
 cornersAgainst:'Córneres recibidos|Corners against|Corners subis|Ecken gegen|ركنيات ضد',crosses:'Centros del acta|Recorded crosses|Centres du registre|Protokollierte Flanken|العرضيات المسجلة',
 crossesAgainst:'Centros rivales del acta|Recorded opponent crosses|Centres adverses du registre|Gegnerische Flanken|عرضيات الخصم المسجلة'
};
const tabs={
 finish:{title:'Finalización y xG|Finishing and xG|Finition et xG|Abschluss und xG|الإنهاء وxG',pairs:[['xg','goalsMatched'],['targetMatched','goalsTargetMatched']],rank:['goals','shots','target','xg']},
 build:{title:'Construcción y progresión|Build-up and progression|Construction et progression|Aufbau und Progression|بناء اللعب',pairs:[['attempts','completed'],['possession','passPct']],rank:['attempts','completed','passPct','possession']},
 defence:{title:'Defensa y presión|Defence and pressure|Défense et pression|Abwehr und Pressing|الدفاع والضغط',pairs:[['faced','against'],['tackles','interceptions']],rank:['against','faced','interceptions','clearances'],low:['against','faced']},
 set:{title:'Balón parado|Set pieces|Coups de pied arrêtés|Standards|الكرات الثابتة',pairs:[['corners','cornersAgainst'],['crosses','crossesAgainst']],rank:['corners','cornersAgainst','crosses','crossesAgainst'],low:['cornersAgainst','crossesAgainst']}
};
const percent=new Set(['passPct','possession']);
const fmt=(v,d=2)=>Number.isFinite(v)?new Intl.NumberFormat(lang(),{maximumFractionDigits:d}).format(v):'—';
const axisLabel=k=>t(labels[k])+(percent.has(k)?'':' · '+t(msg.per));
const state={tab:'finish',club:'',rival:'',venue:'',range:'all',day:null,ledger:null,goalEvents:null};
const params=new URLSearchParams(location.search);
for(const k of ['club','rival'])if(Object.hasOwn(clubs,params.get('team'+k)))state[k]=params.get('team'+k);
if(Object.hasOwn(clubs,params.get('clubId')))state.club=params.get('clubId');
if(Object.hasOwn(tabs,params.get('focus')))state.tab=params.get('focus');
if(['1','3','5'].includes(params.get('range')))state.range=params.get('range');
for(const k of ['venue','range'])if((k==='venue'?['','home','away']:['all','5','3','1']).includes(params.get('team'+k)))state[k]=params.get('team'+k);
state.day=state.club&&/^\d{4}-\d\d-\d\d$/.test(params.get('matchDate'))?params.get('matchDate'):null;
if(state.day)state.range='all';
function fixture(){
 if(!state.day||!state.club||!state.ledger)return null;
 const games=state.ledger.matches.filter(m=>m.date===state.day&&m.sides.some(s=>s.team===state.club));
 return games.length===1?games[0]:null;
}
function route(url){
 if(url.startsWith('#'))return url;
 const teamPage=url.includes('#actual');
 const p=new URLSearchParams({league,season,lang:lang()});
 if(state.club){
  p.set('team',teamPage?pilotName(clubs[state.club]):clubs[state.club]);
  p.set('clubId',state.club);
 }
 if(teamPage){
  p.set('view','tactics');p.set('phase','break');
  if(state.day)p.set('matchDate',state.day);
  else if(state.range!=='all')p.set('range',state.range);
  return './piloto-isl.html?'+p+'#actual';
 }
 if(state.day||state.range==='1'&&state.club){
  const game=state.day?fixture():state.ledger?.matches.filter(m=>m.sides.some(s=>s.team===state.club))
    .sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(!game)return null;
  p.set('mode','single');p.set('matches',game.id);
 }else if(['3','5'].includes(state.range))p.set('mode','last'+state.range);
 return url+'?'+p;
}
function crest(id){
 const badge=clubCrest(clubs[id]);
 badge.classList.add('analytics-crest');
 return badge;
}
function fill(id,values,value){
 const select=$(id);select.replaceChildren(...values.map(([key,name])=>new Option(name,key)));select.value=value;
}
function options(){
 const c=[['',t(msg.all)],...Object.entries(clubs).sort((a,b)=>a[1].localeCompare(b[1]))];
 fill('teamClub',c,state.club);fill('teamRival',c,state.rival);
 fill('teamVenue',[['',t(msg.all)],['home',t(msg.home)],['away',t(msg.away)]],state.venue);
 fill('teamRange',[['all',t(msg.all)],['5',t(msg.last5)],['3',t(msg.last3)],['1',t(msg.last1)],...(state.day?[['single',state.day]]:[])],state.day?'single':state.range);
 for(const [id,key] of [['labelClub','filterClub'],['labelRival','rival'],['labelVenue','venue'],['labelRange','range'],['analyticsMainTitle','title'],['methodTitle','methodology'],['methodText','coverage'],['methodPenalty','pen'],['methodCorner','corner']])$(id).textContent=t(msg[key]);
 const menu=$('analyticsTabs');menu.replaceChildren();
 for(const [id,tab] of Object.entries(tabs)){
  const b=make('button',t(tab.title));b.type='button';b.dataset.tab=id;b.setAttribute('aria-pressed',String(state.tab===id));
  b.onclick=()=>{state.tab=id;persist();render();menu.querySelector('[data-tab='+id+']')?.focus()};menu.append(b);
 }
 for(const [name,url] of [
  ['Transiciones|Transitions|Transitions|Umschalten|التحولات','./piloto-isl.html#actual'],
  ['Laboratorio de partido|Match lab|Laboratoire du match|Spiellabor|مختبر المباراة','./analisis-partidos.html'],
  ['Progresión por puesto|Positional progression|Progression par poste|Progression nach Position|التقدم حسب المركز','#legacyProgression']
 ]){
  const a=make('a',t(name)),href=route(url);
  if(href)a.href=href;else a.setAttribute('aria-disabled','true');
  if(url.startsWith('#'))a.onclick=()=>{$('legacyProgression').open=true};
  menu.append(a);
 }
}
function persist(){
 const p=new URLSearchParams(location.search);for(const k of ['club','rival','venue','range'])p.set('team'+k,state[k]);p.set('focus',state.tab);p.set('lang',lang());
 if(state.club)p.set('clubId',state.club);else p.delete('clubId');
 if(state.range!=='all')p.set('range',state.range);else p.delete('range');
 if(state.day)p.set('matchDate',state.day);else p.delete('matchDate');
 history.replaceState(null,'','?'+p+location.hash);
 window.dispatchEvent(new CustomEvent('fa360-context',{detail:{name:clubs[state.club]||'',range:state.range,day:state.day,origin:'leagueAnalytics'}}));
}
function choose(id){
 if(id!==state.club&&!fixture()?.sides.some(s=>s.team===id))state.day=null;
 state.club=id;persist();render();
}
const avg=(rows,key)=>median(rows.map(r=>r.metrics[key].value));
function plot(rows,x,y){
 const valid=scatterRows(rows,x,y),box=make('article',undefined,'analytics-card');
 box.append(make('h2',x==='xg'?'xG × '+t('Goles|Goals|Buts|Tore|أهداف'):x==='targetMatched'?t('A puerta × goles|On target × goals|Cadrés × buts|Torschüsse × Tore|على المرمى × أهداف'):t(labels[x])+' × '+t(labels[y])));
 if(!valid.length){box.append(make('p',t(msg.missing)));return box}
 const chart=make('div',undefined,'analytics-chart');chart.setAttribute('role','group');chart.setAttribute('aria-label',axisLabel(x)+' / '+axisLabel(y));
 const max=k=>percent.has(k)?100:Math.max(1,Math.ceil(Math.max(...valid.map(r=>r.metrics[k].value))*1.12));
 const mx=max(x),my=max(y),xx=v=>100*v/mx,yy=v=>100-100*v/my;
 for(const [k,kind,pos,m] of [[x,'vertical','left',xx(avg(valid,x))],[y,'horizontal','top',yy(avg(valid,y))]]){
  const bar=make('span',undefined,'analytics-median '+kind);bar.style[pos]=m+'%';bar.title=t(msg.med)+' '+fmt(avg(valid,k));chart.append(bar);
 }
 for(let i=0;i<=4;i++){
  const ax=make('span',fmt(mx*i/4,1),'analytics-axis analytics-x');ax.style.left=xx(mx*i/4)+'%';chart.append(ax);
  const ay=make('span',fmt(my*i/4,1),'analytics-axis analytics-y');ay.style.top=yy(my*i/4)+'%';chart.append(ay);
 }
 const detail=make('p'),desc=make('div',undefined,'analytics-legend');
 const select=make('select');select.setAttribute('aria-label',t(msg.pair));select.append(new Option(t(msg.pair),''),...valid.map(r=>new Option(r.name,r.id)));
 select.value=valid.some(r=>r.id===state.club)?state.club:'';select.onchange=()=>choose(select.value);
 const textFor=r=>r.name+' · '+fmt(r.metrics[x].value)+' / '+fmt(r.metrics[y].value)+' · '+r.metrics[x].n+' '+t(msg.pj);
 for(const r of valid){
  const b=make('button',undefined,'analytics-point');b.type='button';b.dataset.team=r.id;b.style.left=xx(r.metrics[x].value)+'%';b.style.top=yy(r.metrics[y].value)+'%';
  b.title=textFor(r);b.setAttribute('aria-label',textFor(r));b.setAttribute('aria-pressed',String(r.id===state.club));b.append(crest(r.id));b.onclick=()=>choose(r.id);chart.append(b);
 }
 const chosen=valid.find(r=>r.id===state.club);detail.textContent=chosen?textFor(chosen):t(msg.med)+' · '+fmt(avg(valid,x))+' / '+fmt(avg(valid,y));
 desc.append(select,detail);box.append(make('p',axisLabel(x)+' × '+axisLabel(y)),chart,desc);
 return box;
}
function rank(rows,key,low){
 const sorted=ranking(rows,key,low),box=make('article',undefined,'analytics-card');
 box.append(make('h2',axisLabel(key)));
 if(!sorted.length){box.append(make('p',t(msg.missing)));return box}
 const max=percent.has(key)?100:Math.max(1,...sorted.map(r=>r.metrics[key].value)),m=avg(sorted,key);
 box.append(make('p',t(msg.med)+' '+fmt(m)+(low?' · ↑': ' · ↓')));
 const list=make('ol',undefined,'analytics-rank');
 for(const r of sorted){
  const row=make('li');row.dataset.team=r.id;row.classList.toggle('selected',r.id===state.club);
  const track=make('span',undefined,'analytics-track');const bar=make('i');bar.style.width=100*r.metrics[key].value/max+'%';track.append(bar);
  row.append(crest(r.id),make('span',r.name,'analytics-team-name'),track,make('span',fmt(r.metrics[key].value)+' · '+r.metrics[key].n+' '+t(msg.pj),'analytics-value'));list.append(row);
 }
 box.append(list);return box;
}
function render(){
 options();
 if(!state.ledger){$('analyticsStatus').textContent=t(msg.missingDoc);return}
 const rows=leagueRows(state.ledger,{...state,matchId:state.day?fixture()?.id||'unresolved':''}),tab=tabs[state.tab],charts=$('analyticsCharts'),ranks=$('analyticsRanks');
 const ids=new Set(rows.flatMap(r=>r.matchIds));
 $('analyticsStatus').textContent=(state.day?state.day+' · ':'')+t(msg.sample)+' '+state.ledger.through+' · '+ids.size+' '+t(msg.games)+ ' · '+t(msg.source);
 charts.replaceChildren(...tab.pairs.map(([x,y])=>plot(rows,x,y)));ranks.replaceChildren(...tab.rank.map(key=>rank(rows,key,tab.low?.includes(key))));
}
for(const [id,key] of [['teamClub','club'],['teamRival','rival'],['teamVenue','venue'],['teamRange','range']])$(id).onchange=()=>{
 if(key==='club')return choose($(id).value);
 if(key==='range')state.day=null;
 state[key]=$(id).value;persist();render();
};
window.addEventListener('fa360-language',render);
window.addEventListener('fa360-context',e=>{
 const d=e.detail||{};if(d.origin==='leagueAnalytics')return;
 state.club=clubIds[d.index]||Object.keys(clubs).find(id=>clubs[id]===d.name)||'';
 state.day=state.club&&d.day||null;
 if(state.day)state.range='all';
 else if(['all','5','3','1'].includes(d.range))state.range=d.range;
 const p=new URLSearchParams(location.search);
 p.set('teamclub',state.club);p.set('teamrange',state.range);
 history.replaceState(history.state,'','?'+p+location.hash);
 render();
});
options();
try{
 const read=async file=>{
  const response=await fetch('./data/verified/isl-'+file+'-2026-12-22.json',{cache:'no-store'});
  if(!response.ok)throw Error('ledger');
  return response.json();
 };
 [state.ledger,state.goalEvents]=await Promise.all([read('team-phases'),read('goal-events').catch(()=>null)]);
 render();
}catch(e){state.ledger=null;render()}
