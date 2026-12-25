import {loadTactics,filterShots,shotPoint,fullStudy} from './isl-team-tactics.js';
import {shotCode} from './isl-shot-filter.js';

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

export async function showTactics(host,input,{tr,lang,day},state){
 const loading=tr('Comprobando campogramas…','Checking pitch maps…','Vérification des cartes…','Feldkarten werden geprüft…','جارٍ التحقق من الخرائط');
 const retry=()=>button(tr('Reintentar','Retry','Réessayer','Erneut versuchen','إعادة المحاولة'),()=>showTactics(host,input,{tr,lang,day},state));
 host.dataset.ready='false';host.replaceChildren(html('p',loading));
 let m;
 try{m=await loadTactics(input)}
 catch{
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
  const prompt=tr('Partidos con campogramas','Matches with maps','Matchs avec cartes','Spiele mit Feldkarten','مباريات مع خرائط');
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
  ['set',tr('Balón parado','Set pieces','Phases arrêtées','Standards','كرات ثابتة')],['corner',tr('Tras córner','From corners','Sur corner','Nach Ecke','من ركنية')]];
 const events=pick(filterLabel,choices,value=>{state.shots=value;drawShots()});
 events.value=state.shots||'all';events.disabled=!m.coverage.shotCount;
 selectors.append(html('small',tr('Cobertura por gráfico · partidos con datos / seleccionados','Chart coverage · matches with data / selected','Couverture · matchs documentés / sélectionnés','Abdeckung · erfasst / ausgewählt','التغطية · مباريات موثقة / مختارة')),events);
 const titles=[tr('Remates a favor','Shots for','Tirs pour','Eigene Schüsse','تسديدات الفريق'),tr('Remates en contra','Shots against','Tirs contre','Gegnerische Schüsse','تسديدات الخصم')];
 const goals=tr('goles','goals','buts','Tore','أهداف');
 const groups=[m.shotsFor,m.shotsAgainst];
 const holders=titles.map((title,i)=>card(i?'against':'for',title,groups[i].matchIds.length));
 function drawShots(){
  groups.forEach((group,i)=>{
   if(!group.available)return;
   const body=holders[i],rows=filterShots(group,events.value);
   if(!rows){body.replaceChildren(html('p',notAvailable));return}
   const {root}=field(titles[i],true),detail=html('p',null,'ft-detail');
   const tally=rows.filter(e=>e.goal&&!e.ownGoal).length;
   const total=rows.reduce((s,e)=>s+e.xg,0);
   const meta=html('p',rows.length+' '+filterLabel.toLocaleLowerCase(lang())+' · '+tally+' '+goals+' · '+format(total,2)+' xG');
   const credited=groups[1-i].events.filter(e=>e.ownGoal&&e.goal).length;
   if(events.value==='all'&&credited)meta.append(' · +'+credited+' '+tr('en propia puerta','own goal','c. s. c.','Eigentor','هدف عكسي'));
   const initial=tr('Ver rematador y minuto','Shooter and minute','Tireur et minute','Schütze und Minute','المسدد والدقيقة');
   const options=[['',initial]],markers=new Map();let outside=0;
   const explain=(e)=>{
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
     detail.append(a,' · '+match.home+' – '+match.away+' · '+e.playerName+' '+e.minuteLabel+' · '+explain(e)+' · '+format(e.xg,2)+' xG');
     if(markers.has(id))root.append(markers.get(id));
    }else detail.textContent=tr('Portería arriba · círculo lleno = gol','Goal at top · filled = goal','But en haut · plein = but','Tor oben · gefüllt = Tor','المرمى في الأعلى · دائرة ممتلئة = هدف');
   }
   for(const e of rows){
    const pt=shotPoint(e),text=e.playerName+' · '+e.minuteLabel+' · '+day(e.matchDate)+' · '+explain(e);
    options.push([e.id,text+(pt?'':' ↙')]);
    if(!pt){outside++;continue}
    const goal=e.goal&&!e.ownGoal,color=i?'#b23146':'#087450';
    const dot=svg('circle',{cx:pt[0],cy:pt[1],r:goal?11:7,fill:goal?color:'#ffffffcc',stroke:color,'stroke-width':3,'data-shot':e.id,'data-player':e.playerId});
    interactive(dot,text,()=>focus(e.id));root.append(dot);markers.set(e.id,dot);
   }
   const chooser=pick(initial,options,focus);chooser.disabled=!rows.length;
   detail.setAttribute('aria-live','polite');focus('');
   body.replaceChildren(meta,root,chooser,detail);
   if(outside)body.append(html('small','↙ '+outside+' · '+tr('Desde campo propio, solo en la lista','Own half, list only','Camp propre, liste seule','Eigene Hälfte, nur Liste','من نصف الملعب الدفاعي، في القائمة فقط')));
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
  net.append(html('p',format(n.totalPasses)+' '+tr('pases','passes','passes','Pässe','تمريرة')+' · '+tr('Hasta el primer cambio','Until first substitution','Avant le premier changement','Bis zum ersten Wechsel','حتى أول تبديل')),chart,player,info);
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
 }
 const sources=html('details',null,'ft-sources');
 sources.append(html('summary',tr('Partidos, fuentes y alcance','Fixtures, sources and scope','Matchs, sources et portée','Spiele, Quellen und Umfang','المباريات والمصادر والنطاق')+' · PitchAPI · '+pitchCount+' PJ'));
 sources.append(html('p',tr('Los nodos marcan el origen medio de pases completados hasta el primer cambio. El grosor indica frecuencia. Los mapas cuentan acciones con balón, sin seguimiento posicional.','Nodes show mean completed-pass origins up to the first substitution. Width encodes frequency. Maps count on-ball actions, without tracking.','Origines moyennes des passes réussies avant le premier changement. Épaisseur selon la fréquence. Cartes des actions avec ballon.','Mittlere Passursprünge bis zum ersten Wechsel. Dicke nach Häufigkeit. Ballaktionen ohne Tracking.','متوسط بداية التمريرات المكتملة حتى التبديل الأول. السماكة للتكرار والخرائط لحركة الكرة.')));
 for(const row of m.covered){
  const a=html('a',day(row.date)+' · '+row.home+' – '+row.away+' ↗');
  a.href=row.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';
  const line=html('div');
  line.append(a,html('span',activity+' '+(row.grid?'✓':'N/D')),html('span',filterLabel+' / '+networkTitle+' '+(row.spatial?'✓':'N/D')));sources.append(line);
 }
 host.append(sources);host.dataset.ready='true';host.dataset.club=m.teamId;
}
