import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { marked } from 'marked';

const source = readFileSync(new URL('../examples/stage-mode-feature-test.md', import.meta.url), 'utf8');
const {outputFiles} = await build({entryPoints:['src/pages.ts'],write:false,format:'esm'});
const {sections} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
// Use the full Markdown file with the production section splitter. Marked provides
// the offline MarkdownRenderer substitute, without opening or editing a vault.
const rendered = Object.fromEntries(sections(source,'hybrid').map(md=>[md,marked.parse(md)]));

export async function testPresentation(page, check) {
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
    const file={path:'Time.md'};
    const md='## Einstieg (2 Min.)\n\nA\n\n## Teil (0,5 Minuten)\n\nB\n\n## Ende\n\nC';
    plugin.app.workspace.getActiveViewOfType=()=>({file,containerEl:document.body,editor:{getValue:()=>md}});
    plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',duration:5}});
    window.fixture='<h2>Einstieg (2 Min.)</h2><p>A</p><h2>Teil (0,5 Minuten)</h2><p>B</p><h2>Ende</h2><p>C</p>';
    window.originalNow=Date.now;
    window.time=Date.now();
    Date.now=()=>window.time;
    openStage();
  });
  await check();
  const remaining=page.locator('.sm-section-time');
  assert.equal(await remaining.isVisible(),false);
  await page.locator('.sm-aa').tap();
  await page.getByText('Uhr und Fortschritt',{exact:true}).tap();
  await page.getByText('Restzeit pro Abschnitt',{exact:true}).tap();
  assert.equal(await remaining.textContent(),'Abschnitt 02:00');
  const times=await page.evaluate(()=>{
    const s=plugin.stage, m=s.manuscript;
    s.panel();
    const results=[];
    const advance=ms=>{
      window.time+=ms;
      s.watch.refresh();
      const label=document.querySelector('.sm-section-time');
      results.push(label.hidden?null:label.textContent);
    };
    s.clock.click();
    advance(12500);
    m.go(1);
    advance(31000);
    m.layout();
    advance(0);
    s.clock.click();
    advance(15000);
    m.go(0);
    advance(0);
    m.go(2);
    advance(0);
    m.go(1);
    s.requestExit();s.requestExit();
    return results;
  });
  assert.deepEqual(times,['Abschnitt 01:48','Abschnitt -00:01','Abschnitt -00:01',
    'Abschnitt -00:01','Abschnitt 01:48',null]);
  await page.waitForFunction(()=>!plugin.stage);
  await page.evaluate(()=>{window.time+=10000;openStage()});
  await check();
  assert.equal(await remaining.textContent(),'Abschnitt -00:01');
  await page.evaluate(()=>plugin.stage.watch.reset());
  assert.equal(await remaining.textContent(),'Abschnitt 00:30');
  await page.evaluate(()=>{Date.now=window.originalNow;plugin.stage.lock(true)});
  // Long press can navigate while locked. The keyboard may resize the viewport.
  const counter=page.locator('.sm-counter');
  const box=await counter.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  const field=page.locator('#sm-page-number');
  await field.waitFor({state:'visible'});
  await page.mouse.up();
  assert.equal(await field.evaluate(el=>el===document.activeElement),true);
  await field.fill('4');
  await page.keyboard.press('Enter');
  assert.equal(await field.getAttribute('aria-invalid'),'true');
  assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),1);
  await field.fill('3');
  await page.evaluate(()=>{window.originalPages=plugin.stage.manuscript.pages});
  await page.setViewportSize({width:390,height:500});
  await page.evaluate(()=>plugin.stage.manuscript.layout());
  assert.equal(await page.evaluate(()=>window.originalPages===plugin.stage.manuscript.pages),true);
  assert.equal(await field.inputValue(),'3');
  assert.equal(await field.evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),2);
  assert.equal(await field.isVisible(),false);
  await counter.tap();
  assert.equal(await field.isVisible(),true);
  await field.fill('1');
  await page.locator('.sm-jump button').tap();
  assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),0);
  assert.equal(await remaining.textContent(),'Abschnitt 02:00');
  await counter.focus();
  await page.keyboard.press('Shift+Enter');
  assert.equal(await field.evaluate(el=>el===document.activeElement),true);
  await page.keyboard.type('2');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),1);

  // Use Chromium's native touch sequence. Mouse events alone miss the
  // compatibility mousedown that can move focus away after a long touch.
  if(page.context().browser().browserType().name()==='chromium') {
    const cdp=await page.context().newCDPSession(page);
    try {
      const {x,y,width,height}=await counter.boundingBox();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:x+width/2,y:y+height/2,id:1}]});
      await field.waitFor({state:'visible',timeout:3500});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.equal(await field.evaluate(el=>el===document.activeElement),true);
      // Typing without fill() ensures the test itself never refocuses the field.
      await page.keyboard.type('3');
      await page.locator('.sm-jump button').tap();
      assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),2);
      assert.equal(await field.isVisible(),false);
    } finally { await cdp.detach(); }
  }
  await page.evaluate(()=>plugin.close());

  await page.evaluate(({source,rendered})=>{
    localStorage.setItem('stage-mode-device-prefs',JSON.stringify({size:18}));
    plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'Feature.md'},containerEl:document.body,editor:{getValue:()=>source}});
    plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'hybrid',stage:{smart:true,preview:true,sectionTime:true}}});
    window.fixture=md=>{
      if(!Object.hasOwn(rendered,md)) throw Error('Unexpected manuscript chunk');
      const el=document.createElement('div');
      el.innerHTML=rendered[md];
      // Obsidian renders its callouts as divs, unlike ordinary blockquotes.
      for(const quote of el.querySelectorAll('blockquote')) {
        const first=quote.firstElementChild;
        const match=/^\[!([^\]]+)\][+-]?\s*(.*)/.exec(first?.textContent??'');
        if(!match) continue;
        const card=document.createElement('div');
        card.className='callout';
        card.dataset.callout=match[1];
        card.createDiv('callout-title').createSpan({cls:'callout-title-inner',text:match[2]});
        first.textContent=first.textContent.slice(match[0].length);
        card.createDiv('callout-content').append(...quote.childNodes);
        quote.replaceWith(card);
      }
      return el.innerHTML;
    };
    openStage();
  },{source,rendered});
  await check();
  for(const [width,height] of [[320,568],[402,874],[844,390],[768,1024],[1440,900]]) {
    await page.setViewportSize({width,height});
    const result=await page.evaluate(()=>{
      const m=plugin.stage.manuscript;
      m.layout();
      const visible=m.pages.flat().map(b=>b.el);
      const h2=m.pages.filter(p=>p[0]?.heading===2);
      const first=h2.find(page=>page[0].el.textContent.includes('1 · Timer'));
      const used=p=>(p.at(-1).top+p.at(-1).height-p[0].top)/m.content.clientHeight;
      const timer=used(first);
      const display=h2.find(page=>page[0].el.textContent.includes('4 · Darstellung'));
      const headingCount=visible.filter(el=>el.tagName==='H2').length;
      const groups=m.groups.flat().filter(el=>el.tagName!=='HR');
      const manual=m.pages.findIndex(p=>p[0]?.el.textContent.includes('Hallo von der Seite'));
      const invalid=m.pages.some(p=>!p.length||p.slice(1).some(b=>b.start));
      return {timer,display:used(display),headingCount,firstHeadings:h2.length,
        missing:groups.filter(el=>!visible.includes(el)).map(el=>el.tagName),
        duplicates:visible.length-new Set(visible).size,invalid,manual,count:m.pages.length};
    });
    const label=width+'x'+height+' '+JSON.stringify(result);
    assert.equal(result.invalid,false,label);
    assert.equal(result.duplicates,0,label);
    assert.deepEqual(result.missing,[],label);
    assert.equal(result.headingCount,10,label);
    assert.equal(result.firstHeadings,10,label);
    assert.ok(result.manual>0,label);
    if(width===402) {
      assert.ok(result.timer>0.55,label);
      assert.ok(result.display>0.55,label);
    }
    if(process.env.LAYOUT_REPORT) console.log(label);
  }
  await page.evaluate(()=>plugin.close());

  // Old device preferences should carry over when their controls move to the settings tab.
  await page.evaluate(()=>{
    localStorage.setItem('stage-mode-device-prefs',JSON.stringify({
      size:24, font:'Serif', space:'Luftig', theme:'Dunkel', breaks:'hr'
    }));
    window.fixture='<h2>Einstieg (2 Min.)</h2><p>Manuskript</p>';
    plugin.app.metadataCache.getFileCache=()=>({});
    openStage();
  });
  await check();
  assert.deepEqual(await page.evaluate(()=>{
    const s=plugin.stage;
    return [s.header.dataset.clockPosition,s.manuscript.mode,s.root.dataset.paper,
      s.root.style.getPropertyValue('--sm-font'),s.root.style.getPropertyValue('--sm-leading'),
      s.root.style.getPropertyValue('--sm-size')];
  }),['center','hr','Dunkel','"New York", Georgia, serif','1.85','24px']);
  await page.evaluate(async()=>{
    plugin.close();
    const settings=plugin.settings;
    const defs=settings.getSettingDefinitions().flatMap(group=>group.items ?? []);
    for (const [key,label,value] of [
      ['font','Schriftart','Offen'],['space','Zeilenabstand','Kompakt'],
      ['breaks','Seitenumbruch','auto'],['clockPosition','Position der Uhr','left'],
    ]) {
      const def=defs.find(item=>item.control?.key===key);
      if (def?.name!==label || !Object.hasOwn(def.control.options,value)) throw Error('Missing setting: '+key);
      await settings.setControlValue(key,value);
      await settings.setControlValue(key,'invalid');
      if (settings.getControlValue(key)!==value) throw Error('Invalid setting accepted: '+key);
    }
    plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{sectionTime:true}}});
  });
  for (const position of ['left','center','right']) {
    await page.evaluate(async position=>{
      await plugin.settings.setControlValue('clockPosition',position);
      openStage();
    },position);
    await check();
    for (const [width,height] of [[320,568],[844,390],[768,1024]]) {
      await page.setViewportSize({width,height});
      const result=await page.evaluate(position=>{
        const s=plugin.stage;
        const {left,right,top,bottom}=s.clock.getBoundingClientRect();
        const header=s.header.getBoundingClientRect();
        const style=getComputedStyle(s.header);
        const start=header.left+parseFloat(style.paddingLeft);
        const end=header.right-parseFloat(style.paddingRight);
        const error=position==='left'?left-start:position==='right'?end-right:(left+right-start-end)/2;
        return {
          error, inside:top>=header.top && bottom<=header.bottom,
          clockOnly:s.header.querySelectorAll('button').length===1,
          controlsBelow:s.aa.getBoundingClientRect().top>=s.manuscript.content.getBoundingClientRect().bottom
            && s.counter.getBoundingClientRect().top>=s.manuscript.content.getBoundingClientRect().bottom,
          mode:s.manuscript.mode, leading:s.root.style.getPropertyValue('--sm-leading')
        };
      },position);
      const label=width+'x'+height+' '+position;
      assert.ok(Math.abs(result.error)<1,label);
      assert.ok(result.inside && result.clockOnly && result.controlsBelow,label);
      assert.equal(result.mode,'h2',label);
      assert.equal(result.leading,'1.4',label);
    }
    await page.evaluate(()=>plugin.close());
  }
  assert.equal(await page.evaluate(()=>plugin.settings.getControlValue('breaks')),'auto');
}
