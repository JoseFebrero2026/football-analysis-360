import {summarizeCoverage} from "./player-coverage-engine.js";
import {drawOfficialCalendar} from "./isl-official-calendar-view.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
export function drawSeasonCoverage(host,{season,matches,reports,players=null}){
 const c=summarizeCoverage(matches,reports,players);
 host.replaceChildren();const official=make("section");drawOfficialCalendar(official,matches,season);host.append(official,make("h3","Cobertura real del almacén · "+season));
 const note=make("p","Denominador: partidos finalizados almacenados, no calendario oficial. Leer un bloque no demuestra que incluya todos los jugadores ni todas las métricas. Dos clubes con registros tampoco significa alineaciones completas.");note.className="small";host.append(note);
 const cards=make("div");cards.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:12px 0";
 for(const [label,value] of [["Partidos almacenados",c.stored],["Lecturas correctas",c.read],["Con minutos > 0",c.withMinutes],["Con filas de ambos clubes",c.bothTeams],["Con alguna métrica utilizable",c.withMetrics],["Con bloque de calor",c.withHeatBlocks],["Con filas de calor detectadas",c.withHeatRows],["Errores / sin leer",c.failed+" / "+c.unprocessed]]){
  const card=make("div");card.style.cssText="border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px;padding:12px;background:#fff";
  const n=make("strong",value);n.style.cssText="display:block;font-size:23px";card.append(n,make("span",label));cards.append(card);
 }
 host.append(cards,make("p","Filas individuales con minutos conocidos: "+c.playerRows+" · con minutos positivos: "+c.positiveRows+". Las celdas de calor detectadas aún no acreditan geometría."));
 const details=make("details");details.append(make("summary","Detalle de partidos y bloques"));
 const wrap=make("div");wrap.className="table-wrap";const t=make("table"),h=make("thead"),tr=make("tr");["Partido","ID","Lectura","Filas min. > 0","Filas con métricas","Bloque individual","Bloque avanzado","Bloque calor"].forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");
 const yes=v=>v==null?"N/D":v?"Sí":"No";
 for(const r of c.reports){const line=make("tr");[r.home+" – "+r.away,r.id,r.read?"Leído":"Error",r.positive??"N/D",r.usable??"N/D",yes(r.blocks?.players),yes(r.blocks?.advancedPlayers),yes(r.blocks?.heatmaps)].forEach(x=>line.append(make("td",x)));b.append(line)}
 t.append(b);wrap.append(t);details.append(wrap);host.append(details);
 if(c.metrics!==null){host.append(make("h3","Jugadores con indicador /90 utilizable"));
 for(const m of c.metrics){const row=make("div");row.style.cssText="display:flex;align-items:center;gap:8px;margin:6px 0";const name=make("span",m.label);name.style.cssText="width:145px;font-size:12px";const track=make("div");track.style.cssText="flex:1;background:#edf2f8;height:11px;border-radius:4px;overflow:hidden";const bar=make("div");bar.style.cssText="background:#124b59;height:100%;width:"+(c.players?100*m.available/c.players:0)+"%";track.append(bar);row.append(name,track,make("span",m.available+" / "+c.players));host.append(row)}}
 else host.append(make("p","No se publican agregados de jugadores hasta finalizar la lectura completa de la muestra."));
}
