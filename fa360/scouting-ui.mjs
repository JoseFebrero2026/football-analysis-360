// CSU16 / #209: use the same area navigation and language event as Competition and Teams.
// This page only changes presentation; it does not mount a second data collection.
import {mountNavigation,languages} from './ui-navigation.mjs?v=209j';

const nav=document.getElementById('scoutingNavigation');
const copy={
  title:['Scouting','Scouting','Recrutement','Scouting','استكشاف المواهب'],
  technical:['Acceso técnico','Technical access','Accès technique','Technischer Zugang','الدخول الفني'],
  description:[
    'Todos los clubes · Filtra, compara y consulta las fuentes.',
    'All clubs · Filter, compare and check the sources.',
    'Tous les clubs · Filtrer, comparer et consulter les sources.',
    'Alle Vereine · Filtern, vergleichen und Quellen prüfen.',
    'جميع الأندية · التصفية والمقارنة ومراجعة المصادر.'
  ],
  season:['Temporada','Season','Saison','Saison','الموسم'],
  examples:['Estudios y ejemplos de FC Goa','FC Goa studies and examples','Études et exemples du FC Goa','Studien und Beispiele des FC Goa','دراسات وأمثلة نادي غوا'],
  otherTools:['Más herramientas','More tools','Autres outils','Weitere Werkzeuge','أدوات إضافية'],
  archive:['Archivo de plantillas y eventos históricos','Squad and historical event archive','Archives des effectifs et des événements historiques','Kader- und historisches Ereignisarchiv','أرشيف التشكيلات والأحداث التاريخية'],
  private:['Trabajo privado del analista e histórico','Private analyst workspace and history','Espace privé de l’analyste et historique','Privater Analysebereich und Archiv','مساحة عمل المحلل الخاصة والأرشيف'],
  method:['Informes y metodología','Reports and methodology','Rapports et méthodologie','Berichte und Methodik','التقارير والمنهجية']
};
const home=['Inicio','Home','Accueil','Start','الرئيسية'];
const aria=['Áreas de análisis','Analysis areas','Espaces d’analyse','Analysebereiche','أقسام التحليل'];
const localize=()=>{
  const lang=document.documentElement.lang.split('-')[0],i=Math.max(0,languages.indexOf(lang));
  mountNavigation(nav,{league:'IND_1_super-league',season:'2026/27',lang,current:'scouting'});
  // The return route remains the historical URL; language preference persists via the existing language control.
  const back=document.createElement('a');
  back.href='./presentacion-csu14.html';
  back.textContent=home[i];
  nav.prepend(back);
  nav.setAttribute('aria-label',aria[i]);
  const extra=document.querySelector('fa-language')?.shadowRoot?.querySelector('a');
  if(extra)extra.style.display='none';
  for(const node of document.querySelectorAll('[data-scout-label]')){
    node.setAttribute('data-no-i18n','');
    node.textContent=copy[node.dataset.scoutLabel][i];
  }
};
localize();
window.addEventListener('fa360-language',localize);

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
