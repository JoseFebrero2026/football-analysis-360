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
let role='K',data,fields,chosen,sort='score',asc=false;
const option=(v,t)=>new Option(t,v);
const goa=q=>q.club==='FCG';
const rowName=q=>q.disp+' · '+q.club;
const button=(q,title)=>'<button data-id="'+q.pid+'"><small>'+title+'</small><b>'+q.disp+'</b>'+q.club+' · '+(q.rank?'#'+q.rank+' · '+fmt(q.score,1):'Sin puesto')+'</button>';
const uniq=a=>[...new Set(a)];
function init(r,reset=true){
 role=r;sort='score';asc=false;
 if(reset){$('scope').value='25';$('search').value='';$('model').value='base'}
 $('model').hidden=!'MCL'.includes(r);
 data=rank(r,$('model').value==='robos');
 fields=uniq([...Object.keys(data.weights),...extra[r]]);
 chosen=data.eligible.find(goa)||data.eligible[0];
 $('roles').innerHTML=Object.keys(profiles).map(k=>'<button data-role="'+k+'" aria-pressed="'+(r===k)+'">'+profiles[k][0]+'</button>').join('');
 $('question').textContent=profiles[r][1];
 $('sampling').textContent=data.eligible.length+' clasificados de '+data.rows.length+' · Mínimo 180 minutos · Sin penaltis · '+($('model').value==='base'?'Índice del informe':'Prueba con 10 puntos de peso trasladados de entradas a eficacia');
 $('cards').innerHTML=button(chosen,'REFERENCIA GOA')+data.market.map((q,i)=>button(q,'MERCADO 0'+(i+1))).join('');
 $('axes').replaceChildren(...profiles[r].slice(2).map(([x,y],i)=>option(i,label(x)+' → '+label(y))));
 $('context').textContent=notes[r];
 $('weights').innerHTML=fields.map(k=>'<div class="item"><span class="pill">'+(data.weights[k]?data.weights[k]+' %':'Contexto')+'</span><b>'+label(k)+'</b><p>'+metrics[k][1]+'</p></div>').join('');
 paint();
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
 $('name').textContent=q.disp+' · '+q.club+' #'+q.no;
 $('detail').textContent=q.mins+' minutos · '+q.gp+' partidos · '+(q.rank?'Puesto '+q.rank+' · Índice '+fmt(q.score,1)+' · Cobertura '+q.power+' %':'Sin clasificación');
 $('parts').innerHTML='<div class="scroll"><table><thead><tr><th>Métrica</th><th>Valor</th><th>Percentil</th><th>Aporte</th></tr></thead><tbody>'+fields.map(k=>{
  const v=q.parts[k];return '<tr><td>'+label(k)+'</td><td>'+value(q,k)+'</td><td>'+(v?fmt(v.pct,0):'–')+'</td><td class="'+(v?.delta>0?'positive':'negative')+'">'+(v?(v.delta>0?'+':'')+fmt(v.delta,2):'–')+'</td></tr>';
 }).join('')+'</tbody></table></div>';
 const pairs={K:[['Paradas','saves','onGoal'],['Alto xG','high','highN']],M:[['Duelos','du','duN']],C:[['Aéreos','da','daN']],A:[['Al área','pag','pai']],W:[['Regates','won','tries']]};
 const counts=[...(pairs[role]||[])];
 if('MCL'.includes(role))counts.push(['Robos','twon','tatt'],['Pases','good_passes','total_passes']);
 if('WL'.includes(role))counts.push(['Centros con remate','ch','cr']);
 const events=(q.examples||[]).map(([game,min,v,url])=>'<p><a href="'+url+'" target="_blank" rel="noopener">'+game+' · '+min+'′ · '+(role==='K'?'xG '+fmt(v,3):v==='V'?'Victoria':v==='E'?'Empate':'Gol')+'</a></p>').join('');
 $('events').innerHTML='<p class="muted">'+counts.map(([l,n,t])=>l+' '+(q[n]==null||q[t]==null?'N/D':q[n]+'/'+q[t])).join(' · ')+'</p>'+(events?'<details><summary>'+(role==='K'?'Paradas de alto xG':'Goles sin penalti')+'</summary>'+events+'</details>':'')+'<a target="_blank" rel="noopener" href="'+q.url+'">Ficha de la fuente ↗</a>';
}
function paint(){chart();detail();table()}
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
init('K');
