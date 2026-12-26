/* The Scouting route must use the shared CSU16 shell, while preserving the existing player collection. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {chrome,withPage}=require('./helpers/browser.cjs');

test('CSU16 · Scouting neutral, six shared sections, responsive and language change',{skip:!chrome&&'Requiere Chromium',timeout:60000},async()=>withPage('scouting.html?lang=es',async({send,evaluate,wait})=>{
  await wait('document.querySelector(".icp-refresh")?.disabled===false && document.querySelectorAll(".icp-list tr[data-player-id]").length>0');
  await wait('document.querySelectorAll(".fa-workspace nav [data-area]").length===6');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".fa-workspace nav [data-area]")].map(a=>a.dataset.area)'),['competition','teams','players','library','scouting','analytics']);
  assert.equal(await evaluate('document.querySelector(".fa-workspace nav [aria-current=page]").dataset.area'),'scouting');
  assert.equal(await evaluate('document.querySelector("#icp-club").value'),'');
  assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),0);
  assert.equal(await evaluate('document.querySelectorAll("details.scout-disclosure[open]").length'),0);
  assert.ok(await evaluate('document.querySelector(".fa-logo img").naturalWidth>0'));
  assert.ok(await evaluate('document.querySelector("#islCurrentPlayers").compareDocumentPosition(document.querySelector("#estudios-scouting")) & Node.DOCUMENT_POSITION_FOLLOWING'));
  assert.ok(await evaluate('document.querySelector("#islCurrentPlayers").compareDocumentPosition(document.querySelector("#archivo-scouting")) & Node.DOCUMENT_POSITION_FOLLOWING'));
  const evidence=process.env.FA360_DEMO_EVIDENCE||path.join(__dirname,'../warehouse-qa');
  await fs.mkdir(evidence,{recursive:true});
  for(const [width,height] of [[1366,900],[1024,1366],[390,844]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate('window.scrollTo(0,0)');
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width+' px: desbordamiento de página');
    assert.ok(await evaluate('document.querySelector(".icp-controls").getBoundingClientRect().top < innerHeight'),width+' px: filtros fuera de primera pantalla');
    const {data}=await send('Page.captureScreenshot',{format:'png'});
    await fs.writeFile(path.join(evidence,'csu16-scouting-'+width+'.png'),Buffer.from(data,'base64'));
  }
  // Old comparison query and case link remain the same player collection.
  await evaluate('document.querySelector(".icp-case-preset").click()');
  assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),2);
  assert.equal(await evaluate('new URL(document.querySelector("[data-current-comparison-case]").href).searchParams.get("compare")'),'157105,186472');
  // Restore language changes without resetting the chosen cohort.
  for(const lang of ['en','fr','de','ar','es']){
    await evaluate('(()=>{const select=document.querySelector("fa-language").shadowRoot.querySelector("select");select.value='+JSON.stringify(lang)+';select.dispatchEvent(new Event("change"));})()');
    await wait('document.documentElement.lang==='+JSON.stringify(lang)+' && new URL(document.querySelector(".fa-workspace nav [data-area=scouting]").href).searchParams.get("lang")==='+JSON.stringify(lang));
    assert.equal(await evaluate('document.documentElement.dir'),lang==='ar'?'rtl':'ltr');
    assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),2);
    assert.equal(await evaluate('document.querySelector(".fa-workspace nav [aria-current=page]").dataset.area'),'scouting');
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),lang+' desbordamiento');
    if(lang==='ar'){
      await evaluate('window.scrollTo(0,0)');
      const {data}=await send('Page.captureScreenshot',{format:'png'});
      await fs.writeFile(path.join(evidence,'csu16-scouting-ar-390.png'),Buffer.from(data,'base64'));
    }
  }
  await evaluate('location.hash="#fa-archive"');
  await wait('document.querySelector("#estudios-scouting").open');
  await evaluate('location.hash="#comparacion-historica"');
  await wait('document.querySelector("#comparacion-historica").open');
  assert.ok(await evaluate(`!!document.querySelector('#comparacion-historica a[href="./index.html#5/5"]')`));
}));

test('CSU16 · enlace directo a comparación de Scouting conserva selección, métrica y PJ',{skip:!chrome&&'Requiere Chromium',timeout:60000},async()=>withPage('scouting.html?compare=157105,186472&metric=shots&basis=per_appearance#islCurrentPlayers',async({evaluate,wait})=>{
  await wait('document.querySelectorAll(".icp-chip").length===2');
  assert.equal(await evaluate('document.querySelector("#icp-metric").value'),'shots');
  assert.equal(await evaluate('document.querySelector("#icp-basis").value'),'per_appearance');
  assert.equal(await evaluate('location.hash'),'#islCurrentPlayers');
  assert.match(await evaluate('document.querySelector(".icp-comparison").textContent'),/N\/D/);
}));
