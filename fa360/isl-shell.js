import {clubs,clubIds,pilotName,regulations,leagueOverview,fromReports} from './isl-summary.js?v=209d';
import {cities,localTime,fixtures,scheduleSource,scheduleChecked} from './isl-calendar.js';
import {mountNavigation,languages} from './ui-navigation.mjs';
const home=document.getElementById('funciones-principales');
const league='IND_1_super-league',season='2026/27';
const one=selector=>document.querySelector(selector);
const make=(tag,text,cls)=>{
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el;
};
const lang=()=>document.documentElement.lang.split('-')[0];
const tr=(...labels)=>labels[languages.indexOf(lang())]||labels[0];
const names=clubs;
function teamLink(id,name){
 return './piloto-isl.html?'+new URLSearchParams({league,season,lang:lang(),team:pilotName(name),clubId:id})+'#actual';
}
const link=(text,href)=>Object.assign(make('a',text),{href});
const option=(label,value)=>new Option(label,value);
const day=date=>new Intl.DateTimeFormat(lang(),{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'}).format(new Date(date));
const labelled=(el,label)=>{el.setAttribute('aria-label',label);return el};
function seasonPicker(){
 const select=labelled(make('select',null,'fa-season-picker'),tr('Temporada','Season','Saison','Saison','الموسم'));
 select.append(option(season,season),option('2021/22 · '+tr('Archivo','Archive','Archives','Archiv','أرشيف'),'2021/22'));
 select.onchange=()=>{
  if(select.value===season)return;
  const url=new URL('./warehouse-season.html',location.href);
  url.search=new URLSearchParams({season:select.value,league,lang:lang(),from:'csu14-demo'});
  select.value=season;location.assign(url);
 };
 return select;
}
const short=['Bengaluru','Chennaiyin','Churchill','East Bengal','Goa','Inter Kashi','Kerala','Mohun Bagan','Mumbai City','NorthEast','Odisha','Punjab','SC Delhi'];
function crest(name){
 const theme=window.FA360ClubTheme?.identify(league,name==='Churchill Brothers SC'?'Churchill Brothers':name);
 const spot=make('span',name.slice(0,2).toUpperCase(),'fa-badge');
 if(theme?.crest){
  const img=make('img');img.alt='';img.decoding='async';
  img.onerror=()=>spot.textContent=name.slice(0,2).toUpperCase();
  spot.replaceChildren(img);img.src=theme.crest;
 }
 return spot;
}
const teams=one('#currentClub');
const nav=home||one('header nav');
const params=new URLSearchParams(location.search);
function menu(){
 mountNavigation(nav,{league,season,lang:lang(),home:!!home,current:home?'':teams?'teams':'competition',source:params.get('source')});
 nav.setAttribute('aria-label',tr('Áreas de análisis','Analysis areas','Espaces d’analyse','Analysebereiche','أقسام التحليل'));
 nav.setAttribute('data-no-i18n','');
 if(home){
  for(const [i,link] of [...nav.children].entries()){
   const title=make('strong',link.textContent),num=make('span',String(i+1).padStart(2,'0'),'fa-index');
   const arrow=make('span','↗','fa-arrow');arrow.setAttribute('aria-hidden','true');
   link.replaceChildren(num,title,arrow);
  }
 }
}
function enableHome(){
 const hero=one('.hero'),bar=one('.topbar'),copy=one('.hero-copy');
 const club=one('.club-card'),leaguePicker=one('#ligas-proyecto');
 const detail=make('details',null,'fa-more');
 detail.append(make('summary'),one('.hero-actions'),club);
 const jump=one('.demo-guide-jump');
 home.after(detail,jump);
 leaguePicker.dataset.currentLeague=league;
 const select=leaguePicker.querySelector('select');
 if(select)select.value=league;
 const clubs=make('div',null,'fa-clubs');
 names.forEach((name,i)=>{
  const item=labelled(make('a'),name);item.dataset.clubId=clubIds[i];item.title=name;item.append(crest(name),make('span',short[i]));
  clubs.append(item);
 });
 hero.after(clubs);
 const title=one('#heroTitle');
 title.replaceChildren('INDIAN',document.createElement('br'),make('em','SUPER LEAGUE'));
 const description=one('.hero-desc');
 copy.replaceChildren(make('div','INDIA   /   ISL   ·   '+season,'fa-season'),title,description);
 
 const technical=make('a');technical.href='./index.html';
 bar.replaceChildren(bar.querySelector('.brand'),leaguePicker,technical);

 const art=make('div',null,'fa-field');art.setAttribute('aria-hidden','true');
 art.append(make('i'),make('i'),make('i'));hero.append(art);
 function localize(){
  for(const [i,a] of [...clubs.children].entries())a.href=teamLink(clubIds[i],names[i]);
  bar.querySelector('.fa-season-picker')?.remove();technical.before(seasonPicker());
  technical.textContent=tr('Acceso técnico','Technical access','Accès technique','Technischer Zugang','الدخول الفني');
  detail.querySelector('summary').textContent=tr('Estudios de partido y seguimiento de FC Goa','Match studies and FC Goa results','Études de match et suivi du FC Goa','Spielanalysen und FC Goa','تحليل المباريات ومتابعة غوا');
  description.textContent=tr('La competición, los equipos y sus protagonistas.','The competition, the teams and their players.','La compétition, les équipes et les joueurs.','Der Wettbewerb, die Teams und die Spieler.','البطولة والفرق واللاعبون.');
 }
 localize();window.addEventListener('fa360-language',localize);
}
async function enableCompetition(){
 const host=one('#islCurrentResults');
 const lead=one('.lead');
 if(lead){
  const method=make('details',null,'fa-method');
  const label=make('summary');
  const localize=()=>label.textContent=tr('Metodología y cobertura','Method and coverage','Méthode et couverture','Methodik und Abdeckung','المنهجية والتغطية');
  localize();window.addEventListener('fa360-language',localize);
  lead.before(method);method.append(label,lead);
 }
 const tag=one('main .tag');
 if(tag)tag.remove();
 const board=make('section',null,'fa-board');
 board.setAttribute('data-no-i18n','');host.before(board);
 const {mountCurrentResults}=await import('./isl-current-results-view.js?v=20261210-daily-context');
 const {state}=mountCurrentResults(host);
 let chosen='',view='summary',zone='Asia/Kolkata',filter='',fallback=null;
 const heading=one('#statsTitle'),status=one('#statsStatus');
 const method=one('.fa-method');
 if(method)method.append(status);
 heading.parentElement.classList.add('fa-league-heading');
 const update=()=>{
  if(!state.data&&!fallback){board.replaceChildren();return}
  const model=leagueOverview(state.data||fallback);
  heading.textContent=tr('Competición','Competition','Compétition','Wettbewerb','البطولة')+' · ISL '+season;
  const tabs=make('div',null,'fa-subnav');
  const standings=tr('Clasificación','Standings','Classement','Tabelle','الترتيب');
  const calendar=tr('Calendario','Fixtures','Calendrier','Spielplan','المباريات');
  const labels={summary:tr('Resumen','Overview','Résumé','Übersicht','ملخص'),table:standings,calendar,stats:tr('Estadísticas','Statistics','Statistiques','Statistik','الإحصائيات')};
  for(const [key,label] of Object.entries(labels)){
   const button=make('button',label);button.type='button';button.dataset.view=key;
   button.setAttribute('aria-pressed',String(view===key));
   button.onclick=()=>{view=key;update();board.querySelector('[data-view='+key+']').focus({preventScroll:true})};
   tabs.append(button);
  }
  tabs.append(seasonPicker());
  const num=new Intl.NumberFormat(lang(),{maximumFractionDigits:2,minimumFractionDigits:2});
  const stats=make('div',null,'fa-metrics');
  for(const [key,value] of [
   [tr('Clubes','Clubs','Clubs','Vereine','الأندية'),model.teams.length],
   [tr('Partidos','Matches','Matchs','Spiele','المباريات'),model.played],
   [tr('Goles','Goals','Buts','Tore','الأهداف'),model.goals],
   [tr('Goles / partido','Goals / match','Buts / match','Tore / Spiel','الأهداف لكل مباراة'),num.format(model.average)]
  ]){
   const card=make('div',null,'fa-card');
   card.append(make('span',key,'fa-caption'),make('strong',value,'fa-value'));stats.append(card);
  }
  const source=make('a',tr('Resultados','Results','Résultats','Ergebnisse','النتائج')+' · '+new Intl.DateTimeFormat(lang(),{timeZone:'UTC'}).format(new Date(model.date))+' ↗');
  if(!state.data)source.prepend(tr('Copia ISL','ISL snapshot','Archive ISL','ISL-Stand','نسخة الدوري')+' · ');
  source.href=model.source;source.target='_blank';source.rel='noopener noreferrer';
  const panel=make('div',null,'fa-card fa-standings');
  const title=make('div',null,'fa-section-head');
  title.append(make('h2',standings),source);
  const scroll=labelled(make('div',null,'fa-table-scroll'),standings);scroll.tabIndex=0;scroll.setAttribute('role','region');
  const table=make('table'),head=table.createTHead().insertRow();
  const form=[tr('D','L','D','N','خ'),tr('E','D','N','U','ت'),null,tr('V','W','V','S','ف')];
  const gf=tr('GF','GF','BP','T','له'),ga=tr('GC','GA','BC','GT','عليه');
  for(const h of ['#',tr('Club','Club','Club','Verein','النادي'),tr('PJ','P','MJ','Sp','ل'),form[3],form[1],form[0],gf,ga,tr('DG','GD','Diff','TD','فارق'),tr('Pts','Pts','Pts','Pkt','ن'),tr('Últ. 5 →','Last 5 →','Forme →','Letzte 5 →','آخر ٥ →')]){
   const th=make('th',h);th.scope='col';head.append(th);
  }
  const body=table.createTBody();
  for(const t of model.teams){
   const row=body.insertRow();row.insertCell().textContent=t.rank;row.dataset.clubId=t.id;
   const a=labelled(link('',teamLink(t.id,t.team)),t.team);
   a.append(crest(t.team),make('span',short[clubIds.indexOf(t.id)]||t.team));row.insertCell().append(a);
   for(const value of [t.played,t.wins,t.draws,t.losses,t.goals_for,t.goals_against,(t.gd>0?'+':'')+t.gd,t.points])row.insertCell().textContent=value;
   const strip=make('div',null,'fa-form');
   for(const {match:m,points} of t.games.slice(-5)){
    const mark=make('span',form[points]);mark.dataset.points=points;
    mark.title=day(m.date)+' · '+m.home+' '+m.home_goals+'–'+m.away_goals+' '+m.away;
    labelled(mark,mark.title);strip.append(mark);
   }
   row.insertCell().append(strip);
  }
  scroll.append(table);
  const note=link(tr('Provisional · Puntos, DG, GF ↗','Provisional · Points, GD, GF ↗','Provisoire · Points, Diff, BP ↗','Vorläufig · Punkte, TD, T ↗','مؤقت · النقاط ثم الفارق ثم الأهداف ↗'),regulations);
  panel.append(title,scroll,note);
  const plot=make('div',null,'fa-card fa-plot');
  plot.append(make('h2',tr('Rendimiento por partido','Per-match performance','Performance par match','Leistung pro Spiel','الأداء في المباراة')));
  const desc=tr('Goles a favor →  ·  Menos goles en contra ↑','Goals scored →  ·  Fewer conceded ↑','Buts marqués →  ·  Moins encaissés ↑','Tore →  ·  Weniger Gegentore ↑','الأهداف المسجلة →  ·  أهداف أقل مستقبلة ↑');
  plot.append(make('span',desc,'fa-caption'));
  const field=make('div',null,'fa-scatter');
  const max=Math.max(1,...model.teams.flatMap(t=>[t.gf,t.ga]).map(x=>Math.ceil(x||0)));
  const avg=model.average/2;
  field.style.setProperty('--avg',100*avg/max+'%');
  for(let n=0;n<=max;n++){
   const x=make('span',n,'fa-x'),y=make('span',n,'fa-y');
   x.style.left=y.style.top=100*n/max+'%';field.append(x,y);
  }
  const info=make('p',tr('Media de liga','League mean','Moyenne du championnat','Ligamittel','متوسط الدوري')+' · '+num.format(avg));
  info.setAttribute('aria-live','polite');
  const selector=labelled(make('select',null,'fa-plot-select'),tr('Resaltar club','Highlight club','Choisir un club','Verein wählen','اختر نادياً'));
  const mean=info.textContent;
  selector.append(option(mean,''));
  function highlight(id){
   chosen=id;selector.value=id;info.textContent=mean;
   for(const point of field.querySelectorAll('button')){
    const selected=id===point.dataset.clubId;
    point.setAttribute('aria-pressed',String(selected));
    if(selected)info.textContent=point.title;
   }
  }
  selector.onchange=()=>highlight(selector.value);
  for(const t of model.teams.filter(t=>t.played)){
   selector.append(option(t.team,t.id));
   const point=make('button');point.type='button';
   point.style.left=100*t.gf/max+'%';point.style.top=100*t.ga/max+'%';
   point.dataset.clubId=t.id;point.title=t.team+' · '+gf+' '+num.format(t.gf)+' · '+ga+' '+num.format(t.ga);
   point.setAttribute('aria-label',point.title);point.append(crest(t.team));
   point.onclick=point.onfocus=()=>highlight(t.id);
   field.append(point);
  }
  highlight(chosen);
  const caption=make('div',null,'fa-section-head');caption.append(selector,info);
  plot.append(field,caption);
  const agenda=make('div',null,'fa-card fa-calendar');
  const zoneSelect=labelled(make('select'),tr('Zona horaria','Time zone','Fuseau horaire','Zeitzone','المنطقة الزمنية'));
  for(const [id,name] of Object.entries(cities))zoneSelect.append(option(name,id));
  zoneSelect.value=zone;
  const full=view==='calendar';
  const clubSelect=labelled(make('select'),tr('Equipo','Team','Équipe','Team','الفريق'));
  clubSelect.append(option(tr('Todos','All','Tous','Alle','الكل'),''));
  for(const t of model.teams)clubSelect.append(option(t.team,t.id));
  clubSelect.value=filter;
  const intro=make('div',null,'fa-section-head');
  intro.append(make('h2',full?calendar:tr('Próximos partidos','Upcoming matches','Prochains matchs','Nächste Spiele','المباريات المقبلة')),zoneSelect);
  if(full)intro.append(clubSelect);
  const list=make('div');
  const renderList=()=>{
   zone=zoneSelect.value;filter=clubSelect.value;list.replaceChildren();
   const {future,unresolved}=fixtures(model.matches);
   const includes=m=>!full||!filter||[String(m.home_id),String(m.away_id)].includes(filter);
   const row=(m,result)=>{
    const h=clubs[clubIds.indexOf(String(m.home_id))],a=clubs[clubIds.indexOf(String(m.away_id))];
    if(!h||!a)return;
    const line=make('div',null,'fa-fixture');
    const [date,hour]=result?[day(m.date),m.home_goals+'–'+m.away_goals]:m.kickoff_utc?localTime(m.kickoff_utc,zone,lang()):['—','—'];
    line.append(make('span',date),make('b',hour),crest(h),make('span',h),crest(a),make('span',a));
    list.append(line);
   };
   const upcoming=future.filter(includes);
   for(const m of full?upcoming:upcoming.slice(0,3))row(m,false);
   if(!upcoming.length)list.append(make('p',tr('Sin próximos partidos confirmados','No confirmed fixtures','Aucun match confirmé','Keine bestätigten Spiele','لا مباريات مؤكدة')));
   if(!full)return;
   const waiting=unresolved.filter(includes);
   if(waiting.length){
    list.append(make('h3',tr('Pendiente de confirmación','Awaiting confirmation','À confirmer','Bestätigung ausstehend','بانتظار التأكيد')));
    for(const m of waiting)row(m,false);
   }
   list.append(make('h3',tr('Resultados · fecha en India','Results · India date','Résultats · date en Inde','Ergebnisse · Datum in Indien','النتائج · تاريخ الهند')));
   for(const m of model.matches.filter(includes).reverse())row(m,true);
  };
  clubSelect.onchange=zoneSelect.onchange=renderList;renderList();
  agenda.append(intro,list,link('ISL · '+day(scheduleChecked)+' ↗',scheduleSource));
  const grid=make('div',null,'fa-comparison'),side=make('div',null,'fa-side');
  side.append(plot,agenda);grid.append(panel,side);
  if(view==='summary')board.replaceChildren(tabs,stats,grid);
  if(view==='table')board.replaceChildren(tabs,stats,panel);
  if(view==='calendar')board.replaceChildren(tabs,agenda);
  if(view==='stats')board.replaceChildren(tabs,stats,plot);
  for(const el of document.querySelectorAll('main > .panel'))el.hidden=view==='calendar'||view==='table';
  if(view==='stats')host.hidden=true;
 };
 new MutationObserver(update).observe(host,{childList:true,subtree:true});
 window.addEventListener('fa360-language',update);
 update();
 if(!state.data){
  fallback=await loadReports();
  if(!state.data)update();
 }
}
async function loadReports(){
 try{
  const response=await fetch('./data/verified/isl-goal-events-2026-12-22.json');
  if(response.ok)return fromReports(await response.json());
 }catch{/* Existing daily results panel displays errors independently. */}
 return null;
}
if(nav&&!window.FA360LeagueProjectRedirecting){
 document.body.classList.add('fa360-ui',home?'fa-home':teams?'fa-teams':'fa-competition');
 if(home)enableHome();
 else {
  const back=make('a','FOOTBALL ANALYSIS 360°');back.href='./presentacion-csu14.html';
  one('header strong').replaceChildren(back);
  if(teams)import('./isl-team-dashboard.js?v=209e').then(({enableTeams})=>
   enableTeams({make,one,tr,lang,link,option,day,labelled,crest,seasonPicker,loadReports,teamLink}));
  else enableCompetition().catch(()=>one('.fa-board')?.remove());
 }
 const extra=one('fa-language')?.shadowRoot?.querySelector('a');
 if(extra)extra.style.display='none';
 menu();window.addEventListener('fa360-language',menu);
}
