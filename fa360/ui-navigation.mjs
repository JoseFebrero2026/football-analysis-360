// CSU16 / #209. One list for the home cards and the compact navigation.
// Routes point to existing functionality. A destination is not a visual sign-off.
export const languages = Object.freeze(['es','en','fr','de','ar']);
const area = (key, href, labels, details = {}) =>
  Object.freeze({key, href, labels:Object.freeze(labels), details:Object.freeze(details)});
export const islAreas = Object.freeze([
  area('competition','./estadisticas-isl.html',
    ['Competición','Competition','Compétition','Wettbewerb','البطولة']),
  area('teams','./piloto-isl.html#actual',
    ['Equipos','Teams','Équipes','Teams','الفرق'], {
      compare:'./demo-csu5.html#compare', opponent:'./informe-rival-isl.html',
      matches:'./analisis-partidos.html'
    }),
  area('players','./directorio-jugadores.html#islCurrentPlayers',
    ['Jugadores','Players','Joueurs','Spieler','اللاعبون'], {
      compare:'./scouting.html#islCurrentPlayers'
    }),
  area('library','./videoteca-abp.html',
    ['Biblioteca','Library','Bibliothèque','Mediathek','المكتبة'], {
      matches:'./partidos-isl.html?view=full', goals:'./videoteca-abp.html?view=goals',
      room:'./sala-isl.html', reports:'./presentacion-csu14.html#informes-fa360'
    }),
  area('scouting','./scouting.html',
    ['Scouting','Scouting','Recrutement','Scouting','استكشاف المواهب']),
  area('analytics','./analitica-avanzada.html',
    ['Analítica avanzada','Advanced analytics','Analyse avancée','Erweiterte Analyse','التحليلات المتقدمة'])
]);
const analysisLabels = [
  ['Análisis de competición','Competition analysis','Analyse de la compétition','Wettbewerbsanalyse','تحليل البطولة'],
  ['Análisis de equipos','Team analysis','Analyse des équipes','Teamanalyse','تحليل الفرق'],
  ['Análisis de jugadores','Player analysis','Analyse des joueurs','Spieleranalyse','تحليل اللاعبين']
];
export function navigation({league,season,lang='es',home=false,source}={}){
  // Non-ISL projects continue to use league-project-catalog.js.
  if(league!=='IND_1_super-league'||season!=='2026/27')return [];
  const locale=String(lang).toLowerCase().split('-')[0];
  const index=Math.max(0,languages.indexOf(locale));
  return islAreas.map(({key,href,labels},i)=>{
    const params=new URLSearchParams({lang:languages[index]});
    if(key==='library'&&source==='local')params.set('source','local');
    const [file,fragment]=href.split('#');
    return {key, text:(home&&analysisLabels[i]||labels)[index],
      href:file+'?'+params.toString()+(fragment?'#'+fragment:'')};
  });
}
// Mount in the existing labelled nav. An unsupported league leaves its own links intact.
export function mountNavigation(nav,options){
  const items=navigation(options);
  if(!items.length)return false;
  const links=items.map(item=>{
    const a=nav.ownerDocument.createElement('a');
    a.href=item.href;
    a.textContent=item.text;
    a.dataset.area=item.key;
    if(options.home)a.className='fa-card';
    if(options.current===item.key)a.setAttribute('aria-current','page');
    return a;
  });
  nav.classList.toggle('fa-grid',!!options.home);
  nav.classList.toggle('fa-tabs',!options.home);
  nav.replaceChildren(...links);
  return true;
}
