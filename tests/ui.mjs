import { existsSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
const {outputFiles} = await build({entryPoints:['src/main.ts'],format:'cjs',bundle:true,external:['obsidian'],write:false});
function setup() {
  const proto = HTMLElement.prototype;
  proto.createEl = function(name,opts={}) {
    const node = document.createElement(name);
    node.className = typeof opts === 'string' ? opts : opts.cls || '';
    node.textContent = opts.text || '';
    this.append(node);
    return node;
  };
  proto.createSpan = function(opts){return this.createEl('span',opts)};
  proto.createDiv = function(opts){return this.createEl('div',opts)};
  proto.empty = function(){this.replaceChildren()};
  proto.addClass = function(c){this.classList.add(c)};
  class Component {
    cleanup=[];
    load(){this.onload?.()}
    unload(){this.cleanup.forEach(f=>f())}
    register(f){this.cleanup.push(f)}
    registerDomEvent(el,event,f,opts){el.addEventListener(event,f,opts);this.register(()=>el.removeEventListener(event,f,opts))}
    addChild(c){this.register(()=>c.unload());return c}
    removeChild(c){c.unload()}
  }
  class Plugin extends Component {
    app = {metadataCache:{getFileCache:()=>({})},vault:{getName:()=>'UI'},
      workspace:{getActiveViewOfType:()=>({file:{path:'Talk.md'},containerEl:document.body,editor:{getValue:()=>'Test'}})},
      keymap:{pushScope(){},popScope(){}}};
    loadData(){return {history:true,preview:true}}
    addCommand(c){window.openStage=c.callback}
    addSettingTab(tab){this.settings=tab}
    addRibbonIcon(){}
  }
  window.platform = {isMobile:false,isPhone:false};
  class Modal {
    containerEl = document.body.createDiv('modal-container');
    open(){window.modal=this;this.onOpen()}
    close(){this.containerEl.remove()}
  }
  window.require = () => ({Component,Plugin,Modal,Platform:window.platform,PluginSettingTab:class{},Notice:class{},
    Scope:class{register(){}},setIcon:(el,id)=>el.innerHTML='<svg class="lucide-'+id+'" viewBox="0 0 16 16"><path d="M3 2L14 8L3 14Z"/></svg>',
    MarkdownRenderer:{render:(_,__,el)=>{if(el.matches('.sm-verse-text')) {el.createEl('p',{text:__});return} el.innerHTML=window.fixture || `
      <h2>Einleitung (2 Min.)</h2><p>Ein Gedanke zum Einstieg.</p>
      <ul><li><strong>Das Ziel</strong> des Vortrags</li></ul>
      <div class="callout" data-callout="bibel"><div class="callout-title"><span class="callout-icon"></span>Lies Jesaja 41:10</div><div class="callout-content"><p>Welche Zusage fällt auf?</p><span class="internal-embed"></span></div></div>
      <p>[Pause]</p><p>Lies 5. Mose 6:5</p><p>Lies Psalm 37:10, 11</p><p><a href="#link">Link</a></p>
      <h2>Ein zweiter sehr langer Hauptgedanke (3 Min.)</h2><p>Schluss</p>`}}});
  window.module={exports:{}};
}
const sizes = [[320,568],[360,780],[375,667],[375,812],[393,852],[402,874],[414,896],[428,926],[390,844],[430,932],[440,956],[507,768],[600,900],[678,1024],[744,1133],[768,1024],[810,1080],[820,1180],[834,1112],[834,1194],[834,1210],[1024,1366],[1032,1376],[1280,720],[1440,900],[1920,1080]];
for(const engine of [webkit,chromium]) {
  const channel = process.env.CHANNEL || (process.platform === 'darwin' &&
    !existsSync(chromium.executablePath()) && existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined);
  const browser=await engine.launch(engine===chromium && channel ? {channel}: {});
  try {
    const page=await browser.newPage({hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.route('https://stage.test/',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><style>*{box-sizing:border-box}button{display:inline-flex;align-items:center;justify-content:center}svg{width:18px;height:18px}h2{font-size:1.35em}body{margin:0}</style>'}));
    await page.goto('https://stage.test/');
    await page.addStyleTag({content:'.callout{mix-blend-mode:var(--callout-blend-mode,lighten)}'});
    await page.addStyleTag({path:'styles.css'});
    await page.evaluate(setup);
    await page.addScriptTag({content:outputFiles[0].text});
    await page.evaluate(async()=>{
      window.plugin=new module.exports.default();
      await plugin.onload();
      platform.isMobile=platform.isPhone=true;
      plugin.app.mobileNavbar={
        hideNavigation(){document.body.classList.add('is-hidden-nav')},
        restoreNavigation(){document.body.classList.remove('is-hidden-nav')}
      };
      openStage();
    });
    const check = async () => {
      await page.waitForFunction(()=>window.plugin.stage.groups,undefined,{timeout:3500});
      assert.deepEqual(errors,[]);
    };
    await check();
    const hiddenNav = () => page.locator('body.is-hidden-nav').count();
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>plugin.app.mobileNavbar.restoreNavigation());
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>{plugin.stage.lock(true);modal.close()});
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>{plugin.stage.lock(false);modal.close()});
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>modal.close());
    assert.equal(await hiddenNav(),0);
    assert.equal(await page.locator('.stage-mode-modal').count(),0);
    await page.evaluate(()=>{plugin.app.mobileNavbar.hideNavigation();openStage()});
    await check();
    await page.evaluate(()=>plugin.close());
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>{
      plugin.app.mobileNavbar.restoreNavigation();
      platform.isMobile=platform.isPhone=false;
      openStage();
    });
    await check();
    assert.equal(await hiddenNav(),0);
    const click = selector => page.locator(selector).first().evaluate(b=>b.click());
    const label = name => page.getByText(name,{exact:true}).first().evaluate(b=>b.click());
    const menu = () => click('header button');
    assert.equal(await page.locator('.sm-bible .lucide-book-open').count(),1);
    assert.equal(await page.locator('.sm-bible').evaluate(el=>getComputedStyle(el).mixBlendMode),'normal');
    await page.evaluate(()=>{
      const s=plugin.stage;
      const before=s.pages;
      window.didReflow=()=>before!==s.pages;
      s.content.querySelector('.internal-embed').innerHTML='<div class="jw-scripture-embed"><div class="jw-embed-body"><span class="jw-embed-vnum">10</span>Ein Vers.</div></div>';
    });
    await page.waitForFunction(()=>didReflow());
    assert.equal(await page.locator('.jw-embed-body').evaluate(el=>getComputedStyle(el).fontSize===getComputedStyle(plugin.stage.content).fontSize),true);
    assert.equal(await page.locator('.sm-read').count(),0);
    assert.equal(await page.locator('.sm-cue').count(),1);
    assert.equal(await page.locator('.sm-clock').textContent(),'05:00');
    page.setDefaultTimeout(4000);
    await page.locator('header button').first().tap();
    await page.getByText('Gelb',{exact:true}).tap();
    assert.equal(await page.locator('.stage-mode-overlay').getAttribute('data-paper'),'Gelb');
    for (const [w,h] of sizes.flatMap(([w,h])=>w>1100?[[w,h]]:[[w,h],[h,w]])) {
      await page.setViewportSize({width:w,height:h});
      await page.evaluate(()=>{
        const r=plugin.stage.root;
        r.style.setProperty('--sm-top',innerWidth<500?'44px':'0px');
        r.style.setProperty('--sm-bottom',innerHeight<950?'34px':'0px');
        for(const side of ['left','right']) r.style.setProperty('--sm-'+side,innerHeight<500?'44px':'0px');
        plugin.stage.layout();
      });
      const problems=await page.evaluate(()=>{
        const bad=[];
        for(const el of document.querySelectorAll('header,.sm-frame,.sm-menu,.sm-menu button,.sm-status,.stage-mode-content,.sm-zen,.sm-report')) {
          if (!el.offsetWidth) continue;
          const box=el.getBoundingClientRect();
          if(el.scrollWidth>el.clientWidth+2 || (!el.closest('.sm-menu button') && (box.left<-.5||box.right>innerWidth+.5||box.bottom>innerHeight+.5))) bad.push([el.className,el.scrollWidth,el.clientWidth,box.bottom]);
        }
        const s=plugin.stage;
        s.panel(s.drawer);
        if(s.drawer.scrollWidth>s.drawer.clientWidth+1 || s.drawer.getBoundingClientRect().bottom>innerHeight+1)bad.push('drawer');
        s.panel();
        s.zen.hidden=false;
        if(s.zen.scrollWidth>s.zen.clientWidth+1)bad.push('zen');
        s.panel(s.menu);
        return bad;
      });
      assert.deepEqual(problems,[],w+'x'+h+' '+JSON.stringify(problems));
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{plugin.stage.layout()});
    if(process.env.SHOTS)await page.screenshot({path:'/tmp/menu-'+engine.name()+'.png'});
    await page.locator('.sm-menu summary').tap();
    await page.getByText('Bibelstellen automatisch erkennen',{exact:true}).tap(); await check();
    assert.equal(await page.locator('.sm-read').count(),2);
    assert.equal(await page.locator('.sm-read').first().textContent(),'Lies 5. Mose 6:5');
    await label('Disposition'); await check();
    assert.ok(await page.locator('.sm-folded').count());
    await label('Kurzfassung'); await check();
    await menu();await click('.sm-details');
    assert.equal(await page.locator('.sm-details').first().getAttribute('aria-expanded'),'true');
    await menu();await label('Manuskript');await check();
    await label('Sperren');
    await click('.stage-mode-content a');
    assert.equal(await page.evaluate(()=>location.hash),'');
    assert.equal(await page.evaluate(()=>plugin.stage.locked),true);
    await page.locator('.sm-clock').tap();
    assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),true);
    await page.locator('.sm-clock').tap();
    await page.evaluate(()=>{plugin.stage.requestExit();plugin.stage.requestExit()});
    assert.equal(await page.locator('.stage-mode-overlay').count(),1);
    await page.evaluate(()=>localStorage.setItem('stage-mode-probes:'+JSON.stringify(['UI','Talk.md']),
      JSON.stringify([{date:0,total:1,rows:[null]}])));
    await menu();await menu();await label('Probe starten');
    if(process.env.SHOTS)await page.screenshot({path:'/tmp/talk-'+engine.name()+'.png'});
    await page.locator('header button:last-child').tap();
    await page.locator('.sm-jump').tap();
    assert.equal(await page.evaluate(()=>plugin.stage.ledger.index),1);
    await menu();await label('Probe beenden');
    assert.equal(await page.locator('.sm-report tbody tr').count(),3);
    for(const [width,height] of [[320,568],[568,320],[820,1180],[1440,900]]) {
      await page.setViewportSize({width,height});
      assert.ok(await page.locator('.sm-report').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.offsetHeight<=innerHeight));
    }
    if(process.env.SHOTS)await page.screenshot({path:'/tmp/report-'+engine.name()+'.png'});
    await label('Schließen');
    for(let i=0;i<3;i++){await menu();await label('Probe starten');await menu();await label('Probe beenden');await label('Schließen')}
    await menu();await label('Verlauf');
    assert.equal(await page.locator('.sm-report table').count(),3);
    await label('Verlauf löschen');await label('Wirklich löschen?');
    await menu();await label('Probe starten');
    await page.evaluate(()=>{plugin.saveData=()=>{};plugin.settings.prefs.history=false;plugin.settings.save()});
    await menu();await label('Probe beenden');await label('Schließen');
    assert.equal(await page.locator('.sm-history,.sm-report table').count(),0);
    assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('stage-mode-probes:'))),false);
    await page.evaluate(()=>{plugin.close();plugin.app.metadataCache.getFileCache=()=>({frontmatter:{duration:0,stage:{clock:false,plan:false,progress:false,practice:false,bible:false,cues:false,view:'Disposition'}}});openStage()});
    await check();
    assert.equal(await page.locator('.sm-clock').isVisible(),false);
    assert.equal(await page.locator('.sm-progress').isVisible(),false);
    assert.equal(await page.locator('.sm-status').isVisible(),false);
    assert.equal(await page.locator('.sm-cue').count(),0);
    assert.equal(await page.locator('.sm-reading').count(),1);
    assert.equal(await page.getByText('Probe starten',{exact:true}).count(),0);
    assert.equal(await page.evaluate(()=>plugin.stage.prefs.view),'Disposition');
    await page.evaluate(()=>{
      window.dispatchEvent(new Event('pagehide'));
      if (plugin.stage) throw Error('Stage after window close');
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2'}});
      openStage();
    });
    await check();
    await page.evaluate(()=>{
      const s=plugin.stage;
      const group=s.content.firstElementChild;
      group.innerHTML=Array.from({length:60},(_,i)=>'<p>Absatz '+i+'</p>').join('');
      s.groups=[Array.from(group.children)];
      s.layout();
      s.content.scrollTop=group.children[34].offsetTop-group.children[0].offsetTop+5;
      s.mode='hybrid';
      s.layout();
    });
    assert.ok(await page.getByText('Absatz 34',{exact:true}).isVisible());
    await page.locator('header button:last-child').tap();
    await page.locator('.sm-exit').tap();
    await page.getByText('Wirklich beenden?',{exact:true}).tap();
    assert.equal(await page.locator('.stage-mode-overlay').count(),0);
    assert.deepEqual(errors,[]);
    await page.evaluate(async()=>{
      const calls=[], id='sync-engine';
      let idle=true;
      const engine={context:{isIdle:()=>idle}};
      const manager=plugin.app.plugins={
        plugins:{[id]:engine}, enabledPlugins:new Set([id]),
        async disablePlugin(k){calls.push('pause');delete this.plugins[k]},
        async enablePlugin(k){calls.push('resume');this.plugins[k]=engine}
      };
      const turn=()=>new Promise(r=>setTimeout(r,5));
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{stage:{pauseSync:true}}});
      openStage();await turn();plugin.close();await turn();
      if(calls.length)throw Error('Note controlled sync');
      plugin.settings.prefs.pauseSync=true;
      idle=false;openStage();await turn();
      if(calls.length)throw Error('Interrupted busy sync');
      idle=true;await new Promise(r=>setTimeout(r,2150));
      if(manager.plugins[id])throw Error('Still running');
      plugin.close();openStage();await turn();
      window.dispatchEvent(new Event('pagehide'));await turn();
      if(calls.join()!=='pause,resume,pause,resume'||!manager.plugins[id])throw Error(calls);
      openStage();await turn();manager.enabledPlugins.clear();plugin.close();await turn();
      if(manager.plugins[id])throw Error('User disabled plugin restarted');
    });
    // Exercise the same TFile identity and settings merge used on immediate reopen.
    await page.evaluate(()=>{
      const file={path:'Resume.md'};
      plugin.app.workspace.getActiveViewOfType=()=>({file,containerEl:document.body,editor:{getValue:()=>'Test'}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'auto',stage:{plan:false,progress:'invalid'}}});
      plugin.settings.prefs.pauseSync=false;
      openStage();
    });
    await check();
    await page.setViewportSize({width:1280,height:900});
    await page.evaluate(()=>{
      const s=plugin.stage;
      const group=s.content.firstElementChild;
      group.innerHTML='<h2>A</h2><p>Text</p><h2>B</h2><h2>C</h2>';
      s.groups=[Array.from(group.children)];
      s.layout();
      if(s.pages.length!==1 || !s.drawer.textContent.includes('A · B · C'))throw Error('Missing headings');
      for(const title of ['B','C']){
        s.panel(s.drawer);
        s.jump.click();
        s.layout();
        if(s.content.querySelector('.sm-target')?.textContent!==title)throw Error('Skipped heading '+title);
      }
      if(!s.jump.disabled)throw Error('Jump past final heading');
      group.innerHTML='<p>Einleitung</p><h2>A</h2><p>Text</p><h2>B</h2>';
      s.groups=[Array.from(group.children)];
      s.mode='h2';
      s.layout();
      s.go(0);
      s.jump.click();
      if(s.index!==1)throw Error('Skipped first main point after introduction');
      s.jump.click();
      if(s.index!==2)throw Error('Skipped second main point');
    });
    await page.evaluate(()=>plugin.stage.render());
    await check();
    await page.evaluate(async()=>{
      const s=plugin.stage;
      s.prefs.preview=false;
      s.mode='h2';s.layout();s.go(1);
      s.watch.reset(true);
      s.requestExit();s.requestExit();
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{plan:false,progress:'invalid'}}});
      plugin.settings.prefs.progress=false;
      await plugin.settings.save();
      openStage();
    });
    await check();
    await page.evaluate(()=>{
      const s=plugin.stage;
      if(s.prefs.progress || s.prefs.preview || !s.watch.read().running)throw Error('Resume lost preferences or timer');
      if(s.index!==1 || !s.pages[s.index].some(b=>b.el.textContent.includes('zweiter')))throw Error('Resume lost position');
      s.watch.stop();
    });
    // Resize and font events also repaint the clock. Wait for the viewport to settle.
    await page.waitForTimeout(400);
    await page.evaluate(()=>{
      window.ticks=0;
      const s=plugin.stage;
      const tick=s.tick.bind(s);
      s.tick=ms=>{window.ticks++;tick(ms)};
    });
    await page.waitForTimeout(1100);
    assert.equal(await page.evaluate(()=>window.ticks),0);
    await page.evaluate(()=>plugin.stage.watch.reset(true));
    await page.waitForFunction(()=>plugin.stage.clock.textContent==='00:01');
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{view:'Disposition',bible:false}}});
      window.fixture='<h2>A</h2><div class="callout" data-callout="warning"><div class="callout-title">Achtung</div><div class="callout-content">Text</div></div><h2>B</h2><a href="#photo"><img alt="Foto" width="100" height="80"></a>';
      openStage();
    });
    await check();
    for (const [paper,theme,ink] of [['Dunkel','theme-light','rgb(232, 230, 225)'],['Hell','theme-dark','rgb(28, 28, 30)']]) {
      await page.evaluate(([paper,theme])=>{
        document.body.className=theme;
        plugin.stage.root.dataset.paper=paper;
      },[paper,theme]);
      assert.ok(await page.locator('.callout-content').isVisible());
      assert.equal(await page.locator('.callout-content').evaluate(el=>getComputedStyle(el).color),ink);
    }
    for (const [target,dx,index,locked] of [
      ['.callout-content',-100,1,false],['img',100,0,false],
      ['.callout-content',-100,1,true],['img',100,0,true]
    ]) {
      await page.evaluate(locked=>plugin.stage.lock(locked),locked);
      await page.locator(target).evaluate((el,dx)=>{
        for(const [type,x] of [['pointerdown',150],['pointerup',150+dx]])
          el.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:1,clientX:x}));
        el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));
      },dx);
      assert.equal(await page.evaluate(()=>plugin.stage.index),index);
      assert.equal(await page.evaluate(()=>location.hash),'');
    }
    await page.evaluate(()=>{
      const el=plugin.stage.content;
      for(const [type,x] of [['pointerdown',10],['pointerup',10]])
        el.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:1,clientX:x}));
      const click=new MouseEvent('click',{bubbles:true,cancelable:true,detail:1});
      window.tapClickPrevented=!el.dispatchEvent(click);
    });
    assert.equal(await page.evaluate(()=>plugin.stage.index),0);
    assert.equal(await page.evaluate(()=>window.tapClickPrevented),true);
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      const files = {
        'Psalm 77':'###### 11\nElf\n###### 12\nZwölf\n###### 13\nDreizehn\n###### 14\nVierzehn',
        'A/1. Mose 49':'###### 33\nEnde',
        'A/1. Mose 50':'###### 1\nAnfang\n###### 2\nWeiter',
        'Judas':'###### 3\nDrei\n##### א (Aleph)\nFortsetzung\n###### 4\nVier',
        '1. Mose 50':'###### 1\nFalsche Ausgabe'
      };
      plugin.app.metadataCache.getFirstLinkpathDest=path=>{
        if(path==='1. Mose 49') path='A/1. Mose 49';
        return files[path] && {path:path+'.md'};
      };
      plugin.app.vault.cachedRead=async file=>files[file.path.slice(0,-3)];
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{view:'Disposition',preview:false,clock:false}}});
      window.card=(type,src,title=type)=>`<div class="callout" data-callout="${type}"><div class="callout-title"><span class="callout-icon"></span><span class="callout-title-inner">${title}</span></div><div class="callout-content"><span class="internal-embed" src="${src}"></span></div></div>`;
      window.fixture='<h2>A</h2>'+card('bibel','Psalm 77#11-12, 14')+'<h2>B</h2>'+card('lesen','1Mo 49:33-50:2')+card('bibel','Psalm 77#11','Eigener Titel');
      openStage();
    });
    await check();
    assert.deepEqual(await page.locator('.sm-zoom .callout-title-inner').allTextContents(),['Psalm 77:11–12, 14','1. Mose 49:33–50:2','Eigener Titel']);
    assert.equal(await page.locator('.sm-preview').innerText(),'Als Nächstes · 📖 Lies 1. Mose 49:33–50:2');
    assert.equal(await page.locator('.sm-verse-row:visible').count(),0);
    await page.locator('.sm-expand').first().click();
    assert.deepEqual(await page.locator('.sm-verse-text:visible').allTextContents(),['Elf','Zwölf','Vierzehn']);
    await menu();
    await label('Bibelstellen durch Tippen vergrößern');
    assert.equal(await page.locator('.sm-zoom').count(),0);
    await label('Bibelstellen durch Tippen vergrößern');
    await menu();
    assert.equal(await page.locator('.sm-verse-row:visible').count(),3);
    await page.locator('.sm-zoom').first().click();
    assert.ok(await page.locator('.sm-reader').isVisible());
    assert.ok(await page.locator('.sm-clock').isVisible());
    await page.locator('.sm-reader').click();
    assert.equal(await page.locator('.sm-reader').count(),0);
    assert.equal(await page.locator('.sm-verse-row:visible').count(),3);
    await page.locator('.sm-zoom').first().click();
    await page.locator('.sm-reader .callout-title').evaluate(el=>{
      for(const [type,x] of [['pointerdown',180],['pointerup',50]])
        el.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:1,clientX:x}));
    });
    assert.deepEqual(await page.locator('.sm-verse-text:visible').allTextContents(),['Ende','Anfang','Weiter']);
    assert.equal(await page.locator('.sm-preview').textContent(),'');
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      window.fixture=card('lesen','Judas#3-4')+card('bibel','Psalm 77#11,14');
      openStage();
    });
    await check();
    assert.deepEqual(await page.locator('.sm-zoom .callout-title-inner').allTextContents(),['Judas 3–4','Psalm 77:11, 14']);
    assert.deepEqual(await page.locator('.sm-verse-text').allTextContents(),['Drei\nFortsetzung','Vier','Elf','Vierzehn']);
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      window.fixture='<div style="height:300px"><strong>Einleitung</strong></div>'+card('bibel','Psalm 77#11-14');
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'auto',stage:{view:'Disposition'}}});
      openStage();
    });
    await check();
    await page.evaluate(()=>{
      const s=plugin.stage;
      s.content.style.height='450px';
      s.layout();
      s.go(0);
    });
    await page.locator('.sm-expand').click();
    assert.equal(await page.locator('.sm-verse-row:visible').count(),4);
    assert.equal(await page.evaluate(()=>plugin.stage.index),1);
    await page.locator('.sm-expand').click();
    assert.equal(await page.evaluate(()=>plugin.stage.index),0);
    await page.evaluate(()=>plugin.close());
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'layout, cards, lock, rehearsal and history passed');
  } finally {await browser.close()}
}
