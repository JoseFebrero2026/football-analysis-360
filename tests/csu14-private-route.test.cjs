/* CSU11 - Regression: public club/season selector hands off to private comparator. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");

test("La portada envía club y temporada al comparador privado por URL",()=>{
 const html=read("presentacion-csu14.html"),routes=read("assets/fa360-home-routes.js");
 assert.match(html,/id="homePrivateClub"/);
 assert.match(html,/id="homePrivateSeason"/);
 assert.match(html,/id="homePrivateOpen"/);
 assert.match(routes,/encodeURIComponent\(privateClub\)/);
 assert.match(routes,/encodeURIComponent\(season\)/);
 assert.match(routes,/#5\/5/);
});
test("El área privada transmite parámetros pero sólo usa identidades verificadas",()=>{
 const html=read("index.html"),compare=read("fa360/player-comparison-view.js");
 assert.match(html,/new URLSearchParams\(location\.search\)\.get\("team"\)/);
 assert.match(html,/new URLSearchParams\(location\.search\)\.get\("season"\)/);
 assert.match(compare,/initial=null/);
 assert.match(compare,/\["2025\/2026","2026\/2027"\]\.includes\(initial\?\.season\)/);
 assert.match(compare,/normalizeClub\(label\)===requested/);
 assert.match(compare,/refs\[0\]\.team\.value=matched\[0\]/);
 assert.match(compare,/Equipo de entrada sin jugadores observados/);
 assert.match(compare,/client\.matches\("l_1qpFVw",season,/);
});
