/* End-to-end browser QA for FA360 Visual Rival Studio. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..','csu-demo');
const html=path.join(root,'estudio-visual.html');
const browser=[
 process.env.CHROME_BIN,
 '/usr/bin/google-chrome',
 '/usr/bin/google-chrome-stable',
 '/usr/bin/chromium',
 '/usr/bin/chromium-browser'
].filter(Boolean).find(p=>fs.existsSync(p));
function execChrome(profile,mode,kind,target){
 const flags=['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--allow-file-access-from-files',
 '--disable-background-networking','--no-first-run','--virtual-time-budget=2400','--user-data-dir='+profile,
 '--window-size=1440,1500'];
 if(kind==='dom')flags.push('--dump-dom');
 else if(kind==='image')flags.push('--screenshot='+target);
 else if(kind==='pdf')flags.push('--no-pdf-header-footer','--print-to-pdf='+target);
 flags.push('file://'+html+(mode?'#'+mode:''));
 const r=spawnSync(browser,flags,{encoding:'utf8',timeout:33000,maxBuffer:9*1024*1024});
 assert.equal(r.error,undefined,r.error?.message);
 assert.equal(r.status,0,(r.stderr||'').slice(-650));
 return r.stdout||'';
}
test('Chromium real: cuatro mapas de juego e informe actual visibles',{
 skip:!browser?'Runner sin Chromium':false,timeout:190000
},()=>{
 const dir=path.join(root,'qa');fs.mkdirSync(dir,{recursive:true});
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'fa360-vis-'));
 try{
  const historic=execChrome(profile,'','dom');
  assert.match(historic,/MUMBAI CITY FC/);
  assert.match(historic,/29,6%/);
  assert.match(historic,/Mapa espacial de intervenciones/);
  assert.match(historic,/Diagrama REAL de pases/);
  assert.match(historic,/Mapa real de finalizaciones/);
  assert.equal((historic.match(/class="pitch"/g)||[]).length,4);
  const a=path.join(dir,'ESTUDIO-Mumbai-espacial-2021-22.png');
  execChrome(profile,'','image',a);assert.ok(fs.statSync(a).size>20000);
  const pdfA=path.join(dir,'FA360-Mumbai-espacial-2021-22.pdf');
  execChrome(profile,'','pdf',pdfA);assert.ok(fs.statSync(pdfA).size>30000);
  const actual=execChrome(profile,'actual','dom');
  assert.match(actual,/RC Deportivo/);
  assert.match(actual,/Aubameyang/);
  assert.match(actual,/Mario Soriano/);
  assert.match(actual,/Sin coordenadas de eventos 2026\/27/);
  const b=path.join(dir,'ESTUDIO-Deportivo-2026-27.png');
  execChrome(profile,'actual','image',b);assert.ok(fs.statSync(b).size>20000);
  const pdfB=path.join(dir,'FA360-Deportivo-jugadores-2026-27.pdf');
  execChrome(profile,'actual','pdf',pdfB);assert.ok(fs.statSync(pdfB).size>30000);
  const barca=execChrome(profile,'club=FC%20Barcelona','dom');
  assert.match(barca,/FC Barcelona/);
  assert.match(barca,/JUGADORES IMPORTANTES/);
  assert.match(barca,/Raphinha/);
  assert.match(barca,/Pedri/);
  assert.match(barca,/RADIOGRAFÍA ESTADÍSTICA/);
  const c=path.join(dir,'ESTUDIO-FC-Barcelona-2026-27.png');
  execChrome(profile,'club=FC%20Barcelona','image',c);assert.ok(fs.statSync(c).size>20000);
  const pdfC=path.join(dir,'FA360-Barcelona-jugadores-2026-27.pdf');
  execChrome(profile,'club=FC%20Barcelona','pdf',pdfC);assert.ok(fs.statSync(pdfC).size>30000);
 }finally{fs.rmSync(profile,{recursive:true,force:true})}
});
