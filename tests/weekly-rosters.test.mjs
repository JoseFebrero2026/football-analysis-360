import test from "node:test";
import assert from "node:assert/strict";
import {CLUBS,normalizeRosterCSV} from "../pipeline/rosters.mjs";
const info={id:"malaga",league:"ESP_1_la-liga",team:"Málaga CF",file:"malaga-plantilla-oficial.csv"};
test("Nine teams are configured with independent source files and league IDs",()=>{
 assert.equal(CLUBS.length,9);
 assert.equal(CLUBS.filter(x=>x.league==="ESP_1_la-liga").length,8);
 assert.equal(CLUBS.filter(x=>x.league==="IND_1_super-league").length,1);
 assert.equal(new Set(CLUBS.map(x=>x.id)).size,9);
});
test("Null statistics remain null and genuine zero is retained with source and snapshot date",()=>{
 const csv='jugador,equipo,posicion,edad,minutos,goles,asistencias,temporada,fuente,dorsal,partidos,fecha_extraccion,alcance_estadistico\n'+
 '"Jugador Uno",Málaga CF,Portero,,0,0,,2026/27,https://www.malagacf.com/malaga-club-de-futbol,1,0,2026-12-05,Club source\n'+
 '"Jugador Dos",Málaga CF,Delantero,,,,,2026/27,https://www.malagacf.com/malaga-club-de-futbol,9,,2026-12-05,Identificación\n'+
 '"Jugador Externo",Otro Club,Delantero,20,90,3,,2026/27,https://example.com,10,1,2026-12-05,Test\n';
 const x=normalizeRosterCSV(info,csv,"2026-12-06T00:00:00Z");
 assert.equal(x.record_count,2);
 assert.equal(x.with_individual_metrics,1);
 assert.equal(x.original_snapshot_date,"2026-12-05");
 assert.equal(x.checked_at,"2026-12-06T00:00:00Z");
 assert.equal(x.players[0].minutes,0);
 assert.equal(x.players[0].goals,0);
 assert.equal(x.players[0].assists,null);
 assert.equal(x.players[1].minutes,null);
 assert.equal(x.players[1].goals,null);
 assert.equal(x.players[1].provider_player_id,null);
 assert.equal(x.players[1].photo_url,null);
 assert.equal(x.players[0].source_url,"https://www.malagacf.com/malaga-club-de-futbol");
});
test("Unknown original season stays unknown, not forced to 2026/27",()=>{
 const cfg=CLUBS.find(x=>x.id==="goa");
 const csv='jugador,equipo,posicion,edad,minutos,goles,asistencias,temporada,fuente,dorsal\n'+
 'Jugador Goa,FC GOA,Defensa,,,,,Temporada por confirmar,https://www.indiansuperleague.com/clubs/496-fc-goa-profile/squad,3\n';
 const a=normalizeRosterCSV(cfg,csv,"2026-12-05T00:00:00Z");
 assert.equal(a.players[0].season,"Temporada por confirmar");
 assert.equal(a.players[0].goals,null);
 assert.equal(a.players[0].original_snapshot_date,"2026-12-05");
});
test("A duplicate roster row does not create an extra player",()=>{
 const csv='jugador,equipo,posicion,temporada,fuente\nJugador Uno,Málaga CF,Portero,2026/27,https://example.com\nJugador Uno,Málaga CF,Portero,2026/27,https://example.com\n';
 const a=normalizeRosterCSV(info,csv,"2026-12-05T00:00:00Z");
 assert.equal(a.record_count,1);
 assert.ok(a.players[0].id.startsWith("fa360_"));
});
import {readFileSync} from "node:fs";

test("The viewer displays the original snapshot date and never renders null as zero",()=>{
 const html=readFileSync(new URL("../warehouse.html",import.meta.url),"utf8");
 assert.match(html,/live\/players\/index\.json/);
 assert.match(html,/function rosterHTML\(/);
 assert.match(html,/r\.original_snapshot_date/);
 assert.match(html,/r\.with_individual_metrics/);
 assert.match(html,/nf\(p\.minutes\)/);
 assert.match(html,/No se asignan jugadores por suposición/);
 assert.doesNotThrow(()=>new Function(html.match(/<script>([\s\S]*?)<\/script>/i)[1]));
});
