/* FA360: UI acceptance smoke test in Chromium.
 * Network data comes from the current public, versioned data/weekly branch.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const {spawnSync}=require("node:child_process");
const chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/usr/bin/chromium-browser"].find(x=>x&&fs.existsSync(x));
const filename=path.join(__dirname,"..","warehouse.html");
test("FA360 warehouse opens with a real GitHub weekly manifest and 101-league selector",{
 skip:!chrome?"Chrome/Chromium not installed on runner":false,
 timeout:50000
},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"fa360-warehouse-"));
 try{
  const args=[
   "--headless=new","--no-sandbox","--disable-gpu","--disable-dev-shm-usage","--no-first-run",
   "--allow-file-access-from-files","--disable-background-networking","--user-data-dir="+dir,
   "--virtual-time-budget=8500","--dump-dom","file://"+filename
  ];
  const run=spawnSync(chrome,args,{encoding:"utf8",timeout:43000,maxBuffer:18*1024*1024});
  assert.equal(run.error,undefined,run.error?.message);
  assert.equal(run.status,0,(run.stderr||"").slice(-500));
  const html=run.stdout;
  assert.match(html,/<span class="tag ok" id="status">Actualizado/i,"Last update must appear after loading the remote manifest");
  assert.match(html,/<option value="ESP_1_la-liga"/i,"LaLiga should be available dynamically");
  assert.match(html,/<option value="IND_1_super-league"/i,"ISL should be available dynamically");
  assert.match(html,/R\. Racing Club/i,"LaLiga teams should render");
  assert.match(html,/id="spatialView"[^]*?<svg/i,"Spatial maps should load from actual events");
  assert.doesNotMatch(html,/id="status">Almacén todavía sin cargar/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
