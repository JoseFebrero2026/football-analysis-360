import {logContext} from './isl-review-log.js?v=3';
const mb='https://kolkatafootball.com/indian_super_league_2026-27/isl_mohunbagan_2026-27.html';
const eb='https://www.kolkatafootball.com/indian_super_league_2026-27/isl_eastbengal_2026-27.html';
// The scope of a source is deliberately narrow. A foul, save or cross is not a verified counter.
const evidence={
 '194679-52':['https://www.daijiworld.com/news/newsDisplay?newsID=1337559','rebound','Eid · Bob Jackson'],
 '194689-119':[mb,'crossShot','Dražić → Manvir Singh · Akash Mishra','https://scoretab.in/football/match/17212474'],
 '194638-5':[mb,'keeper','Zeljković → Gurmeet Singh'],
 '194640-50':[mb,'disagreement','Dražić / Mehtab Singh → Figueira','https://promatch24.com/match/1683823/'],
 '194672-8':['https://www.indiansuperleague.com/news/ethyan-and-ajaraie-star-as-northeast-united-fc-cruise-to-3-0-victory-over-punjab-fc','save','Alfred Planas · Gurmeet Singh'],
 '194653-4':['https://keralablastersfc.in/match-report-cfc-vs-kbfc/','tactical','Bhutia · Korou'],
 '194638-92':['https://promatch24.com/match/1683734/','fouled','Pramveer · Miguel Figueira'],
 '194654-118':[mb,'conflict','Ricky Shabong / Muhammad Suhail'],
 '194656-66':['https://khelnow.com/football/indian-football-isl-inter-kashi-vs-fc-goa-player-ratings','fouled','Chiki · Wayne Vaz'],
 '194684-78':[eb,'fouled','Chungnunga · Luka Majcen'],
 '194638-23':[mb,'block','Ajaraie · Alberto Rodríguez'],
 '194676-21':[mb,'block','Erwin · Thoi Singh'],
 '194670-163':[mb,'block','Rashid · Rahul Bheke'],
 '194643-84':[eb,'priorSave','Dani Ramírez · Abdul Kadir']
};
const labels={
 rebound:'Parada y rechace según la crónica. Salida por comprobar|Report describes a save and rebound. Check for a break|Arrêt et rebond selon le compte rendu. Sortie à vérifier|Bericht nennt Parade und Abpraller. Konter prüfen|يذكر التقرير تصدياً وكرة مرتدة. تحقق من الانطلاق',
 unknown:'Falta recibida|Player fouled|Faute subie|Gefoulter Spieler|تعرض لمخالفة',
 goalkeeper:'Falta sobre el portero en campo propio|Goalkeeper fouled in own half|Faute sur le gardien dans son camp|Foul am Torwart in eigener Hälfte|مخالفة على الحارس في نصف ملعبه',
 conflict:'Las fuentes discrepan sobre quién recibió la falta|Sources disagree on the player fouled|Désaccord sur la victime de la faute|Widerspruch zum gefoulten Spieler|اختلاف حول اللاعب المتضرر',
 own:'Falta recibida en campo propio|Fouled in own half|Faute subie dans son camp|Foul in eigener Hälfte erhalten|تعرض لمخالفة في نصف ملعبه',
 opp:'Falta recibida en campo rival|Fouled in attacking half|Faute subie dans le camp adverse|Foul in gegnerischer Hälfte erhalten|تعرض لمخالفة في نصف ملعب الخصم',
 right:'Falta recibida en banda derecha|Fouled on the right wing|Faute subie à droite|Foul rechts erhalten|تعرض لمخالفة في الجهة اليمنى',
 crossShot:'Centro y remate bloqueado · Origen sin verificar|Cross and blocked shot · Origin unverified|Centre et tir contré · Origine à vérifier|Flanke und geblockter Schuss · Ursprung offen|عرضية وتسديدة محجوبة · البداية قيد المراجعة',
 keeper:'Centro al portero · Verificar si retiene|Cross to keeper · Check control|Centre au gardien · Prise à vérifier|Flanke zum Torwart · Ballkontrolle prüfen|عرضية للحارس · تحقق من السيطرة',
 disagreement:'Las fuentes discrepan sobre el último pase del tiro posterior|Sources disagree on the final pass before the later shot|Désaccord sur la dernière passe avant le tir|Quellen widersprechen sich beim letzten Pass|اختلاف حول التمريرة الأخيرة قبل التسديدة',
 save:'Parada documentada · Continuidad por verificar|Save reported · Check continuity|Arrêt signalé · Vérifier la continuité|Parade belegt · Fortsetzung offen|تصدي موثق · تحقق من الاستمرارية',
 tactical:'Falta táctica · Recuperación por verificar|Tactical foul · Turnover unverified|Faute tactique · Récupération à vérifier|Taktisches Foul · Ballgewinn offen|خطأ تكتيكي · الاسترجاع غير مؤكد',
 fouled:'Infractor y jugador que recibe la falta|Offender and player fouled|Auteur et victime de la faute|Foulspieler und gefoulter Spieler|مرتكب المخالفة واللاعب المتضرر',
 block:'Tiro previo y bloqueo|Prior shot and block|Tir précédent et contre|Voriger Schuss und Block|التسديدة السابقة والصد',
 priorSave:'Tiro previo y parada|Prior shot and save|Tir précédent et arrêt|Voriger Schuss und Parade|التسديدة السابقة والتصدي'
};
export function foulDetail(r){
 const pair=logContext[r.key]?.foul;
 if(!pair||r.end[2]!=='Foul'||r.team!==pair[2]||1+Math.floor(r.end[3]/60)!==pair[1])return null;
 const [id,minute,club,player,zone,keeper]=pair;
 const url=id==='kerala'?evidence[r.key][0]:'https://scoretab.in/football/match/'+id;
 return {url,player,zone,club,minute,keeper,label:labels[keeper&&zone==='own'?'goalkeeper':zone],conflict:r.key==='194654-118'};
}
export function report(r){
 const entry=evidence[r.key];
 if(!entry){
  const f=foulDetail(r);
  return f?{url:f.url,scope:'recipient',label:f.label,players:f.player}:null;
 }
 const [url,scope,players,other]=entry;
 return {url,other,scope,players,label:labels[scope]};
}
export function linkedFinish(r){
 return r.key==='194689-119'&&String(r.match)==='194689'&&r.end[0]===119&&r.end[2]==='Cross'&&
  r.end[3]===3793&&r.team==='1874'&&r.end[1]===r.team&&r.next?.[0]===120&&r.next[1]===r.team&&
  r.next[2]==='Blocked Shot'&&r.next[3]===3799;
}
export function reviewContext(r){
 const {restart,delivery,between=[]}=logContext[r.key]||{};
 const gap=r.end[3]-r.previous[3];
 const category=linkedFinish(r)?'finish':r.end[2]==='Cross'?'cross':'foul';
 return {category,restart,delivery,between,gap,short:category==='foul'&&gap>0&&gap<=3,
  after:r.next&&!r.next[5]?r.next[3]-r.end[3]:null,
  setPiece:r.previous[2]==='Corner'||!!restart,
  stopped:between.some(e=>e[2]==='Substitution'),report:report(r)};
}
