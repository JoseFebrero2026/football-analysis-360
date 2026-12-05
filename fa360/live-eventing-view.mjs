import {normalizeLiveTimeline,minuteLabel,exportEventCSV} from './live-eventing-engine.mjs';

/* Automatic event feed, using the authenticated owner-only Soccer Data proxy.
 * No embedded YouTube audio is captured; the provider is the event source.
 */
export function mountLiveEventing(host,request){
  if(!(host instanceof HTMLElement)||typeof request!=='function')throw new Error('Montaje del eventing no valido');
  const el=document.createElement('section');
  el.className='panel fa360-live';
  el.innerHTML=`<style>
    .fa360-live{--n:#061747;--y:#ffbc00;line-height:1.55;border:1px solid #d4dfef;border-radius:12px;padding:20px;background:linear-gradient(140deg,#fff,#f8fafe);box-shadow:0 12px 30px #071a4414}
    .fa360-live h2{color:var(--n);margin:0 0 9px}.fa360-live .live-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;border-bottom:1px solid #e0e7f2;margin-bottom:12px;padding-bottom:12px}
    .fa360-live p{color:#61708a;font-size:12px;margin:6px 0 10px}.fa360-live .live-controls{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:12px 0}
    .fa360-live select,.fa360-live button{font:inherit;padding:9px;border-radius:7px;min-height:42px;border:1px solid #c0cee0;background:white;max-width:100%}.fa360-live button{cursor:pointer;font-weight:800}.fa360-live button:focus-visible,.fa360-live select:focus-visible{outline:2px solid #257bb6;outline-offset:2px}
    .fa360-live button.live-primary{color:#061747;background:var(--y);border-color:#e3a900}.fa360-live .live-pill{border-radius:8px;padding:5px 9px;font-weight:850;font-size:11px;background:#e8effb;color:#23436d}
    .fa360-live .live-status{color:#234368;background:#f2f6fd;padding:12px;border:1px solid #d8e2f1;border-radius:7px;font-size:12px;min-height:43px}
    .fa360-live .live-table-scroll{max-width:100%;overflow-x:auto;margin-top:12px}.fa360-live table{width:100%;border-collapse:collapse;font-size:12px;min-width:560px}.fa360-live th,.fa360-live td{text-align:left;padding:9px;border-bottom:1px solid #e5ebf5;vertical-align:top}
    .fa360-live th{color:#687994;background:#f4f7fc}.fa360-live .live-empty{color:#70809a;font-size:13px}.fa360-live .live-tags{font-weight:750;color:#a67500;font-size:10px}
    .fa360-live .live-status[data-error]{border-color:#e5b2b2;color:#8f2b2b;background:#fff2f2}
  </style>
  <div class='live-head'><div><h2>Eventing automático · proveedor</h2><p>El sistema consulta la cronología oficial del proveedor y registra los eventos sin que tengas que etiquetarlos. No analiza todavía las imágenes ni el audio de YouTube.</p></div><span class='live-pill' id='live-badge'>SIN INICIAR</span></div>
  <div class='live-controls'><label for='live-club'>Equipo:</label><select id='live-club'><option value='goa'>FC Goa</option><option value='mumbai'>Mumbai City</option></select><button id='live-start' class='live-primary'>Detectar partido en directo</button><button id='live-stop' disabled>Detener</button><button id='live-json' disabled>Guardar JSON</button><button id='live-csv' disabled>Guardar CSV</button></div>
  <div class='live-status' id='live-status' role='status' aria-live='polite'>Pulsa Detectar partido en directo. Si hay cobertura y permiso API, los eventos aparecerán automáticamente.</div>
  <p id='live-match' class='live-empty'></p><p id='live-meta'></p>
  <div class='live-table-scroll'><table><thead><tr><th>Min.</th><th>Evento</th><th>Equipo</th><th>Jugador</th><th>Estado</th></tr></thead><tbody id='live-rows'><tr><td colspan='5'>Sin eventos recibidos.</td></tr></tbody></table></div>
  <p>Solo se muestran eventos del proveedor: goles, disparos, faltas, tarjetas, córners, cambios y otros. Los sistemas, las presiones, las transiciones y la localización exacta exigen vídeo o tracking; no se inventan. Actualización por consulta cada 3 minutos mientras esta pestaña está abierta. La versión gratuita del proveedor puede llevar unos 5 minutos de retraso.</p>`;
  host.append(el);
  const $=id=>el.querySelector('#'+id);
  let running=false,timer=null,runId=0,matchId=null,match=null,latest=null,phase='live';
  const MAX_POLL=180000;
  function state(text,error=false){$('live-status').textContent=text;$('live-status').toggleAttribute('data-error',error)}
  function badge(text){$('live-badge').textContent=text}
  function render(){const body=$('live-rows');body.replaceChildren();if(!latest?.events.length){const tr=body.insertRow();const td=tr.insertCell();td.colSpan=5;td.textContent='Sin eventos, o sin cobertura de la competición.';return;}
    for(const ev of latest.events){const tr=body.insertRow();const vals=[minuteLabel(ev),ev.label,ev.team?.name||'No identificado',ev.player?.name||'No identificado','Evento del proveedor'];for(const v of vals){const cell=tr.insertCell();cell.textContent=v;}}
    $('live-json').disabled=false;$('live-csv').disabled=false;
  }
  function schedule(myRun){clearTimeout(timer);if(!running||myRun!==runId)return;timer=setTimeout(()=>{if(!running||myRun!==runId)return; if(document.visibilityState==='visible')void tick(myRun);else schedule(myRun)},MAX_POLL)}
  async function call(body){const r=await request(body);if(!r?.ok){const ex=new Error(r?.error||'No hay datos del proveedor');ex.providerStatus=r?.provider_status;throw ex;}return r;}
  async function tick(myRun){if(!running||myRun!==runId)return;
    if(document.visibilityState==='hidden'){schedule(myRun);return;}
    try{
      if(!matchId){const res=await call({action:'live-matches',club:$('live-club').value});if(!running||myRun!==runId)return;
        const list=Array.isArray(res.data)?res.data:[];
        match=list.find(x=>x&&x.status==='live'&&/^match_[a-z0-9]{12}$/.test(x.id));
        if(!match){state('El proveedor no devuelve ahora partidos en directo de este equipo. Puede ser antes del inicio, después del final o falta de cobertura.');badge('SIN PARTIDO');schedule(myRun);return;}
        matchId=match.id;
        $('live-match').textContent=(match.home_team?.name||'Local')+' — '+(match.away_team?.name||'Visitante')+' · '+String(match.utc_date||'').slice(0,16)+' UTC';
      }
      let res;
      try{res=await call({action:phase==='live'?'live-timeline':'timeline',match_id:matchId})}
      catch(err){if(err.providerStatus===409&&phase==='live'){phase='finished';res=await call({action:'timeline',match_id:matchId})}else throw err}
      if(!running||myRun!==runId)return;
      latest=normalizeLiveTimeline(res,matchId);render();
      $('live-meta').textContent='Cobertura: '+latest.coverage+' · Última actualización: '+(latest.updated_at||'no disponible')+' · '+latest.events.length+' eventos';
      if(latest.coverage!=='full')state('El proveedor no cubre esta cronología: '+(latest.reason||'sin eventos')+'. No se añadirán datos inventados.',true);
      else state('Recibidos '+latest.events.length+' eventos del proveedor. Seguimiento automático en esta pestaña.');
      badge(latest.coverage==='full'?(phase==='live'?'SEGUIMIENTO':'FINALIZADO'):'SIN COBERTURA');
      if(phase==='finished'||latest.reason==='not_supported'){stop(false);return;}
    }catch(err){if(!running||myRun!==runId)return;
      const denied=[401,403,404,429].includes(err.providerStatus)||/sesión|configuración|clave|permiso/i.test(err.message);
      state('No se puede continuar: '+err.message+(denied?' · Seguimiento detenido.':''),true);badge('ERROR');if(denied){stop(false);return;}
    }
    schedule(myRun);
  }
  function start(){stop(false);running=true;runId++;match=null;matchId=null;phase='live';latest=null;render();$('live-json').disabled=true;$('live-csv').disabled=true;$('live-start').disabled=true;$('live-club').disabled=true;$('live-stop').disabled=false;badge('CONECTANDO');state('Buscando partido en directo de '+$('live-club').selectedOptions[0].text+'…');void tick(runId);}
  function stop(updateStatus=true){running=false;runId++;clearTimeout(timer);timer=null;$('live-start').disabled=false;$('live-club').disabled=false;$('live-stop').disabled=true;if(updateStatus){state('Seguimiento detenido por el usuario.');badge('DETENIDO')}}
  function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
  $('live-start').onclick=start;$('live-stop').onclick=()=>stop();
  $('live-json').onclick=()=>{if(latest)download('FA360_live_'+matchId+'.json',JSON.stringify({version:'1.0',provider:'Soccer Data',match,record:latest},null,2),'application/json')};
  $('live-csv').onclick=()=>{if(latest)download('FA360_live_'+matchId+'.csv',exportEventCSV(latest.events),'text/csv;charset=utf-8')};
  return ()=>{stop(false);el.remove()};
}