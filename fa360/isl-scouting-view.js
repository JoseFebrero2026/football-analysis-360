import {totals,matchIndex} from './isl-scouting-evidence.js';
import {dataset} from './isl-scouting-data.js';
import {additions,expanded,gaps,videoFor,reconcile} from './isl-scouting-metrics.js';
import {profiles,metrics,rank,extra} from './isl-scouting.js';
const $=id=>document.getElementById(id);
const fmt=(x,n=2)=>Number.isFinite(x)?x.toLocaleString('es-ES',{minimumFractionDigits:n,maximumFractionDigits:n}):'N/D';
const label=k=>metrics[k][0];
const value=(q,k)=>fmt(q[k],['goals','gw','eq','first','ga','inGa','highN','high','daN','duN','tatt','gplay'].includes(k)?0:label(k).includes('%')?1:2);
const notes={
 D:'Los goles a un toque son mínimos documentados. No reciben peso porque la cobertura de vídeo varía. Los goles de victoria y empate se identifican con el marcador final.',
 W:'Compara intentos y acierto. Un centro puede acabar en remate sin convertirse en asistencia.',
 A:'El pase clave sin gol termina en remate. El pase al área puede no generar remate. Un mismo pase puede cumplir ambos criterios.',
 M:'El éxito en la entrada se mide con intentos y robos del mismo proveedor. Las recuperaciones se cuentan aparte.',
 C:'Interpreta el acierto aéreo con el número de disputas. Los despejes y las recuperaciones no se suman a los duelos ganados.',
 L:'La relación entre centros al área y remates describe la producción ofensiva. El porcentaje depende también de los rematadores.',
 K:'El xG mide el peligro previo y el xGOT incorpora la colocación del remate. Solo hubo diez paradas de alto xG en este corte. Se presentan como contexto, sin peso en el índice.'
};
let baseFields,allFields;
let role='K',data,fields,chosen,sort='score',asc=false;
const option=(v,t)=>new Option(t,v);
const goa=q=>q.club==='FCG';
const rowName=q=>q.disp+' · '+q.club;
const button=(q,title)=>'<button data-id="'+q.pid+'"><small>'+title+'</small><b>'+q.disp+'</b>'+q.club+' · '+(q.rank?'#'+q.rank+' · '+fmt(q.score,1):'Sin puesto')+'</button>';
const uniq=a=>[...new Set(a)];
$('positionPicker').replaceChildren(...Object.entries(profiles).map(([k,v])=>option(k,v[0])));
$('positionPicker').onchange=()=>init($('positionPicker').value);
function init(r,reset=true){
 $('positionPicker').value=r;
 role=r;sort='score';asc=false;
 if(reset){$('scope').value='25';$('search').value='';$('model').value='base'}
 $('model').hidden=!'MCL'.includes(r);
 data=rank(r,$('model').value==='robos');
 allFields=uniq([...Object.keys(data.weights),...extra[r]]);
 baseFields=allFields.filter(k=>!expanded[k]);selectFields();
 $('lookup').value='';
 chosen=data.eligible.find(goa)||data.eligible[0];
 $('roles').innerHTML=Object.keys(profiles).map(k=>'<button data-role="'+k+'" aria-pressed="'+(r===k)+'">'+profiles[k][0]+'</button>').join('');
 $('question').textContent=profiles[r][1];
 $('sampling').textContent=data.eligible.length+' clasificados de '+data.rows.length+' · Mínimo 180 minutos · Sin penaltis · '+($('model').value==='base'?'Índice del informe':'Prueba con 10 puntos de peso trasladados de entradas a eficacia');
 $('cards').innerHTML=button(chosen,'REFERENCIA GOA')+data.market.map((q,i)=>button(q,'MERCADO 0'+(i+1))).join('');
 $('axes').replaceChildren(...profiles[r].slice(2).map(([x,y],i)=>option(i,label(x)+' → '+label(y))));
 $('context').textContent=notes[r];
 $('gaps').textContent=gaps[r];
 glossary();
 paint();
}
function selectFields(){
 const mode=$('metric').value;
 fields=mode==='base'?baseFields:mode==='new'?additions[role]:allFields;
}
const simplify=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function glossary(){
 const query=simplify($('lookup').value.trim());
 const keys=allFields.filter(k=>simplify(metrics[k].join(' ')).includes(query));
 const n=data.eligible.length;
 $('glossCount').textContent=keys.length+' de '+allFields.length+' indicadores · '+profiles[role][0];
 $('weights').innerHTML=keys.map(k=>{
  const count=data.eligible.filter(q=>Number.isFinite(q[k])).length;
  const source=metrics[k][3]||(['tatt','tsucc','pap','pa90','pai90'].includes(k)?'StepOut':
   ['vol','passP','int90','cr90','ch90','crP','a90','cc90','dec90','gw','eq','kp90'].includes(k)?'ISL':
   k==='first'?'FotMob y revisión de acciones':'FotMob');
  const weight=data.weights[k]?data.weights[k]+' %':'Contexto';
  return '<div class="item"><span class="pill">'+weight+'</span><b>'+label(k)+'</b><small>'+source+' · '+count+' / '+n+' con dato</small><p>'+metrics[k][1]+'</p></div>';
 }).join('');
}
function table(){
 const s=$('scope').value;
 const norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const text=norm($('search').value.trim());
 let a=data.rows.filter(q=>(s==='low'?!q.rank:q.rank&&(s!=='ext'||!goa(q))&&(s!=='goa'||goa(q)))&&norm(rowName(q)).includes(text));
 const count=a.length;
 a.sort((p,q)=>p[sort]==null||q[sort]==null?Number(p[sort]==null)-Number(q[sort]==null):(asc?1:-1)*(p[sort]-q[sort])||p.rank-q.rank);
 if(s==='25')a=a.slice(0,25);
 const th=(k,t)=>'<th><button data-sort="'+k+'">'+t+(sort===k?asc?' ↑':' ↓':'')+'</button></th>';
 $('list').innerHTML='<table><thead><tr><th>Pos. · Jugador</th><th>Club</th>'+th('mins','Min')+th('score','Índice')+fields.map(k=>th(k,label(k))).join('')+'</tr></thead><tbody>'+a.map(q=>'<tr class="'+(chosen===q?'sel':goa(q)?'goa':'')+'"><td><button data-id="'+q.pid+'">'+(q.rank||'–')+' · '+q.disp+'</button></td><td>'+q.club+'</td><td>'+q.mins+'</td><td><b>'+fmt(q.score,1)+'</b></td>'+fields.map(k=>'<td>'+value(q,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 $('count').textContent=a.length+' de '+count+' en este filtro · N/D indica dato ausente o denominador nulo.';
}
function chart(){
 const [x,y]=profiles[role][2+Number($('axes').value)];
 const a=data.eligible.filter(q=>Number.isFinite(q[x])&&Number.isFinite(q[y]));
 $('chartTitle').textContent=profiles[role][0]+' · '+a.length+' con ambos datos';
 const max=k=>Math.max(1,...a.map(q=>q[k]))*1.05;
 const X=max(x),Y=max(y),px=q=>64+q[x]/X*467,py=q=>268-q[y]/Y*218;
 const tx=(i,j,t,anchor='middle')=>'<text x="'+i+'" y="'+j+'" text-anchor="'+anchor+'" fill="#395664" font-size="14">'+t+'</text>';
 const dots=new Map();
 let svg='<svg viewBox="0 0 560 334" role="group" aria-label="Dispersión por jugador">'+tx(6,25,'Y · '+label(y),'start')+tx(298,326,'X · '+label(x));
 for(let i=0;i<=4;i++){
  const u=64+467*i/4,v=268-218*i/4;
  svg+='<path d="M64 '+v+'H531 M'+u+' 50V268" fill="none" stroke="#dae5e9"/>'+tx(54,v+5,fmt(i*Y/4,1),'end')+tx(u,292,fmt(i*X/4,1));
 }
 for(const q of a){
  const key=q[x]+'|'+q[y];if(!dots.has(key))dots.set(key,[]);dots.get(key).push(q);
 }
 const line=q=>rowName(q)+' · '+label(x)+' '+value(q,x)+' · '+label(y)+' '+value(q,y);
 for(const group of dots.values()){
  const q=group.find(v=>v===chosen)||group.find(goa)||group[0];
  const next=group[(group.indexOf(q)+1)%group.length];
  const title=group.map(line).join(' / ');
  svg+='<circle tabindex="0" role="button" aria-label="'+title+'" data-id="'+next.pid+'" cx="'+px(q)+'" cy="'+py(q)+'" r="'+(group.length>1?11:q===chosen?8:6)+'" fill="'+(q===chosen?'#b03b26':goa(q)?'#dca62a':'#146271')+'"><title>'+title+'</title></circle>';
  if(group.length>1)svg+='<text pointer-events="none" x="'+px(q)+'" y="'+(py(q)+4)+'" text-anchor="middle" fill="white" font-size="11">'+group.length+'</text>';
 }
 $('plot').innerHTML=svg+'</svg>';
 $('legend').innerHTML='● Liga　<span class="legend">● Goa</span>　<span class="negative">● Selección</span> · Toca un punto para ver al jugador. Los números agrupan valores idénticos.';
 $('point').textContent=a.includes(chosen)?line(chosen):'Fuera del gráfico por minutos o datos insuficientes.';
}
function detail(){
 const q=chosen;
 $('roleMinutes').href='./minutos-isl.html?pid='+q.pid;
 $('progression').href='./progresion-isl.html?role='+role+'&pid='+q.pid;
 $('name').textContent=q.disp+' · '+q.club+' #'+q.no;
 $('detail').textContent=q.mins+' minutos · '+q.gp+' partidos · '+(q.rank?'Puesto '+q.rank+' · Índice '+fmt(q.score,1)+' · Datos para el '+q.power+' % del índice':'Sin clasificación');
 $('parts').innerHTML='<div class="scroll"><table><thead><tr><th>Métrica</th><th>Valor</th><th>Percentil</th><th>Aporte</th></tr></thead><tbody>'+fields.map(k=>{
  const v=q.parts[k];return '<tr><td>'+label(k)+'</td><td>'+value(q,k)+'</td><td>'+(v?fmt(v.pct,0):'–')+'</td><td class="'+(v?.delta>0?'positive':'negative')+'">'+(v?(v.delta>0?'+':'')+fmt(v.delta,2):'–')+'</td></tr>';
 }).join('')+'</tbody></table></div>';
 const pairs={K:[['Paradas','saves','onGoal'],['Alto xG','high','highN']],M:[['Duelos','du','duN']],C:[['Aéreos','da','daN']],A:[['Al área','pag','pai']],W:[['Regates','won','tries']]};
 const counts=[...(pairs[role]||[])];
 if('MCL'.includes(role))counts.push(['Robos','twon','tatt'],['Pases','good_passes','total_passes']);
 if('WL'.includes(role))counts.push(['Centros con remate','ch','cr']);
 const t=totals[q.pid];
 if(role==='K')counts.push(['Sin encajar ajustado',t.clean,q.gp],['Juego largo',t.lb,t.la]);
 if('AWD'.includes(role))counts.push(['A puerta',t.sot,t.sh]);
 const ratios=counts.map(([l,n,d])=>{
  const a=typeof n==='string'?q[n]:n,b=typeof d==='string'?q[d]:d;
  return l+' '+(a==null||b==null?'N/D':a+'/'+b);
 });
 const partial=[];
 if(fields.includes('third90')&&t.third==null)partial.push('Último tercio '+t.tgames+'/'+q.gp);
 if(fields.includes('longPct')&&t.la==null)partial.push('Envíos largos '+t.lgames+'/'+q.gp);
 $('events').innerHTML='<p class="muted">'+ratios.join(' · ')+'</p>'+(partial.length?'<p class="note">Registro parcial en partidos jugados · '+partial.join(' · ')+'</p>':'')+
  '<a target="_blank" rel="noopener" href="'+q.url+'">Ficha de origen ↗</a>'+(q.url===t.stat?'':' · <a target="_blank" rel="noopener" href="'+t.stat+'">FotMob ↗</a>');
}
function paint(){chart();detail();table();film(true)}
$('lookup').oninput=glossary;
$('metric').onchange=()=>{selectFields();sort='score';asc=false;detail();table()};
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-role],[data-sort],[data-id]');if(!t)return;
 const {role:r,sort:k,id}=t.dataset;
 if(r)init(r);
 if(k){asc=sort===k?!asc:metrics[k]?.[2]==='low';sort=k;table()}
 if(id){chosen=data.rows.find(q=>String(q.pid)===id);paint();if(t.matches('button')&&!t.querySelector('small'))$('name').scrollIntoView({block:'center'})}
});
$('plot').onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.dataset.id){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}};
$('model').onchange=()=>init(role,false);
$('scope').onchange=table;$('search').oninput=table;$('axes').onchange=chart;
const footballers=new Map(Object.values(dataset.rows).flat().map(q=>[q.pid,q.disp]));
const squadCodes=new Map(Object.values(dataset.rows).flat().map(q=>[totals[q.pid].clubId,q.club]));
function film(reset){
 const q=chosen,all=videoFor(q),keeper=role==='K';
 $('player').replaceChildren();
 const filter=$('clipFilter');
 if(reset){
  filter.replaceChildren(option('all','Todas las acciones'),option('goals',keeper?'Goles encajados':'Goles marcados'),option('saves',keeper?'Paradas de alto xG':'Tiros de alto xG parados'));
  if(!keeper)filter.add(option('direct','A un toque · mínimo'));
  filter.hidden=!all.length;
 }
 const items=all.filter(e=>filter.value==='all'||(filter.value==='direct'?e.contact:filter.value==='goals'?e.outcome!=='P':e.outcome==='P'));
 $('filmTitle').textContent=q.disp+' · '+items.length+(items.length===1?' acción':' acciones');
 $('filmNote').textContent=(items.length?'Intervalos orientativos de hasta 30 s. Se necesita conexión para ver el vídeo.':'Sin acciones enlazadas en esta selección.')+' Se incluyen goles sin penalti y paradas con xG ≥ 0,30. El marcador conserva todos los goles.';
 $('clips').replaceChildren();
 for(const e of items){
  const [,date,h,a]=matchIndex.find(m=>m[0]===e.id);
  const game=squadCodes.get(h)+' '+e.h+'–'+e.a+' '+squadCodes.get(a);
  const b=document.createElement('button');
  const title=e.title+' · '+e.minute+'′ · '+footballers.get(e.opponent)+(e.contact?' · '+e.contact:'');
  const sub=document.createElement('small');
  sub.textContent=date.slice(8)+'/'+date.slice(5,7)+' · '+game+' · xG '+fmt(e.xg,3);
  b.textContent=title;b.append(sub);
  if(keeper&&e.outcome!=='P')b.className='bad';
  b.onclick=()=>{
   const group=$('player'),info=document.createElement('p');
   info.textContent=title+' · '+game;
   const frame=document.createElement('iframe');
   frame.title=info.textContent;frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.src='https://www.youtube-nocookie.com/embed/'+e.video+'?start='+e.start+'&end='+e.end+'&playsinline=1&rel=0';
   const nav=document.createElement('div');nav.className='bar';
   const links=[['Emisión desde la acción ↗','https://www.youtube.com/watch?v='+e.video+'&t='+e.start+'s'],['Acta ↗','https://www.indiansuperleague.com/matchcentre/'+e.id],['Tiros ↗',e.url]];
   if(e.key&&/^https?:$/.test(location.protocol))links.push(['Videoteca', 'videoteca-abp.html?'+new URLSearchParams({view:'goals',event:e.key,scope:e.key.split('-goal-')[0]})]);
   for(const [title,url] of links){
    const a=document.createElement('a');a.href=url;a.textContent=title;a.target='_blank';a.rel='noopener';nav.append(a);
   }
   const close=document.createElement('button');close.textContent='Cerrar vídeo';close.onclick=()=>{group.replaceChildren();b.focus()};
   nav.append(close);group.replaceChildren(info,frame,nav);group.scrollIntoView({block:'nearest'});
  };
  $('clips').append(b);
 }
}
$('clipFilter').onchange=()=>film(false);
async function monitor(){
 if(!/^https?:$/.test(location.protocol)){
  $('fresh').textContent='Copia autónoma · corte verificado del 22/12/2026';return;
 }
 try{
  const {createCurrentResultsStore,formatCurrentDay}=await import('./isl-current-results-engine.js');
  const store=createCurrentResultsStore({includeAdvanced:false,onUpdate:s=>{
   $('refresh').disabled=s.loading;
   if(s.loading){$('fresh').textContent='Contrastando el calendario de liga…';return}
   const list=$('syncList');list.replaceChildren();
   if(!s.data||s.dataError){$('fresh').textContent='No se pudo verificar el calendario. Se mantiene la muestra del 22/12/2026.';return}
   const {extra,changed,missing}=reconcile(s.data);
   const fresh=s.status?.status==='ok'&&!s.statusError&&s.status?.last_success_at===s.data.checked_at;
   const prefix=(fresh?'Resultados':'Última copia disponible')+' hasta el '+formatCurrentDay(s.data.latest_result_date)+' · ';
   $('fresh').textContent=prefix+(extra.length+changed.length+missing.length===0?'Coinciden los '+matchIndex.length+' partidos y marcadores.':
    extra.length+' partidos por incorporar · '+changed.length+' correcciones · '+missing.length+' ausentes de la copia. El índice conserva su fecha de corte.');
   for(const m of extra.concat(changed)){
    const li=document.createElement('li');
    li.textContent=formatCurrentDay(m.date)+' · '+m.home+' '+m.home_goals+'–'+m.away_goals+' '+m.away;
    list.append(li);
   }
  }});
  $('refresh').hidden=false;$('refresh').onclick=()=>store.refresh();
  store.refresh();
  setInterval(()=>{if(!document.hidden)store.refresh()},15*60*1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)store.refresh()});
 }catch{$('fresh').textContent='Comprobación no disponible · datos de scouting del 22/12/2026'}
}
monitor();

const params=new URLSearchParams(location.search);
init(Object.hasOwn(profiles,params.get('role'))?params.get('role'):'K');
const requested=data.rows.find(p=>p.pid===Number(params.get('pid')));
if(requested){chosen=requested;paint()}

