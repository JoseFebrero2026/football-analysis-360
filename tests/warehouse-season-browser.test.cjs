/* Browser QA: real StatsBomb spatial maps loaded from the weekly data branch.
 * Screenshot is for review, not a generated/tactical reference image.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const {spawnSync}=require("node:child_process");
const chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/usr/bin/chromium-browser"].find(x=>x&&fs.existsSync(x));
const page=path.join(__dirname,"..","warehouse-season.html");
test("The 11-club spatial viewer loads real event-derived season maps and saves a screenshot",{
 skip:!chrome?"Chrome/Chromium is not available":false,
 timeout:110000
},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"fa360-spatial-"));
 const base=[
  "--headless=new","--no-sandbox","--disable-gpu","--disable-dev-shm-usage","--no-first-run",
  "--allow-file-access-from-files","--disable-background-networking","--user-data-dir="+dir,
  "--virtual-time-budget=12000","--window-size=1440,1120"
 ];
 const url="file://"+page;
 try{
  const result=spawnSync(chrome,[...base,"--dump-dom",url],{encoding:"utf8",timeout:50000,maxBuffer:18*1024*1024});
  assert.equal(result.error,undefined,result.error?.message);
  assert.equal(result.status,0,(result.stderr||"").slice(-500));
  const html=result.stdout;
  assert.match(html,/<option value="Goa"/,"The Goa selector must be populated from real data");
  assert.match(html,/<option value="Hyderabad FC"/,"Stable 2021/22 identity must replace retrospective SC Delhi label");
  assert.match(html,/Mapa de intervención con balón/);
  assert.match(html,/Cinco carriles de progresión/);
  assert.match(html,/Red dirigida de pases/);
  assert.match(html,/30153|30\.153|30,153/,"The Goa total should come from source events");
  assert.match(html,/id="status"[^>]*>Actualización de cálculo:/,"The spatial report must be loaded, not just its template");
  assert.doesNotMatch(html,/id="status"[^>]*>No se ha podido abrir el acumulado/);
  const output=path.join(__dirname,"..","warehouse-qa");fs.mkdirSync(output,{recursive:true});
  const filename=path.join(output,"isl-2021-22-onball-lanes-network.png");
  const shot=spawnSync(chrome,[...base,"--screenshot="+filename,url],{encoding:"utf8",timeout:50000,maxBuffer:2*1024*1024});
  assert.equal(shot.error,undefined,shot.error?.message);
  assert.equal(shot.status,0,(shot.stderr||"").slice(-500));
  assert.ok(fs.existsSync(filename),"Browser screenshot should be written");
  assert.ok(fs.statSync(filename).size>25000,"Screenshot should contain a visible UI");
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
