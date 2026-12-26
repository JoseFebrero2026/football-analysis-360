import {localTarget,originSeconds} from './isl-review-local.js?v=2';
import {alternatives} from './isl-review-editions.js?v=2';
import {narration} from './isl-review-narration.js?v=3';
import {preview,broadcast,missingClock} from './isl-review-previews.js?v=3';
import {reviewContext,linkedFinish,foulDetail} from './isl-review-evidence.js?v=4';
import {setupNotes} from './isl-review-notes.js?v=4';
import {canDecide,readLocalVerdict,writeLocalVerdict,reviewStorageChanged} from './isl-review-state.js?v=1';
import {reviewPitch} from './isl-review-pitch.js?v=1';
import {initialSource,protectSource} from './isl-video-source.js?v=20261225s';
// Standalone local workstation. No third-party player or stored media.
const $=s=>document.querySelector(s);
const query=new URLSearchParams(location.search);
const lang=['es','en','fr','de','ar'],i=Math.max(0,lang.indexOf((query.get('lang')||'es').split('-')[0]));
document.documentElement.lang=lang[i];
document.documentElement.dir=i===4?'rtl':'ltr';
const t=s=>s.split('|')[i];
const label=(id,s)=>$(id).textContent=t(s);
const time=sec=>[Math.floor(sec/60),Math.floor(sec%60)].map(n=>String(n).padStart(2,'0')).join(':');
const stamp=s=>[Math.floor(s/3600),time(s%3600)].join(':');
const kind={
 'Substitution':'Sustitución|Substitution|Remplacement|Wechsel|تبديل',
 'Yellow Card':'Amarilla|Yellow card|Carton jaune|Gelbe Karte|بطاقة صفراء',
 Corner:'Córner|Corner|Corner|Ecke|ركنية',Cross:'Centro|Cross|Centre|Flanke|عرضية',
 Foul:'Falta|Foul|Faute|Foul|مخالفة','Free Kick':'Tiro libre|Free kick|Coup franc|Freistoß|ركلة حرة',
 'Goal Kick':'Saque de meta|Goal kick|Six mètres|Abstoß|ركلة مرمى',
 'Throw-In':'Saque de banda|Throw-in|Touche|Einwurf|رمية تماس',
 'On Target':'A puerta|On target|Tir cadré|Aufs Tor|على المرمى',
 'Off Target':'Fuera|Off target|Non cadré|Daneben|خارج المرمى',
 'Blocked Shot':'Remate bloqueado|Blocked shot|Tir contré|Geblockt|تسديدة محجوبة',
 Offside:'Fuera de juego|Offside|Hors jeu|Abseits|تسلل'
};
const filter=$('#filter'),game=$('#game'),event=$('#event'),review=$('#review'),file=$('#file'),v=$('video');
const notice=$('#notice'),same=$('#same'),seek=$('#seek'),play=$('#play'),slow=$('#slow'),mark=$('#start');
const club=$('#club'),phase=$('#phase');
const teamTitle='Equipo|Team|Équipe|Team|الفريق',phaseTitle='Fase|Phase|Phase|Phase|المرحلة';
club.setAttribute('aria-label',t(teamTitle));phase.setAttribute('aria-label',t(phaseTitle));
const phases={all:'Ambas fases|Both phases|Les deux phases|Beide Phasen|المرحلتان',
 attack:'Ofensiva|Attack|Offensive|Offensiv|هجومية',defend:'Defensiva|Defence|Défensive|Defensiv|دفاعية'};
