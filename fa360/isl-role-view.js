import { data } from './isl-progression-data.js';
import { all, sample, totals, label, assigned } from './isl-role-minutes.js?v=20261225q';

const $=id=>document.getElementById(id);
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>n.toLocaleString('es-ES');
const date=m=>m.date.slice(5).split('-').reverse().join('/');
const match=m=>date(m)+' · '+m.h+' – '+m.a;
const link=(url,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(text)+'</a>';
const table=(head,rows)=>'<table><thead><tr>'+head.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const profile=r=>'<a href="?pid='+r.p.pid+'">'+esc(r.p.name)+'</a>';
const source=r=>['https://www.indiansuperleague.com/matchcentre/'+r.mid,r.fixture.fot,'https://www.stepout.ai/tournament/Indian%20Super%20League%202026_27/2027/matches/'+r.fixture.so];
const sorted=items=>items.sort((a,b)=>a[1].localeCompare(b[1],'es'));
const fields=['club','pid','mid','role','status','limit','formation','venue'];
const query=new URLSearchParams(location.search);
function options(id,title,items,value){
  $(id).replaceChildren(new Option(title,''),...items.map(([k,v])=>new Option(v,k)));
  $(id).value=String(value||'');
  if($(id).selectedIndex<0)$(id).selectedIndex=0;
}
function roster(value){
  const club=$('club').value;
  const players=data.rows.filter(p=>!club||p.club===club);
  options('pid','Todos los jugadores',sorted(players.map(p=>[p.pid,p.name+' · '+p.club])),value);
}
function matches(value){
  const ids=new Set(sample({club:$('club').value,pid:$('pid').value}).map(r=>r.mid));
  options('mid','Todos los partidos',Array.from(ids,mid=>[mid,match(data.matches[mid])]),value);
}
const player=data.rows.find(p=>p.pid===Number(query.get('pid')));
options('club','Toda la liga',sorted(Object.entries(data.clubs)),player?.club||query.get('club'));
roster(player?.pid);
matches(query.get('mid'));
options('role','Todos los puestos',sorted(totals(all).roles.map(r=>[r.role,label(r.role)])),query.get('role'));
options('formation','Todos los sistemas',[...new Set(all.map(g=>g.t.fm).filter(Boolean))].sort().map(x=>[x,x]),query.get('formation'));
for(const id of ['limit','status','venue'])if([...$(id).options].some(o=>o.value===query.get(id)))$(id).value=query.get(id);
if($('mid').value)$('limit').value='';
let rows=[],page=0;
const size=20;
const passes=(r,i)=>r.channels?r.channels.slice(i,i+3).join(' / '):'N/D';
const clock=s=>[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
const roleTag=(r,role)=>'<b class="'+(assigned(r,role)?'ok':'pending')+'">'+label(role)+'</b>';
const desc=r=>r.segments.map(([role,n])=>roleTag(r,role)+' · '+n+'′').join('<br>');
function games(){
  const count=Math.ceil(rows.length/size);
  $('prev').disabled=page===0;
  $('next').disabled=page+1>=count;
  $('csv').disabled=!rows.length;
  $('page').textContent=count?'Página '+(page+1)+' / '+count:'';
  $('games').innerHTML=rows.length?table(['Jugador','Partido','Puesto y minutos','Evidencia','1.ª parte','2.ª parte','Fuentes'],
   rows.slice(page*size,(page+1)*size).map(r=>[
    profile(r)+'<small>'+r.p.club+' · #'+r.p.no+'</small>',
    '<a href="?mid='+r.mid+'">'+match(r.fixture)+'</a><small>'+r.t.fm+' ante '+r.t.opp+'</small>',
    desc(r)+(r.t.sub?'<small>Entrada '+esc(r.t.sub[0])+'</small>':''),
    '<b class="'+(r.segments.every(([k])=>assigned(r,k))?'ok':'pending')+'">'+(r.segments.every(([k])=>k==='ND')?'Pendiente':r.kind)+'</b>'+(r.alert?'<small>Revisar · '+r.alert+'</small>':''),
    passes(r,0),passes(r,3),source(r).map((url,i)=>link(url,['ISL','FotMob','StepOut'][i])).join(' · ')
   ])):'<p>Sin participaciones para estos filtros.</p>';
  $('games').scrollLeft=0;
}
function bands(r){
  if(!r.bins)return '';
  const titles=['0–15','15–30','30–45+','45–60','60–75','75–90+'];
  const cells=titles.map((title,i)=>{
    const v=r.bins.slice(i*3,i*3+3),n=v.reduce((s,x)=>s+x,0);
    const side=n?['I','C','D'].find((k,j)=>v[j]>.5*n):null;
    return '<div><small>'+title+'</small><strong class="side'+(side||'')+'">'+(side||(n?'≈':'—'))+'</strong><span>'+v.join('·')+'</span></div>';
  });
  return '<div class="bins">'+cells.join('')+'</div><small>Partido · instantes con acción por izquierda, centro y derecha. ≈ sin mayoría, — sin registro.</small>';
}
const pairList = new Map(all.filter(r=>r.doc?.line).map(r=>[r.mid+'/'+r.p.pid,r]));
function pairEvidence(r){
  const d=r.doc;
  let interval='';
  if(d.fourReview){
    const person=id=>'<a href="?mid='+r.mid+'&amp;pid='+id+'">'+esc(all.find(g=>g.mid===r.mid&&g.p.pid===id)?.p.name??id)+'</a>';
    const sub=d.fourSub;
    const other=d.segments.find(s=>s[0]==='ND');
    return '<p>FotMob <bdi>'+d.shapes[0]+'</bdi> · ISL <bdi>'+d.shapes[1]+'</bdi></p>'+
      '<p><b>Defensas titulares</b> · '+d.fourSlots.map(person).join(' · ')+'</p>'+
      (sub?'<p><bdi>'+sub[2]+'</bdi> · Sale · '+person(sub[0])+' · Entra · '+person(sub[1])+'</p>':'')+
      (other?'<p class="pending">'+other[1]+'′ · Sin puesto · <a href="?mid='+r.mid+'&amp;pid='+r.p.pid+'">Partido del jugador</a></p>':'')+
      '<div class="scroll depth">'+table(['Tramo',d.unsided?'Eje en zona defensiva':'En su lado','Altura',d.unsided?'Otro central':'Compañero de banda',d.unsided?'Altura de los medios':'Saques de banda'],
        d.fourReview.map(([a,b,k,n,gap,min,x,id,total,y,throws,mids])=>
          ['<bdi>'+a+'–'+b+'′</bdi>',k+'/'+n,x.toFixed(2),person(id)+' · '+y.toFixed(2),mids?(mids.reduce((s,m)=>s+m[2],0)/mids.length).toFixed(2):throws]))+'</div>'+
      '<small>Altura de las acciones de 1 (portería rival) a 10 (propia).</small>';
  }
  if(d.halfReview){
    const [a,b,k,n,gap,min]=d.halfReview;
    const [,,,,x,h,back,front]=d.halfLayer;
    const person=id=>'<a href="?mid='+r.mid+'&amp;pid='+id+'">'+esc(all.find(g=>g.mid===r.mid&&g.p.pid===id)?.p.name??id)+'</a>';
    const mean=l=>l.length?(l.reduce((sum,v)=>sum+v[2],0)/l.length).toFixed(2):'—';
    const others=d.segments.filter(s=>s[0]==='ND').reduce((sum,s)=>sum+s[1],0);
    const changes=(d.halfSubs||[]).map(([out,into,at])=>'<p><bdi>'+at+'</bdi> · Sale · '+person(out)+' · Entra · '+person(into)+'</p>').join('');
    const pair=d.halfMate?'<p>Otro central · '+person(d.halfMate[0])+' · '+d.halfMate[2].toFixed(2)+'</p>':'';
    interval='<p><b>'+(a>=45?'2.ª parte':'1.ª parte')+'</b> · <bdi>'+a+'–'+b+'′</bdi> · <a href="?mid='+r.mid+'&amp;pid='+r.p.pid+'">Partido del jugador</a>'+
      (others?' · <span class="pending">'+others+'′ · Sin puesto</span>':'')+'</p>'+changes+pair+
      '<div class="scroll depth">'+table([d.halfMate?'Eje en zona defensiva':'Zona central','Por detrás','Jugador','Por delante','Zona alta'],
      [[k+'/'+n,mean(back),x.toFixed(2),mean(front),h]])+'</div>'+
      '<small>Altura de las acciones de 1 (portería rival) a 10 (propia). La zona alta abarca las tres primeras franjas.</small>'+
      '<p>Mayor pausa entre acciones · '+gap+' s · Mínimo por bloque · '+min+'</p>';
    if(!d.relayReview)return interval;
    interval+='<b>1.ª parte</b>';
  }
  if(d.relayReview){
    const [out,into,at]=d.relaySub||[];
    const person=id=>'<a href="?mid='+r.mid+'&amp;pid='+id+'">'+esc(all.find(g=>g.mid===r.mid&&g.p.pid===id)?.p.name??id)+'</a>';
    const average=refs=>refs.length?(refs.reduce((s,v)=>s+v[2],0)/refs.length).toFixed(2):'—';
    const values=d.layers.map(([a,b,k,n,x,h,back,front])=>[a+'–'+b+'′',k+'/'+n,average(back),x.toFixed(2),average(front),h]);
    interval+=(at?'<p><bdi>'+at+'</bdi> · Sale · '+person(out)+' · Entra · '+person(into)+'</p>':'')+
      '<div class="scroll depth">'+table(['Tramo','Zona central','Por detrás','Jugador','Por delante','Zona alta'],values)+'</div>'+
      '<small>Altura de las acciones de 1 (portería rival) a 10 (propia). La zona alta abarca las tres primeras franjas.</small>';
    if(!d.depthReview)return interval;
    interval+='<p><b>Antes del relevo</b> · 0–'+d.intervalProof[0]+'′</p>';
  }
  if(d.depthReview){
    const cb=d.depthReview==='def';
    const rows=d.depths.map(([own,back,front,central,n],j)=>[j?'2.ª parte':'1.ª parte',own.toFixed(2),...(cb?[]:[back.toFixed(2)]),front.toFixed(2),central+'/'+n]);
    return interval+'<div class="scroll depth">'+table(['Parte','Jugador',...(cb?[]:['Centrales']),cb?'Medios':'Atacantes','Zona central'],rows)+'</div><small>Altura media de las acciones. La escala va de 1 en la portería rival a 10 en la propia. La última columna indica instantes centrales sobre el total analizado.</small>';
  }
  if(d.corridor){
    const id=d.handover?.[0]||d.observedPair, other=id&&all.find(g=>g.mid===r.mid&&g.p.pid===id);
    const entry=other?'<b>'+(d.corridor==='in'?'Sustituye a':d.corridor==='follow'?'Termina junto a':'Entra en su lugar')+'</b> · <a href="?mid='+r.mid+'&amp;pid='+id+'">'+esc(other.p.name)+'</a> · '+esc(d.handover?.[1]||'84:51')+'<br>':'';
    const o=d.observed;
    return entry+(o?'<small>Presencia en el lado · '+Math.round(100*o[0]/o[1])+' % · Mínimo por bloque · '+o[2]+' % · Mayor intervalo nominal sin registro · '+Math.floor(o[4]/60)+' min '+o[4]%60+' s</small>':'');
  }
  if(d.axis){
    const other=all.find(g=>g.mid===r.mid&&g.p.pid===d.partner);
    const [blocks,halves,gap]=d.support;
    const readings=halves.map(([hits,n],j)=>(j+1)+'ª parte · '+hits+'/'+n+' ('+Math.round(100*hits/n)+' %)').join(' · ');
    return '<div class="axis"><b>Pareja hasta el '+d.segments[0][1]+'′</b> · <a href="?mid='+r.mid+'&amp;pid='+other.p.pid+'">'+esc(other.p.name)+'</a><br>Acciones por dentro'+(d.axis==='central'?' en zona de inicio':'')+' · '+readings+
      '<br><small>Instantes por bloque · '+blocks.join(' / ')+' · Mayor intervalo sin registro · '+Math.floor(gap/60)+' min '+gap%60+' s</small></div>';
  }
  if(!d.line)return '';
  const partners=d.peers.map(p=>pairList.get(r.mid+'/'+p));
  const titles=['0–15','15–30','30–45+','45–60','60–75','75–90+'];
  const reading=d.check?'Cronología en conflicto':d.change?'Cambio de perfil':d.line==='DM'?'Doble pivote':'Centrales';
  const header='<b class="'+(d.check?'pending':'ok')+'">'+reading+'</b>'+(d.incident?' · '+esc(d.incident):'');
  const plot=g=>'<div class="pairrow"><a href="?mid='+g.mid+'&amp;pid='+g.p.pid+'">'+esc(g.p.name)+'</a>'+
    '<div class="pairplot">'+g.doc.split.map(([l,h],i)=>{
      const n=l+h;
      const tip=titles[i]+' min · '+l+' izquierda · '+h+' derecha';
      return '<div title="'+tip+'" aria-label="'+tip+'"><small>'+titles[i]+'</small><div class="pairbar">'+
        (n?'<i style="width:'+100*l/n+'%"></i><i style="width:'+100*h/n+'%"></i>':'')+
        '</div>'+(n?l+' / '+h:'—')+'</div>';
    }).join('')+'</div></div>';
  const cut=d.around?'<p class="paircut">Corte al '+d.cut+'′ · Izq. / der. de '+esc(r.p.name)+'<br>Antes <b>'+d.around[0].join(' / ')+'</b> · Después <b>'+d.around[1].join(' / ')+'</b></p>':'';
  const group='<a href="?status='+(d.line==='DM'?'pivots':'central')+'&amp;club='+r.p.club+'&amp;mid='+r.mid+'">Ver la línea en este partido</a>';
  const legend='<small><b class="leftkey">Izquierda</b> / <b class="rightkey">derecha</b> · Instantes de juego abierto '+(d.line==='CB'?'en las seis filas más próximas a la portería propia':'en todo el campo')+'. La comparación incluye el partido completo y no modifica la muestra. — Sin registro.</small>';
  return '<div class="pairpanel">'+header+(d.check?'<small>Sin minutos asignados. Las acciones se muestran para comprobar la discrepancia.</small>':'')+cut+
    [r,...partners.filter(g=>!g.doc.check)].map(plot).join('')+legend+(partners.length?group:'')+'</div>';
}
const priority=r=>r.doc.fourReview?27:r.doc.halfReview?26:r.doc.relayReview?25:r.doc.depthReview?24:r.doc.corridor?(r.doc.corridor==='in'?23:r.doc.corridor==='follow'?22:21):r.doc.axis?20:r.doc.attack?(r.doc.change?19:r.doc.attack==='relevo'?17:8):r.doc.wave?(r.doc.possible?14:r.doc.relay?13:r.doc.clockIssue?11:9):r.doc.line?(r.doc.change?10:r.doc.check?6:r.doc.incident?8:r.doc.line==='DM'?7:5):r.doc.signal?5:r.doc.batch?4:r.doc.phase?(r.doc.change?3:1):r.doc.focus?2:0;
// Vista colectiva. Las barras representan solo los tramos seleccionados y no suman compañeros.
function structures(state){
  const target=$('structures');
  const visible=['defense','switch','dismissal','timing'].includes(state.status)||state.mid||state.pid;
  const groups=new Map();
  if(visible) for(const r of rows)if(r.unit){
    if(!groups.has(r.unit))groups.set(r.unit,[]);
    groups.get(r.unit).push(r);
  }
  target.hidden=!groups.size;
  if(target.hidden){target.replaceChildren();return;}
  const teamCards=Array.from(groups,([unit,list])=>{
    const r=list[0], red=unit.red, t=totals(list);
    const event=red?'<span class="redcard">'+esc(red[1])+' · '+red[2]+'′</span> '+esc(red[3])+' · ISL #'+red[4]:'';
    const marks=list.map(g=>{
      const played=g.t.slot?0:90-g.minutes;
      let start=played;
      const blocks=g.doc.segments.map(seg=>{
        const [k,n]=seg;
        const text=label(k)+' · '+n+'′';
        const bar=g.segments.includes(seg)?'<span class="'+(k==='ND'?'gap':'known')+'" title="'+esc(text)+'" style="left:'+start*100/90+'%;width:'+n*100/90+'%"></span>':'';
        start+=n;
        return bar;
      }).join('');
      return '<div class="trackrow"><a href="?pid='+g.p.pid+'&amp;mid='+g.mid+'">'+esc(g.p.name)+'</a>'+
        '<div class="track" aria-hidden="true">'+blocks+'</div><small>'+g.segments.map(([k,n])=>label(k)+' '+n+'′').join(' · ')+'</small></div>';
    }).join('');
    return '<details class="unit"'+(groups.size===1||unit.red&&state.status==='dismissal'||state.status==='switch'?' open':'')+'>'+
      '<summary><small>'+esc(data.clubs[r.p.club])+' · '+match(r.fixture)+'</small>'+esc(unit.title)+
      (event?'<small>'+event+'</small>':'')+'<small>'+num(t.documented)+'′ documentados · '+num(t.pending)+'′ por confirmar</small></summary>'+
      '<p>'+esc(unit.reading)+'</p><div class="ruler"><span>0′</span><span>45′</span><span>90′</span></div>'+marks+
      '<div class="unitlinks">'+(unit.clip?link('https://www.youtube.com/watch?v='+r.doc.video+'&t='+unit.clip+'s','Revisar secuencia'):'')+link(source(r)[0],'Acta ISL')+link(source(r)[1],'Alineación')+link(source(r)[2],'Acciones')+
      '<a href="?mid='+r.mid+'&amp;club='+r.p.club+'">Todo el equipo</a></div></details>';
  }).join('');
  const staff=state.status==='dismissal'&&!state.pid&&!state.mid&&!state.club&&!state.role&&!state.limit?
    '<p class="hint">Fuera del cómputo · '+link('https://timesofindia.indiatimes.com/city/goa/gouramangi-gets-green-light-for-bfc-clash/articleshow/135585473.cms','Gouramangi Singh')+' fue expulsado como técnico del Goa ante Inter Kashi. La sanción al banquillo no dejó al equipo con diez.</p>':'';
  target.innerHTML='<h2>Lectura de la defensa</h2><p class="hint">Interpretación táctica del partido. Las barras muestran los minutos de la selección en un reloj de 90′. Elige un jugador para revisar las imágenes y los pases de cada tramo.</p>'+
    '<div class="keys"><span>Documentado</span><span>Por confirmar</span><span>Fuera de la selección</span></div>'+
    '<div class="units">'+teamCards+'</div>'+staff;
}
const moment=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
function startsPanel(state){
  const target=$('build');
  const cases=new Map();
  if(state.status==='buildup'||state.pid||state.mid){
    for(const r of rows)if(r.buildup)cases.set(r.buildup,r);
  }
  target.hidden=!cases.size;
  target.replaceChildren();
  if(target.hidden)return;
  const total=[...cases.keys()].reduce((n,q)=>n+q.plays.length,0);
  target.innerHTML='<h2>Posibles salidas de tres · '+total+' secuencias</h2>'+
   '<p class="hint">Tres jugadores inician pases en campo propio en un intervalo de hasta 18 segundos. Cada punto representa el origen de un pase en un instante distinto. El gráfico conserva el trío aunque se filtre un solo jugador. Los minutos de arriba corresponden a las participaciones seleccionadas, no al tiempo en esta estructura.</p>';
  const grid=document.createElement('div');
  grid.className='units';
  target.append(grid);
  for(const [tri,r] of cases){
    const people=tri.players.map(id=>data.rows.find(p=>p.pid===id));
    const title=tri.shape==='CB'?'Tres centrales de inicio':'Apoyo de un medio entre centrales';
    const d=document.createElement('details');
    d.className='unit startcase';
    d.open=cases.size<=2||grid.childElementCount===0;
    const n=tri.plays.filter(a=>a[0]===0).length;
    d.innerHTML='<summary><small>'+esc(data.clubs[r.p.club])+' · '+match(r.fixture)+'</small>'+title+
      '<small>'+esc(people[1].name)+' · '+n+' en la 1.ª parte · '+(tri.plays.length-n)+' en la 2.ª</small></summary>'+
      '<label>Reloj del partido<select>'+tri.plays.map(([h,a,b],i)=>'<option value="'+i+'">'+(h+1)+'.ª parte · '+moment(a)+' – '+moment(b)+'</option>').join('')+'</select></label>'+
      '<div class="bandpitch" aria-hidden="true"></div><div class="passtimes"></div>'+
      '<small>Portería propia abajo · ataque hacia arriba · cuadrícula StepOut. Los números indican el orden de los tres registros seleccionados. Puede haber pases intermedios.</small>'+
      '<div class="unitlinks">'+link(source(r)[0],'Acta')+link(source(r)[1],'Alineación')+link(source(r)[2],'StepOut')+'</div>';
    const select=d.querySelector('select');
    function draw(){
      const points=tri.plays[Number(select.value)][3].map(([t,x,y,id],i)=>({t,x,y,id,i})).sort((a,b)=>a.t-b.t||a.id-b.id);
      d.querySelector('.bandpitch').innerHTML=points.map(({x,y,i},j)=>
        '<span class="'+(i===1?'support':'')+'" style="left:'+((y-.5)*12.5)+'%;top:'+((x-5.5)*20)+'%">'+(j+1)+'</span>').join('');
      d.querySelector('.passtimes').innerHTML=points.map(({t,id,i,x,y},j)=>
        '<div><b>'+(j+1)+' · '+moment(t)+'</b> <a href="?pid='+people[i].pid+'&amp;mid='+r.mid+'">'+esc(people[i].name)+'</a>'+
        '<small>'+label(i===1?tri.shape:i===0?'LCB':'RCB')+' en FotMob · acción '+id+' · celda '+x+', '+y+'</small></div>').join('');
    }
    select.onchange=draw;draw();
    grid.append(d);
  }
}
function render(){
  const state=Object.fromEntries(fields.map(k=>[k,$(k).value]).filter(([,v])=>v));
  history.replaceState(null,'',location.pathname+'?'+new URLSearchParams(state));
  rows=sample(state);
  $('halfInfo').hidden=!['halves','half1','half2'].includes(state.status);
  for(const [id,value] of [['h1Only','half1'],['h2Only','half2'],['hBoth','halves']]){
    $(id).disabled=value===state.status;
    $(id).onclick=()=>{$('status').value=value;render()};
  }
  structures(state);
  startsPanel(state);
  page=0;
  const s=totals(rows);
  $('stats').innerHTML=[[new Set(rows.map(r=>r.p.pid)).size,'Jugadores'],[s.minutes,'Minutos seleccionados'],[s.documented,'Minutos documentados'],[s.pending,'Minutos por confirmar']].map(([n,k])=>'<div><b>'+num(n)+'</b><small>'+k+'</small></div>').join('');
  $('roles').innerHTML=rows.length?table(['Puesto','Doc.','Pend.'],s.roles.map(r=>{
    const scale=100/s.minutes;
    return [label(r.role)+'<div class="stack"><span style="width:'+r.confirmed*scale+'%"></span><i style="width:'+r.pending*scale+'%"></i></div>',
     '<b class="ok">'+num(r.confirmed)+'</b>','<b class="pending">'+num(r.pending)+'</b>'];
  })):'Sin tramos seleccionados.';
  const changes=rows.filter(r=>r.doc).sort((a,b)=>priority(b)-priority(a)), alerts=rows.filter(r=>r.alert);
  $('changes').innerHTML=changes.map((r,i)=>{
    const result=r.doc.signal?'<strong class="'+(r.doc.change?'ok':'pending')+'">'+esc(r.doc.verdict)+'</strong> · '+esc(r.origin)+'<br>':'';
    const initial=r.doc.unsided?'<small>Inicio en FotMob · '+label(r.t.slot)+' · Costado sin confirmar.</small>':r.doc.invertedStart?'<small>Inicio en FotMob · '+label(r.t.slot)+' · La secuencia reconstruida difiere de la alineación.</small>':'';
    const content='<article>'+result+profile(r)+' · <a href="?mid='+r.mid+'">'+match(r.fixture)+'</a>'+initial+'<p class="hint">'+esc(r.doc.note)+'</p>'+pairEvidence(r)+bands(r)+'<div class="scroll">'+
    table(['Tramo','Puesto','Min','Prog.','Área'],r.segments.map(([role,n,time,a,b,c,d])=>[time,roleTag(r,role),n,a+'/'+b,c+'/'+d]))+'</div><small>Completados / intentados · '+r.doc.sources.map((url,i)=>link(url,r.doc.video?'Vídeo '+clock(r.doc.starts[i]):'Crónica '+(i+1))).join(' · ')+' · '+link(source(r)[0],'Acta')+' · '+link(source(r)[2],'Acciones')+(r.doc.article?' · '+link(r.doc.article,'Crónica'):'')+'</small></article>';
    if(changes.length<=4)return content;
    return '<details'+(i===0?' open':'')+'><summary>'+esc(r.p.name)+' · '+match(r.fixture)+'<span>'+(r.doc.check||r.doc.clockIssue||r.doc.relayConflict?'Cronología en conflicto · ':r.doc.line&&r.doc.change?'Cambio de perfil · ':'')+(r.doc.signal?esc(r.doc.verdict)+' · ':'')+r.segments.map(([k,n])=>label(k)+' '+n+'′').join(' → ')+'</span></summary>'+content+'</details>';
  }).join('')+
    (alerts.length?'<article><b class="pending">Cambios de banda por revisar</b><p class="hint">Indicios por periodos. Ningún minuto se documenta de forma automática.</p>'+alerts.map(r=>'<details><summary>'+esc(r.p.name)+' · '+match(r.fixture)+'<span>'+r.alert+'</span></summary>'+bands(r)+profile(r)+' · '+link(source(r)[0],'Acta')+' · '+link(source(r)[2],'Acciones')+'</details>').join('')+'</article>':'')+
    (!changes.length&&!alerts.length?'<p>Sin cambios documentados ni alertas de banda en esta muestra. Esto no acredita que se mantuviera el mismo puesto todo el partido.</p>':'');
  games();
}
for(const field of fields)$(field).onchange=()=>{
  if(field==='club')roster();
  if(field==='club'||field==='pid')matches();
  if(field==='mid')$('limit').value='';
  if(field==='limit')$('mid').value='';
  render();
};
for(const [btn,step]of [['prev',-1],['next',1]])$(btn).onclick=()=>{page+=step;games();$('games').scrollIntoView({block:'start'});};
$('csv').onclick=()=>{
 const body=[['ISL','Fecha','Local','Visitante','ID jugador','Jugador','Equipo','Puesto','Minutos','Evidencia','Tramo','Progresivos completados','Intentos progresivos','Al área completados','Intentos al área','Alerta de partido','Acta','Alineación','Acciones','Vídeo o crónica','Nota de revisión','Crónica complementaria','Instantes I-C-D por 15 min (partido)','Unidad revisada','Compañeros revisados (ID)','Sustitución de referencia','Instantes I-D por 15 min','Corte nominal','I-D antes y después','Control temporal','Estructura del equipo','Lectura táctica colectiva','Expulsado (ID)','Minuto de expulsión','Sanción','Evento ISL de expulsión','Revisión de banda o medio','Central de referencia (ID)','Instantes del lado por parte','Saques del lado','Posibles salidas de tres (periodo y reloj del partido)','Resultado de la alerta','Puesto inicial FotMob','Altura del jugador por parte','Altura de centrales por parte','Altura de la línea por delante por parte','Instantes interiores / total por parte','Mayor intervalo nominal (s)','ID de referencias por parte (atrás / delante)','Relevo (sale, entra, reloj)','Tramo revisado (desde, hasta, centrales, total, pausa máxima en s, mínimo por bloque)','Alturas por tramo (inicio, fin, centrales, total, altura, zona alta, referencias atrás y delante)','Conflicto StepOut (ID, reloj)','Mitad (inicio, fin, eje, total, pausa máxima, mínimo por bloque, antes del 90)','Altura por mitad y referencias','Otro central (ID, muestra, altura)','Cambios (sale, entra, reloj)','Defensas titulares (ID de derecha a izquierda)','Sistemas FotMob e ISL','Defensa por tramo (inicio, fin, aciertos, muestra, pausa, mínimo, altura, ID compañero, muestra, altura, saques, medios)','Relevo defensivo']];
 for(const r of rows)for(const [role,n,time,a,b,c,d]of r.segments){
  const initial=r.doc?.depthReview&&r.doc.segments[0][2]===time;
  const half=r.doc?.halfReview&&r.doc.segments[Number(r.doc.halfReview[0]>0)][2]===time;
  const interval=!half&&r.doc?.relayReview&&(!r.doc.depthReview||!initial)&&(role!=='ND'||r.doc.relayConflict);
  body.push([r.mid,r.fixture.date,r.fixture.h,r.fixture.a,r.p.pid,r.p.name,r.p.club,label(role),n,role==='ND'?'Pendiente':r.kind,time,a,b,c,d,r.alert||r.origin,...source(r),r.doc?.sources.join(' '),r.doc?.note,r.doc?.article,r.bins?.join(' '),r.doc?.line,r.doc?.peers?.join(' '),r.doc?.incident,r.doc?.split?.map(v=>v.join('/')).join(' '),r.doc?.cut,r.doc?.around?.map(v=>v.join('/')).join(' '),r.doc?.check||r.doc?.clockIssue||r.doc?.relayConflict?'Cronología en conflicto':'',r.unit?.title,r.unit?.reading,r.unit?.red?.[0],r.unit?.red?.[2],r.unit?.red?.[3],r.unit?.red?.[4],r.doc?.wave,r.doc?.partner,r.doc?.halfSide?.map(a=>a.join('/')).join(' '),r.doc?.throws?.join('/'),r.buildup?.plays.map(([h,a,b])=>(h+1)+'P '+moment(a)+'–'+moment(b)).join(' | '),r.doc?.verdict,r.t.slot?label(r.t.slot):'',
  ...[0,1,2].map(i=>!initial?'':r.doc?.depths?.map(h=>h[i]??'—').join(' | ')),
  !initial?'':r.doc?.depths?.map(h=>h[3]+'/'+h[4]).join(' | '),
  !initial?'':r.doc?.depthGap,
  !initial?'':r.doc?.depths?.map(h=>h.slice(5).map(group=>group.map(([id])=>id).join(',')||'—').join(' / ')).join(' | '),
  interval?r.doc.relaySub?.join(' '):'',interval?r.doc.intervalProof.join(' '):'',interval?JSON.stringify(r.doc.layers):'',interval?r.doc.relayConflict?.join(' '):'',
  half?r.doc.halfReview.join(' '):'',half?JSON.stringify(r.doc.halfLayer):'',half?r.doc.halfMate?.join(' '):'',half?JSON.stringify(r.doc.halfSubs||[]):'',
  r.doc?.fourSlots?.join(' '),r.doc?.shapes?.join(' / '),role!=='ND'&&r.doc?.fourReview?JSON.stringify(r.doc.fourReview):'',r.doc?.fourSub?.join(' ')]);
 }
 const csv=body.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
 a.download='FA360_ISL_minutos_por_puesto.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
render();
