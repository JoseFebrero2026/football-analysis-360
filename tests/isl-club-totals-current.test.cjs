/* Contrato actual: conciliación, denominadores y conservación de cortes completos. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const E=require("../fa360/isl-club-totals-engine.js");
const read=file=>JSON.parse(fs.readFileSync(path.join(__dirname,"../data/verified",file),"utf8"));
const baseline=read("isl-club-totals-2026-12-07.json"),current=read("isl-club-totals-2026-12-10.json");
// Freeze the historical regression fixture independently of the live manifest.
const manifest={schema:"fa360.isl.club-totals-manifest-v1",competition:current.competition,season:current.season,
 path:"./data/verified/isl-club-totals-2026-12-10.json",results_cutoff:current.results_cutoff,
 snapshot_date:current.snapshot_date,checked_at:current.checked_at,evidence:Object.values(current.sources)};
const NOW=Date.parse("2026-12-10T12:00:00Z"),clone=x=>structuredClone(x);
function mock(payloads){return async url=>{const value=payloads[url];if(value instanceof Error)throw value;return {ok:value!==undefined,status:value===undefined?404:200,json:async()=>clone(value)}}}
function payloads(){return {[E.MANIFEST_URL]:clone(manifest),[manifest.path]:clone(current),[E.ARCHIVE_URL]:clone(baseline)}}
test("El manifiesto publicado carga su corte completo y sus trece clubes",async()=>{
 const published=read("isl-club-totals-current.json"),snapshot=read(path.basename(published.path));
 const now=Math.max(Date.now(),Date.parse(published.checked_at)+1000);
 const result=await E.createLoader({fetcher:mock({[E.MANIFEST_URL]:published,[published.path]:snapshot}),clock:()=>now}).load();
 assert.equal(result.status,"current");assert.equal(result.snapshot.clubs.length,13);
 assert.equal(result.snapshot.results_cutoff,published.results_cutoff);
});
test("El contrato conserva el archivo6 y promueve el corte9 solo con procedencia por métrica",()=>{
 assert.equal(E.audit(baseline,{now:NOW}).ok,true);
 assert.equal(E.audit(baseline,{current:true,now:NOW}).ok,false);
 assert.equal(E.validateSnapshot(current,{current:true,now:NOW}),current);
 assert.equal(E.validateManifest(manifest,{now:NOW}),manifest);
 const goa=current.clubs.find(c=>c.isl_club_id==="496");
 assert.equal(E.perMatch(goa,"shots"),125/8);assert.equal(E.perMatch(goa,"chances_created"),75/8);
 assert.equal(E.perMatch(baseline.clubs.find(c=>c.isl_club_id==="496"),"shots"),110/7);
});
test("No divide ocasiones o remates antiguos por nuevos partidos",()=>{
 const mixed=clone(current);mixed.clubs[0].metric_provenance.chances_created.games_played--;
 assert.equal(E.audit(mixed,{current:true,now:NOW}).ok,false);
 assert.equal(E.perMatch(mixed.clubs[0],"chances_created"),null);
 delete mixed.clubs[0].metric_provenance.chances_created;
 assert.equal(E.perMatch(mixed.clubs[0],"chances_created"),null);
});
test("Rechaza rango duplicado, ID cruzado, balances, fechas y fuentes de otra temporada",()=>{
 for(const change of [d=>d.clubs[1].official_rank=d.clubs[0].official_rank,d=>d.clubs[0].name="FC Goa",d=>d.clubs[0].points++,d=>d.clubs[0].gf++,d=>d.results_cutoff="2026-02-31",d=>d.snapshot_date="2026-12-11",d=>d.sources.shots="https://www.indiansuperleague.com/stats/old-season",d=>d.clubs[0].metric_provenance.shots.source_url="https://example.com/"]){
  const d=clone(current);change(d);assert.equal(E.audit(d,{current:true,now:NOW}).ok,false);
 }
});
test("El puntero exige archivo fechado local y evidencia oficial",()=>{
 for(const change of [m=>m.path="https://example.com/other.json",m=>m.path="./data/verified/../private.json",m=>m.path="./data/verified/isl-club-totals-2026-12-11.json",m=>m.evidence=["https://example.com/"],m=>m.checked_at="2026-12-11T12:00:00Z"]){
  const m=clone(manifest);change(m);assert.throws(()=>E.validateManifest(m,{now:NOW}));
 }
});
test("Un puntero y un archivo de cortes distintos recuperan el archivo6 con aviso",async()=>{
 const p=payloads();p[E.MANIFEST_URL].results_cutoff="2026-12-08";
 const r=await E.createLoader({fetcher:mock(p),clock:()=>NOW}).load();
 assert.equal(r.status,"archive");assert.equal(r.snapshot.results_cutoff,"2026-12-06");assert.match(r.warning,/archivo documental/);
 assert.equal(r.snapshot.clubs.find(c=>c.isl_club_id==="496").played,7);
});
test("Fallo y respuesta corrupta conservan el corte9 completo; una nueva consulta válida recupera estado",async()=>{
 const p=payloads(),loader=E.createLoader({fetcher:mock(p),clock:()=>NOW});
 const first=await loader.load(),saved=first.snapshot;
 p[E.MANIFEST_URL]=new Error("Offline");const offline=await loader.load();assert.equal(offline.snapshot,saved);assert.equal(offline.status,"retained");
 p[E.MANIFEST_URL]=clone(manifest);p[manifest.path].clubs[0].metric_provenance.shots.games_played--;
 const invalid=await loader.load();assert.equal(invalid.snapshot,saved);assert.equal(invalid.snapshot.results_cutoff,"2026-12-09");
 p[manifest.path]=clone(current);const recovered=await loader.load();assert.equal(recovered.status,"current");assert.equal(recovered.warning,null);
});
test("No regresa de corte9 a una copia anterior aunque el puntero parezca nuevo",async()=>{
 const p=payloads(),loader=E.createLoader({fetcher:mock(p),clock:()=>NOW});const first=await loader.load();
 p[E.MANIFEST_URL].results_cutoff="2026-12-06";p[manifest.path].results_cutoff="2026-12-06";
 const next=await loader.load();assert.equal(next.status,"retained");assert.equal(next.snapshot,first.snapshot);
});
test("Lecturas simultáneas comparten puntero y archivo; sin copia válida se informa error",async()=>{
 let calls=0;const fetcher=mock(payloads()),loader=E.createLoader({clock:()=>NOW,fetcher:async(...a)=>{calls++;return fetcher(...a)}});
 const a=loader.load(),b=loader.load();assert.equal(a,b);await a;assert.equal(calls,2);
 const missing=E.createLoader({fetcher:mock({}),clock:()=>NOW});await assert.rejects(missing.load(),/No hay un corte colectivo válido/);
});