function inScope(r){
 return club.value==='all'||(Object.hasOwn(r.clubs,club.value)&&
  (phase.value==='all'||(phase.value==='attack')===(r.team===club.value)));
}
function state(r){
 if(linkedFinish(r))return 'finish';
 return readLocalVerdict(r);
}
const observations=setupNotes(t);
const filters={
 all:['Todas|All|Toutes|Alle|الكل',()=>true],
 priority:['Salidas prioritarias por verificar|Priority breaks to check|Contres prioritaires à vérifier|Vorrangig zu prüfende Konter|هجمات ذات أولوية للمراجعة',r=>narration(r)?.priority&&state(r)==='pending'],
 narrated:['Con referencia de narración|Commentary cues|Repères du commentaire|Kommentarmarken|علامات التعليق',r=>!!narration(r)],
 cross:['Centros por verificar|Crosses to check|Centres à vérifier|Flanken prüfen|عرضيات للمراجعة',r=>reviewContext(r).category==='cross'],
 finish:['Centro con remate|Cross with shot|Centre avec tir|Flanke mit Abschluss|عرضية وتسديدة',linkedFinish],
 press:['Con referencia escrita|Written evidence|Source écrite|Schriftliche Quelle|مرجع مكتوب',r=>!!reviewContext(r).report],
 handball:['Manos|Handballs|Mains|Handspiele|لمسات يد',r=>reviewContext(r).report?.scope==='handball'],
 keeper:['Faltas sobre porteros|Goalkeeper fouls suffered|Fautes sur gardien|Fouls am Torwart|مخالفات على الحراس',r=>{const f=foulDetail(r);return f?.keeper&&!f.conflict}],
 recipient:['Quién recibe la falta|Player fouled|Joueur touché|Gefoulter Spieler|اللاعب المتضرر',r=>{const f=foulDetail(r);return f&&!f.conflict}],
 short:['Falta a 1–3 s|Foul within 1–3 s|Faute à 1–3 s|Foul nach 1–3 s|مخالفة بعد ١–٣ ث',r=>reviewContext(r).short],
 set:['Reanudación previa|Previous restart|Reprise précédente|Voriger Standard|استئناف سابق',r=>reviewContext(r).setPiece],
 subs:['Cambio intermedio|Substitution in between|Changement intermédiaire|Wechsel dazwischen|تبديل بين الإجراءين',r=>reviewContext(r).stopped],
 foul:['Faltas|Fouls|Fautes|Fouls|مخالفات',r=>r.end[2]==='Foul'],
 yellow:['Amarillas|Yellow cards|Cartons jaunes|Gelbe Karten|إنذارات',r=>r.yellow!=null],
 restart:['Tiro libre posterior|Free kick next|Coup franc suivant|Freistoß danach|ركلة حرة تالية',r=>r.next?.[2]==='Free Kick'],
 cue:['Con referencia de vídeo|Video reference|Repère vidéo|Videomarke|مرجع الفيديو',r=>!!r.cue],
 anchor:['Buscar desde otro córner|Search from earlier corner|Depuis un autre corner|Ab früherer Ecke|البحث من ركنية سابقة',r=>!!r.anchor],
 manual:['Buscar en el partido completo|Search full match|Rechercher dans le match entier|Im ganzen Spiel suchen|بحث في المباراة كاملة',r=>!r.cue&&!r.anchor&&!linkedFinish(r)],
 stills:['Con fotogramas parciales|Preview stills|Aperçus partiels|Vorschaubilder|صور جزئية',r=>!!preview(r)],
 interrupted:['Interrumpidas por anuncios o bloqueo|Ads or stalls|Publicité ou blocage|Werbung oder Störung|إعلان أو توقف',r=>['ad','buffer'].includes(observations.viewing(r))],
 open:['Pendientes|Pending|En attente|Offen|قيد المراجعة',r=>state(r)==='pending']
};
label('#title','Transiciones · Revisión de jugadas|Transitions · Event review|Transitions · Revue des actions|Umschalten · Szenenprüfung|مراجعة التحولات');
label('#offline','Vídeo local sin anuncios del reproductor|Local video without player ads|Vidéo locale sans publicité du lecteur|Lokales Video ohne Player-Werbung|فيديو محلي دون إعلانات المشغل');
label('#hint','Abre una grabación autorizada. El archivo se queda en tu dispositivo.|Open an authorised recording. It stays on this device.|Ouvrez une vidéo autorisée. Elle reste sur cet appareil.|Autorisierte Aufnahme öffnen. Sie bleibt auf diesem Gerät.|افتح تسجيلاً مصرحاً به. يبقى الملف على جهازك.');
label('#open span','Abrir vídeo|Open video|Ouvrir|Video öffnen|فتح فيديو');
label('#remove','Cerrar|Close|Fermer|Schließen|إغلاق');
label('#stop','Marcar fin|Mark end|Marquer la fin|Ende setzen|تحديد النهاية');
label('#reopen','Mostrar enlace de nuevo|Show link again|Réafficher le lien|Link erneut anzeigen|إظهار الرابط مجددا');
label('#guideTitle','Un partido, una pestaña|One tab per match|Un onglet par match|Ein Tab pro Spiel|علامة تبويب لكل مباراة');
label('#guideHelp','Mantén abierta la emisión. Elige aquí la jugada y mueve la barra de YouTube al tiempo orientativo indicado en negrita.|Keep the broadcast open. Pick a play here and move the YouTube slider to the approximate time in bold.|Gardez la diffusion ouverte. Choisissez une action et avancez sur YouTube au temps indicatif en gras.|Übertragung geöffnet lassen. Szene wählen und in YouTube zur fett markierten ungefähren Zeit springen.|أبق البث مفتوحًا واختر اللقطة هنا ثم حرك شريط يوتيوب إلى الوقت التقريبي بالخط العريض.');
label('#start','Marcar inicio|Mark start|Début|Start setzen|تحديد البداية');
label('#play','Ver hasta 30 s|Play up to 30 s|Lire 30 s maxi|Bis 30 s|عرض حتى 30 ث');
label('#reference span','Es la misma emisión completa|Same full broadcast|Même diffusion intégrale|Dieselbe vollständige Übertragung|نفس البث الكامل');
label('#seek','Ir a la referencia|Go to cue|Aller au repère|Zur Marke|الانتقال للمرجع');
label('#clock','Reloj del partido · Acta ISL|Match clock · ISL feed|Temps de jeu · ISL|Spielzeit · ISL|توقيت المباراة · ISL');
label('#reviewLabel','¿Hubo transición sin remate?|Transition without a shot?|Transition sans tir ?|Umschalten ohne Abschluss?|تحول دون تسديدة؟');
for(const [id,s] of Object.entries({filter:'Filtro|Filter|Filtre|Filter|تصفية',game:'Partido|Match|Match|Spiel|مباراة',event:'Jugada|Event|Action|Aktion|لقطة',back:'Anterior|Previous|Précédente|Zurück|السابق',forward:'Siguiente|Next|Suivante|Weiter|التالي'}))
 $('#'+id).setAttribute('aria-label',t(s));
