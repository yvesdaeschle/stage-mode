import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle=await build({entryPoints:['src/waveform.ts'],bundle:true,format:'esm',write:false});
const {readEnvelope,columns}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
assert.equal(columns,5);
for(const rate of [44100,48000,96000]){
  const width=Math.round(rate*.032);
  const input=new Float32Array(width*6).fill(.003);
  const levels=new Uint8Array(columns);
  const tail=Math.floor(width/3);
  const elapsed=width*5+tail;
  // Quiet room, a single transient, and an unfinished slice on the right.
  input[input.length-tail-2*width-1]=1;
  input[input.length-1]=1;
  readEnvelope(input,width,elapsed,levels);
  assert.deepEqual([...levels],[2,2,15,2,2]);
  readEnvelope(input,width,width+tail,levels);
  assert.deepEqual([...levels],[2,2,2,2,2]);
}

// A real Web Audio stream, routed only to MediaRecorder, never to the speakers.
export async function testWaveform(page) {
  await page.setViewportSize({width:375,height:720});
  await page.evaluate(()=>{
    window.lastNotice=null;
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
  // Playwright's Linux WebKit may ship without a native recorder.
  // Keep native capture mandatory everywhere else.
  const linuxWebKit=process.platform==='linux' && page.context().browser().browserType().name()==='webkit';
  const unavailable=linuxWebKit && await page.evaluate(()=>typeof MediaRecorder==='undefined');
  await clock.tap();
  if(unavailable){
    assert.match(await page.evaluate(()=>window.lastNotice),/^Aufnahme nicht möglich/);
    assert.equal(await clock.getAttribute('aria-busy'),'false');
    assert.equal(await clock.locator('.sm-wave.is-ready').isVisible(),true);
    assert.equal(await page.locator('.sm-save').isVisible(),false);
    assert.equal(await page.evaluate(()=>window.testContext),undefined);
    await page.evaluate(()=>plugin.close());
    console.log('Linux WebKit without MediaRecorder: recording unavailable state passed');
    return;
  }
  try {
    await page.waitForSelector('.sm-wave.is-live',{timeout:5000});
  } catch (error) {
    console.error('Waveform startup failed',await page.evaluate(()=>({
      audio: window.testContext?.state,
      audioTime: window.testContext?.currentTime,
      recorder: typeof window.MediaRecorder,
      formats: ['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus']
        .filter(type=>window.MediaRecorder?.isTypeSupported(type)),
      notice: window.lastNotice?.textContent ?? window.lastNotice,
      wave: document.querySelector('.sm-wave')?.className,
    })));
    throw error;
  }
  const colors=await page.evaluate(()=>{
    const overlay=document.querySelector('.stage-mode-overlay');
    const clock=overlay.querySelector('.sm-clock');
    const original=overlay.dataset.paper;
    const values=['Papier','Hell','Gelb','Dunkel'].map(paper=>{
      overlay.dataset.paper=paper;
      return ['normal','is-warning','is-overtime'].map(state=>{
        clock.classList.toggle('is-warning',state==='is-warning');
        clock.classList.toggle('is-overtime',state==='is-overtime');
        return getComputedStyle(clock.querySelector('.sm-wave i')).backgroundColor;
      });
    });
    clock.classList.remove('is-warning','is-overtime');
    overlay.dataset.paper=original;
    return values;
  });
  const red='rgb(188, 48, 40)',light='rgb(255, 136, 123)',dark='rgb(149, 39, 30)';
  assert.deepEqual(colors,[[red,red,red],[red,red,red],[red,light,red],[light,dark,dark]]);
  assert.equal(await page.locator('.sm-wave i').count(),5);
  assert.equal((await page.locator('.sm-wave').boundingBox()).width,23);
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
