import {linkedFinish,report,foulDetail} from './isl-review-evidence.js?v=4';
import {canDecide,readLocalVerdict,writeLocalVerdict,reviewStorageChanged} from './isl-review-state.js?v=1';
import {zoneSum,isShot,shirtLabels,reviewPoints,replayLink} from './isl-transition-review.js?v=209i';
import {loadTactics,filterShots,shotPoint,fullStudy} from './isl-team-tactics.js?v=209i';
import {comparison,phasePlayers} from './isl-phases.js';
import {shotCode} from './isl-shot-filter.js?v=209i';

const svg=(name,props={},text)=>{
 const el=document.createElementNS('http://www.w3.org/2000/svg',name);
 for(const [key,value] of Object.entries(props))el.setAttribute(key,String(value));
 if(text!=null)el.textContent=text;
 return el;
};
const html=(tag,label,cls)=>{
 const el=document.createElement(tag);if(label!=null)el.textContent=label;if(cls)el.className=cls;return el;
};
const label=(el,title)=>{el.setAttribute('aria-label',title);return el};
const button=(title,click)=>Object.assign(html('button',title),{type:'button',onclick:click});
function pick(title,options,change){
 const s=label(html('select'),title);
 for(const [value,name] of options)s.add(new Option(name,value));
 s.onchange=()=>change(s.value);return s;
}
function field(title,half=false){
 const root=svg('svg',{viewBox:half?'-26 -40 732 585':'-18 -18 1086 716',role:'group','aria-label':title,dir:'ltr'});
 const base=svg('g'),lines=svg('g',{fill:'none',stroke:'#f8fffc','stroke-width':4,opacity:.91,'pointer-events':'none'});
 const ground=half?'M0 0H680V525H0Z':'M0 0H1050V680H0Z';
 base.append(svg('path',{d:ground,fill:'#126557'}));
 const halfLines=svg('g');
 halfLines.append(svg('path',{d:'M138.4 0V165H541.6V0 M248.4 0V55H431.6V0 M303.4 0V-19H376.6V0 M267 165 Q340 238 413 165'}),svg('circle',{cx:340,cy:110,r:4,fill:'white'}));
 if(half){
  lines.append(halfLines,svg('path',{d:'M248.5 525 A91.5 91.5 0 0 1 431.5 525'}));
 }else{
  const left=halfLines.cloneNode(true);left.setAttribute('transform','translate(0 680) rotate(-90)');
  halfLines.setAttribute('transform','translate(1050 0) rotate(90)');
  lines.append(left,halfLines,svg('path',{d:'M525 0V680'}),svg('circle',{cx:525,cy:340,r:91.5}));
 }
 lines.append(svg('path',{d:ground}));root.append(base,lines);
 return {root,base};
}
function interactive(node,title,activate){
 node.setAttribute('role','button');node.setAttribute('tabindex','0');label(node,title);
 node.append(svg('title',{},title));
 node.addEventListener('click',activate);
 node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}});
}
const colors=['#155d53','#19796a','#239880','#53b596','#9fd684','#ecc74f','#ee883f','#dc4934'];
function heatmap(title,fieldData){
 const {root,base}=field(title),max=Math.max(1,...fieldData);
 fieldData.forEach((n,i)=>{
  const cell=svg('rect',{x:(i%16)*65.625,y:(11-Math.floor(i/16))*680/12,width:65.75,height:56.8,
   fill:colors[Math.round(7*Math.sqrt(n/max))],'data-count':n});
  cell.append(svg('title',{},n));base.append(cell);
 });
 return root;
}
function lanePitch(title,lanes,names,percent){
 const {root,base}=field(title);
 for(const [i,n] of lanes.counts.entries()){
  const y=i*680/3,cy=y+340/3,ratio=n/lanes.total;
  base.append(svg('rect',{x:0,y,width:1050,height:680/3,fill:['#125c54','#0f4d47','#125c54'][i]}));
  if(i)root.append(svg('path',{d:'M0 '+y+'H1050',stroke:'#fff9','stroke-width':4,'stroke-dasharray':'14 10'}));
  if(n){
   const shift=(1-i)*58;
   root.append(svg('path',{d:'M345 '+(cy+shift)+' C490 '+(cy+shift)+' 540 '+cy+' 715 '+cy,fill:'none',stroke:'#ffd350','stroke-width':12+78*ratio}),
    svg('path',{d:'M712 '+(cy-61)+'l92 61 -92 61Z',fill:'#ffd350'}));
  }
  for(const [x,value,size] of [[20,names[i],34],[830,percent(ratio),49]]){
   const node=svg('text',{x,y:cy+12,fill:'white','font-size':size,'font-weight':750,stroke:'#11524b','stroke-width':8,'paint-order':'stroke'},value);
   if(x===20){node.setAttribute('textLength','300');node.setAttribute('lengthAdjust','spacingAndGlyphs')}
   root.append(node);
  }
 }
 return root;
}
function paintNetwork(title,network,player,selectPlayer){
 const {root}=field(title);
 const nodes=new Map(network.nodes.map(n=>[n.id,n]));
 const rows=network.links.filter(e=>!player||e.from===player||e.to===player).sort((a,b)=>b.count-a.count);
 const links=rows.slice(0,player?32:26),maximum=links[0]?.count||1;
 // Include at least one measured link for each located participant, even
 // when the goalkeeper is missing from the strongest connections.
 if(!player)for(const node of nodes.values()){
  if(links.some(e=>e.from===node.id||e.to===node.id))continue;
  const best=rows.find(e=>e.from===node.id||e.to===node.id);
  if(best)links.push(best);
 }
 const placed=[];
 // Keep true origins anchored. Only separate overlapping number labels.
 const xy=n=>[10.5*n.x,6.8*(100-n.y)];
 for(const edge of links){
  const [x,y]=xy(nodes.get(edge.from)),[xx,yy]=xy(nodes.get(edge.to));
  const line=svg('line',{x1:x,y1:y,x2:xx,y2:yy,stroke:player&&edge.to===player?'#a9e8ff':'#ffd04c',
   'stroke-width':3+16*edge.count/maximum,opacity:.83,'stroke-linecap':'round'});
  line.append(svg('title',{},nodes.get(edge.from).name+' → '+nodes.get(edge.to).name+' · '+edge.count));root.append(line);
 }
 const ids=player?new Set([player,...links.flatMap(e=>[e.from,e.to])]):new Set(nodes.keys());
 for(const id of ids){
  const n=nodes.get(id),[x,y]=xy(n);
  let a=x,b=y;
  for(let k=0;k<360;k++){
   const radius=12*Math.sqrt(k);
   a=Math.min(1018,Math.max(32,x+radius*Math.cos(2.4*k)));
   b=Math.min(648,Math.max(32,y+radius*Math.sin(2.4*k)));
   if(placed.every(p=>Math.hypot(p[0]-a,p[1]-b)>67))break;
  }
  placed.push([a,b]);
  if(a!==x||b!==y)root.append(svg('line',{x1:x,y1:y,x2:a,y2:b,stroke:'#fff','stroke-width':3}),svg('circle',{cx:x,cy:y,r:7,fill:'white'}));
  const point=svg('g',{'data-player':id});
  point.append(svg('circle',{cx:a,cy:b,r:31,stroke:'#fff','stroke-width':4,fill:id===player?'#ffc72c':'#102c56'}),
    svg('text',{x:a,y:b+11,'text-anchor':'middle','font-size':32,'font-weight':800,fill:id===player?'#102c56':'white'},n.shirt??'·'));
  interactive(point,n.name+' · '+n.passes,()=>selectPlayer(id));root.append(point);
 }
 return {root,links,rows,nodes};
}

