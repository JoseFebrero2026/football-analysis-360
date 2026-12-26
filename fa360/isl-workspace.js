// One ISL menu. Context lives in the route so a fresh visit can start with all clubs.
import {mountNavigation,languages} from './ui-navigation.mjs?v=210a';
import {clubs,clubIds,pilotName} from './isl-summary.js?v=209d';
const league='IND_1_super-league',season='2026/27';
const areaNames={'estadisticas-isl':'competition','piloto-isl':'teams','directorio-jugadores':'players',
 'videoteca-abp':'library',scouting:'scouting','analitica-avanzada':'analytics'};
const norm=x=>String(x||'').trim().toLowerCase();
export function clubIndex(value){
 return clubs.findIndex((name,i)=>clubIds[i]===value||[name,pilotName(name)].some(n=>norm(n)===norm(value)));
}
export function areaRoute(href,key,context){
 const [file,hash]=href.split('#'),[path,search]=file.split('?'),p=new URLSearchParams(search);
 const {index,range,day}=context;
 p.set('league',league);p.set('season',season);
 if(index>=0&&index<clubs.length){
  const name=clubs[index];
  p.set('clubId',clubIds[index]);
  if(key==='teams')p.set('team',pilotName(name));
  if(key==='players'||key==='scouting')p.set('squad',name);
  if(key==='library')p.set('team',name);
  if(/^\d{4}-\d\d-\d\d$/.test(day||''))p.set('matchDate',day);
  if(['1','3','5'].includes(range)){
   p.set('range',range);
   if(key==='library')p.set('scope','last'+range);
  }
 }
 return path+'?'+p+(hash?'#'+hash:'');
}
const language=()=>document.documentElement.lang.split('-')[0];
const t=(...labels)=>labels[languages.indexOf(language())]||labels[0];
function make(tag,cls,content){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(content)el.textContent=content;
 return el;
}
function mount(){
 const area=areaNames[location.pathname.split('/').pop().replace(/\.html$/,'')];
 const header=document.querySelector('body > header'),q=new URLSearchParams(location.search);
 if(!area||!header||window.FA360LeagueProjectRedirecting||q.get('league')&&q.get('league')!==league||q.get('season')&&q.get('season')!==season)return;
 const doc=document.body;
 doc.classList.add('fa360-ui','fa-'+area);
 const old=header.querySelector('nav'),tools=make('div','fa-tools');
 if(area==='library'||area==='analytics'){
  for(const a of [...old.querySelectorAll('a')])tools.append(a);
  if(area==='analytics'){
   const main=document.querySelector('main');
   main.prepend(header.querySelector('h1'),header.querySelector('p'));
  }
 }
 if(area==='players'||area==='scouting'){
  const main=document.querySelector('main'),current=document.querySelector('#islCurrentPlayers');
  const archive=main.querySelector('.hero');
  archive.id='fa-archive';
  main.prepend(current);
  const compare=make('a');compare.href='#fa-comparison';
  const history=make('a');history.href='#fa-archive';
  const video=make('a');
  tools.append(compare,history,video);
  const action=old.querySelector('a[href*="estudio-individual"]');
  if(action)tools.append(action);
  const updateTools=()=>{
   compare.textContent=t('Comparar jugadores','Compare players','Comparer les joueurs','Spielervergleich','مقارنة اللاعبين');
   history.textContent=area==='players'?t('Directorio histórico','Historical directory','Annuaire historique','Historisches Verzeichnis','السجل التاريخي'):
    t('Estudios e informes','Studies and reports','Études et rapports','Studien und Berichte','دراسات وتقارير');
   video.textContent=t('Vídeo','Video','Vidéo','Video','فيديو');
   video.href=nav.querySelector('[data-area=library]').href;
  };
  tools.update=updateTools;
 }
 const nav=make('nav'),top=make('div','fa-identity'),brand=make('a','fa-logo'),logo=make('img');
 logo.src='./Logo de análisis futbolístico 360°.png';logo.alt='FOOTBALL ANALYSIS 360°';
 logo.onerror=()=>brand.textContent=logo.alt;brand.append(logo);brand.dir='ltr';
 const title=make('strong','fa-section-name'),technical=make('a','fa-tech');
 technical.href='./index.html';
 const competition=make('select','fa-competition-select'),year=make('select','fa-year');
 competition.add(new Option('Indian Super League',league));competition.add(new Option('Libya · Premier League','LBY_1_premier-league'));
 competition.onchange=()=>{
  if(competition.value===league)return;
  competition.value=league;
  location.assign('./liga-libia.html?lang='+language()+(['players','scouting'].includes(area)?'#jugadores':'#equipos'));
 };
 year.add(new Option(season,season));year.add(new Option('2021/22','2021/22'));
 year.onchange=()=>{
  if(year.value===season)return;
  const params=new URLSearchParams({league,season:year.value,lang:language(),from:'csu14-demo'});
  year.value=season;location.assign('./warehouse-season.html?'+params);
 };
 top.append(brand,title,competition,year,technical);
 for(const element of [top,nav])element.setAttribute('data-no-i18n','');
 header.classList.add('fa-workspace');header.replaceChildren(top,nav);
 if(tools.children.length)header.append(tools);
 const extra=document.querySelector('fa-language')?.shadowRoot?.querySelector('a');
 if(extra)extra.style.display='none';
 const project=document.querySelector('#ligas-proyecto');
 if(project)project.classList.add('fa-project-inline');
 const context={index:clubIndex(q.get('clubId')||q.get('team')||q.get('squad')),range:q.get('range')||'all',day:q.get('matchDate')};
 function render(){
  const lang=language();
  mountNavigation(nav,{league,season,lang,current:area});
  nav.setAttribute('aria-label',t('Áreas de análisis','Analysis areas','Espaces d’analyse','Analysebereiche','أقسام التحليل'));
  brand.href='./presentacion-csu14.html?lang='+lang;
  title.textContent=nav.querySelector('[aria-current]').textContent;
  technical.textContent=t('Acceso técnico','Technical access','Accès technique','Technischer Zugang','الدخول الفني');
  competition.setAttribute('aria-label',t('Competición','Competition','Compétition','Wettbewerb','البطولة'));
  year.setAttribute('aria-label',t('Temporada','Season','Saison','Saison','الموسم'));
  for(const a of nav.children){
   const key=a.dataset.area;
   const url=new URL(areaRoute(a.getAttribute('href'),key,context),location.href);
   if(['players','scouting'].includes(key)&&['players','scouting'].includes(area)){
    const p=new URLSearchParams(location.search);
    for(const k of ['compare','basis','metric'])if(p.has(k))url.searchParams.set(k,p.get(k));
   }
   a.href=url;
  }
  tools.update?.();
 }
 function sync({index,range,day}){
  if(context.index!==index)context.day=null;
  context.index=index;
  if(range!==undefined)context.range=range;
  if(day!==undefined)context.day=day;
  render();
 }
 window.addEventListener('fa360-context',e=>{
  const d=e.detail;
  sync({...d,index:d.index??clubIndex(d.name)});
 });
 window.addEventListener('fa360-language',render);
 render();
}
if(typeof document!=='undefined')mount();