for(const [id,s] of Object.entries({pending:'Pendiente|Pending|En attente|Offen|قيد المراجعة',yes:'Sí, confirmada|Yes, confirmed|Oui, confirmée|Ja, bestätigt|نعم، مؤكدة',no:'No, descartada|No, dismissed|Non, écartée|Nein, ausgeschlossen|لا، مستبعدة'}))
 review.add(new Option(t(s),id));

let rows=[],current,url,begin=null,limit=null,cut=null,timer;
const aligned=$('#aligned'),offset=$('#offset'),jump=$('#localJump');
const localLabels={
 commentary:'Ver fragmento de narración|Play commentary window|Lire le passage commenté|Kommentarausschnitt abspielen|عرض مقطع التعليق',
 previous:'Ver acción anterior|Play preceding action|Voir l’action précédente|Vorige Aktion ansehen|عرض اللقطة السابقة',
 still:'Ir a la vista previa|Jump to preview time|Aller au repère visuel|Zur Vorschaumarke|الانتقال إلى وقت المعاينة'
};
label('#offsetLabel','Inicio del archivo en la emisión (h:mm:ss)|File start in broadcast (h:mm:ss)|Début du fichier dans la diffusion (h:mm:ss)|Dateibeginn in der Übertragung (h:mm:ss)|بداية الملف في البث (h:mm:ss)');
function mapping(){
 const origin=originSeconds(offset.value);
 return aligned.checked&&url?localTarget(current,current.edition,origin,v.duration):null;
}
function showLocal(){
 $('#localPanel').hidden=!url;
 $('#mapping').hidden=!aligned.checked;
 // A fragment must never inherit the absolute seek of a complete recording.
 same.disabled=aligned.checked;
 if(!url)return;
 $('#confirmFeed').textContent=t('Mi archivo usa esta emisión en inglés, completa o recortada|My file uses this English feed, full or excerpt|Mon fichier reprend cette diffusion anglaise, complète ou partielle|Meine Datei stammt aus dieser englischen Übertragung, vollständig oder als Ausschnitt|ملفي من هذا البث الإنجليزي كاملاً أو مقطعاً')+' · '+current.edition;
 const target=mapping(),invalid=originSeconds(offset.value)===null;
 offset.setAttribute('aria-invalid',String(invalid));
 jump.disabled=!target;
 jump.textContent=target?t(localLabels[target.kind]):t('Ir a la jugada|Go to action|Voir l’action|Zur Szene|الانتقال إلى اللقطة');
 $('#localTimes').textContent=target?'≈ '+stamp(target.start)+(target.end===undefined?'':' – '+stamp(target.end)):'';
 $('#localHelp').textContent=t(invalid?'Introduce h:mm:ss, por ejemplo 0:20:00.|Enter h:mm:ss, e.g. 0:20:00.|Saisir h:mm:ss, ex. 0:20:00.|h:mm:ss eingeben, z. B. 0:20:00.|أدخل h:mm:ss مثل 0:20:00.':
  !target?'Sin referencia utilizable en este archivo. Revisa el inicio o marca el corte a mano.|No usable cue in this file. Check the start or mark manually.|Repère indisponible. Vérifiez le début ou marquez manuellement.|Keine passende Marke. Start prüfen oder manuell markieren.|لا توجد علامة متاحة. تحقق من البداية أو حدد يدوياً.':
  'Tiempo orientativo en el archivo. Comprueba la jugada completa antes de decidir.|Approximate file time. Watch the entire play before deciding.|Temps indicatif du fichier. Vérifiez toute l’action avant de décider.|Ungefähre Dateizeit. Vor der Entscheidung die ganze Szene prüfen.|وقت تقريبي في الملف. راجع اللقطة كاملة قبل القرار.');
}
aligned.onchange=()=>{same.checked=false;reset();controls()};
offset.oninput=()=>{reset();controls()};
jump.onclick=()=>{
 const target=mapping();
 if(!target)return;
 reset();
 if(target.end===undefined){v.currentTime=target.start;return}
 begin=target.start;cut=target.end;play.disabled=false;
 notice.textContent=stamp(begin)+' – '+stamp(cut);
 play.click();
};
function reset(){
 clearTimeout(timer);limit=null;begin=cut=null;$('#stop').disabled=true;v.pause();play.disabled=true;notice.textContent='';
}
function release(){
 reset();aligned.checked=false;offset.value='0:00:00';same.checked=false;seek.disabled=mark.disabled=slow.disabled=$('#remove').disabled=true;
 v.removeAttribute('src');v.load();v.hidden=true;$('#empty').hidden=false;
 if(url)URL.revokeObjectURL(url);
 url=null;file.value='';slow.textContent='½ ×';showLocal();
}
function controls(){
 const loaded=!!url&&Number.isFinite(v.duration)&&v.duration>0;
 showLocal();
 mark.disabled=slow.disabled=!loaded;
 seek.disabled=!(loaded&&!aligned.checked&&same.checked&&(current?.cue?current.cue.times[1]<=v.duration:current?.anchor?.start<v.duration));
}
function enforce(){
 clearTimeout(timer);
 if(limit==null)return;
 if(v.currentTime>=limit){
  const end=limit;limit=null;v.pause();v.currentTime=end;
 }else if(!v.paused&&!v.seeking)timer=setTimeout(enforce,Math.max(25,1000*(limit-v.currentTime)/v.playbackRate));
}
for(const name of ['playing','pause','timeupdate','ratechange','seeked'])v.addEventListener(name,enforce);
v.onended=()=>{limit=null;clearTimeout(timer)};
v.onloadedmetadata=controls;
v.onerror=()=>{if(url){release();notice.textContent=t('Archivo no compatible|Unsupported file|Format incompatible|Format nicht unterstützt|ملف غير مدعوم')}};
file.onchange=()=>{
 const media=file.files[0];if(!media)return;
 release();url=URL.createObjectURL(media);v.src=url;v.hidden=false;$('#empty').hidden=true;
 $('#remove').disabled=false;
};
$('#remove').onclick=release;
window.addEventListener('pagehide',release);
same.onchange=controls;
seek.onclick=()=>{if(!seek.disabled){reset();v.currentTime=current.cue?.times[0]??current.anchor.start}};
slow.onclick=()=>{v.playbackRate=v.playbackRate===1 ? 0.5 : 1;slow.textContent=v.playbackRate===1?'½ ×':'1 ×'};
mark.onclick=()=>{
 reset();begin=v.currentTime;
 $('#stop').disabled=play.disabled=begin>=v.duration;notice.textContent=stamp(begin)+' – '+stamp(Math.min(begin+30,v.duration));
};
$('#stop').onclick=()=>{
 if(begin==null)return;
 if(v.currentTime<=begin||v.currentTime>begin+30){
  notice.textContent=t('Elige un fin dentro de los 30 s posteriores al inicio.|Choose an end within 30 s of the start.|Choisir une fin dans les 30 s après le début.|Ende innerhalb von 30 s wählen.|حدد النهاية خلال 30 ثانية من البداية.');
  return;
 }
 cut=v.currentTime;limit=null;clearTimeout(timer);v.pause();
 notice.textContent=stamp(begin)+' – '+stamp(cut);
};
play.onclick=async()=>{
 if(begin==null)return;
 v.currentTime=begin;limit=cut??Math.min(begin+30,v.duration);
 try{await v.play()}catch(e){if(e.name!=='AbortError')notice.textContent=t('Error de reproducción|Playback error|Erreur de lecture|Wiedergabefehler|خطأ تشغيل')}
};
function pair(r){return [r.clubs[r.home],r.clubs[r.away]].join(' · ')}
// Navigating the match guide never opens or reloads the external player.
// Session only. Never assume that an opened tab has played an action.
const launched=new Set();
const sourceKey=id=>'fa360.review.open.'+id;
function wasOpened(id){
 try{return launched.has(id)||sessionStorage.getItem(sourceKey(id))==='1'}catch{return launched.has(id)}
}
function remember(id,open){
 if(open)launched.add(id);else launched.delete(id);
 try{if(open)sessionStorage.setItem(sourceKey(id),'1');else sessionStorage.removeItem(sourceKey(id))}catch{}
}
let localOnly=initialSource();
function hideBroadcasts(){
 localOnly=true;
 $('#broadcast').removeAttribute('href');
 $('#broadcast').hidden=$('#reopen').hidden=$('#ads').hidden=true;
 $('#broadcast').closest('.external').hidden=true;
 $('#editions').open=false;
 $('#editions').hidden=true;
 $('#editionLinks').replaceChildren();
 $('#editionMarks').replaceChildren();
 label('#guideHelp','Selecciona una jugada y busca el tiempo indicado en tu grabación.|Pick a play and find the indicated time in your recording.|Choisissez une action et repérez le temps indiqué dans votre vidéo.|Wähle eine Szene und suche die angegebene Zeit in deiner Aufnahme.|اختر لقطة وابحث عن الوقت الموضح في تسجيلك.');
}
if(localOnly)hideBroadcasts();
// Changing mode in another tab must not reset the analyst’s current cut or notes.
protectSource(hideBroadcasts);
function updateLink(){
 if(localOnly)return;
 const seen=wasOpened(current.edition);
 $('#broadcast').hidden=seen||!broadcast(current);
 $('#reopen').hidden=!seen;
 for(const a of $('#editionLinks').querySelectorAll('a')){
  a.hidden=wasOpened(a.dataset.video);
  a.nextElementSibling.hidden=!a.hidden;
 }
}
$('#broadcast').addEventListener('click',()=>{
 remember(current.edition,true);
 updateLink();
});
$('#reopen').onclick=()=>{remember(current.edition,false);updateLink();$('#broadcast').focus()};
// Explicit links only. Never transfer a cue, offset, playback or verdict between feeds.
const editionNames={
 hi:'Hindi|Hindi|Hindi|Hindi|الهندية',
 vertical:'Vertical|Vertical|Vertical|Hochformat|عمودي',
 other:'Otra edición|Other edition|Autre édition|Weitere Fassung|نسخة أخرى',
 preview:'Desde la vista previa|From preview|Depuis l’aperçu|Ab Vorschau|من المعاينة'
};
function editionChoices(r,resolved){
 const box=$('#editions'),links=$('#editionLinks'),marks=$('#editionMarks');
 const feeds=resolved?[]:alternatives(r);
 links.replaceChildren();marks.replaceChildren();marks.hidden=true;
 box.hidden=!feeds.length;
 if(!feeds.length)return;
 label('#editionTitle','Otras emisiones oficiales|Other official feeds|Autres diffusions officielles|Weitere offizielle Übertragungen|بث رسمي بديل');
 $('#editionTime').textContent=t('Busca en el reloj del partido|Find on the match clock|Repère au chrono du match|Auf der Spieluhr suchen|ابحث في ساعة المباراة')+
  ' · '+time(r.previous[3])+' → '+time(r.end[3])+' · '+
  t('Cada vídeo tiene tiempos distintos. YouTube puede mostrar anuncios.|Timings differ by feed. YouTube may show ads.|Chaque vidéo a son propre minutage. Publicité possible sur YouTube.|Andere Zeitmarken je Video. YouTube kann Werbung zeigen.|لكل بث توقيت مختلف. قد تظهر إعلانات يوتيوب.');
 const first=preview(r)?.labels[0];
 if(!r.cue&&r.key!=='194664-28'&&Number.isInteger(first))
  feeds.unshift({kind:'preview',id:r.edition,href:'https://www.youtube.com/watch?v='+r.edition+'&t='+first+'s',marks:[]});
 for(const {kind,id,href,marks:times} of feeds){
  const a=document.createElement('a');
  a.href=href;a.rel='noopener noreferrer';a.target='_blank';a.dataset.feed=kind;
  const name=t(editionNames[kind])+(kind==='preview'?' ≈ '+stamp(first):'');
  a.dataset.video=id;a.textContent=name+' ↗';
  const restore=document.createElement('button');
  restore.type='button';
  restore.textContent=name+' · '+t('Ya abierta · Mostrar enlace|Opened · Show link|Déjà ouverte · Afficher le lien|Schon geöffnet · Link anzeigen|فُتحت سابقًا · إظهار الرابط');
  restore.onclick=()=>{remember(id,false);updateLink();a.focus()};
  a.onclick=()=>{remember(id,true);updateLink()};
  links.append(a,restore);
  if(times.length){
   marks.hidden=false;
   const stamps=document.createElement('bdi');stamps.dir='ltr';stamps.textContent=times.map(stamp).join(' · ');
   marks.append(name+' · ',stamps,' · '+t('Fotogramas de referencia. Continuidad por comprobar.|Preview frames. Continuity unverified.|Aperçus. Continuité à vérifier.|Vorschaubilder. Ablauf ungeprüft.|معاينات فقط. التسلسل غير مؤكد.'));
  }
 }
}
function guide(r,group){
 // Offer the rest of the pending actions for this feed without opening a
 // second tab. Keep the club and perspective chosen by the analyst.
 const expand=$('#matchQueue');
 const pending=rows.filter(x=>x.match===r.match&&x.edition===r.edition&&inScope(x)&&state(x)==='pending');
 expand.hidden=!pending.includes(r)||!pending.some(x=>!group.includes(x));
 expand.textContent=t('Ver pendientes de esta emisión|Show pending actions on this feed|Afficher les actions en attente sur cette diffusion|Offene Szenen dieser Übertragung anzeigen|عرض اللقطات المعلقة في هذا البث')+' · '+pending.length;
 expand.onclick=()=>{
  if(expand.hidden)return;
  refresh(r.key,'open');
  $('#marks button[aria-current=true]')?.focus();
 };
 const marks=$('#marks');
 marks.replaceChildren();
 const options=group.filter(x=>x.edition===r.edition&&!linkedFinish(x));
 $('#guide').hidden=options.length<2||linkedFinish(r);
 for(const row of options){
  const button=document.createElement('button'),target=document.createElement('bdi');
  const seconds=row.key==='194664-28'?undefined:(narration(row)?.start??row.cue?.times[0]??preview(row)?.labels[0]??row.anchor?.start);
  target.dir='ltr';
  target.textContent=Number.isInteger(seconds)?'≈ '+stamp(seconds):'—';
  button.textContent=time(row.end[3])+' · '+row.end[4];
  button.append(target);
  button.setAttribute('aria-current',String(row===r));
  button.onclick=()=>{
   if(row===current)return;
   paint(row);marks.querySelector('[aria-current=true]')?.focus({preventScroll:true});
  };
  marks.append(button);
 }
}
function paint(r){
 if(!r)return;
 if(current?.match!==r.match)$('#editions').open=false;
 if(url&&(current?.match!==r.match||current.edition!==r.edition))release();
 else if(current?.key!==r.key)reset();
 current=r;
 const ctx=reviewContext(r);
 const group=rows.filter(x=>inScope(x)&&x.match===r.match&&filters[filter.value][1](x));
 event.replaceChildren(...group.map(x=>new Option(time(x.end[3])+' · '+x.end[4]+' · '+t(kind[x.end[2]]),x.key)));
 event.value=r.key;
 const resolved=linkedFinish(r);
 review.hidden=$('#reviewLabel').hidden=$('#note').hidden=resolved;
 review.value=state(r);
 observations.show(r,resolved);lockDecision();
 reviewPitch($('#pitch'),r,club.value==='all'?r.team:club.value,t);
 const proof=$('#proof');proof.hidden=!ctx.report;proof.replaceChildren();
 if(ctx.report){
  const {url,other,label,players,scope}=ctx.report;
  const f=foulDetail(r);
  proof.append(t(label)+' · '+players,document.createElement('br'));
  if(f&&!f.conflict&&scope!=='recipient')proof.append(t(f.label)+' · '+f.player,document.createElement('br'));
  for(const link of new Set([url,other,f?.url].filter(Boolean))){
   const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';
   a.textContent=new URL(link).hostname.replace(/^www\./,'')+' ↗';proof.append(a);
  }
 }
 try{
  const address=new URL(location.href);
  address.searchParams.set('event',r.key);
  if(club.value==='all')address.searchParams.delete('club');else address.searchParams.set('club',club.value);
  for(const control of [phase,filter]){
   if(control.value==='all')address.searchParams.delete(control.id);
   else address.searchParams.set(control.id,control.value);
  }
  history.replaceState(null,'',address);
 }catch{}
 $('#back').disabled=event.selectedIndex===0;$('#forward').disabled=event.selectedIndex===group.length-1;
 $('#pair').textContent=pair(r);
 const list=$('#timeline');list.replaceChildren();
 for(const e of [ctx.delivery,ctx.restart,r.previous,r.end,...ctx.between,r.next].filter(Boolean)){
  const li=document.createElement('li'),clock=document.createElement('time'),body=document.createElement('div'),club=document.createElement('span');
  clock.textContent=e===r.next&&e[5]?Math.floor(e[3]/60)+'+'+e[5]+'′':time(e[3]);
  if(e===r.end)li.className='focus';
  if(e===ctx.delivery||e===ctx.restart||ctx.between.includes(e))li.className='extra';
  const prefix=e===r.previous?'1 · ':e===r.end?'2 · ':'';
  body.textContent=prefix+t(kind[e[2]])+(e[4]?' · '+e[4]:'');
  if(e===r.end||e===r.next&&ctx.after!==null){
   const elapsed=document.createElement('small');
   elapsed.textContent=e===r.end?'+'+ctx.gap+' s':t('Desde 2|Since 2|Depuis 2|Seit 2|من ٢')+' · +'+ctx.after+' s';
   body.append(elapsed);
  }
  club.textContent=r.clubs[e[1]]+(e===r.end&&r.yellow!=null?' · 🟨 '+time(r.yellow):'');
  body.append(club);li.append(clock,body);list.append(li);
 }
 const q='¿Controló el balón y salió al ataque antes de la falta? Revisa la reacción rival tras pérdida.|Did they control and break before the foul? Check the response to losing the ball.|Contrôle et contre avant la faute ? Vérifier la réaction à la perte.|Kontrolle und Konter vor dem Foul? Reaktion auf Ballverlust prüfen.|هل سيطر الفريق وانطلق قبل المخالفة؟ راجع رد الفعل بعد الفقد.';
 const advice=resolved?'El centro acaba en remate. Falta comprobar si hubo contraataque.|The cross led to a shot. Was it a counter?|Le centre aboutit à un tir. Était-ce un contre ?|Flanke mit Abschluss. War es ein Konter?|انتهت العرضية بتسديدة. هل كانت هجمة مرتدة؟':
  r.key==='194664-28'?'Acta 20:59 y videoteca 22′. Sin enlace automático hasta identificar el lanzamiento.|Clock 20:59 vs 22′ label. No automatic match.|Horloge 20:59 et repère 22′. Pas de lien automatique.|Uhr 20:59 und Marke 22′. Keine automatische Zuordnung.|الساعة 20:59 والعنوان 22′. لا ربط تلقائي.':
  r.key==='194653-4'?'Korou progresa y Bhutia corta la acción. ¿Hubo recuperación tras el córner o empezó otra posesión?|Korou advances before Bhutia fouls. Did it start at the corner or in a new possession?|Korou avance, Bhutia intervient. Sortie après le corner ou autre possession ?|Korou geht vor, Bhutia foult. Nach der Ecke oder neuer Ballbesitz?|تقدم كورو وتدخل بوتيا. هل بدأت الهجمة بعد الركنية أم في استحواذ جديد؟':
  ctx.report?.scope==='handball'?'¿Se produjo la mano al defender el centro o hubo una salida antes del silbato?|Handball defending the cross or a break before the whistle?|Main en défendant le centre ou relance avant le coup de sifflet ?|Handspiel bei der Flankenabwehr oder Konter vor dem Pfiff?|هل كانت لمسة اليد أثناء إبعاد العرضية أم حدث انطلاق قبل الصافرة؟':
  foulDetail(r)?.keeper?'¿El portero llegó a controlar y lanzar la transición o se pitó la falta durante la disputa?|Did the keeper control and start a break, or was the foul during the duel?|Le gardien a-t-il lancé le contre ou la faute survient-elle dans le duel ?|Konnte der Torwart einen Konter einleiten oder fiel der Pfiff im Zweikampf?|هل سيطر الحارس وبدأ الهجمة أم وقعت المخالفة أثناء الصراع؟':
  ctx.short?'Solo 1–3 s entre eventos. ¿Hubo control y salida o fue una disputa por el balón?|Only 1–3 s between events. Control and break or a duel?|Seulement 1–3 s. Contrôle et départ ou duel ?|Nur 1–3 s. Ballkontrolle und Konter oder Zweikampf?|١–٣ ث فقط. هل تحكم الفريق وانطلق أم كان صراعاً على الكرة؟':
  r.end[2]==='Cross'?'¿Hubo recuperación y salida? Comprueba si el centro acabó la posesión o si hubo remate en la misma jugada.|Did they regain and break? Check whether the cross ended possession or led to a shot.|Récupération et contre ? Vérifier si le centre a mis fin à la possession ou mené au tir.|Ballgewinn und Konter? Ballverlust oder Abschluss nach der Flanke?|هل استعاد الفريق الكرة وانطلق؟ تحقق من نهاية الاستحواذ أو حصول تسديدة.':q;
 $('#question').textContent=r.clubs[r.team]+' · '+t(advice);
 const clue=narration(r),detail=$('#narration');
 detail.replaceChildren();detail.hidden=!clue;
 if(clue){
  const title=document.createElement('strong'),range=document.createElement('bdi');
  title.textContent=t('Narración inglesa · Por verificar en vídeo|English commentary · Verify on video|Commentaire anglais · À vérifier en vidéo|Englischer Kommentar · Im Video prüfen|تعليق إنجليزي · يحتاج مراجعة الفيديو');
  range.dir='ltr';range.textContent='≈ '+stamp(clue.start)+' – '+stamp(clue.end);
  detail.append(title,range,t(clue.question));
 }
 const link=$('#broadcast'),href=clue?'https://www.youtube.com/watch?v='+r.edition+'&t='+clue.start+'s':broadcast(r);
 guide(r,group);
 if(!localOnly){editionChoices(r,resolved);updateLink()}
 link.removeAttribute('href');
 if(!localOnly&&href)link.href=href;
 link.textContent=t(r.cue||r.anchor?'Abrir desde la referencia|Open from cue|Ouvrir au repère|Ab Marke öffnen|فتح من المرجع':'Abrir partido completo|Open full match|Ouvrir le match|Ganzes Spiel öffnen|فتح المباراة كاملة')+' ↗';
 if(clue)link.textContent=t('Abrir narración|Open commentary|Ouvrir le commentaire|Zum Kommentar|فتح التعليق')+' ≈ '+stamp(clue.start)+' ↗';
 label('#ads','YouTube · Puede incluir anuncios|YouTube · Ads possible|YouTube · Publicité possible|YouTube · Werbung möglich|YouTube · قد تظهر إعلانات');
 const still=preview(r),box=$('#preview');
 const problem=missingClock(r);
 box.hidden=!still&&!problem;box.replaceChildren();
 if(problem)box.textContent=t(problem);
 if(still){
  const heading=document.createElement('strong'),stamps=document.createElement('bdi');
  heading.textContent=t('Vistas previas de YouTube · Falta la secuencia continua|YouTube previews · Continuous footage needed|Aperçus YouTube · Séquence continue à vérifier|YouTube-Vorschaubilder · Durchgehende Szene fehlt|معاينات يوتيوب · يلزم فيديو متصل');
  stamps.dir='ltr';stamps.textContent=still.labels.map(stamp).join(' · ');
  box.append(heading,stamps,t(still.description));
 }
 $('#reference').hidden=!r.cue&&!r.anchor;
 $('#cue').textContent='';
 if(r.anchor){
  const a=r.anchor;
  $('#cue').textContent=t('Córner anterior|Earlier corner|Corner antérieur|Frühere Ecke|ركنية سابقة')+' · '+r.clubs[a.team]+' '+time(a.clock)+' · '+stamp(a.start)+' ('+r.edition+'). '+
   t('Avanza hasta el reloj de partido|Advance to match clock|Avancer au temps de jeu|Vor bis zur Spielzeit|انتقل إلى توقيت المباراة')+' '+time(r.previous[3])+'.';
 }
 if(r.cue){
  const {method,edition,times}=r.cue;
  $('#cue').textContent=r.cue.reference?t('Córner anterior|Earlier corner|Corner précédent|Vorige Ecke|الركنية السابقة')+' · '+times.map(stamp).join(' – ')+' · '+edition:t('Referencia de la acción anterior|Previous event reference|Repère de l’action précédente|Marke der vorigen Aktion|مرجع الحدث السابق')+
    (method==='sequence'?' ≈ ':' · ')+times.map(stamp).join(' – ')+' · '+edition;
 }
 controls();
}
function refresh(preferred,mode=filter.value||'all'){
 const pool=rows.filter(inScope);
 const pending=pool.filter(filters.open[1]).length;
 $('#progress').textContent=pending+' / '+pool.length+' · '+t(filters.open[0]);

 filter.replaceChildren(...Object.entries(filters).map(([id,[title,fn]])=>{
  const n=pool.filter(fn).length,o=new Option(t(title)+' · '+n,id);o.disabled=!n;return o;
 }));
 filter.value=pool.some(filters[mode][1])?mode:'all';
 const subset=pool.filter(filters[filter.value][1]),games=new Map(subset.map(r=>[r.match,r]));
 game.replaceChildren(...Array.from(games,([id,r])=>new Option(r.date+' · '+pair(r)+' ('+subset.filter(x=>x.match===id).length+')',id)));
 const selected=subset.find(r=>r.key===preferred)||subset.find(r=>r.match===current?.match)||subset[0];
 game.value=selected.match;paint(selected);
}
function setClub(){
 const selectedPhase=phase.value||'all';
 phase.replaceChildren(...Object.entries(phases).map(([id,title])=>{
  const n=rows.filter(r=>club.value==='all'||Object.hasOwn(r.clubs,club.value)&&
   (id==='all'||(id==='attack')===(r.team===club.value))).length;
  const option=new Option(t(title)+' · '+n,id);option.disabled=!n;return option;
 }));
 phase.disabled=club.value==='all';
 phase.value=!phase.disabled&&[...phase.options].some(o=>o.value===selectedPhase&&!o.disabled)?selectedPhase:'all';
}
club.onchange=()=>{setClub();refresh(current.key)};
phase.onchange=filter.onchange=()=>refresh(current.key);
game.onchange=()=>paint(rows.find(r=>inScope(r)&&r.match===game.value&&filters[filter.value][1](r)));
event.onchange=()=>paint(rows.find(r=>r.key===event.value));
$('#back').onclick=()=>{event.selectedIndex--;event.onchange()};
$('#forward').onclick=()=>{event.selectedIndex++;event.onchange()};
const partial=()=>!canDecide(current);
function lockDecision(){
 if(partial())label('#note','Para decidir, registra la secuencia completa en «Material visto».|Record the full sequence under Footage reviewed to decide.|Indiquez la séquence complète dans Images consultées pour décider.|Für eine Entscheidung die ganze Szene als gesichtet markieren.|سجل مشاهدة اللقطة كاملة قبل اتخاذ القرار.');
 else label('#note','Decisión local para ambos equipos. No altera las estadísticas.|Local decision for both teams. Statistics unchanged.|Décision locale pour les deux équipes, hors statistiques.|Lokale Entscheidung für beide Teams. Statistik unverändert.|قرار محلي للفريقين. لا يؤثر في الإحصائيات.');
 for(const option of review.options)option.disabled=partial()&&option.value!=='pending';
}
$('#viewing').addEventListener('change',()=>{
 if(!current||linkedFinish(current))return;
 refresh(current.key);
});
review.onchange=()=>{
 if(linkedFinish(current))return;
 try{if(!writeLocalVerdict(current,review.value)){review.value=state(current);lockDecision();return}}
 catch{review.value=state(current);notice.textContent=t('No se pudo guardar|Could not save|Échec de sauvegarde|Speichern fehlgeschlagen|تعذر الحفظ');return}
 refresh(current.key);
};
window.addEventListener('storage',e=>{
 if(!current)return;
 if(reviewStorageChanged(e.key))refresh(current.key);
});
$('#export').onclick=()=>observations.download(rows,state);
try{
 const data=await fetch('./data/verified/isl-review-index-2026-12-26.json?v=3').then(r=>r.json());
 rows=data.rows;
 if(data.season!=='2026/27'||!rows.length)throw Error();
 club.add(new Option(t('Todos los equipos|All teams|Toutes les équipes|Alle Teams|كل الفرق'),'all'));
 const names=new Map(rows.flatMap(r=>Object.entries(r.clubs)));
 for(const [id,name] of [...names].sort((a,b)=>a[1].localeCompare(b[1])))club.add(new Option(name,id));
 const requested=query.get('club'),item=rows.find(r=>r.key===query.get('event'));
 if(names.has(requested)&&(!item||Object.hasOwn(item.clubs,requested)))club.value=requested;
 setClub();
 // Restore the review list after returning from a broadcast on mobile.
 // The explicit event takes priority over stale or incompatible filters.
 const side=query.get('phase'),mode=query.get('filter');
 if(!phase.disabled&&[...phase.options].some(o=>o.value===side&&!o.disabled)){
  phase.value=side;
  if(item&&!inScope(item))phase.value='all';
 }
 refresh(item?.key,Object.hasOwn(filters,mode)&&(!item||filters[mode][1](item))?mode:'all');
}catch{
 document.querySelector('main').textContent=t('No se pudo cargar el registro ISL|Unable to load ISL log|Registre ISL indisponible|ISL-Daten fehlen|تعذر تحميل سجل الدوري');
}
