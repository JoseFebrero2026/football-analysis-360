/* FOOTBALL ANALYSIS 360° — Correspondencia explícita de clubes ISL entre temporadas.
 * Evita vincular automáticamente fusiones, cambios de denominación o clubes
 * sin una identidad histórica verificada. Nunca reutilizar datos de otro equipo.
 */
(function(global){
"use strict";
const CURRENT_TO_HISTORIC=Object.freeze({
 "Bengaluru FC":"Bengaluru",
 "Chennaiyin FC":"Chennaiyin",
 "East Bengal FC":"East Bengal",
 "FC GOA":"Goa",
 "Kerala Blasters FC":"Kerala Blasters",
 "Mumbai City FC":"Mumbai City",
 "NorthEast United FC":"NorthEast United",
 "Odisha FC":"Odisha"
});
function resolve(competition,season,currentClub,catalog){
 if(competition!=="IND_1_super-league"||season!=="2026/27"||
 catalog?.schema!=="fa360.spatial-season-summary-v1"||
 catalog.competition!=="IND_1_super-league"||catalog.season!=="2021/22"||
 !Array.isArray(catalog.teams))return null;
 const historical=CURRENT_TO_HISTORIC[currentClub];
 if(!historical||!catalog.teams.some(x=>x.team===historical&&x.season==="2021/22"))return null;
 return historical;
}
global.FA360HistoryClubLink=Object.freeze({resolve});
})(typeof window!=="undefined"?window:globalThis);
