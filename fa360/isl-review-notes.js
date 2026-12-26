// A single observation per ISL action, shared by both perspectives, never part of team statistics.
import {observationKey,resetVerdictForViewingChange,verifiedLocalVerdict} from './isl-review-state.js?v=1';
const questions={
 viewing:['Material visto|Footage reviewed|Images consultées|Gesichtetes Material|المادة المشاهدة',{
  stills:'Fotogramas sueltos|Stills only|Images isolées|Einzelbilder|صور منفصلة',
  ad:'Interrupción por publicidad|Ad interruption|Coupure publicitaire|Werbeunterbrechung|انقطاع بسبب إعلان',
  buffer:'Reproducción bloqueada|Playback stalled|Lecture bloquée|Wiedergabe stockt|توقف التشغيل',
  partial:'Fragmento de vídeo|Partial video|Extrait vidéo|Videoausschnitt|جزء من الفيديو',
  full:'Secuencia completa|Full sequence|Séquence complète|Ganze Szene|لقطة كاملة'}],
 control:['Control del balón|Ball control|Maîtrise du ballon|Ballkontrolle|السيطرة على الكرة',{
  duel:'Disputa sin control|Contested, no control|Duel sans contrôle|Zweikampf ohne Kontrolle|صراع دون سيطرة',
  keeper:'Control del portero|Keeper control|Contrôle du gardien|Torwartkontrolle|سيطرة الحارس',
  outfield:'Control de jugador de campo|Outfield control|Contrôle d’un joueur de champ|Feldspieler kontrolliert|سيطرة لاعب ميداني'}],
 outlet:['Primera acción|First action|Première action|Erste Aktion|أول إجراء',{
  carry:'Conducción hacia delante|Forward carry|Conduite vers l’avant|Ballvortrag|تقدم بالكرة',
  pass:'Pase hacia delante|Forward pass|Passe vers l’avant|Vorwärtspass|تمريرة للأمام',
  hold:'Conservación|Retention|Conservation|Ballsicherung|احتفاظ',
  stopped:'Interrupción sin salida|Stopped before release|Arrêt avant la relance|Vor Aufbau unterbrochen|توقف قبل الانطلاق'}],
 outcome:['Desenlace|Outcome|Issue|Ausgang|النهاية',{
  stopped:'Juego interrumpido|Play stopped|Jeu interrompu|Unterbrechung|توقف اللعب',
  lost:'Pérdida|Turnover|Perte de balle|Ballverlust|فقدان الكرة',
  kept:'Posesión mantenida|Possession retained|Ballon conservé|Ball gehalten|استمرار الاستحواذ',
  shot:'Remate|Shot|Tir|Abschluss|تسديدة',
  unclear:'Fuera de plano o corte|Off camera or cut|Hors champ ou coupure|Nicht im Bild oder Schnitt|خارج الصورة أو انقطاع'}],
 response:['Reacción del rival|Opponent response|Réaction adverse|Gegnerreaktion|رد فعل الخصم',{
  press:'Presión tras pérdida|Counterpress|Contre-pressing|Gegenpressing|ضغط عكسي',
  retreat:'Repliegue|Recovery run|Repli|Rückzug|تراجع',
  foul:'Falta para frenar el avance|Break stopped by foul|Progression coupée par une faute|Vorstoß durch Foul gestoppt|إيقاف التقدم بمخالفة',
  none:'Sin reacción visible|No visible response|Pas de réaction visible|Keine erkennbare Reaktion|لا رد فعل ظاهر'}]
};
export function reviewExport(rows,state,read){
 const events=[];
 for(const r of rows){
  const stateValue=state(r);
  if(stateValue==='finish')continue;
  const notes=read(r);
  const verdict=verifiedLocalVerdict(stateValue,notes.viewing);
  if(verdict==='pending'&&!Object.keys(notes).length)continue;
  events.push({id:r.key,match:r.match,matchSeconds:r.end[3],candidateTeam:r.team,opponent:r.team===r.home?r.away:r.home,
   verdict,notes});
 }
 return {competition:'ISL',season:'2026/27',version:1,source:'local-review',events};
}
export function setupNotes(t){
 const panel=document.querySelector('#observations'),saved=panel.querySelector('#saved');
 const key=observationKey,controls={};
 let current;
 const read=r=>{
  const data=JSON.parse(localStorage.getItem(key(r))||'{}')||{};
  const notes={};
  for(const [name,[,choices]] of Object.entries(questions)){
   if(Object.hasOwn(choices,data[name]))notes[name]=data[name];
  }
  return notes;
 };
 const error=()=>t('Almacenamiento local no disponible|Local storage unavailable|Stockage local indisponible|Lokaler Speicher nicht verfügbar|التخزين المحلي غير متاح');
 function show(r,resolved){
  current=r;panel.hidden=resolved;saved.textContent='';
  let notes={};
  try{notes=read(r)}catch{saved.textContent=error()}
  for(const [name,input] of Object.entries(controls))input.value=notes[name]||'';
  panel.querySelector('legend').textContent=t('Observación local|Local observation|Observation locale|Lokale Beobachtung|ملاحظة محلية')+' · '+r.clubs[r.team];
 }
 for(const [name,[title,choices]] of Object.entries(questions)){
  const label=document.createElement('label'),input=document.createElement('select');
  controls[name]=input;input.id=name;label.textContent=t(title);
  input.add(new Option(t('Por comprobar|To check|À vérifier|Zu prüfen|للمراجعة'),''));
  for(const [value,text] of Object.entries(choices))input.add(new Option(t(text),value));
  label.append(input);panel.querySelector('#choices').append(label);
  input.onchange=()=>{
   if(panel.hidden)return;
   try{
    const notes=read(current);
    if(name==='viewing')resetVerdictForViewingChange(current,input.value);
    if(input.value)notes[name]=input.value;else delete notes[name];
    if(Object.keys(notes).length)localStorage.setItem(key(current),JSON.stringify(notes));
    else localStorage.removeItem(key(current));
    saved.textContent=t('Guardado en este dispositivo|Saved on this device|Enregistré ici|Lokal gespeichert|محفوظ على هذا الجهاز');
   }catch{show(current,false);saved.textContent=error()}
  };
 }
 document.querySelector('#export').textContent=t('Exportar mis revisiones · JSON|Export my reviews · JSON|Exporter mes analyses · JSON|Meine Prüfungen exportieren · JSON|تصدير مراجعاتي · JSON');
 function download(rows,state){
  let report;
  const notice=document.querySelector('#notice');
  try{report=reviewExport(rows,state,read)}catch{notice.textContent=error();return}
  if(!report.events.length){
   notice.textContent=t('Sin anotaciones locales|No local reviews|Aucune annotation locale|Keine lokalen Einträge|لا توجد مراجعات محلية');return;
  }
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  link.download='FA360-ISL-2026-27.json';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 function viewing(r){
  try{return read(r).viewing}catch{return undefined}
 }
 return {show,key,download,viewing};
}
