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
 timeout:35000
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
  assert.doesNotMatch(stdout,/No se ha podido iniciar la demo/, 'No debe fallar la app');
 }finally{
  try{fs.rmSync(folder,{recursive:true,force:true})}catch(e){}
 }
});
