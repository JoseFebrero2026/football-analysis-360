/* Smoke test of real browser rendering of Centro de Mando on GitHub Actions. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const html=path.join(__dirname,'..','csu-demo','centro-mando.html');
const paths=[
 process.env.CHROME_BIN,
 '/usr/bin/google-chrome',
 '/usr/bin/google-chrome-stable',
 '/usr/bin/chromium',
 '/usr/bin/chromium-browser'
].filter(Boolean);
const chrome=paths.find(p=>fs.existsSync(p));
test('Chrome headless renderiza realmente el Centro de Mando con Racing y Deportivo',{
 skip:!chrome?'No está instalado Chrome/Chromium en este runner':false,
 timeout:60000
},()=>{
 assert.ok(fs.existsSync(html),'Centro de Mando must exist');
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'fa360-chrome-'));
 const args=[
 '--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
 '--no-first-run','--disable-background-networking','--allow-file-access-from-files',
 '--user-data-dir='+folder,'--virtual-time-budget=2200',
 '--dump-dom',new URL('file://'+html).toString()
 ];
 let stdout='',stderr='',status=null;
 try{
  const result=spawnSync(chrome,args,{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
  stdout=result.stdout||'';stderr=result.stderr||'';status=result.status;
  assert.equal(result.error,undefined,result.error?.message);
  assert.equal(status,0,stderr.slice(-600));
  assert.match(stdout,/FOOTBALL ANALYSIS 360°/, 'La marca debe renderizarse');
  assert.match(stdout,/R\. Racing Club/, 'Equipo Racing debe aparecer');
  assert.match(stdout,/RC Deportivo/, 'Rival Deportivo debe aparecer');
  assert.match(stdout,/class="hero-vs"/, 'El componente dinamico de partido debe renderizarse');
  assert.match(stdout,/De la información a la decisión/, 'La navegación y el contenido profesional deben ejecutarse');
  assert.match(stdout,/DAFO automático del rival/, 'El DAFO debe generarse de oficio en la portada');
  assert.match(stdout,/OrcaScore/, 'LaLiga debe mostrar xG de fuente identificada');
  assert.doesNotMatch(stdout,/No se ha podido iniciar la demo/, 'No debe fallar la app');
  const qaDir=path.join(__dirname,'..','csu-demo','qa');
  fs.mkdirSync(qaDir,{recursive:true});
  const screenshot=path.join(qaDir,'centro-mando-desktop.png');
  const screenshotArgs=args.filter(x=>x!=='--dump-dom').concat(['--window-size=1440,1000','--screenshot='+screenshot]);
  const imageResult=spawnSync(chrome,screenshotArgs,{encoding:'utf8',timeout:30000,maxBuffer:2*1024*1024});
  assert.equal(imageResult.status,0,(imageResult.stderr||'').slice(-650));
  assert.ok(fs.existsSync(screenshot),'El navegador debe producir la captura para QA');
  assert.ok(fs.statSync(screenshot).size>15000,'La captura no debe estar vacía');
  const dafoShot=path.join(qaDir,'dafo-automatico-laliga.png');
  const dafoArgs=[
   '--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
   '--no-first-run','--disable-background-networking','--allow-file-access-from-files',
   '--user-data-dir='+folder,'--virtual-time-budget=2200',
   '--window-size=1440,1450','--screenshot='+dafoShot,
   new URL('file://'+html).toString()+'#dafo'
  ];
  const dafoResult=spawnSync(chrome,dafoArgs,{encoding:'utf8',timeout:30000,maxBuffer:2*1024*1024});
  assert.equal(dafoResult.status,0,(dafoResult.stderr||'').slice(-650));
  assert.ok(fs.existsSync(dafoShot)&&fs.statSync(dafoShot).size>20000,'La captura del DAFO no debe estar vacía');

 }finally{
  try{fs.rmSync(folder,{recursive:true,force:true})}catch(e){}
 }
});
