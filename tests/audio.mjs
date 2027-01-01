import assert from 'node:assert/strict';

export async function testAudio(page) {
  await page.setViewportSize({width:320,height:568});
  await page.evaluate(async () => {
    const file={path:'Talk.md',basename:'Talk'};
    window.audioFiles=[];
    window.requests=0;
    window.embeds=[];
    window.fixture='<h2>Talk (1 Min.)</h2><p>Audio</p>';
    plugin.app.workspace.getActiveViewOfType=()=>({file,containerEl:document.body,editor:{getValue:()=> '## Talk (1 Min.)\n\nAudio'}});
    plugin.app.metadataCache.getFileCache=()=>({frontmatter:{stage:{recording:true,sectionTime:true,embed:true,folder:'ignored'}}});
    plugin.app.fileManager={generateMarkdownLink:f=>'[['+f.path+']]'};
    Object.assign(plugin.app.vault,{
      getAbstractFileByPath:path=>audioFiles.find(f=>f.path===path),
      createFolder:async()=>{},
      createBinary:async(path,data)=>{
        if(window.full)throw Error('Storage full');
        const f={path,bytes:[...new Uint8Array(data)]};
        audioFiles.push(f);
        return f;
      },
      appendBinary:async(f,data)=>f.bytes.push(...new Uint8Array(data)),
      append:async(_,text)=>embeds.push(text),
    });
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{
      requests++;
      if(window.deny)throw Error('Denied');
      if(window.waitForPermission)await new Promise(resolve=>{window.grant=resolve});
      const track=window.track={stop(){this.stopped=true}};
      return {getTracks:()=>[track],getAudioTracks:()=>[track]};
    }}});
    window.MediaRecorder=class {
      static isTypeSupported(type){return type==='audio/mp4'}
      constructor(stream,options){this.stream=stream;window.bitrate=options.audioBitsPerSecond}
      send(byte){this.ondataavailable({data:new Blob([new Uint8Array([byte])],{type:byte===1?'':'audio/mp4'})})}
      start(){this.state='recording';this.send(1)}
      pause(){this.state='paused'}
      resume(){this.state='recording'}
      stop(){this.state='inactive';this.send(2);this.onstop()}
    };
    await plugin.settings.setControlValue('folder','Talks');
    const configured = plugin.app.metadataCache.getFileCache;
    plugin.app.metadataCache.getFileCache=()=>({frontmatter:{stage:{recording:false}}});
    openStage();
    plugin.app.metadataCache.getFileCache=configured;
  });
  const clock=page.locator('.sm-clock');
  const mic = clock.locator('.sm-wave svg');
  const wave = clock.locator('.sm-wave');
  assert.equal(await wave.isVisible(),false);
  assert.equal(await mic.isVisible(),false);
  await clock.tap();
  await clock.tap();
  assert.equal(await page.evaluate(()=>requests),0);
  await page.evaluate(()=>{plugin.close();openStage()});
  assert.ok(await mic.isVisible());
  // Changing display modes before starting must never request the microphone.
  const mode = async index => page.locator('.sm-clock-modes button').nth(index).evaluate(el=>el.click());
  await mode(1);
  assert.equal(await wave.isVisible(),false);
  await clock.tap();
  await mode(2);
  assert.equal(await clock.isVisible(),false);
  await mode(0);
  assert.ok(await mic.isVisible());
  assert.equal(await page.evaluate(()=>requests),0);
  const toggle = page.locator('.sm-menu button').filter({hasText:/^Audioaufnahme$/});
  await toggle.evaluate(button=>button.click());
  assert.equal(await wave.isVisible(),false);
  await toggle.evaluate(button=>button.click());
  assert.ok(await mic.isVisible());
  assert.equal(await page.evaluate(()=>requests),0);
  await clock.tap();
  await page.waitForSelector('.sm-wave.is-live');
  assert.equal(await page.evaluate(()=>bitrate),64000);
  await mode(2);
  assert.ok(await clock.isVisible());
  await toggle.evaluate(button=>button.click());
  assert.ok(await wave.isVisible());
  await page.evaluate(()=>{track.muted=true;track.onmute()});
  assert.ok(await page.locator('.sm-wave .lucide-mic-off').isVisible());
  await page.evaluate(()=>{track.muted=false;track.onunmute()});
  assert.equal(await mic.isVisible(),false);
  await clock.tap();
  assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),false);
  assert.ok(await page.locator('.sm-save').isVisible());
  assert.equal(await page.evaluate(()=>track.enabled),false);
  await clock.tap();
  assert.equal(await page.evaluate(()=>requests),1);
  assert.equal(await page.evaluate(()=>track.enabled),true);
  await clock.tap();
  await page.locator('.sm-save').tap();
  await page.waitForFunction(()=>audioFiles[0]?.bytes.length===2);
  assert.deepEqual(await page.evaluate(()=>audioFiles[0].bytes),[1,2]);
  assert.match(await page.evaluate(()=>audioFiles[0].path),/^Talks\/Talk – .*\.m4a$/);
  assert.deepEqual(await page.evaluate(()=>[track.stopped,embeds.length]),[true,0]);
  await page.evaluate(()=>{window.deny=true});
  await clock.tap();
  assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),false);
  await page.evaluate(async()=>{
    plugin.close();
    window.legacyVault=true;
    window.deny=false;
    await plugin.settings.setControlValue('embed',true);
    openStage();
  });
  await clock.tap();
  await page.waitForSelector('.sm-wave.is-live');
  await page.evaluate(()=>plugin.close());
  await page.waitForFunction(()=>embeds.length===1);
  assert.deepEqual(await page.evaluate(()=>audioFiles[1].bytes),[1,2]);
  assert.ok(await page.evaluate(()=>embeds[0].includes('![['+audioFiles[1].path+']]')));

  await page.evaluate(()=>{window.waitForPermission=true;openStage()});
  await clock.tap();
  await clock.tap();
  assert.equal(await clock.getAttribute('aria-busy'),'true');
  assert.equal(await page.evaluate(()=>requests),4);
  await page.evaluate(()=>{plugin.close();grant()});
  await page.waitForFunction(()=>track.stopped);
  assert.equal(await page.evaluate(()=>audioFiles.length),2);
  await page.evaluate(()=>{window.waitForPermission=false;openStage()});
  await clock.tap();
  await page.evaluate(()=>track.onended());
  await page.waitForFunction(()=>audioFiles.length===3);
  assert.ok(await mic.isVisible());
  assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),false);
  await clock.tap();
  await clock.dispatchEvent('pointerdown',{isPrimary:true,button:0});
  await page.waitForFunction(()=>audioFiles.length===4);
  await clock.dispatchEvent('pointerup');
  assert.ok(await mic.isVisible());
  await page.evaluate(()=>{window.full=true});
  await clock.tap();
  await clock.tap();
  await page.locator('.sm-save').tap();
  await page.waitForFunction(()=>lastNotice?.textContent?.includes('Erneut versuchen'));
  assert.equal(await page.evaluate(()=>audioFiles.length),4);
  await page.evaluate(()=>{window.full=false;lastNotice.querySelector('button').click()});
  await page.waitForFunction(()=>audioFiles.length===5);
  assert.deepEqual(await page.evaluate(()=>audioFiles[4].bytes),[1,2]);
  await page.evaluate(()=>plugin.close());
}
