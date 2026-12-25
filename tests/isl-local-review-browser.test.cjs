const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chrome,withPage}=require('./helpers/browser.cjs');
test('Sala local · pausa, repetición, velocidad y avance sin abrir recursos externos',
 {skip:!chrome,timeout:65000},async()=>withPage('sala-isl.html?lang=es',async({evaluate,wait,send})=>{
  const movie=execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','testsrc2=size=96x64:rate=20:duration=4','-threads','1','-c:v','libvpx','-f','webm','pipe:1']);
  await wait('!!document.getElementById("review")');
  // A streamable WebM can lack duration metadata. The parent normally supplies the verified length.
  await evaluate(`(()=>{
   const file=new File([Uint8Array.from(atob('${movie.toString('base64')}'),c=>c.charCodeAt(0))],'muestra.webm',{type:'video/webm'});
   rows.push({file,title:'Uno',a:.2,b:1,length:4},{file,title:'Dos',a:1.4,b:2.6,length:4});
   select(0);
  })()`);
  await wait('v.readyState>=1&&!v.seeking');
  const action=expression=>send('Runtime.evaluate',{expression,userGesture:true});
  await action(`$('project').click();$('speed').value='0.5';$('speed').onchange();$('advance').value='hold';$('start').click()`);
  await wait("resumeIndex===1&&v.paused");
  assert.ok(await evaluate("!v.controls&&i===0&&v.playbackRate===.5&&v.currentTime<=1.01"));
  await action("$('replay').click()");
  await wait("resumeIndex===1&&v.paused");
  assert.equal(await evaluate("i"),0);
  await action("$('speed').value='1';$('speed').onchange();$('start').click()");
  await wait("i===1&&v.paused&&!playing");
  assert.equal(await evaluate("v.playbackRate"),1);
  await action(`window.rewinds=0;v.addEventListener('seeked',()=>{if(v.currentTime<1.55)window.rewinds++});
    $('advance').value='loop';$('replay').click()`);
  await wait("window.rewinds>=2&&i===1&&!v.paused");
  await action("$('freeze').click();$('silence').click()");
  assert.ok(await evaluate("v.paused&&v.muted&&v.src.startsWith('blob:')"));
  await action("$('project').click()");
  assert.ok(await evaluate("v.controls&&performance.getEntriesByType('resource').every(e=>!/^https?:/.test(e.name))"));
 }));