const matchTime=(sec,add=0)=>Math.floor(sec/60)+(add?'+'+add:'')+':'+String(sec%60).padStart(2,'0');
function refLink(url,text){
 const a=html('a',text+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function appendReplay(host,m,match,tr){
 const url=replayLink({replay:m.review.replays.get(match)},true);
 if(url)host.append(' ',refLink(url,tr('Partido completo','Full match','Match complet','Ganzes Spiel','المباراة كاملة')));
}
let reviewListener;
function transitionList(m,tr,day){
 reviewListener?.abort();
 reviewListener=new AbortController();
 const area=html('section',null,'fr-review'),tools=html('div',null,'fr-tools'),list=html('div',null,'fr-list');
 const all=tr('Ambas fases','Both phases','Deux phases','Beide Phasen','المرحلتان');
 const attack=tr('Ofensiva','Attacking','Offensive','Offensiv','هجومية'),defence=tr('Defensiva','Defending','Défensive','Defensiv','دفاعية');
 const stop=tr('Falta','Foul','Faute','Foul','مخالفة'),cross=tr('Centro','Cross','Centre','Flanke','عرضية');
 const review=tr('Por revisar','To review','À revoir','Zu prüfen','للمراجعة'),source=tr('Con crónica','Match report','Compte rendu','Spielbericht','تقرير');
 const type=t=>({'Free Kick':tr('Tiro libre','Free kick','Coup franc','Freistoß','ركلة حرة'),
  'Throw-In':tr('Banda','Throw-in','Touche','Einwurf','رمية تماس'),'Goal Kick':tr('Saque de meta','Goal kick','Six mètres','Abstoß','ركلة مرمى'),'Corner':tr('Córner','Corner','Corner','Ecke','ركنية'),'Foul':stop,'Cross':cross,
  'Offside':tr('Fuera de juego','Offside','Hors-jeu','Abseits','تسلل'),'On Target':tr('A puerta','On target','Cadré','Aufs Tor','على المرمى'),
  'Blocked Shot':tr('Tiro bloqueado','Blocked shot','Tir contré','Geblockt','محجوبة'),'Off Target':tr('Tiro fuera','Off target','Non cadré','Daneben','خارج')})[t];
 const side=pick(all,[['all',all],['for',attack],['against',defence]],show);
 const outcome=pick(tr('Desenlace','Outcome','Issue','Ausgang','النتيجة'),[
  ['any',tr('Todos los desenlaces','All outcomes','Toutes les issues','Alle Ausgänge','كل النتائج')],
  ['halt',tr('Sin remate · falta o fuera de juego','No shot · foul or offside','Sans tir · faute ou hors-jeu','Ohne Abschluss · Foul oder Abseits','دون تسديدة · مخالفة أو تسلل')],
  ['cross',cross+' · '+tr('continuidad desconocida','next action unknown','suite inconnue','Fortsetzung offen','متابعة غير معروفة')],
  ['shot',tr('Con remate','With shot','Avec tir','Mit Abschluss','بتسديدة')]],show);
 const accepted=tr('Confirmada aquí','Confirmed locally','Confirmée ici','Lokal bestätigt','مؤكدة محليا'),dismiss=tr('Descartada','Rejected','Écartée','Verworfen','مستبعدة');
 const classified=tr('Remate en contraataque · PitchAPI','Counter shot · PitchAPI','Tir en contre · PitchAPI','Konterabschluss · PitchAPI','تسديدة مرتدة · PitchAPI');
 const regular=tr('Juego regular · PitchAPI','Regular play · PitchAPI','Jeu courant · PitchAPI','Reguläres Spiel · PitchAPI','لعب عادي · PitchAPI');
 const yellow=tr('Amarilla al infractor','Offender booked','Jaune au fautif','Gelb für den Verursacher','إنذار للمخالف');
 const restart=tr('Falta y tiro libre rival','Foul then opponent free kick','Faute puis coup franc adverse','Foul und gegnerischer Freistoß','خطأ ثم ركلة حرة للمنافس');
 const context=tr('Siguiente acción del acta','Next logged action','Action suivante du rapport','Nächste erfasste Aktion','الحدث التالي المسجل');
 const finish=tr('Centro con remate','Cross with shot','Centre avec tir','Flanke mit Abschluss','عرضية وتسديدة');
 const status=pick(review,[['all',tr('Todos los estados','All statuses','Tous les états','Alle Status','كل الحالات')],['src',source],['classified',classified],['regular',regular],['finish',finish],['pending',review],['yes',accepted],['no',dismiss]],show);
 const title=html('h4',tr('Transiciones · revisión por jugada','Transitions · event review','Transitions · revue des actions','Umschalten · Szenen','التحولات · مراجعة اللعب'));
 const counts=html('p');counts.setAttribute('aria-live','polite');
 const evidence=pick(context,[['all',tr('Todo el contexto','All contexts','Tous les contextes','Alle Kontexte','كل السياقات')],
  ['handball',tr(...'Manos|Handballs|Mains|Handspiele|لمسات يد'.split('|'))],['keeper',tr(...'Faltas sobre porteros|Goalkeeper fouls suffered|Fautes sur gardien|Fouls am Torwart|مخالفات على الحراس'.split('|'))],['recipient',tr('Quién recibe la falta','Player fouled','Joueur touché','Gefoulter Spieler','اللاعب المتضرر')],['yellow',yellow],['free',restart],['corner',tr('Tras córner','After corner','Après corner','Nach Ecke','بعد ركنية')],
  ['cross',tr('Tras centro','After cross','Après centre','Nach Flanke','بعد عرضية')]],show);
 tools.append(side,outcome,status,evidence);
 area.append(title,tools,counts,list,html('small',tr('La crónica confirma la contra. PitchAPI clasifica solo el remate. El resto son pares de acciones consecutivas del acta a ≤15 s. Los tiempos son del acta. La acción siguiente puede ser otra posesión. Las decisiones se guardan en este dispositivo y quedan fuera de las medias.',
  'Reports confirm counters. PitchAPI classifies the shot only. Other entries are adjacent events ≤15 s apart. The next action may be another possession. Reviews stay on this device, outside averages.',
  'PitchAPI qualifie uniquement le tir. Contres attestés par la presse ou événements consécutifs à ≤15 s. Intervalle entre actions. Décisions locales hors moyennes.',
  'Berichte belegen Konter. PitchAPI klassifiziert nur den Abschluss. Sonst benachbarte Ereignisse im Abstand ≤15 s. Lokale Prüfung ohne Einfluss auf Mittelwerte.',
  'التقارير تؤكد المرتدات. يصنف PitchAPI التسديدة فقط. الباقي أحداث متتالية بفاصل حتى 15 ثانية. المراجعة محلية خارج المتوسطات.')));
 const replayTitle=tr('Partido completo','Full match','Match complet','Ganzes Spiel','المباراة كاملة');
 const pitchTitle=tr('Ver en campo','Show on pitch','Voir sur le terrain','Auf dem Feld','عرض على الملعب');
 const legend=tr('Reloj del acta · Ubicaciones aproximadas. No se deduce dónde se perdió o recuperó el balón.',
  'Match clock · Approximate locations. Turnover location unknown.',
  'Horloge du match · Positions indicatives. Lieu de récupération inconnu.',
  'Spielzeit · Ungefähre Positionen. Ort des Ballwechsels unbekannt.',
  'توقيت المباراة · المواقع تقريبية وموضع استرجاع الكرة غير محدد.');
 window.addEventListener('storage',e=>{
  if(area.isConnected&&reviewStorageChanged(e.key))show();
 },{signal:reviewListener.signal});
 function tag(r){
  if(linkedFinish(r))return 'finish';
  if(r.source)return 'src';
  if(r.classified)return 'classified';
  if(r.regular)return 'regular';
  return readLocalVerdict(r);
 }
 function show(){
  const rows=m.review.reviews.filter(r=>(side.value==='all'||r.attack===(side.value==='for'))&&
   (status.value==='all'||status.value===tag(r))&&
   (evidence.value==='all'||evidence.value==='handball'&&report(r)?.scope==='handball'||evidence.value==='keeper'&&foulDetail(r)?.keeper&&!foulDetail(r).conflict||evidence.value==='recipient'&&foulDetail(r)?.conflict===false||evidence.value==='yellow'&&r.yellow!=null||
    evidence.value==='free'&&r.end[2]==='Foul'&&r.next?.[2]==='Free Kick'&&r.next[1]===r.team||
    evidence.value==='corner'&&r.previous?.[2]==='Corner'||evidence.value==='cross'&&r.previous?.[2]==='Cross')&&
   (outcome.value==='any'||outcome.value===(linkedFinish(r)||isShot(r.end[2])?'shot':r.end[2]==='Cross'?'cross':'halt')))
   .sort((a,b)=>Number(!!b.source)-Number(!!a.source)||Number(!!b.classified)-Number(!!a.classified)||b.date.localeCompare(a.date)||a.end[3]-b.end[3]);
  counts.textContent=rows.length?[source+' '+rows.filter(r=>r.source).length,'PitchAPI '+rows.filter(r=>r.classified||r.regular).length,finish+' '+rows.filter(linkedFinish).length,review+' '+rows.filter(r=>tag(r)==='pending').length,accepted+' '+rows.filter(r=>tag(r)==='yes').length,dismiss+' '+rows.filter(r=>tag(r)==='no').length].join(' · '):
   tr('Sin secuencias documentadas con este filtro','No documented sequences in this filter','Aucune séquence documentée','Keine belegten Szenen','لا توجد تسلسلات موثقة');
  list.replaceChildren();
  for(const r of rows){
   const line=html('article');line.dataset.review=tag(r);
   const detail=html('div'),typeLabel=html('b',r.attack?attack:defence);
   typeLabel.dataset.attack=String(r.attack);
   const desc=e=>matchTime(e[3])+' '+type(e[2])+' · '+(e[4]||'N/D');
   detail.append(typeLabel,' · ',refLink(r.url,day(r.date)+' · '+r.opponent),
    html('div',(r.previous?desc(r.previous)+' → ':'')+desc(r.end)));
   if(r.yellow!=null)detail.append(html('strong',yellow+' · '+matchTime(r.yellow),'fr-card'));
   const evidenceNote=report(r);
   if(evidenceNote&&r.key!=='194653-4')detail.append(html('div',tr(...evidenceNote.label.split('|'))+' · '+evidenceNote.players));
   const fouled=foulDetail(r);
   if(r.key!=='194653-4'&&fouled&&!fouled.conflict&&evidenceNote?.scope!=='recipient')detail.append(html('div',tr(...fouled.label.split('|'))+' · '+fouled.player));
   if(r.key==='194653-4')detail.append(' ',refLink('https://keralablastersfc.in/match-report-cfc-vs-kbfc/',tr('Falta táctica sobre Korou','Tactical foul on Korou','Faute tactique sur Korou','Taktisches Foul an Korou','خطأ تكتيكي على كورو')));
   if(r.next){
    const [,club,action,sec,name,add]=r.next;
    detail.append(html('div',context+' · '+matchTime(sec,add)+' '+type(action)+' · '+(name||'N/D')+' ('+(r.nextClub||club)+')','fr-next'));
   }
   line.append(detail);
   if(linkedFinish(r))line.append(refLink(evidenceNote.url,finish+' · '+matchTime(r.next[3])));
   else if(r.source)line.append(refLink(r.source,source));
   else if(r.regular)line.append(html('b',regular+' · '+r.regular.minuteLabel));
   else if(r.classified)line.append(html('b',classified+' · '+r.classified.minuteLabel));
   else{
    const select=pick(review+' · '+day(r.date)+' '+matchTime(r.end[3]),[['pending',review],['yes',accepted],['no',dismiss]],v=>{
     try{if(!writeLocalVerdict(r,v)){select.value=tag(r);show();return}show()}catch{select.value=tag(r);counts.textContent=tr('No se pudo guardar','Unable to save','Échec de sauvegarde','Speichern fehlgeschlagen','تعذر الحفظ')}
    });select.value=tag(r);
    if(!canDecide(r)){
     for(const option of select.options)option.disabled=option.value!=='pending';
     select.title=tr('Registra la secuencia completa en el visor de vídeo para decidir','Record the full sequence in the video reviewer to decide','Indiquez la séquence complète dans le lecteur vidéo pour décider','Für eine Entscheidung die ganze Szene im Videoprüfer markieren','سجل مشاهدة اللقطة كاملة في عارض الفيديو قبل اتخاذ القرار');
    }
    line.append(select);
   }
   const url=replayLink(r,true);
   if(url)line.append(refLink(url,replayTitle+' · '+matchTime(r.end[3])));
   const points=reviewPoints(r,m.teamId);
   if(points.some(Boolean)){
    const toggle=button(pitchTitle,()=>{
     const old=line.querySelector('.fr-preview');
     if(old){old.remove();toggle.setAttribute('aria-expanded','false');toggle.textContent=pitchTitle;return}
     const panel=html('div',null,'fr-preview'),notes=html('div'),{root}=field(pitchTitle);
     root.setAttribute('viewBox','-50 -50 1150 780');
     const events=[r.previous,r.end].filter(Boolean);
     events.forEach((e,i)=>{
      const pt=points[i],color=i?'#ffe16d':'#fff';
      const row=html('div'),badge=html('strong',i+1);badge.style.background=color;
      row.append(badge,desc(e)+(pt?'':' · N/D'));notes.append(row);
      if(!pt)return;
      root.append(svg('circle',{cx:pt[0],cy:pt[1],r:37,fill:color,stroke:'#102940','stroke-width':6}),
       svg('text',{x:pt[0],y:pt[1]+17,'text-anchor':'middle',fill:'#102940','font-weight':800,'font-size':50},i+1));
     });
     if(r.replay)notes.append(html('b',r.replay[1]+' →'));
     notes.append(html('small',legend));
     panel.append(root,notes);line.append(panel);toggle.setAttribute('aria-expanded','true');
     toggle.textContent=tr('Cerrar campo','Hide pitch','Masquer','Schließen','إغلاق');
    });
    toggle.setAttribute('aria-expanded','false');line.append(toggle);
   }
   if(!r.source&&!isShot(r.end[2])){
    const q=new URLSearchParams({event:r.key,club:m.teamId,lang:document.documentElement.lang||'es'});
    line.append(refLink('./revision-isl.html?'+q,tr('Revisar vídeo local','Review local video','Vidéo locale','Lokales Video','مراجعة فيديو محلي')));
   }
   list.append(line);
  }
 }
 show();return area;
}
function moreFields(m,card,tr,day,format){
 const {zones,networks,crosses,shots,games}=m.review;
 const direction=tr('Ataque →','Attack →','Attaque →','Angriff →','→ الهجوم');
 const game=z=>day(z.date)+' · '+z.opponent;
 const choices=arr=>arr.map(z=>[z.match,game(z)]);
 if(zones.length){
  for(const mode of ['passes','defence']){
   const title=mode==='passes'?tr('Pases por zona','Passes by zone','Passes par zone','Pässe je Zone','تمريرات حسب المنطقة'):tr('Acciones defensivas','Defensive actions','Actions défensives','Defensivaktionen','أعمال دفاعية');
   const body=card(mode==='passes'?'stepPass':'stepDef',title,zones.length),view=html('div');
   const picker=pick(title,[['',tr('Toda la muestra disponible','All available','Tous les matchs disponibles','Alle verfügbaren Spiele','كل المتاح')],...choices(zones)],draw);
   body.append(view);if(zones.length>1)body.append(picker);
   function draw(id){
    const sample=id?zones.filter(z=>z.match===id):zones;
    const grid=zoneSum(sample,mode),max=Math.max(...grid,1),{root,base}=field(title);
    const scale=html('div',null,'ft-scale'),detail=html('p',null,'ft-detail');
    grid.forEach((v,i)=>{
     const cell=svg('rect',{x:105*(i%10),y:85*Math.floor(i/10),width:105.3,height:85.3,fill:colors[Math.round(7*Math.sqrt(v/max))],'data-zone':v});
     base.append(cell);
     if(v)root.append(svg('text',{x:105*(i%10)+52.5,y:85*Math.floor(i/10)+56,'text-anchor':'middle','font-size':39,'font-weight':700,fill:v/max>.25?'#071e37':'white',stroke:v/max>.25?'#ffffff88':'#124b59','stroke-width':3,'paint-order':'stroke'},format(v)));
    });
    scale.dir='ltr';scale.append(html('span','0'),html('i'),html('span',format(max)),html('b',direction));
    const total=grid.reduce((a,b)=>a+b,0);
    detail.append(sample.length===1?refLink(sample[0].url,'StepOut · '+game(sample[0])):'StepOut · '+sample.length+' PJ');
    view.replaceChildren(html('p',format(total)+' · StepOut · '+sample.length+' PJ'),root,scale,detail);
   }
   draw('');
  }
 }
 if(networks.length){
  const title=tr('Red de pases','Pass network','Réseau de passes','Passnetz','شبكة التمرير');
  const body=card('stepLinks',title+' · StepOut',networks.length),view=html('div');
  if(networks.length>1)body.append(pick(title,choices(networks),id=>draw(networks.find(z=>z.match===id))));
  body.append(view);
  function draw(z){
   const all=tr('Todas las conexiones','All links','Toutes les liaisons','Alle Verbindungen','كل الروابط');
   const pickNode=pick(title,[['',all],...z.nodes.map((n,i)=>[String(i),n.number+' · '+n.name])],show);
   const surface=html('div'),info=html('p',null,'ft-detail');
   function show(key){
    const {root}=field(title);pickNode.value=key;
    const links=z.links.filter(l=>key===''||l.i===+key||l.j===+key).sort((a,b)=>a.weight-b.weight);
    for(const l of links){
     const a=z.nodes[l.i],b=z.nodes[l.j];
     root.append(svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#ffd65e','stroke-width':l.weight*.63,opacity:.78}));
    }
    const labels=shirtLabels(z.nodes);
    z.nodes.forEach((n,i)=>{
     const {x,y}=labels[i];
     if(x!==n.x||y!==n.y)root.append(svg('line',{x1:n.x,y1:n.y,x2:x,y2:y,stroke:'white','stroke-width':3}),
       svg('circle',{cx:n.x,cy:n.y,r:6,fill:'white'}));
    });
    z.nodes.forEach((n,i)=>{
     const {x,y}=labels[i];
     const g=svg('g',{'data-shirt':n.number});
     g.append(svg('circle',{cx:x,cy:y,r:29,stroke:'white','stroke-width':4,fill:key===String(i)?'#b34039':'#0d2c52'}),
      svg('text',{x,y:y+12,'font-size':34,'font-weight':700,fill:'white','text-anchor':'middle'},n.number));
     interactive(g,n.name,()=>show(key===String(i)?'':String(i)));root.append(g);
    });
    surface.replaceChildren(root);
    info.textContent=links.slice(-3).reverse().map(l=>z.nodes[l.i].name+' ↔ '+z.nodes[l.j].name).join(' · ');
   }
   view.replaceChildren(html('p',direction+' · '+tr('Grosor relativo, sin recuento exacto','Relative width, no exact count','Épaisseur relative, sans total exact','Relative Stärke ohne genaue Zahl','سماكة نسبية دون عدد دقيق')),surface,pickNode,info,refLink(z.url,game(z)));show('');
  }
  draw(networks[0]);
 }
 if(!games.length)return;
 const title=tr('Centros y remates · ISL','Crosses and shots · ISL','Centres et tirs · ISL','Flanken und Schüsse · ISL','عرضيات وتسديدات · ISL');
 const crossLabel=tr('Centros','Crosses','Centres','Flanken','عرضيات'),shotLabel=tr('Remates','Shots','Tirs','Schüsse','تسديدات');
 const mode=pick(title,[['both',tr('Ambas acciones','Both actions','Les deux actions','Beide Aktionen','كلا الإجراءين')],['cross',crossLabel],['shot',shotLabel]],setup);
 const kind=e=>e.type==='Cross'?'● '+crossLabel:'◆ '+shotLabel;
 const body=card('crossOrigins',title,games.length),view=html('div');
 const side=pick(title,[['for',tr('A favor','For','Pour','Eigene','لصالح')],['against',tr('En contra','Against','Contre','Gegner','ضد')]],setup);
 const everyone=tr('Todos los jugadores','All players','Tous les joueurs','Alle Spieler','جميع اللاعبين');
 const players=pick(everyone,[],draw);
 body.append(side,mode,players,view);let rows;
 function setup(){
  const current=players.value;
  rows=(mode.value==='cross'?crosses:mode.value==='shot'?shots:[...crosses,...shots])
   .filter(e=>e.attack===(side.value==='for')).sort((a,b)=>b.date.localeCompare(a.date)||a.no-b.no);
  const people=new Map(rows.map(r=>[r.p,r.name]));
  players.replaceChildren(new Option(everyone,''));
  for(const [p,name] of [...people].sort((a,b)=>a[1].localeCompare(b[1])))players.add(new Option(name,p));
  if(people.has(current))players.value=current;
  draw();
 }
 function draw(){
  const list=rows.filter(e=>!players.value||e.p===players.value),{root}=field(title);
  const note=html('p',null,'ft-detail'),options=[['',tr('Ver acciones','View actions','Voir les actions','Aktionen','عرض الإجراءات')]];
  const markers=new Map();
  function focus(key){
   chooser.value=key;const e=list.find(r=>r.key===key);
   for(const [id,c] of markers)c.classList.toggle('ft-selected',id===key);
   if(e){
    note.replaceChildren(refLink(e.url,game(e)),' · '+kind(e)+' · '+e.name+' · '+matchTime(e.sec,e.add));
    appendReplay(note,m,e.match,tr);
   }
   else note.textContent=tr('Posiciones aproximadas del acta. N/D indica que solo consta la acción.',
    'Approximate positions. N/D means no reliable location.','Positions indicatives. N/D si emplacement inconnu.',
    'Ungefähre Positionen. N/D bei fehlender Ortsangabe.','المواقع تقريبية. N/D عند غياب الموقع.');
  }
  for(const e of list){
   const text=kind(e)+' · '+e.name+' · '+matchTime(e.sec,e.add)+' · '+day(e.date);options.push([e.key,text+(e.point?'':' · N/D')]);
   if(!e.point)continue;
   const [x,y]=e.point;
   const c=e.type==='Cross'?svg('circle',{cx:x,cy:y,r:11,fill:'#ffdb68',stroke:'#102940','stroke-width':3}):
    svg('path',{d:'M'+x+' '+(y-15)+'l15 15 -15 15 -15 -15Z',fill:'#fc8796',stroke:'#102940','stroke-width':3});
   c.dataset.action=e.type;
   interactive(c,text,()=>focus(e.key));root.append(c);markers.set(e.key,c);
  }
  const chooser=pick(title,options,focus);chooser.disabled=!list.length;focus('');
  const key=html('div',null,'fr-legend');key.dataset.mode=mode.value;
  const n=list.filter(e=>e.type==='Cross').length;
  if(mode.value!=='shot')key.append(html('span','● '+crossLabel+' '+n));
  if(mode.value!=='cross')key.append(html('span','◆ '+shotLabel+' '+(list.length-n)));
  view.replaceChildren(key,html('p',markers.size+'/'+list.length+' '+tr('ubicados','located','localisés','verortet','بموقع')+' · '+direction),root,chooser,note);
 }
 setup();
}

function phasePanel(m,state,tr,format,day,change){
 const panel=html('section',null,'fa-card fp-panel'),nav=html('div',null,'fp-nav'),body=html('div');
 const phases={
  attack:tr('Ataque','Attack','Attaque','Angriff','الهجوم'),
  defence:tr('Defensa','Defence','Défense','Abwehr','الدفاع'),
  break:tr('Transiciones','Transitions','Transitions','Umschalten','التحولات'),
  set:tr('Balón parado','Set pieces','Phases arrêtées','Standards','الكرات الثابتة')
 };
 const names={
  goals:tr('Goles sin penaltis','Non-penalty goals','Buts hors penalty','Tore ohne Elfmeter','أهداف دون جزاء'),
  xg:'xG',xga:'xGA',shots:tr('Remates','Shots','Tirs','Schüsse','تسديدات'),
  target:tr('A puerta','On target','Cadrés','Aufs Tor','على المرمى'),
  possession:tr('Posesión','Possession','Possession','Ballbesitz','الاستحواذ'),
  pass:tr('Precisión de pase','Pass accuracy','Précision des passes','Passquote','دقة التمرير'),
  crosses:tr('Centros','Crosses','Centres','Flanken','عرضيات'),
  completed:tr('Pases completados','Completed passes','Passes réussies','Angekommene Pässe','تمريرات مكتملة'),
  conceded:tr('GC sin penaltis','Non-penalty GA','Buts subis hors penalty','Gegentore ohne Elfmeter','أهداف مستقبلة دون جزاء'),
  faced:tr('Remates recibidos','Shots faced','Tirs subis','Schüsse gegen','تسديدات ضد'),
  on:tr('A puerta recibidos','On target faced','Cadrés subis','Aufs eigene Tor','على مرمانا'),
  tackles:tr('Entradas','Tackles','Tacles','Tacklings','تدخلات'),
  interceptions:tr('Intercepciones','Interceptions','Interceptions','Abgefangene Bälle','اعتراضات'),
  clearances:tr('Despejes','Clearances','Dégagements','Klärungen','تشتيت'),
  saves:tr('Paradas','Saves','Arrêts','Paraden','تصديات'),
  corners:tr('Córneres revisados','Reviewed corners','Corners revus','Geprüfte Ecken','ركنيات مراجعة'),
  after:tr('Remates tras córner','Shots from corners','Tirs sur corner','Abschlüsse nach Ecke','تسديدات من ركنيات')
 };
 const legends=[m.teamName,tr('Rivales','Opponents','Adversaires','Gegner','المنافسون')];
 if(m.phaseGames.length===1&&m.covered.length===1){
  const r=m.covered[0];legends[1]=m.teamId===r.homeId?r.away:r.home;
 }
 const key=html('div',null,'fp-key');
 legends.forEach((name,i)=>key.append(html('b',name+(m.covered.length===1&&m.phaseGames[0]?.sides[i].shape?' · '+m.phaseGames[0].sides[i].shape:''))));
 key.append(html('small',tr('Por partido · cobertura por indicador','Per match · coverage per metric','Par match · couverture par indicateur','Pro Spiel · Abdeckung je Kennzahl','لكل مباراة · تغطية كل مؤشر')));
 for(const [id,title] of Object.entries(phases)){
  const b=button(title,()=>{select(id);change(id==='break'||id==='set'?id:'all')});
  b.dataset.phase=id;nav.append(b);
 }
 panel.append(nav,key,body);
 function select(id){
  state.phase=id;
  for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.phase===id));
  const grid=html('div',null,'fp-stats');body.replaceChildren(grid);
  for(const {key:k,n,values,percent} of comparison(m,id)){
   const cell=html('div'),head=html('div');cell.dataset.stat=k;
   head.append(html('b',names[k]),html('small',n+'/'+m.selection.count));cell.append(head);
   if(!n)cell.append(html('small','N/D'));
   else values.forEach((v,i)=>{
    const track=html('div'),fill=html('i'),label=html('strong',format(v,percent?1:2)+(percent?' %':''));
    label.setAttribute('aria-label',legends[i]+' · '+label.textContent);
    fill.style.width=(100*v/(percent?100:Math.max(...values)||1))+'%';
    const axis=html("span");axis.append(fill);track.append(axis,label);cell.append(track);
   });
   grid.append(cell);
  }
  const note=id==='break'?tr('Las medias de arriba incluyen solo contras con remate de PitchAPI.','Only counters ending in shots, for and against.','Contres avec tir, pour et contre.','Nur Konter mit Abschluss auf beiden Seiten.','هجمات مرتدة بتسديدة للفريق وضده فقط.'):
   id==='set'?tr('Córneres revisados por separado. Remates de córner, falta y saque de banda, sin penaltis.','Corners reviewed separately. Shots from corners, free kicks and throws, excluding penalties.','Corners vérifiés séparément. Tirs sur corner, coup franc et touche, hors penalty.','Ecken separat geprüft. Abschlüsse nach Ecken, Freistößen und Einwürfen ohne Elfmeter.','ركنيات مراجعة منفصلة. تسديدات الركنيات والمخالفات والتماس دون جزاء.'):
   tr('ISL · xG de FotMob solo en partidos sin penaltis para ambos equipos.','ISL · FotMob xG only for games with no penalties by either side.','ISL · xG FotMob sur les matchs sans penalty.','ISL · FotMob-xG nur für Spiele ohne Elfmeter.','ISL · أهداف متوقعة من FotMob للمباريات دون جزاء للفريقين.');
  body.append(html('small',note));
  if(id==='break')body.append(transitionList(m,tr,day));
  if(!['set','break'].includes(id))return;
  const participants=html('div',null,'fp-players');
  const description=id==='set'?tr('Lanzadores según acta','Corner takers on record','Tireurs de corner','Eckenschützen laut Bericht','منفذو الركنيات حسب التقرير'):
   tr('Rematadores en contraataque','Counterattack shooters','Tireurs en contre','Abschlüsse bei Kontern','المسددون في المرتدات');
  for(const [i,team] of legends.entries()){
   const players=phasePlayers(m,id,i);
   if(!players.length)continue;
   const group=html('div');
   group.append(html('b',description+' · '+team));
   const list=html('details');
   for(const [index,p] of players.entries()){
    const row=html('details');
    const title=html('summary',p.name||tr('Sin identificar','Unidentified','Non identifié','Unbekannt','غير محدد'));
    title.append(html('strong',format(p.events.length)));row.append(title);
    for(const e of p.events){
     const fixture=m.covered.find(r=>r.date===e.date);
     const goal=e.goal?' · '+tr('Gol','Goal','But','Tor','هدف'):'';
     const a=html('a',day(e.date)+' · '+fixture.home+' – '+fixture.away+' · '+e.clock+goal+' ↗');
     a.href='https://www.indiansuperleague.com/matchcentre/'+e.match;
     a.target='_blank';a.rel='noopener noreferrer';row.append(a);
     if(id==='break')appendReplay(row,m,e.match,tr);
    }
    (index<3?group:list).append(row);
   }
   if(players.length>3){
    list.prepend(html('summary','+ '+(players.length-3)+' '+tr('registros','entries','entrées','Einträge','سجلات')));
    group.append(list);
   }
   participants.append(group);
  }
  if(participants.children.length)body.append(participants);

 }
 select(state.phase||'attack');
 return {panel,select};
}

export async function showTactics(host,input,{tr,lang,day},state){
 const loading=tr('Comprobando campogramas…','Checking pitch maps…','Vérification des cartes…','Feldkarten werden geprüft…','جارٍ التحقق من الخرائط');
 const retry=()=>button(tr('Reintentar','Retry','Réessayer','Erneut versuchen','إعادة المحاولة'),()=>showTactics(host,input,{tr,lang,day},state));
 host.dataset.ready='false';host.replaceChildren(html('p',loading));
 let m;
 try{m=await loadTactics(input)}
 catch(error){
  console.error(error);host.dispatchEvent(new CustomEvent("fa-tactics-error",{bubbles:true,detail:error.stack}));
  host.replaceChildren(html('p',tr('N/D · No se pudo verificar la muestra','N/A · Unverified sample','N/D · Sélection non vérifiée','k. A. · Stichprobe nicht geprüft','تعذر التحقق من العينة')),retry());return;
 }
 if(!host.isConnected)return;
 const pitchCount=m.coverage.selectedCount,format=(v,d=0)=>v.toLocaleString(lang(),{maximumFractionDigits:d});
 const pct=v=>format(v*100,1)+' %';
 const actions=tr('acciones','actions','actions','Aktionen','حركة');
 const direction=tr('Ataque →','Attack →','Attaque →','Angriff →','→ الهجوم');
 const notAvailable=tr('N/D · La muestra no incluye coordenadas verificadas.','N/A · No verified coordinates in this sample.','N/D · Aucune coordonnée vérifiée.','k. A. · Keine geprüften Koordinaten.','لا تتوفر إحداثيات موثقة في العينة.');
 const heading=html('div',null,'fa-section-head'),grid=html('div',null,'ft-grid');
 const more=html('a',tr('Estudio de la muestra','Study sample','Étudier la sélection','Stichprobe öffnen','دراسة العينة')+' ↗');more.href=fullStudy(m.selection,lang());
 heading.append(html('h3',tr('Estudio táctico','Tactical study','Étude tactique','Taktische Analyse','الدراسة التكتيكية')+' · '+m.teamName),more);
 host.replaceChildren(heading);
 if(m.failed)host.append(html('p',tr('Ha fallado la verificación de alguna fuente.','Some evidence failed verification.','Source non vérifiée.','Quelle nicht bestätigt.','تعذر التحقق من بعض المصادر.')),retry());
 const selectors=html('div',null,'ft-tools');
 host.append(selectors,grid);
 if(m.documented.length){
  const prompt=tr('Seis campogramas de PitchAPI','Matches with maps','Matchs avec cartes','Spiele mit Feldkarten','مباريات مع خرائط');
  const list=pick(prompt,[['',prompt+' · '+m.documented.length],...m.documented.map(r=>[r.id,day(r.date)+' · '+r.home+' – '+r.away])],id=>{
   if(id)input.chooseMatch(id);
  });
  list.className='ft-picker';
  const current=m.documented.find(r=>input.games.length===1&&input.games[0].match.id===r.id);
  if(current)list.value=current.id;
  selectors.prepend(list);
 }
 const cards={};
 function card(key,title,count){
  const c=html('article',null,'fa-card ft-card');c.dataset.field=key;cards[key]=c;
  const head=html('div',null,'fa-section-head'),body=html('div',null,'ft-body');
  const size=button('⤢',()=>{
   if(c.closest('dialog')){c.closest('dialog').close();return}
   const dialog=html('dialog',null,'ft-dialog'),holder=document.createComment(key);
   c.before(holder);dialog.append(c);host.append(dialog);
   label(dialog,title);size.textContent='×';label(size,tr('Cerrar','Close','Fermer','Schließen','إغلاق'));
   dialog.onclose=()=>{holder.replaceWith(c);dialog.remove();size.textContent='⤢';label(size,expand);size.focus({preventScroll:true})};
   dialog.showModal();
  });
  const expand=tr('Ampliar','Expand','Agrandir','Vergrößern','تكبير')+' · '+title;
  label(size,expand);size.title=expand;
  const coverage=html('span',count+'/'+pitchCount,'ft-count');coverage.dataset.partial=String(count<pitchCount);
  head.append(html('h4',title),coverage,size);c.append(head,body);grid.append(c);
  if(!count)body.append(html('p',notAvailable,'ft-empty'));
  return body;
 }
 const activity=tr('Actividad con balón','On-ball activity','Activité avec ballon','Ballaktionen','النشاط بالكرة');
 const heat=card('heat',activity,m.coverage.heatCount);
 function paintActivity(body,title,data){
  const scale=html('div',null,'ft-scale');scale.dir='ltr';
  scale.append(html('span','0'),html('i'),html('span',format(Math.max(...data.field))),html('b',direction));
  body.replaceChildren(html('p',format(data.actions)+' '+actions+' · '+data.matchIds.length+' PJ'),heatmap(title,data.field),scale);
 }
 if(m.heat.available)paintActivity(heat,activity,m.heat);
 const filterLabel=tr('Remates','Shots','Tirs','Schüsse','التسديدات');
 const choices=[['all',tr('Todos los remates','All shots','Tous les tirs','Alle Schüsse','كل التسديدات')],['target',tr('A portería','On target','Cadrés','Aufs Tor','على المرمى')],
  ['break',tr('Contraataque','Fast break','Contre','Konter','هجمة مرتدة')],['set',tr('Balón parado','Set pieces','Phases arrêtées','Standards','كرات ثابتة')],['corner',tr('Tras córner','From corners','Sur corner','Nach Ecke','من ركنية')]];
 const events=pick(filterLabel,choices,value=>{state.shots=value;
  phases.select(value==='corner'?'set':['set','break'].includes(value)?value:state.phase==='defence'?'defence':'attack');
  drawShots()});
 events.value=state.shots||'all';events.disabled=!m.coverage.shotCount;
 selectors.append(html('small',tr('Cobertura por gráfico · partidos con datos / seleccionados','Chart coverage · matches with data / selected','Couverture · matchs documentés / sélectionnés','Abdeckung · erfasst / ausgewählt','التغطية · مباريات موثقة / مختارة')),events);
 const phases=phasePanel(m,state,tr,format,day,value=>{events.value=state.shots=value;drawShots()});
 selectors.before(phases.panel);
 const titles=[tr('Remates a favor','Shots for','Tirs pour','Eigene Schüsse','تسديدات الفريق'),tr('Remates en contra','Shots against','Tirs contre','Gegnerische Schüsse','تسديدات الخصم')];
 const goals=tr('goles','goals','buts','Tore','أهداف');
 const groups=[m.shotsFor,m.shotsAgainst];
 const holders=titles.map((title,i)=>card(i?'against':'for',title,groups[i].matchIds.length));
 function drawShots(){
  groups.forEach((group,i)=>{
   if(!group.available)return;
   const body=holders[i],rows=filterShots(group,events.value);
   const n=['set','corner','break'].includes(events.value)?m.coverage.classifiedCount:group.matchIds.length;
   const badge=body.parentNode.querySelector('.ft-count');
   badge.textContent=n+'/'+pitchCount;badge.dataset.partial=String(n<pitchCount);
   if(!rows||!n){body.replaceChildren(html('p',tr('N/D · Sin clasificación de la jugada','N/A · Play type unavailable','N/D · Type indisponible','k. A. · Spielart fehlt','نوع اللعب غير متاح'),'ft-empty'));return}
   const {root}=field(titles[i],true),detail=html('p',null,'ft-detail');
   const ordinary=rows.filter(e=>!e.ownGoal&&e.situation!=='Penalty');
   const tally=ordinary.filter(e=>e.goal).length;
   const total=ordinary.every(e=>Number.isFinite(e.xg))?format(ordinary.reduce((s,e)=>s+e.xg,0),2):'N/D';
   const meta=html('p',rows.filter(e=>!e.ownGoal).length+' '+filterLabel.toLocaleLowerCase(lang())+' · '+tally+' '+goals+' · '+total+' xG '+(rows.some(e=>e.isl)?rows.some(e=>!e.isl)?'ISL + PitchAPI':'ISL':'PitchAPI')+' '+tr('(goles y xG sin penaltis)','(goals and xG excl. pens)','(buts et xG hors penalty)','(Tore und xG ohne Elfmeter)','(دون جزاء)'));
   const credited=(group.ownAwarded||0)+groups[1-i].events.filter(e=>e.ownGoal&&e.goal).length;
   if(events.value==='all'&&credited)meta.append(' · +'+credited+' '+tr('en propia puerta','own goal','c. s. c.','Eigentor','هدف عكسي'));
   const initial=tr('Ver rematador y minuto','Shooter and minute','Tireur et minute','Schütze und Minute','المسدد والدقيقة');
   const options=[['',initial]],markers=new Map();let outside=0;
   const explain=(e)=>{
    if(e.situation==='Penalty'&&e.goal)return tr('Gol de penalti','Penalty goal','But sur penalty','Elfmetertor','هدف جزاء');
    if(e.outcome==='Block')return tr('Bloqueado','Blocked','Contré','Geblockt','محجوبة');
    if(e.outcome==='Saved')return tr('A puerta','On target','Cadré','Aufs Tor','على المرمى');
    switch(shotCode(e)){
     case 'B':return tr('Bloqueado','Blocked','Contré','Geblockt','محجوبة');
     case 'L':return tr('Despeje en la línea','Off the line','Sauvé sur la ligne','Auf der Linie','إبعاد من الخط');
    }
    if(e.ownGoal)return tr('Propia puerta','Own goal','C. S. C.','Eigentor','هدف عكسي');
    return {Goal:tr('Gol','Goal','But','Tor','هدف'),Miss:tr('Fuera','Miss','Hors cadre','Daneben','خارج'),Post:tr('Palo','Post','Poteau','Pfosten','القائم'),AttemptSaved:tr('Detenido','Saved','Arrêté','Gehalten','تصدى له')}[e.outcome];
   };
   function focus(id){
    chooser.value=id;
    for(const [key,node] of markers)node.classList.toggle('ft-selected',key===id);
    const e=rows.find(x=>x.id===id);
    detail.replaceChildren();
    if(e){
     const a=html('a',day(e.matchDate)+' ↗');a.href=e.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';
     const match=m.covered.find(row=>row.date===e.matchDate);
     detail.append(a,' · '+match.home+' – '+match.away+' · '+e.playerName+' '+e.minuteLabel+' · '+explain(e)+' · '+(e.xg==null?'N/D':format(e.xg,2))+' xG');
     appendReplay(detail,m,e.matchId,tr);
     if(markers.has(id))root.append(markers.get(id));
    }else detail.textContent=tr('Portería arriba · círculo lleno = gol','Goal at top · filled = goal','But en haut · plein = but','Tor oben · gefüllt = Tor','المرمى في الأعلى · دائرة ممتلئة = هدف');
   }
   for(const e of rows){
    const pt=shotPoint(e),text=e.playerName+' · '+e.minuteLabel+' · '+day(e.matchDate)+' · '+explain(e);
    options.push([e.id,text+(pt?'':' ↙')]);
    if(!pt){outside++;continue}
    const goal=e.goal&&!e.ownGoal,color=i?'#b23146':'#087450';
    const dot=svg('circle',{cx:pt[0],cy:pt[1],r:goal?11:7,fill:goal?color:'#ffffffcc',stroke:color,'stroke-width':3,'data-shot':e.id,'data-player':e.playerId});
    if(e.isl)dot.setAttribute("stroke-dasharray","5 2");
    interactive(dot,text,()=>focus(e.id));root.append(dot);markers.set(e.id,dot);
   }
   const chooser=pick(initial,options,focus);chooser.disabled=!rows.length;
   detail.setAttribute('aria-live','polite');focus('');
   body.replaceChildren(meta,root,chooser,detail);
   if(rows.some(e=>e.isl))body.append(html('p',tr('ISL · borde discontinuo, ubicación orientativa','ISL · dashed outline, approximate position','ISL · pointillés, position indicative','ISL · gestrichelt, ungefähre Position','ISL · إطار متقطع، موقع تقريبي')));
   if(outside)body.append(html('small','↙ '+outside+' · '+tr('Solo en lista por ubicación dudosa o fuera de campo','Unlocated or off chart, list only','Position inconnue ou hors cadre, liste seule','Unklar oder außerhalb, nur Liste','الموقع غير معروف أو خارج الرسم، في القائمة فقط')));
  });
 }
 drawShots();
 const networkTitle=tr('Red de pases','Pass network','Réseau de passes','Passnetz','شبكة التمرير');
 const n=m.passing,net=card('passes',networkTitle,n.matchIds.length);
 if(n.available){
  const names=new Map(n.nodes.map(p=>[p.id,p.name]));
  const player=pick(networkTitle,[['',tr('Conexiones principales','Top connections','Liens principaux','Häufigste Verbindungen','أبرز الروابط')],...n.nodes.map(p=>[p.id,(p.shirt==null?'':p.shirt+' · ')+p.name])],draw);
  const chart=html('div'),info=html('div',null,'ft-net-info');
  function draw(id){
   player.value=id;
   const {root,rows,links}=paintNetwork(networkTitle,n,id,draw);
   chart.replaceChildren(root);
   const details=html('details');
   details.append(html('summary',links.length+'/'+rows.length+' · '+tr('Conexiones','Connections','Connexions','Verbindungen','الروابط')));
   const summary=html('p',null,'ft-detail');
   rows.forEach((edge,i)=>{
    const desc=names.get(edge.from)+' → '+names.get(edge.to)+' · '+edge.count;
    if(i===0)summary.textContent=desc;
    details.append(html('div',desc));
   });
   info.replaceChildren(summary,details);
  }
  const full=n.windows.filter(w=>w.seconds===null).length;
  const fullLabel=tr('Partido completo','Full match','Match complet','Ganzes Spiel','المباراة كاملة');
  const until=tr('Primer cambio','First substitution','Premier changement','Erster Wechsel','أول تبديل');
  const period=full?(n.windows.length===1?fullLabel:until+' × '+(n.windows.length-full)+' · '+fullLabel+' × '+full):
    tr('Hasta el primer cambio','Until first substitution','Avant le premier changement','Bis zum ersten Wechsel','حتى أول تبديل');
  net.append(html('p',format(n.totalPasses)+' '+tr('pases','passes','passes','Pässe','تمريرة')+' · '+period),chart,player,info);
  draw('');
 }
 const laneTitle=tr('Carriles del último tercio','Final-third lanes','Couloirs du dernier tiers','Letztes Drittel','قنوات الثلث الأخير');
 const lanes=card('lanes',laneTitle,m.coverage.heatCount);
 const sides=[tr('Banda izquierda','Left wing','Aile gauche','Links','الجناح الأيسر'),tr('Carril central','Centre','Axe','Zentrum','العمق'),tr('Banda derecha','Right wing','Aile droite','Rechts','الجناح الأيمن')];
 if(m.lanes){
  lanes.append(html('p',format(m.lanes.total)+' '+actions+' · '+direction),lanePitch(laneTitle,m.lanes,sides,pct));
  const counts=html('div',null,'ft-thirds');
  m.lanes.counts.forEach((v,i)=>{const col=html('div');col.append(html('span',sides[i]),html('b',format(v)));counts.append(col)});
  lanes.append(counts,html('p',tr('Actividad con balón en las cinco últimas columnas de la rejilla.','On-ball activity in the last five grid columns.','Actions dans les cinq dernières colonnes.','Ballaktionen in den letzten fünf Spalten.','أنشطة الكرة في الأعمدة الخمسة الأخيرة.')));
 }else if(m.heat.available)lanes.append(html('p',tr('Sin acciones en el último tercio','No final-third actions','Aucune action dans le dernier tiers','Keine Aktionen im letzten Drittel','لا نشاط في الثلث الأخير')));
 const person=tr('Mapa individual','Player map','Carte individuelle','Spielerkarte','خريطة اللاعب');
 const personal=card('individual',person,m.coverage.heatCount);
 if(m.players.length){
  const players=m.players.slice().sort((a,b)=>b.actions-a.actions);
  const body=html('div');
  const choose=pick(person,players.map(p=>[p.key,p.name+' · '+format(p.actions)]),draw);
  function draw(key){
   const p=players.find(p=>p.key===key)||players[0];choose.value=p.key;
   state.player=p.key;
   const count=cards.individual.querySelector('.ft-count');
   count.textContent=p.matchIds.length+'/'+pitchCount;count.dataset.partial=String(p.matchIds.length<pitchCount);
   paintActivity(body,person,p);
  }
  personal.append(body,choose);draw(state.player);
  const excluded=m.covered.reduce((v,r)=>v+(r.unassigned||0),0);
  if(excluded)personal.append(html('p',format(excluded)+' · '+tr('acciones solo en el mapa colectivo','team-only actions','actions collectives non attribuées','nur im Team erfasst','إجراءات جماعية غير منسوبة')));
 }
 moreFields(m,card,tr,day,format);
 const missing=[];
 for(const id of ['heat','passes','lanes','individual']){
  if(cards[id].querySelector('.ft-empty')){
   missing.push(cards[id].querySelector('h4').textContent);
   cards[id].remove();
  }
 }
 if(missing.length){
  host.append(html('p','PitchAPI · '+tr('Sin cobertura en esta muestra','Unavailable in this sample','Indisponible sur cet échantillon','In dieser Auswahl nicht verfügbar','غير متاح في هذه العينة')+' · '+missing.join(' / '),'fr-missing'));
 }
 const sources=html('details',null,'ft-sources');
 sources.append(html('summary',tr('Partidos, fuentes y alcance','Fixtures, sources and scope','Matchs, sources et portée','Spiele, Quellen und Umfang','المباريات والمصادر والنطاق')+' · ISL / FotMob / ESPN / PitchAPI / StepOut · '+pitchCount+' PJ'));
 sources.append(html('p',tr('En PitchAPI, los nodos marcan el origen medio de pases completados hasta el primer cambio de cada equipo o el partido completo si no hay cambios registrados. El grosor indica frecuencia. Los mapas cuentan acciones con balón, sin seguimiento posicional.','Nodes show mean completed-pass origins up to the first substitution or full time if none was recorded. Width encodes frequency. Maps count on-ball actions, without tracking.','Origines moyennes des passes réussies avant le premier changement. Épaisseur selon la fréquence. Cartes des actions avec ballon.','Mittlere Passursprünge bis zum ersten Wechsel. Dicke nach Häufigkeit. Ballaktionen ohne Tracking.','متوسط بداية التمريرات المكتملة حتى التبديل الأول. السماكة للتكرار والخرائط لحركة الكرة.')));
 sources.append(html('p',tr('Los gráficos de StepOut muestran sus propias zonas y conexiones. Las cifras de equipo proceden de ISL, las entradas, despejes y paradas de FotMob y ESPN. Los campogramas usan PitchAPI o el acta ISL. ≠ indica diferencias entre proveedores.','Team totals from ISL, tackles, clearances and saves from FotMob and ESPN. Charts from PitchAPI or ISL. ≠ indicates provider differences.','Totaux ISL, tacles, dégagements et arrêts FotMob et ESPN. Cartes PitchAPI ou ISL. ≠ écart entre sources.','Summen ISL, Tacklings, Klärungen und Paraden FotMob und ESPN. Karten PitchAPI oder ISL. ≠ Abweichung.','المجاميع من ISL والتدخلات والتشتيت والتصديات من FotMob وESPN والخرائط من PitchAPI أو ISL. ≠ اختلاف المصادر.')));
 for(const row of m.covered){
  const a=html('a',day(row.date)+' · '+row.home+' – '+row.away+' ↗');
  a.href=row.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';
  const line=html('div');
  line.append(a,html('span',activity+' · PitchAPI '+(row.grid?'✓':'N/D')),html('span',filterLabel+' '+(row.spatial?'PitchAPI':row.extra?'ISL':'N/D')+' · '+networkTitle+' '+(row.spatial?'PitchAPI':row.step&&m.review.networks.some(z=>z.match===row.phase.id)?'StepOut':'N/D')));
  if(row.phase){
   const f=row.phase,links=html('span',f.sides.some(s=>s.differences.length)?'≠ ':'');
   for(const [name,url] of [['ISL','https://www.indiansuperleague.com/matchcentre/'+f.id],['FotMob',f.fotmob],['ESPN',f.espn]]){
    const link=html('a',name+' ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';links.append(link,' ');
   }
   if(row.step)links.append(refLink(row.step,'StepOut'));
   line.append(links);
  }
  sources.append(line);
 }
 host.append(sources);host.dataset.ready='true';host.dataset.club=m.teamId;
}
