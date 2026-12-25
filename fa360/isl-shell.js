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
const names=['Bengaluru FC','Chennaiyin FC','Churchill Brothers','East Bengal FC','FC Goa','Inter Kashi','Kerala Blasters FC','Mohun Bagan Super Giant','Mumbai City FC','NorthEast United FC','Odisha FC','Punjab FC','Sporting Club Delhi'];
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
const nav=home||one('header nav');
const params=new URLSearchParams(location.search);
function menu(){
 mountNavigation(nav,{league,season,lang:lang(),home:!!home,current:home?'':'competition',source:params.get('source')});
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
  const item=make('div');item.title=name;item.append(crest(name),make('span',short[i]));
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
 const [{mountCurrentResults},{leagueOverview}]=await Promise.all([
  import('./isl-current-results-view.js?v=20261210-daily-context'),import('./isl-summary.js')
 ]);
 const {state}=mountCurrentResults(host);
 const update=()=>{
  if(!state.data){board.replaceChildren();return}
  const model=leagueOverview(state.data);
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
  source.href=model.source;source.target='_blank';source.rel='noopener noreferrer';
  const panel=make('div',null,'fa-card fa-standings');
  panel.append(make('h2',tr('Puntos por club','Points by club','Points par club','Punkte pro Verein','النقاط حسب النادي')));
  const table=make('table'),head=table.createTHead().insertRow();
  for(const h of ['#',tr('Club','Club','Club','Verein','النادي'),tr('PJ','P','MJ','Sp','ل'),tr('GF','GF','BP','T','له'),tr('GC','GA','BC','GT','عليه'),tr('Pts','Pts','Pts','Pkt','ن')])head.append(make('th',h));
  const body=table.createTBody();
  for(const t of model.teams){
   const row=body.insertRow();row.insertCell().textContent=t.rank;
   const name=row.insertCell();name.append(crest(t.team),make('span',t.team));
   for(const value of [t.played,t.goals_for,t.goals_against,t.points])row.insertCell().textContent=value;
  }
  panel.append(table);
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
  for(const t of model.teams.filter(t=>t.played)){
   const point=make('button');point.type='button';
   point.style.left=100*t.gf/max+'%';point.style.top=100*t.ga/max+'%';
   point.title=t.team+' · '+num.format(t.gf)+' →  · '+num.format(t.ga)+' ↑';
   point.setAttribute('aria-label',point.title);point.append(crest(t.team));
   point.onclick=point.onfocus=()=>{info.textContent=point.title};
   field.append(point);
  }
  plot.append(field,info);
  const grid=make('div',null,'fa-comparison');grid.append(panel,plot);
  board.replaceChildren(stats,source,grid);
 };
 new MutationObserver(update).observe(host,{childList:true,subtree:true});
 window.addEventListener('fa360-language',update);update();
}
if(nav&&!window.FA360LeagueProjectRedirecting){
 document.body.classList.add('fa360-ui',home?'fa-home':'fa-competition');
 if(home)enableHome();
 else {
  const back=make('a','FOOTBALL ANALYSIS 360°');back.href='./presentacion-csu14.html';
  one('header strong').replaceChildren(back);
  enableCompetition().catch(()=>one('.fa-board')?.remove());
 }
 const extra=one('fa-language')?.shadowRoot?.querySelector('a');
 if(extra)extra.style.display='none';
 menu();window.addEventListener('fa360-language',menu);
}
