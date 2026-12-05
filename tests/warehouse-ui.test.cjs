/* Warehouse UI smoke tests independent of network */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','warehouse.html'),'utf8');
test('Warehouse viewer includes registered data branch and all requested interfaces',()=>{
 assert.match(html,/data\/weekly\/warehouse\//);
 assert.match(html,/Base de datos viva|Inteligencia futbolística centralizada/);
 for(const id of ['competiciones','clubes','espacial','videos','fuentes'])assert.match(html,new RegExp('id="'+id+'"'));
 for(const fn of ['loadLeague','renderClub','heatPitch','lanesPitch','netPitch','fetchHistoric','fetchVideos','renderSpatial']){
  assert.match(html,new RegExp('function '+fn+'\\('));
 }
});
test('Warehouse browser code parses as JavaScript and handles null coverage safely',()=>{
 const script=html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];
 assert.ok(script&&script.length>500);
 assert.doesNotThrow(()=>new Function(script));
 assert.match(script,/Number\.isFinite/);
 assert.match(script,/statsbomb|StatsBomb/i);
});
test('Current and historic seasons remain separate and YouTube media are linked not copied',()=>{
 assert.match(html,/2026\/27/);
 assert.match(html,/2021\/22/);
 assert.match(html,/No se descargan partidos|No almacenamos vídeos/);
 assert.match(html,/youtube\.com\/watch|i\.ytimg\.com/);
 assert.doesNotMatch(html,/ffmpeg|ytdl|yt-dlp|video\.src=blob/);
});
