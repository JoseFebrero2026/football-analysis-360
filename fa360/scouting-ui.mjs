// CSU16 / #209: scoped presentation only on top of the authoritative shared workspace.
// The common header/navigation/context and the data component are owned by their shared modules.
import {languages} from './ui-navigation.mjs?v=210a';
const copy={
  examples:['Estudios y ejemplos de FC Goa','FC Goa studies and examples','Études et exemples du FC Goa','Studien und Beispiele des FC Goa','دراسات وأمثلة نادي غوا'],
  otherTools:['Más herramientas','More tools','Autres outils','Weitere Werkzeuge','أدوات إضافية'],
  archive:['Archivo de plantillas y eventos históricos','Squad and historical event archive','Archives des effectifs et des événements historiques','Kader- und historisches Ereignisarchiv','أرشيف التشكيلات والأحداث التاريخية'],
  private:['Trabajo privado del analista e histórico','Private analyst workspace and history','Espace privé de l’analyste et historique','Privater Analysebereich und Archiv','مساحة عمل المحلل الخاصة والأرشيف'],
  method:['Informes y metodología','Reports and methodology','Rapports et méthodologie','Berichte und Methodik','التقارير والمنهجية']
};
const currentCopy={
  '.icp-eyebrow':['ISL 2026/27 · RENDIMIENTO INDIVIDUAL','ISL 2026/27 · INDIVIDUAL PERFORMANCE','ISL 2026/27 · PERFORMANCE INDIVIDUELLE','ISL 2026/27 · INDIVIDUELLE LEISTUNG','الدوري الهندي 2026/27 · الأداء الفردي'],
  'h2':['Estadísticas de jugadores','Player statistics','Statistiques des joueurs','Spielerstatistiken','إحصاءات اللاعبين'],
  '.icp-note':['Explora cifras de la temporada y compara entre dos y cinco jugadores con su cobertura visible.','Explore season figures and compare two to five players with their coverage shown.','Explorez les chiffres de la saison et comparez deux à cinq joueurs avec leur couverture visible.','Saisonwerte erkunden und zwei bis fünf Spieler mit sichtbarer Datenabdeckung vergleichen.','استعرض أرقام الموسم وقارن بين لاعبين وخمسة لاعبين مع عرض تغطية البيانات.']
};
const playerFilters={
  metric:['Métrica','Metric','Métrique','Kennzahl','المقياس'],
  basis:['Mostrar cifras','Show figures','Afficher les chiffres','Werte anzeigen','عرض الأرقام'],
  club:['Club','Club','Club','Verein','النادي'],
  query:['Jugador / ID','Player / ID','Joueur / ID','Spieler / ID','اللاعب / المعرّف'],
  position:['Posición documentada','Documented position','Poste documenté','Dokumentierte Position','المركز الموثق'],
  order:['Orden','Sort','Tri','Sortierung','الترتيب']
};
const queryHint=['Nombre o ID oficial','Name or official ID','Nom ou ID officiel','Name oder offizielle ID','الاسم أو المعرّف الرسمي'];
const playerHost=document.getElementById('islCurrentPlayers');
function localizePlayerHeading(){
  const lang=document.documentElement.lang.split('-')[0],i=Math.max(0,languages.indexOf(lang));
  for(const [selector,labels] of Object.entries(currentCopy)){
    const node=playerHost.querySelector('.icp-heading '+selector);
    if(!node)continue;
    node.setAttribute('data-no-i18n','');
    node.textContent=labels[i];
  }
  for(const [key,labels] of Object.entries(playerFilters)){
    const control=playerHost.querySelector('#icp-'+key);
    const label=control?.parentElement;
    if(label?.firstChild?.nodeType===Node.TEXT_NODE)label.firstChild.data=labels[i];
    if(key==='query'&&control)control.placeholder=queryHint[i];
  }
}
const localize=()=>{
  const lang=document.documentElement.lang.split('-')[0],i=Math.max(0,languages.indexOf(lang));
  localizePlayerHeading();
  for(const node of document.querySelectorAll('[data-scout-label]')){
    node.setAttribute('data-no-i18n','');
    node.textContent=copy[node.dataset.scoutLabel][i];
  }
};
localize();
window.addEventListener('fa360-language',localize);

// Keep the same controls and the same data component. Metadata is still immediately
// under the selected metric and source, but no longer blocks the initial filters.
function arrangePlayerControls(){
  const dates=playerHost.querySelector('.icp-dates'),coverage=playerHost.querySelector('.icp-coverage');
  if(!dates||!coverage)return false;
  coverage.after(dates);
  localizePlayerHeading();
  return true;
}
if(!arrangePlayerControls()){
  const observe=new MutationObserver(()=>{
    if(arrangePlayerControls())observe.disconnect();
  });
  observe.observe(playerHost,{childList:true});
}

// Existing navigation links to the historical comparison must remain functional,
// even though that workspace starts collapsed for the league-default visit.
function openDetailsFromHash(){
  if(!location.hash)return;
  let id;
  try{id=decodeURIComponent(location.hash.slice(1))}catch{return}
  const target=document.getElementById(id);
  if(!target)return;
  for(let node=target;node;node=node.parentElement){
    if(node.tagName==='DETAILS')node.open=true;
  }
}
openDetailsFromHash();
window.addEventListener('hashchange',openDetailsFromHash);
