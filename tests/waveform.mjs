import assert from 'node:assert/strict';

// A real Web Audio stream, routed only to MediaRecorder, never to the speakers.
export async function testWaveform(page) {
  await page.setViewportSize({width:375,height:720});
  await page.evaluate(()=>{
    const file={path:'Meter.md',basename:'Meter'};
    window.fixture='<h2>Test (1 Min.)</h2><p>Audio</p>';
    plugin.app.workspace.getActiveViewOfType=()=>({file,containerEl:document.body,editor:{getValue:()=> '## Test (1 Min.)\n\nAudio'}});
    plugin.app.metadataCache.getFileCache=()=>({frontmatter:{stage:{recording:true,sectionTime:true}}});
    Object.assign(plugin.app.vault,{getAbstractFileByPath:()=>null,createFolder:async()=>{},
      createBinary:async(path,data)=>{window.result={path,data};return result},
      appendBinary:async(file,data)=>{file.data=await new Blob([file.data,data]).arrayBuffer()}});
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{
      const ctx=window.testContext=new AudioContext(),dest=ctx.createMediaStreamDestination();
      const tone=ctx.createOscillator(),gain=window.testGain=ctx.createGain();
      tone.frequency.value=220;
      gain.gain.value=0;
      tone.connect(gain).connect(dest);
      tone.start();
      await ctx.resume();
      return dest.stream;
    }}});
    window.heights=()=>[...document.querySelectorAll('.sm-wave i')].map(e=>e.getBoundingClientRect().height);
    openStage();
  });
  const clock=page.locator('.sm-clock');
  await clock.tap();
  await page.waitForSelector('.sm-wave.is-live',{timeout:5000});
  assert.equal(await page.evaluate(()=>{
    document.querySelector('.stage-mode-overlay').dataset.paper='Papier';
    return getComputedStyle(document.querySelector('.sm-wave i')).backgroundColor;
  }),'rgb(188, 48, 40)');
  const initial=await clock.boundingBox();
  await page.waitForFunction(()=>heights().every(v=>v===2),undefined,{timeout:3000});
  await page.evaluate(()=>{testGain.gain.value=.015});
  await page.waitForFunction(()=>heights().every(v=>v>2 && v<10),undefined,{timeout:4000});
  await page.evaluate(()=>{testGain.gain.value=.65});
  await page.waitForFunction(()=>heights().every(v=>v>=14),undefined,{timeout:4000});
  assert.deepEqual(await clock.boundingBox(),initial);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>heights().every(v=>v===2),undefined,{timeout:3000});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>heights().every(v=>v>=14),undefined,{timeout:4000});
  await clock.tap();
  assert.ok(await page.evaluate(()=>heights().every(v=>v===2)));
  await page.evaluate(()=>{testGain.gain.value=0});
  await clock.tap();
  await page.waitForFunction(()=>heights().every(v=>v===2),undefined,{timeout:3000});
  await clock.tap();
  await page.locator('.sm-save').tap();
  await page.waitForFunction(()=>window.result,undefined,{timeout:5000});
  const duration=await page.evaluate(async()=>{
    const audio=await testContext.decodeAudioData(result.data.slice(0));
    await testContext.close();
    plugin.close();
    return audio.duration;
  });
  assert.ok(duration>0);
}
