import { testWaveform } from './waveform.mjs';
import { testAudio } from './audio.mjs';
import { testPresentation } from './presentation.mjs';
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
    if (opts && typeof opts === 'object' && opts.attr) {
      for (const [k,v] of Object.entries(opts.attr)) node.setAttribute(k, String(v));
    }
    this.append(node);
    return node;
  };
  proto.createSpan = function(opts){return this.createEl('span',opts)};
  proto.createDiv = function(opts){return this.createEl('div',opts)};
  proto.empty = function(){this.replaceChildren()};
  proto.addClass = function(c){this.classList.add(c)};
  proto.setCssProps = function(props){
    for (const [k,v] of Object.entries(props)) this.style.setProperty(k, v);
  };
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
      keymap:{pushScope(s){window.stageScope=s},popScope(){}}};
    loadData(){return {history:true,preview:true,practice:true,plan:true,outline:true,view:'Disposition'}}
    saveData(data){this.savedData=data;return Promise.resolve()}
    addCommand(c){window.lastCommand=c;window.openStage=c.callback}
    addSettingTab(tab){this.settings=tab}
    addRibbonIcon(){}
  }
  window.obsidianLang = 'de';
  window.platform = {isMobile:false,isPhone:false};
  class Modal {
    containerEl = document.body.createDiv('modal-container');
    open(){window.modal=this;this.onOpen()}
    close(){this.containerEl.remove()}
  }
  window.createFragment = () => document.createDocumentFragment();
  DocumentFragment.prototype.createEl=proto.createEl;
  window.require = () => ({normalizePath:path=>path,requireApiVersion:()=>!window.legacyVault,Component,Plugin,Modal,Platform:window.platform,PluginSettingTab:class{containerEl=document.createElement('div')},Notice:class{constructor(message){window.lastNotice=message}hide(){}},
    getLanguage:()=>window.obsidianLang,
    Scope:class{constructor(){this.callbacks=[]}register(a,b,f){this.callbacks.push(f)}},setIcon:(el,id)=>el.innerHTML='<svg class="lucide-'+id+'" viewBox="0 0 16 16"><path d="M3 2L14 8L3 14Z"/></svg>',
    MarkdownRenderer:{render:(_,__,el)=>{
      if(el.matches('.sm-verse-text')) {el.createEl('p',{text:__});return}
      if(el.classList.contains('sm-note-view')){
        const esc=text=>text.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
        el.innerHTML=__ ? __.split(/\n{2,}/).map(block=>/^> ?/.test(block)
          ? '<blockquote><p>'+esc(block.replace(/^> ?/gm,''))+'</p></blockquote>'
          : '<p>'+esc(block)+'</p>').join('') : '';
        return;
      }
      if(typeof window.fixture==='function'){el.innerHTML=window.fixture(__);return}
      el.innerHTML=window.fixture || `
      <h2>Einleitung (2 Min.)</h2><p>Ein Gedanke zum Einstieg.</p>
      <ul><li><strong>Das Ziel</strong> des Vortrags</li></ul>
      <div class="callout" data-callout="bibel"><div class="callout-title"><span class="callout-icon"></span>Lies Jesaja 41:10</div><div class="callout-content"><p>Welche Zusage fällt auf?</p><span class="internal-embed"></span></div></div>
      <p>[Pause]</p><p>Lies 5. Mose 6:5</p><p>Lies Psalm 37:10, 11</p><p>Ps 37:10 und Psalm 77:20-78:1 um 14:30 Uhr</p><p><a href="#link">Link</a></p>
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
      if(window.lastCommand.name!=='Öffnen')throw Error('Unexpected command name: '+window.lastCommand.name);
      const defs=plugin.settings.getSettingDefinitions();
      if(!Array.isArray(defs)||defs.length<5)throw Error('Missing declarative setting definitions');
      await plugin.settings.setControlValue('warning',90);
      if(plugin.settings.getControlValue('warning')!==90)throw Error('Setting control roundtrip failed');
      await plugin.settings.setControlValue('warning',120);
      if(plugin.settings.icon!=='presentation')throw Error('Missing settings tab icon');
      platform.isMobile=platform.isPhone=true;
      plugin.app.mobileNavbar={
        hideNavigation(){document.body.classList.add('is-hidden-nav')},
        restoreNavigation(){document.body.classList.remove('is-hidden-nav')}
      };
      openStage();
    });
    const check = async () => {
      await page.waitForFunction(()=>window.plugin.stage.manuscript.groups,undefined,{timeout:3500});
      assert.deepEqual(errors,[]);
    };
    await check();
    const hiddenNav = () => page.locator('body.is-hidden-nav').count();
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>plugin.app.mobileNavbar.restoreNavigation());
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>document.body.classList.remove('is-hidden-nav'));
    await page.waitForFunction(()=>document.body.classList.contains('is-hidden-nav'));
    assert.equal(await hiddenNav(),1);
    // Mobile back button closes an open menu first instead of starting exit.
    await page.evaluate(()=>{plugin.stage.panel(plugin.stage.menu);modal.close()});
    assert.equal(await page.evaluate(()=>plugin.stage.menu.hidden),true);
    assert.equal(await page.locator('.stage-mode-modal').count(),1);
    await page.evaluate(()=>{plugin.stage.lock(true);modal.close()});
    assert.equal(await hiddenNav(),1);
    assert.equal(await page.locator('.stage-mode-modal').count(),1);
    await page.evaluate(()=>{plugin.stage.lock(false);modal.close()});
    assert.equal(await hiddenNav(),1);
    assert.equal(await page.locator('.stage-mode-modal').count(),1);
    await page.evaluate(()=>modal.close());
    assert.equal(await hiddenNav(),0);
    assert.equal(await page.locator('.stage-mode-modal').count(),0);
    // Preserve already-hidden navigation on exit, and support tablet mobileNavbar too.
    await page.evaluate(()=>{plugin.app.mobileNavbar.hideNavigation();platform.isPhone=false;openStage()});
    await check();
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>plugin.close());
    assert.equal(await hiddenNav(),1);
    // A read-only native hook still permits fullscreen via the class observer.
    await page.evaluate(()=>{
      plugin.app.mobileNavbar.restoreNavigation();
      Object.freeze(plugin.app.mobileNavbar);
      openStage();
    });
    await check();
    assert.equal(await hiddenNav(),1);
    await page.evaluate(()=>plugin.app.mobileNavbar.restoreNavigation());
    await page.waitForFunction(()=>document.body.classList.contains('is-hidden-nav'));
    await page.evaluate(()=>plugin.close());
    assert.equal(await hiddenNav(),0);
    await page.evaluate(()=>{
      plugin.app.mobileNavbar.restoreNavigation();
      platform.isMobile=platform.isPhone=false;
      openStage();
    });
    await check();
    assert.equal(await hiddenNav(),0);
    const click = selector => page.locator(selector).first().evaluate(b=>b.click());
    const label = name => page.getByText(name,{exact:true}).first().evaluate(b=>b.click());
    const menu = () => click('.sm-aa');
    for (const name of ['menu','drawer']) {
      await page.evaluate(name=>{
        const s=plugin.stage;
        s.panel(s[name]);
      },name);
      await page.keyboard.press('Shift+Tab');
      assert.equal(await page.evaluate(name=>{
        const panel=plugin.stage[name];
        return document.activeElement===(name==='menu'?Array.from(panel.querySelectorAll('summary')).at(-1):panel.querySelector('.sm-exit'));
      },name),true,name+' wraps backwards from the panel');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(name=>document.activeElement===plugin.stage[name].querySelector('input:enabled,button:enabled'),name),true);
      await page.evaluate(()=>plugin.stage.panel());
    }
    assert.equal(await page.locator('.sm-bible .lucide-book-open').count(),1);
    assert.equal(await page.locator('.sm-bible').evaluate(el=>getComputedStyle(el).mixBlendMode),'normal');
    await page.evaluate(()=>{
      const s=plugin.stage;
      const before=s.manuscript.pages;
      window.didReflow=()=>before!==s.manuscript.pages;
      s.manuscript.content.querySelector('.internal-embed').innerHTML='<div class="bsc-scripture-embed"><div class="bsc-embed-body"><span class="bsc-embed-vnum">10</span>Ein Vers.</div></div>';
    });
    await page.waitForFunction(()=>didReflow());
    assert.equal(await page.locator('.bsc-embed-body').evaluate(el=>getComputedStyle(el).fontSize===getComputedStyle(plugin.stage.manuscript.content).fontSize),true);
    assert.equal(await page.locator('.sm-read').count(),0);
    assert.equal(await page.locator('.sm-cue').count(),1);
    assert.equal(await page.locator('.sm-clock').evaluate(el=>el.children[1].textContent),'00:00');
    assert.equal(await page.locator('.sm-clock').getAttribute('aria-label'),null);
    assert.equal(await page.locator('.sm-clock').getAttribute('title'),null);
    assert.equal(await page.locator('.sm-aa').getAttribute('aria-label'),null);
    page.setDefaultTimeout(4000);
    await page.locator('.sm-aa').tap();
    await page.getByText('Gelb',{exact:true}).tap();
    assert.equal(await page.locator('.stage-mode-overlay').getAttribute('data-paper'),'Gelb');
    for (const [w,h] of sizes.flatMap(([w,h])=>w>1100?[[w,h]]:[[w,h],[h,w]])) {
      await page.setViewportSize({width:w,height:h});
      await page.evaluate(()=>{
        const r=plugin.stage.root;
        r.style.setProperty('--sm-top',innerWidth<500?'44px':'0px');
        r.style.setProperty('--sm-bottom',innerHeight<950?'34px':'0px');
        for(const side of ['left','right']) r.style.setProperty('--sm-'+side,innerHeight<500?'44px':'0px');
        plugin.stage.manuscript.layout();
      });
      const problems=await page.evaluate(()=>{
        const bad=[];
        for(const el of document.querySelectorAll('header,.sm-controls,.sm-frame,.sm-menu,.sm-menu button,.sm-status,.stage-mode-content,.sm-zen')) {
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
    const stacking=await page.evaluate(()=>{
      const s=plugin.stage, style=document.createElement('style');
      style.textContent='.stage-mode-content .callout,.stage-mode-content blockquote{position:relative;z-index:2}';
      document.head.append(style);
      s.manuscript.layout();if(s.menu.hidden)s.panel(s.menu);
      const menu=s.menu.getBoundingClientRect(), callout=s.manuscript.content.getBoundingClientRect();
      const left=Math.max(menu.left,callout.left), right=Math.min(menu.right,callout.right);
      const top=Math.max(menu.top,callout.top), bottom=Math.min(menu.bottom,callout.bottom);
      const hit=(right>left&&bottom>top)&&document.elementFromPoint((left+right)/2,(top+bottom)/2);
      return {menuZ:getComputedStyle(s.menu).zIndex,frameZ:getComputedStyle(s.frame).zIndex,
        isolation:getComputedStyle(s.frame).isolation,hitMenu:!!hit?.closest?.('.sm-menu')};
    });
    assert.equal(stacking.menuZ,'20');
    assert.equal(stacking.frameZ,'0');
    assert.equal(stacking.isolation,'isolate');
    assert.equal(stacking.hitMenu,true);
    if(process.env.SHOTS)await page.screenshot({path:'/tmp/menu-'+engine.name()+'.png'});
    assert.deepEqual(await page.locator('.sm-menu summary').allTextContents(),
      ['Bibel und Regie','Uhr und Fortschritt','Weitere Optionen']);
    assert.equal(await page.locator('.sm-menu details[open]').count(),0);
    await page.getByText('Bibel und Regie',{exact:true}).tap();
    await page.getByText('Bibelstellen automatisch erkennen',{exact:true}).tap(); await check();
    assert.equal(await page.locator('.sm-read').count(),2);
    assert.equal(await page.locator('.sm-read').first().textContent(),'Lies 5. Mose 6:5');
    assert.deepEqual(await page.locator('.stage-mode-content .sm-verse').allTextContents(),['Ps 37:10','Psalm 77:20-78:1']);
    await label('Sperren');
    await click('.stage-mode-content a');
    assert.equal(await page.evaluate(()=>location.hash),'');
    assert.equal(await page.evaluate(()=>plugin.stage.locked),true);
    await page.locator('.sm-clock').tap();
    assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),true);
    await page.locator('.sm-clock').tap();
    // Touch releases implicit pointer capture before the compatibility click.
    for (const locked of [true,false]) {
      const afterHold = await page.evaluate(async locked=>{
        const s=plugin.stage;
        s.lock(locked);
        s.watch.reset(true);
        const fire=type=>s.clock.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:1}));
        fire('pointerdown');
        await new Promise(resolve=>setTimeout(resolve,850));
        fire('pointerup');
        fire('pointerleave');
        s.clock.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
        const state=s.watch.read();
        s.clock.click();
        const toggled=s.watch.read().running;
        s.watch.reset();
        s.lock(true);
        return {running:state.running,reset:state.elapsed===0,toggled};
      },locked);
      assert.deepEqual(afterHold,{running:locked,reset:!locked,toggled:!locked});
    }
    await page.evaluate(()=>{plugin.stage.requestExit();plugin.stage.requestExit()});
    assert.equal(await page.locator('.stage-mode-overlay').count(),1);
    await page.evaluate(()=>{plugin.close();plugin.app.metadataCache.getFileCache=()=>({frontmatter:{duration:0,stage:{clock:false,plan:false,progress:false,practice:false,bible:false,cues:false,view:'Disposition'}}});openStage()});
    await check();
    assert.equal(await page.evaluate(()=>plugin.stage.prefs.clock),'off');
    assert.equal(await page.locator('.sm-clock').isVisible(),false);
    assert.equal(await page.locator('.sm-progress').isVisible(),false);
    assert.equal(await page.locator('.sm-cue').count(),0);
    assert.equal(await page.locator('.sm-reading').count(),1);
    assert.equal(await page.getByText('Probe starten',{exact:true}).count(),0);
    await page.evaluate(()=>{
      window.dispatchEvent(new Event('pagehide'));
      if (plugin.stage) throw Error('Stage after window close');
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2'}});
      openStage();
    });
    await check();
    await page.evaluate(()=>{
      const s=plugin.stage;
      const group=s.manuscript.content.firstElementChild;
      group.innerHTML=Array.from({length:60},(_,i)=>'<p>Absatz '+i+'</p>').join('');
      s.manuscript.groups=[Array.from(group.children)];
      s.manuscript.layout();
      s.manuscript.content.scrollTop=group.children[34].offsetTop-group.children[0].offsetTop+5;
      s.manuscript.mode='hybrid';
      s.manuscript.layout();
    });
    assert.ok(await page.getByText('Absatz 34',{exact:true}).isVisible());
    for (const [w,h] of [[320,568],[390,844],[430,932],[507,768],[1280,720]]) {
      await page.setViewportSize({width:w,height:h});
      const exitCheck = await page.evaluate(()=>{
        const s=plugin.stage;
        s.cancelExit();
        s.zen.hidden=false;
        const measure=()=>{
          const zen=s.zen.getBoundingClientRect();
          const btn=s.zen.querySelector('button');
          const label=btn.querySelector('.sm-exit-label');
          const icon=btn.firstElementChild.getBoundingClientRect();
          const range=document.createRange();
          range.selectNodeContents(label.firstChild);
          return {
            w:zen.width,h:zen.height,left:zen.left,right:innerWidth-zen.right,
            lines:range.getClientRects().length,
            confirming:btn.classList.contains('is-confirming'),
            text:label.textContent,
            iconVisible:icon.width>0 && icon.height>0,
            overflow:s.zen.scrollWidth>s.zen.clientWidth+1,
            centerDiff:Math.abs((icon.top+icon.bottom)/2-(range.getBoundingClientRect().top+range.getBoundingClientRect().bottom)/2)
          };
        };
        const before=measure();
        s.requestExit();
        const after=measure();
        s.cancelExit();
        const reset=measure();
        return {before,after,reset};
      });
      assert.equal(exitCheck.before.confirming,false,w+'x'+h+' resting state');
      assert.equal(exitCheck.before.text,'Beenden',w+'x'+h+' resting text');
      assert.equal(exitCheck.after.confirming,true,w+'x'+h+' confirming state');
      assert.equal(exitCheck.after.text,'Beenden?',w+'x'+h+' confirming text');
      assert.equal(exitCheck.after.lines,1,w+'x'+h+' wrapped');
      assert.equal(exitCheck.after.overflow,false,w+'x'+h+' overflow');
      assert.equal(exitCheck.after.iconVisible,true,w+'x'+h+' icon hidden');
      assert.ok(Math.abs(exitCheck.after.w-exitCheck.before.w)<0.5,w+'x'+h+' width jump '+exitCheck.before.w+' -> '+exitCheck.after.w);
      assert.ok(Math.abs(exitCheck.after.h-exitCheck.before.h)<0.5,w+'x'+h+' height jump '+exitCheck.before.h+' -> '+exitCheck.after.h);
      assert.ok(Math.abs(exitCheck.after.left-exitCheck.after.right)<1.5,w+'x'+h+' not centered');
      assert.ok(exitCheck.before.centerDiff<2 && exitCheck.after.centerDiff<2,w+'x'+h+' vertical misalignment');
      assert.equal(exitCheck.reset.confirming,false,w+'x'+h+' cancel state');
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('.sm-counter').tap();
    await page.locator('.sm-exit').tap();
    await page.getByText('Beenden?',{exact:true}).tap();
    assert.equal(await page.locator('.stage-mode-overlay').count(),0);
    assert.deepEqual(errors,[]);
    // Exercise the same TFile identity and settings merge used on immediate reopen.
    await page.evaluate(()=>{
      const file={path:'Resume.md'};
      plugin.app.workspace.getActiveViewOfType=()=>({file,containerEl:document.body,editor:{getValue:()=>'Test'}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'auto',stage:{plan:false,progress:'invalid'}}});
      openStage();
    });
    await check();
    await page.setViewportSize({width:1280,height:900});
    await page.evaluate(()=>plugin.stage.manuscript.render());
    await check();
    await page.evaluate(async()=>{
      const s=plugin.stage;
      s.prefs.preview=false;
      s.manuscript.mode='h2';s.manuscript.layout();s.manuscript.go(1);
      s.watch.reset(true);
      s.requestExit();s.requestExit();
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{plan:false,progress:'invalid'}}});
      plugin.settings.prefs.progress=false;
      plugin.saveData=()=>{};
      await plugin.settings.save();
      openStage();
    });
    await check();
    await page.evaluate(()=>{
      const s=plugin.stage;
      if(s.prefs.progress || s.prefs.preview || !s.watch.read().running)throw Error('Resume lost preferences or timer');
      if(s.manuscript.index!==1 || !s.manuscript.pages[s.manuscript.index].some(b=>b.el.textContent.includes('zweiter')))throw Error('Resume lost position');
      s.watch.stop();
    });
    await page.evaluate(()=>plugin.stage.watch.reset(true));
    await page.waitForFunction(()=>plugin.stage.clock.children[1].textContent==='00:01');
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{view:'Disposition',bible:false}}});
      const themeStyle=document.createElement('style');
      themeStyle.textContent='body{--blockquote-background-color:#13211e;--blockquote-color:#fff}.markdown-rendered blockquote{position:relative;z-index:2;background-color:var(--blockquote-background-color);color:var(--blockquote-color)}';
      document.head.append(themeStyle);
      window.fixture='<h2>A</h2><div class="callout" data-callout="warning"><div class="callout-title">Achtung</div><div class="callout-content">Text</div></div><blockquote><p>Zitat</p></blockquote><h2>B</h2><a href="#photo"><img alt="Foto" width="100" height="80"></a>';
      openStage();
    });
    await check();
    for (const [paper,theme,ink,surface] of [
      ['Papier','theme-light','rgb(36, 33, 29)','rgb(241, 236, 225)'],
      ['Dunkel','theme-light','rgb(232, 230, 225)','rgb(35, 37, 42)'],
      ['Hell','theme-dark','rgb(28, 28, 30)','rgb(242, 242, 247)']
    ]) {
      await page.evaluate(([paper,theme])=>{
        document.body.className=theme;
        plugin.stage.root.dataset.paper=paper;
      },[paper,theme]);
      assert.ok(await page.locator('.callout-content').isVisible());
      assert.equal(await page.locator('.callout-content').evaluate(el=>getComputedStyle(el).color),ink);
      assert.equal(await page.locator('blockquote').evaluate(el=>getComputedStyle(el).backgroundColor),surface);
      assert.equal(await page.locator('blockquote p').evaluate(el=>getComputedStyle(el).color),ink);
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
      assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),index);
      assert.equal(await page.evaluate(()=>location.hash),'');
    }
    await page.evaluate(()=>{
      const el=plugin.stage.manuscript.content;
      for(const [type,x] of [['pointerdown',10],['pointerup',10]])
        el.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:1,clientX:x}));
      const click=new MouseEvent('click',{bubbles:true,cancelable:true,detail:1});
      window.tapClickPrevented=!el.dispatchEvent(click);
    });
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),0);
    assert.equal(await page.evaluate(()=>window.tapClickPrevented),true);
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      const files = {
        'Hesekiel 9':'###### 5\nFünf\n###### 6\nSechs',
        'Psalm 77':'###### 11\nElf\n###### 12\nZwölf\n###### 13\nDreizehn\n###### 14\nVierzehn',
        'A/1. Mose 49':'###### 33\nEnde',
        'A/1. Mose 50':'###### 1\nAnfang\n###### 2\nWeiter',
        'Judas':'###### 3\r\nDrei\r\n##### א (Aleph)\r\nFortsetzung\r\n###### 4\r\nVier\r\n',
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
    assert.equal(await page.locator('.sm-preview').textContent(),'Als Nächstes ·  Lies 1. Mose 49:33–50:2');
    assert.equal(await page.locator('.sm-preview .lucide-book-open').count(),1);
    assert.equal(await page.locator('.sm-verse-row:visible').count(),3);
    assert.equal(await page.locator('.sm-verse-rule:visible').count(),1);
    await menu();
    await label('Bibel und Regie');
    await label('Bibelstellen durch Tippen vergrößern');
    assert.equal(await page.locator('.sm-zoom').count(),0);
    await label('Bibelstellen durch Tippen vergrößern');
    await menu();
    assert.equal(await page.locator('.sm-verse-row:visible').count(),3);
    assert.equal(await page.locator('.sm-verse-rule:visible').count(),1);
    await page.locator('.sm-zoom').first().click();
    assert.ok(await page.locator('.sm-reader').isVisible());
    assert.ok(await page.locator('.sm-clock').isVisible());
    await page.locator('.sm-reader').click();
    assert.equal(await page.locator('.sm-reader').count(),0);
    assert.equal(await page.locator('.sm-verse-row:visible').count(),3);
    assert.equal(await page.locator('.sm-verse-rule:visible').count(),1);
    // Space on focused .sm-zoom activates reading view (ARIA button contract).
    await page.evaluate(()=>{
      const zoom=document.querySelector('.sm-zoom');
      zoom.focus();
      const cb=window.stageScope.callbacks[0];
      if(cb({key:' ',view:window})!==false) throw Error('Space on .sm-zoom not consumed');
    });
    assert.ok(await page.locator('.sm-reader').isVisible());
    await page.locator('.sm-reader').click();
    assert.equal(await page.locator('.sm-reader').count(),0);
    await page.locator('.sm-zoom').first().click();
    await page.locator('.sm-reader .callout-title').evaluate(el=>{
      for(const [type,x] of [['pointerdown',180],['pointerup',50]])
        el.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:1,clientX:x}));
    });
    assert.deepEqual(await page.locator('.sm-verse-text:visible').allTextContents(),['Ende','Anfang','Weiter','Elf']);
    assert.equal(await page.locator('.sm-preview').textContent(),'');
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      window.fixture=card('lesen','Judas#3-4')+card('bibel','Psalm 77#11,14');
      openStage();
    });
    await check();
    assert.deepEqual(await page.locator('.sm-zoom .callout-title-inner').allTextContents(),['Judas 3–4','Psalm 77:11, 14']);
    assert.deepEqual(await page.locator('.sm-verse-text').allTextContents(),['Drei\nFortsetzung','Vier','Elf','Vierzehn']);
    assert.equal(await page.locator('.sm-verse-rule').count(),1);
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      const short=(type,title,body='')=>`<div class="callout" data-callout="${type}"><div class="callout-title"><span class="callout-title-inner">${title}</span></div>${body?'<div class="callout-content"><p>'+body+'</p></div>':''}</div>`;
      window.fixture=short('bibel','Hes 9:5-6')+short('b','Hes 9:5, 6')+
        short('bibel','Bibel','Hes 9:5-6')+short('lesen','Hes 9:5')+
        short('bibel','Hes 9:5','Mein Text')+short('bibel','Bibel','Siehe Hes 9:5')+
        card('bibel','Psalm 77#11','Hes 9:5');
      openStage();
    });
    await check();
    assert.deepEqual(await page.locator('.sm-verse-text').allTextContents(),
      ['Fünf','Sechs','Fünf','Sechs','Fünf','Sechs','Fünf','Elf']);
    assert.deepEqual(await page.locator('.sm-bible .callout-title-inner').allTextContents(),
      ['Hesekiel 9:5–6','Hesekiel 9:5, 6','Hesekiel 9:5–6','Hesekiel 9:5','Hes 9:5','Bibel','Hes 9:5']);
    assert.deepEqual(await page.locator('.callout-content > p').allTextContents(),['Mein Text','Siehe Hes 9:5']);
    // A theme may shrink the title and add a second indentation to every verse.
    const previousViewport = page.viewportSize();
    const themeRule = await page.addStyleTag({content:'.callout-title{font-size:13px}.callout-content{padding-left:28px}'});
    await page.setViewportSize({width:375,height:812});
    await page.locator('.sm-zoom').first().click();
    const metrics = await page.locator('.sm-reader').evaluate(reader=>{
      const title=reader.querySelector('.callout-title');
      const body=reader.querySelector('.callout-content');
      return {ratio:parseFloat(getComputedStyle(title).fontSize)/parseFloat(getComputedStyle(reader).fontSize),
        padding:getComputedStyle(body).paddingLeft, width:reader.clientWidth};
    });
    assert.ok(metrics.ratio>=0.85 && metrics.ratio<=1);
    assert.equal(metrics.padding,'0px');
    assert.ok(metrics.width>=340);
    await themeRule.evaluate(el=>el.remove());
    await page.locator('.sm-reader').click();
    await page.evaluate(()=>plugin.close());
    await page.setViewportSize(previousViewport);
    await page.evaluate(()=>{
      window.fixture='<div style="height:300px"><strong>Einleitung</strong></div>'+card('bibel','Psalm 77#11-14');
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'auto',stage:{view:'Disposition'}}});
      openStage();
    });
    await check();
    await page.evaluate(()=>{
      const s=plugin.stage;
      s.manuscript.content.style.height='450px';
      s.manuscript.layout();
      s.manuscript.go(0);
    });
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),0);
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      window.noteSource=[
        '## A','',
        '> [!notiz-antworten] Fragen','>','> Bisher','',
        'Text','',
        '> [!notiz-antworten] Duplikat','>','> Duplikattext','',
        '> [!notiz] Statisch','>','> Fest'
      ].join('\n');
      const callout=(type,title,text)=>`<div class="callout" data-callout="${type}"><div class="callout-title"><span class="callout-icon"></span><span class="callout-title-inner">${title}</span></div><div class="callout-content"><p>${text}</p></div></div>`;
      window.fixture='<h2>A</h2>'+callout('notiz-antworten','Fragen','Bisher')+'<p>Text</p>'+
        callout('notiz-antworten','Duplikat','Duplikattext')+callout('notiz','Statisch','Fest');
      plugin.app.vault.process=async(file,fn)=>{window.noteSource=fn(window.noteSource);return window.noteSource};
      plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'Talk.md'},containerEl:document.body,editor:{getValue:()=>window.noteSource}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{notes:true,preview:false}}});
      plugin.settings.prefs.notes=true;
      openStage();
    });
    await check();
    assert.equal(await page.locator('.sm-note-popup').count(),0);
    assert.equal(await page.locator('textarea.sm-note-input').count(),0);
    assert.equal(await page.locator('.sm-note-view p').textContent(),'Bisher');
    assert.equal(await page.locator('.callout[data-callout="notiz-antworten"]').count(),1);
    assert.equal(await page.locator('.callout[data-callout="notiz"]').count(),1);
    const noteBox=page.locator('.sm-note');
    const beforeBox=await noteBox.boundingBox();
    const beforeHeight=beforeBox.height;
    await noteBox.click();
    const popup=page.locator('.sm-note-popup');
    const input=page.locator('.sm-note-popup textarea');
    assert.equal(await input.inputValue(),'Bisher');
    const openBox=await noteBox.boundingBox();
    assert.ok(Math.abs(openBox.y-beforeBox.y)<1 && Math.abs(openBox.height-beforeHeight)<1);
    assert.equal(await popup.getAttribute('aria-label'),null);
    assert.equal(await input.getAttribute('aria-label'),null);
    assert.equal(await popup.getAttribute('title'),null);
    assert.equal(await input.getAttribute('title'),null);
    assert.equal(await page.locator('button.sm-left').getAttribute('aria-label'),null);
    assert.equal(await page.locator('button.sm-right').getAttribute('aria-label'),null);
    assert.equal(await popup.evaluate(el=>getComputedStyle(el).fontSize),
      await page.locator('.stage-mode-content').first().evaluate(el=>getComputedStyle(el).fontSize));
    const beforeDrag=await popup.boundingBox();
    const head=await popup.locator('.sm-note-head').boundingBox();
    await page.mouse.move(head.x+20,head.y+10);
    await page.mouse.down();
    await page.mouse.move(head.x+60,head.y-20,{steps:4});
    await page.mouse.up();
    const afterDrag=await popup.boundingBox();
    assert.ok(afterDrag.x>beforeDrag.x+20 && afterDrag.y<beforeDrag.y-10);
    const popupHeight=afterDrag.height;
    const inputStyle=await input.evaluate(el=>{
      const style=getComputedStyle(el);
      return {
        appearance:style.getPropertyValue('appearance'),
        webkitAppearance:style.getPropertyValue('-webkit-appearance'),
        borderRadius:style.borderRadius
      };
    });
    assert.equal(inputStyle.appearance,'none');
    assert.equal(inputStyle.webkitAppearance,'none');
    assert.equal(inputStyle.borderRadius,'0px');
    await input.fill(Array.from({length:12},(_,i)=>'Zeile '+(i+1)).join('\n'));
    assert.ok((await popup.boundingBox()).height>popupHeight+20);
    assert.ok(Math.abs((await noteBox.boundingBox()).height-beforeHeight)<1);
    await page.waitForFunction(()=>window.noteSource.includes('> Zeile 12'),undefined,{timeout:4000});
    await input.fill('Antwort\n\n> Zitat');
    assert.ok(await input.evaluate(el=>el.scrollHeight<=el.clientHeight));
    await popup.locator('.sm-note-done').click();
    assert.equal(await popup.count(),0);
    await page.waitForFunction(()=>document.querySelector('.sm-note-view blockquote')?.textContent==='Zitat');
    await page.waitForFunction(()=>window.noteSource.includes('> > Zitat'),undefined,{timeout:4000});
    assert.equal(await page.evaluate(()=>window.noteSource),[
      '## A','',
      '> [!notiz-antworten] Fragen','> Antwort','>','> > Zitat','',
      'Text','',
      '> [!notiz-antworten] Duplikat','>','> Duplikattext','',
      '> [!notiz] Statisch','>','> Fest'
    ].join('\n'));
    await page.evaluate(async()=>plugin.stage.manuscript.render());
    await check();
    assert.equal(await page.locator('.sm-note-view blockquote').textContent(),'Zitat');
    await page.locator('.sm-note').click();
    assert.equal(await page.locator('.sm-note-popup textarea').inputValue(),'Antwort\n\n> Zitat');
    const reopened=await page.locator('.sm-note-popup').boundingBox();
    // Left persists exactly; top may only have moved up when the grown popup re-clamped.
    assert.ok(Math.abs(reopened.x-afterDrag.x)<2 && reopened.y<=afterDrag.y+2);
    await page.evaluate(()=>{
      const s=plugin.stage, cb=window.stageScope.callbacks[0], before=s.manuscript.index;
      if(cb({key:'ArrowLeft',view:window})!==undefined) throw Error('ArrowLeft intercepted');
      if(cb({key:' ',view:window})!==undefined) throw Error('Space intercepted');
      if(s.manuscript.index!==before) throw Error('Page turned while editing');
      if(!s.prev.disabled || !s.next.disabled) throw Error('Page arrows not disabled while editing');
      s.manuscript.step(1);
      s.manuscript.go(s.manuscript.index+1);
      if(s.manuscript.index!==before) throw Error('Page changed while editing');
      if(cb({key:'Escape',view:window})!==false) throw Error('Escape not consumed');
      if(document.querySelector('.sm-note-popup')) throw Error('Escape did not close popup');
      if(document.activeElement?.matches('textarea')) throw Error('Escape did not blur');
      if(s.editor.editingNote) throw Error('Editing navigation lock not cleared');
    });
    const keyboard = await page.evaluate(()=>{
      const s=plugin.stage, root=s.root;
      const own=Object.getOwnPropertyDescriptor(window,'visualViewport');
      Object.defineProperty(window,'visualViewport',{configurable:true,value:{height:420,width:1280,offsetTop:20,offsetLeft:0}});
      try {
        document.querySelector('.sm-note').click();
        s.viewport.applyViewport();
        const popup=document.querySelector('.sm-note-popup');
        const p=popup.getBoundingClientRect();
        return {
          height:root.style.getPropertyValue('--sm-vv-height'),
          top:root.style.getPropertyValue('--sm-vv-top'),
          keyboard:root.classList.contains('sm-keyboard'),
          bottom:getComputedStyle(root).getPropertyValue('--sm-bottom').trim(),
          rect:root.getBoundingClientRect().height,
          visible:p.top>=0 && p.bottom<=421,
          preview:getComputedStyle(s.preview).display
        };
      } finally {
        s.editor.closeNoteEditor();
        if (own) Object.defineProperty(window,'visualViewport',own);
        else delete window.visualViewport;
        s.viewport.applyViewport();
      }
    });
    assert.equal(keyboard.height,'420px');
    assert.equal(keyboard.top,'20px');
    assert.equal(keyboard.keyboard,true);
    assert.equal(keyboard.bottom,'0px');
    assert.equal(keyboard.rect,420);
    assert.equal(keyboard.visible,true);
    assert.equal(keyboard.preview,'none');
    const touchBounds = await page.evaluate(()=>{
      const s=plugin.stage;
      const own=Object.getOwnPropertyDescriptor(window,'visualViewport');
      s.viewport.usesTouchLayout=()=>true;
      const mock=(height)=>Object.defineProperty(window,'visualViewport',
        {configurable:true,value:{height,width:innerWidth,scale:1,offsetTop:0,offsetLeft:0}});
      try {
        mock(400);
        s.viewport.viewportBaselineWidth=innerWidth; s.viewport.viewportBaseline=800;
        const android=s.viewport.notePopupBounds(200,200);
        mock(innerHeight);
        s.viewport.viewportBaselineWidth=innerWidth; s.viewport.viewportBaseline=innerHeight;
        const ios=s.viewport.notePopupBounds(200,200);
        return { androidMaxY:android.maxY, iosMaxY:ios.maxY, visibleAndroid:400, visibleIos:innerHeight };
      } finally {
        delete s.viewport.usesTouchLayout;
        if (own) Object.defineProperty(window,'visualViewport',own);
        else delete window.visualViewport;
        s.viewport.applyViewport();
      }
    });
    assert.ok(touchBounds.androidMaxY>8 && touchBounds.androidMaxY+208<=touchBounds.visibleAndroid+1);
    assert.ok(touchBounds.iosMaxY+208<touchBounds.visibleIos);
    await page.evaluate(()=>{
      const s=plugin.stage, box=document.querySelector('.sm-note');
      box.focus();
      if(document.activeElement!==box) throw Error('Note box not focusable');
      box.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
      if(!document.querySelector('.sm-note-popup')) throw Error('Enter did not open popup from box');
      s.editor.closeNoteEditor();
      if(document.querySelector('.sm-note-popup')) throw Error('Popup did not close');
      if(document.activeElement!==box) throw Error('Focus did not return to note box');
    });
    await page.locator('.sm-note').click();
    await page.evaluate(()=>{
      const popup=document.querySelector('.sm-note-popup');
      const done=document.querySelector('.sm-note-done');
      const area=popup.querySelector('textarea');
      done.focus();
      done.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));
      if(document.activeElement!==area) throw Error('Tab at last control did not wrap to textarea');
      area.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true}));
      if(document.activeElement!==done) throw Error('Shift+Tab at first control did not wrap to Fertig');
    });
    await page.locator('.sm-note-popup textarea').fill('Bleibt offen');
    await page.evaluate(async()=>plugin.stage.manuscript.render());
    assert.equal(await page.locator('.sm-note-popup').count(),1);
    assert.equal(await page.locator('.sm-note-popup textarea').inputValue(),'Bleibt offen');
    await page.locator('.sm-note-done').click();
    assert.equal(await page.locator('.sm-note-popup').count(),0);
    await page.waitForFunction(()=>window.noteSource.includes('> Bleibt offen'),undefined,{timeout:4000});
    await page.waitForFunction(()=>document.querySelector('.sm-note-view')?.textContent.includes('Bleibt offen'));
    assert.equal(await page.evaluate(()=>plugin.stage.notes.source.includes('> Bleibt offen')),true);
    const conflictCleared = await page.evaluate(async()=>{
      const s=plugin.stage;
      s.notes.get('antworten').conflict=true;
      s.notes.edit('antworten','Bleibt offen');
      await s.manuscript.render();
      return !s.notes.get('antworten').conflict;
    });
    assert.ok(conflictCleared);
    await page.evaluate(()=>plugin.close());
    // Only manuscript boxes own editable IDs. An earlier embed may reuse the same ID.
    await page.evaluate(()=>{
      window.noteSource='> [!notiz-id] Frage\n> Alt';
      const box='<div class="callout" data-callout="notiz-id"><div class="callout-content">Alt</div></div>';
      window.fixture='<div class="internal-embed">'+box+'</div>'+box;
      openStage();
    });
    await check();
    assert.equal(await page.locator('.internal-embed .sm-note').count(),0);
    assert.equal(await page.locator('.sm-section > .sm-note').count(),1);
    // A quick undo must win even if the intermediate preview is still being rendered.
    await page.evaluate(async()=>{
      const s=plugin.stage, box=s.manuscript.content.querySelector('.sm-note');
      const intermediate=s.editor.previewNote('id',box,'Zwischenstand');
      await s.editor.previewNote('id',box,'Alt');
      await intermediate;
    });
    assert.equal(await noteBox.locator('.sm-note-view').textContent(),'Alt');
    await noteBox.click();
    await page.evaluate(()=>{window.noteSource=window.noteSource.replace('Alt','Extern')});
    await input.fill('Lokal');
    await popup.locator('.sm-note-done').click();
    await page.waitForFunction(()=>plugin.stage.notes.get('id').conflict);
    assert.equal(await page.locator('.sm-counter.has-drafts').count(),1);
    assert.equal(await page.locator('#sm-draft-status').textContent(),'Nicht gespeicherte Notizen');
    await menu();
    await label('Weitere Optionen');
    await label('Notizboxen');
    await check();
    assert.equal(await noteBox.count(),0);
    await page.evaluate(()=>{const s=plugin.stage;s.panel();s.requestExit();s.requestExit()});
    await page.waitForSelector('.sm-unsaved-dialog');
    assert.equal(await page.evaluate(()=>plugin.stage.notes.get('id').value),'Lokal');
    await click('.sm-unsaved-dialog .is-danger');
    assert.equal(await page.evaluate(()=>window.noteSource),'> [!notiz-id] Frage\n> Extern');
    // A failed save can be retried on exit. Explicitly discarding must stop all retries.
    await page.evaluate(()=>{
      window.originalProcess=plugin.app.vault.process;
      window.attempts=0;
      plugin.app.vault.process=async(...args)=>{
        if (++window.attempts<=2) throw Error('Offline');
        return window.originalProcess(...args);
      };
      openStage();
    });
    await check();
    await noteBox.click();
    await input.evaluate(el=>{
      el.value='Verwerfen';
      el.dispatchEvent(new Event('input',{bubbles:true}));
      document.querySelector('.sm-note-done').click();
    });
    await page.waitForFunction(()=>window.attempts===1 && !plugin.stage.notes.pending);
    await page.evaluate(()=>{const s=plugin.stage;s.requestExit();s.requestExit()});
    await page.waitForSelector('.sm-unsaved-dialog');
    await click('.sm-unsaved-dialog .is-danger');
    assert.deepEqual(await page.evaluate(()=>{
      plugin.app.vault.process=window.originalProcess;
      return [window.attempts,window.noteSource,!!plugin.stage];
    }),[2,'> [!notiz-id] Frage\n> Extern',false]);
    // Disable editing while an older save is in flight. The last edit must
    // reach both the file and the source used to render the static callout.
    await page.evaluate(()=>{
      const gate=new Promise(resolve=>{window.finishWrite=resolve});
      plugin.app.vault.process=async(...args)=>{await gate;return window.originalProcess(...args)};
      openStage();
    });
    await check();
    await noteBox.click();
    await input.evaluate(el=>{
      el.value='Erste Fassung';
      el.dispatchEvent(new Event('input',{bubbles:true}));
      void plugin.stage.notes.saveNote('id');
      el.value='Letzte Fassung';
      el.dispatchEvent(new Event('input',{bubbles:true}));
      document.querySelector('.sm-note-done').click();
    });
    await menu();
    await label('Weitere Optionen');
    await label('Notizboxen');
    assert.equal(await page.locator('.sm-counter.has-drafts').count(),1);
    await page.evaluate(()=>window.finishWrite());
    await check();
    assert.equal(await page.locator('.sm-counter.has-drafts').count(),0);
    assert.deepEqual(await page.evaluate(()=>{
      const s=plugin.stage;
      plugin.app.vault.process=window.originalProcess;
      const state=[s.prefs.notes,window.noteSource,s.notes.source===window.noteSource,s.notes.unsavedNoteIds()];
      plugin.close();
      return state;
    }),[false,'> [!notiz-id] Frage\n> Letzte Fassung',true,[]]);
    await page.evaluate(()=>{
      window.noteSource=[
        '## Smart','',
        '> [!notiz-smart] Notizen','>','> Inhalt','',
        'Danach'
      ].join('\n');
      const callout=(type,title,text)=>`<div class="callout" data-callout="${type}"><div class="callout-title"><span class="callout-icon"></span><span class="callout-title-inner">${title}</span></div><div class="callout-content"><p>${text}</p></div></div>`;
      window.fixture='<h2>Smart</h2>'+callout('notiz-smart','Notizen','Inhalt')+'<p>Danach</p>';
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'hybrid',stage:{notes:true,preview:false,smart:true}}});
      openStage();
    });
    await check();
    const smart = await page.evaluate(()=>{
      const s=plugin.stage, group=s.manuscript.groups[0];
      const visible=group.filter(el=>el.getClientRects().length);
      const heading=visible[0], note=visible.find(el=>el.classList.contains('sm-note'));
      const height=Math.ceil(note.getBoundingClientRect().bottom-heading.getBoundingClientRect().top+5);
      s.manuscript.content.style.height=height+'px';
      s.manuscript.layout();
      return s.manuscript.pages.map(page=>page.map(b=>b.el.classList.contains('sm-note')?'note':b.el.textContent.trim()));
    });
    assert.deepEqual(smart,[['Smart','note'],['Danach']]);
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      window.noteSource=[
        '## Falt-Syntax','',
        '> [!notiz-ideen]+ Titel','>','> Idee','',
        '> [!notiz-plan]-','>','> Plan','',
        '> [!notiz-alt+]','>','> Alt'
      ].join('\n');
      const callout=(type,title,text)=>`<div class="callout" data-callout="${type}"><div class="callout-title"><span class="callout-icon"></span><span class="callout-title-inner">${title}</span></div><div class="callout-content"><p>${text}</p></div></div>`;
      window.fixture='<h2>Falt-Syntax</h2>'+callout('notiz-ideen','Titel','Idee')+
        callout('notiz-plan','','Plan')+callout('notiz-alt+','Alt','Alt');
      plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'Talk.md'},containerEl:document.body,editor:{getValue:()=>window.noteSource}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{notes:true,preview:false}}});
      plugin.settings.prefs.notes=true;
      openStage();
    });
    await check();
    assert.equal(await page.locator('textarea.sm-note-input').count(),0);
    assert.equal(await page.locator('.sm-note[data-sm-note="ideen"] .sm-note-title').textContent(),'Titel');
    assert.equal(await page.locator('.sm-note[data-sm-note="plan"] .sm-note-title').textContent(),'Notizen');
    assert.equal(await page.locator('.callout[data-callout="notiz-alt+"]').count(),1);
    await page.locator('.sm-note[data-sm-note="ideen"]').click();
    assert.equal(await page.locator('.sm-note-popup textarea').inputValue(),'Idee');
    await page.locator('.sm-note-popup textarea').fill('Sofort gespeichert');
    await page.evaluate(()=>plugin.close());
    await page.waitForFunction(()=>window.noteSource.includes('> Sofort gespeichert'),undefined,{timeout:4000});
    assert.ok((await page.evaluate(()=>window.noteSource)).includes('> [!notiz-ideen]+ Titel\n> Sofort gespeichert'));
    await page.evaluate(()=>{
      window.fixture='<h2>A</h2><p>Text<sup id="fnref-1" class="footnote-ref"><a href="#fn-1" aria-label="Footnote 1">1</a></sup></p>'+
        '<h2>B</h2><p>Ende</p><div class="footnotes"><hr><ol><li id="fn-1"><p>Die Definition<a href="#fnref-1" class="footnote-backref">↩</a></p></li></ol></div>';
      plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'Talk.md'},containerEl:document.body,editor:{getValue:()=>'## A\n\nText[^1]\n\n## B\n\nEnde\n\n[^1]: Die Definition\n'}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{preview:false}}});
      openStage();
    });
    await check();
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),0);
    await page.locator('.footnote-ref a').click();
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),1);
    assert.ok(await page.locator('.footnotes li').isVisible());
    assert.equal(await page.evaluate(()=>location.hash),'');
    await page.locator('.footnote-backref').click();
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),0);
    await page.evaluate(()=>plugin.stage.lock(true));
    await page.locator('.footnote-ref a').click();
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),1);
    await page.evaluate(()=>{plugin.stage.lock(false);plugin.close()});
    // Each manual section is rendered independently and can reuse the same footnote IDs.
    await page.evaluate(()=>{
      plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'Sections.md'},containerEl:document.body,
        editor:{getValue:()=>'A[^1]\n<!-- page -->\nB[^1]\n\n[^1]: Quelle'}});
      openStage();
    });
    await check();
    await page.evaluate(()=>{plugin.stage.lock(true);plugin.stage.manuscript.go(2)});
    await page.locator('.footnote-ref a:visible').click();
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),3);
    await page.locator('.footnote-backref:visible').click();
    assert.equal(await page.evaluate(()=>plugin.stage.manuscript.index),2);
    await page.evaluate(()=>plugin.close());
    await page.evaluate(()=>{
      window.fixture='<h2>A</h2><p>Text</p>';
      plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'Clock.md'},containerEl:document.body,editor:{getValue:()=>'Test'}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{clock:'time',preview:false}}});
      openStage();
    });
    await check();
    const clockTime = await page.evaluate(()=>{
      const d=new Date();
      return [plugin.stage.clock.children[1].textContent,
        String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')];
    });
    assert.equal(clockTime[0],clockTime[1]);
    assert.ok(await page.locator('.sm-clock .lucide-clock').count()===1);
    assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),false);
    await page.locator('.sm-clock').tap();
    assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),false);
    await page.evaluate(()=>plugin.stage.panel(plugin.stage.menu));
    await label('Uhr und Fortschritt');
    const clockModes = page.locator('.sm-clock-modes button');
    assert.deepEqual(await clockModes.allTextContents(),['Stoppuhr','Uhrzeit','Aus']);
    const clockLayout = await page.locator('.sm-clock-row').evaluate(el => {
      const label=el.querySelector('.sm-clock-label').getBoundingClientRect();
      const modes=el.querySelector('.sm-clock-modes').getBoundingClientRect();
      return {beside:modes.left>=label.right, inline:modes.top<label.bottom};
    });
    assert.deepEqual(clockLayout,{beside:true,inline:true});
    assert.equal(await page.locator('.sm-clock-modes').getAttribute('aria-label'),null);
    const clockPadding = await page.evaluate(()=>{
      const row=getComputedStyle(document.querySelector('.sm-clock-row'));
      const button=getComputedStyle(document.querySelector('.sm-menu details > button'));
      return [row.paddingLeft,row.paddingRight,button.paddingLeft,button.paddingRight];
    });
    assert.deepEqual(clockPadding,['12px','12px','12px','12px']);
    assert.deepEqual(await clockModes.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-pressed'))),['false','true','false']);
    assert.ok((await clockModes.evaluateAll(bs=>bs.map(b=>getComputedStyle(b,'::after').content))).every(v=>v==='none'),
      'Uhr-Modi dürfen nicht das Aus/An-Kürzel der Schalter anzeigen');
    await page.locator('.sm-clock-modes button',{hasText:/^Aus$/}).evaluate(b=>b.click());
    assert.equal(await page.locator('.sm-clock').isVisible(),false);
    assert.deepEqual(await clockModes.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-pressed'))),['false','false','true']);
    await page.locator('.sm-clock-modes button',{hasText:/^Stoppuhr$/}).evaluate(b=>b.click());
    assert.equal(await page.locator('.sm-clock').isVisible(),true);
    assert.equal(await page.locator('.sm-clock').evaluate(el=>el.children[1].textContent),'00:00');
    assert.equal(await page.locator('.sm-clock').getAttribute('aria-label'),null);
    assert.equal(await page.locator('.sm-clock').getAttribute('title'),null);
    assert.equal(await page.locator('.sm-aa').getAttribute('aria-label'),null);
    await page.evaluate(()=>plugin.stage.panel());
    await page.locator('.sm-clock').tap();
    assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),true);
    await page.evaluate(()=>plugin.stage.panel(plugin.stage.menu));
    await page.locator('.sm-clock-modes button',{hasText:/^Uhrzeit$/}).evaluate(b=>b.click());
    assert.ok(await page.locator('.sm-clock .lucide-clock').count()===1);
    assert.equal(await page.evaluate(()=>plugin.stage.watch.read().running),true);
    const afterTime = await page.evaluate(()=>{
      const d=new Date();
      return [plugin.stage.clock.children[1].textContent,
        String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')];
    });
    assert.equal(afterTime[0],afterTime[1]);
    const sizeValue = page.locator('.sm-row span');
    const smaller = page.locator('.sm-row button').filter({hasText:'A−'});
    const startSize = Number((await sizeValue.textContent()).replace(' px',''));
    for (let size = startSize; size > 10; size -= 2) {
      assert.equal(await smaller.isEnabled(),true);
      await smaller.evaluate(b=>b.click());
    }
    assert.equal(await sizeValue.textContent(),'10 px');
    assert.equal(await smaller.isDisabled(),true);
    assert.equal(await page.evaluate(()=>getComputedStyle(plugin.stage.root).getPropertyValue('--sm-size').trim()),'10px');
    await page.evaluate(()=>plugin.close());
    // Regression checks for audit fixes (safe areas, note popup sizing, keyboard guards, conflicts, IME, duration comma, Unicode ID).
    await page.evaluate(()=>{
      window.noteSource='## A\n\n> [!notiz-übung] **Wichtige** Fragen\n> Bisher\n\n## B\n\nEnde';
      const callout=(type,title,text)=>`<div class="callout" data-callout="${type}"><div class="callout-title"><span class="callout-icon"></span><span class="callout-title-inner">${title}</span></div><div class="callout-content"><p>${text}</p></div></div>`;
      window.fixture='<h2>A</h2>'+callout('notiz-übung','**Wichtige** Fragen','Bisher')+'<h2>B</h2><p>Ende</p>';
      plugin.app.vault.process=async(file,fn)=>{window.noteSource=fn(window.noteSource);return window.noteSource};
      plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'AuditReg.md'},containerEl:document.body,editor:{getValue:()=>window.noteSource}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{duration:'2,5',breaks:'h2',stage:{notes:true,preview:true}}});
      plugin.settings.prefs.notes=true;
      openStage();
    });
    await check();
    assert.equal(await page.locator('.sm-clock').evaluate(el=>el.children[1].textContent),'02:30');
    assert.equal(await page.locator('.sm-note-title').textContent(),'Wichtige Fragen');
    const regChecks = await page.evaluate(async()=>{
      const s=plugin.stage;
      // 1. Unique IDs & aria-labelledby resolution
      s.panel(s.menu);
      s.menu.querySelector('details').open=true;
      const ids=Array.from(document.querySelectorAll('[id]')).map(el=>el.id);
      const dupes=ids.filter((id,i)=>ids.indexOf(id)!==i);
      const clockGroupLabel=document.getElementById(s.menu.querySelector('.sm-clock-modes').getAttribute('aria-labelledby'))?.textContent;
      // 2. Keyboard navigation blocked behind open menu (incl. Space on <summary>)
      const cb=window.stageScope.callbacks[0];
      const startPage=s.manuscript.index;
      cb({key:'ArrowRight',view:window});
      s.menu.querySelector('summary').focus();
      cb({key:' ',view:window});
      const movedBehindMenu=s.manuscript.index!==startPage;
      s.panel();
      // 3. Mouse drag on paragraph must not turn page
      const p=document.createElement('p');p.textContent='Text';s.manuscript.content.append(p);
      p.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,pointerType:'mouse',pointerId:1,clientX:250,clientY:200}));
      p.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,isPrimary:true,pointerType:'mouse',pointerId:1,clientX:120,clientY:200}));
      const mouseDraggedPage=s.manuscript.index!==startPage;
      p.remove();
      // 4. Excerpt excludes note status
      s.editor.setNoteStatus('übung','Gespeichert');
      s.manuscript.layout();
      const drawerTexts=Array.from(s.drawer.querySelectorAll('button')).map(b=>b.textContent);
      const statusLeaked=drawerTexts.some(t=>t.includes('Gespeichert'));
      // 5. pendingLayout resets on previewNote cache hit
      const box=s.manuscript.content.querySelector('.sm-note');
      s.manuscript.pendingLayout=true;
      await s.editor.previewNote('übung',box,s.notes.get('übung').value);
      const pendingLeaked=s.manuscript.pendingLayout;
      // 6. Revert-to-saved clears "…"
      s.editor.openNoteEditor('übung',box);
      const input=document.querySelector('.sm-note-popup textarea');
      input.value='Bisher plus';
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.value='Bisher';
      input.dispatchEvent(new Event('input',{bubbles:true}));
      s.editor.closeNoteEditor();
      const stuckStatus=box.querySelector('.sm-note-status').textContent;
      // 7. IME Escape ignored + requestExit closes popup first + Mod+Enter closes popup
      s.editor.openNoteEditor('übung',box);
      cb({key:'Escape',isComposing:true,view:window});
      const imeClosed=!document.querySelector('.sm-note-popup');
      s.requestExit();
      const exitClosedPopup=!document.querySelector('.sm-note-popup') && !s.zen.querySelector('.is-confirming');
      s.editor.openNoteEditor('übung',box);
      document.querySelector('.sm-note-popup').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}));
      const modEnterClosed=!document.querySelector('.sm-note-popup');
      // 8. Conflict exit opens unsaved dialog, allows Space on buttons, traps Tab, sets inert
      window.noteSource=window.noteSource.replace('Bisher','Anders');
      s.editor.openNoteEditor('übung',box);
      document.querySelector('.sm-note-popup textarea').value='Wichtig';
      document.querySelector('.sm-note-popup textarea').dispatchEvent(new Event('input',{bubbles:true}));
      await s.notes.saveNote('übung');
      s.editor.closeNoteEditor();
      s.requestExit();s.requestExit();
      await new Promise(r=>setTimeout(r,20));
      const dialog=document.querySelector('.sm-unsaved-dialog');
      const unsavedDialog=!!dialog && !!plugin.stage;
      const dialogInert=s.frame.inert && s.header.inert && s.aa.closest('footer').inert;
      const spaceOnDialogBtn=cb({key:' ',view:window});
      const dialogBtns=Array.from(dialog.querySelectorAll('button'));
      dialogBtns.at(-1).focus();
      dialogBtns.at(-1).dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));
      const dialogTabWrapped=document.activeElement===dialogBtns[0];
      s.editor.dismissUnsavedDialog();
      const restoredInert=!s.frame.inert && !s.header.inert && !s.aa.closest('footer').inert;
      // 9. Locked drawer exit label & immediate clock accessible label refresh
      s.lock(true);
      const lockedLabel=s.drawer.querySelector('.sm-exit')?.textContent;
      const lockedClockLabel=document.getElementById('sm-clock-label')?.textContent ?? '';
      s.lock(false);
      const unlockedClockLabel=document.getElementById('sm-clock-label')?.textContent ?? '';
      return {dupes,clockGroupLabel,movedBehindMenu,mouseDraggedPage,statusLeaked,pendingLeaked,stuckStatus,imeClosed,exitClosedPopup,modEnterClosed,unsavedDialog,dialogInert,spaceOnDialogBtn,dialogTabWrapped,restoredInert,lockedLabel,lockedClockLabel,unlockedClockLabel};
    });
    assert.deepEqual(regChecks.dupes,[]);
    assert.equal(regChecks.clockGroupLabel,'Uhr');
    assert.equal(regChecks.movedBehindMenu,false);
    assert.equal(regChecks.mouseDraggedPage,false);
    assert.equal(regChecks.statusLeaked,false);
    assert.equal(regChecks.pendingLeaked,false);
    assert.equal(regChecks.stuckStatus,'');
    assert.equal(regChecks.imeClosed,false);
    assert.equal(regChecks.exitClosedPopup,true);
    assert.equal(regChecks.modEnterClosed,true);
    assert.equal(regChecks.unsavedDialog,true);
    assert.equal(regChecks.dialogInert,true);
    assert.equal(regChecks.spaceOnDialogBtn,undefined);
    assert.equal(regChecks.dialogTabWrapped,true);
    assert.equal(regChecks.restoredInert,true);
    assert.equal(regChecks.lockedLabel,'Beenden (gesperrt)');
    assert.equal(regChecks.lockedClockLabel.includes('gedrückt halten'),false);
    assert.equal(regChecks.unlockedClockLabel.includes('gedrückt halten'),true);
    // 10. Touch safe-area bounds, min 16px input font size, and 52px / landscape Fertig visibility
    await page.setViewportSize({width:393,height:852});
    const safeCheck = await page.evaluate(()=>{
      const s=plugin.stage;
      s.root.style.setProperty('--sm-top','59px');
      s.root.style.setProperty('--sm-left','0px');
      s.root.style.setProperty('--sm-right','0px');
      s.root.style.setProperty('--sm-size','12px');
      s.editor.notePopupPosition={left:0,top:0};
      s.editor.openNoteEditor('übung',s.manuscript.content.querySelector('.sm-note'));
      const p1=document.querySelector('.sm-note-popup').getBoundingClientRect();
      const inputFs=parseFloat(getComputedStyle(document.querySelector('.sm-note-popup textarea')).fontSize);
      s.editor.closeNoteEditor();
      s.root.style.setProperty('--sm-size','52px');
      s.editor.notePopupPosition=undefined;
      s.editor.openNoteEditor('übung',s.manuscript.content.querySelector('.sm-note'));
      const ta=document.querySelector('.sm-note-popup textarea');
      ta.value='Zeile 1\nZeile 2\nZeile 3\nZeile 4\nZeile 5';
      ta.dispatchEvent(new Event('input',{bubbles:true}));
      const p2=document.querySelector('.sm-note-popup').getBoundingClientRect();
      const done2=document.querySelector('.sm-note-done').getBoundingClientRect();
      s.editor.closeNoteEditor();
      return {top:p1.top,inputFs,doneInside:done2.bottom<=p2.bottom+1,aboveKb:done2.bottom<=852-336};
    });
    assert.ok(safeCheck.top>=59,'popup intruded safe top: '+safeCheck.top);
    assert.ok(safeCheck.inputFs>=16,'touch textarea font-size < 16px: '+safeCheck.inputFs);
    assert.equal(safeCheck.doneInside,true);
    assert.equal(safeCheck.aboveKb,true);
    await page.evaluate(()=>plugin.close());
    // English locale check (default for non-German Obsidian interfaces), untitled note label, Read callout & sr-only preview safety.
    await page.evaluate(async()=>{
      window.obsidianLang='en';
      window.noteSource='## A\n\n> [!notiz-untitled]\n> Body\n\n## B\n\n> [!bibel] Read Isaiah 41:10\n> Text';
      const callout=(type,title,text)=>`<div class="callout" data-callout="${type}"><div class="callout-title"><span class="callout-icon"></span><span class="callout-title-inner">${title}</span></div><div class="callout-content"><p>${text}</p></div></div>`;
      window.fixture='<h2>A</h2>'+callout('notiz-untitled','','Body')+
        '<h2>B</h2><div class="callout" data-callout="bibel"><div class="callout-title"><span class="callout-icon"></span>Read Isaiah 41:10</div><div class="callout-content"><p>Text</p></div></div>';
      plugin.app.workspace.getActiveViewOfType=()=>({file:{path:'English.md'},containerEl:document.body,editor:{getValue:()=>window.noteSource}});
      plugin.app.metadataCache.getFileCache=()=>({frontmatter:{breaks:'h2',stage:{notes:true,biblePreview:true,bibleZoom:true}}});
      await plugin.onload();
      if(window.lastCommand.name!=='Open')throw Error('Expected English command name, got: '+window.lastCommand.name);
      openStage();
    });
    await check();
    assert.equal(await page.locator('.sm-exit-label').textContent(),'Exit');
    assert.equal(await page.locator('.sm-exit-label').getAttribute('data-confirm'),'Exit?');
    assert.equal(await page.locator('.sm-note[data-sm-note="untitled"] .sm-note-title').textContent(),'Notes');
    assert.equal(await page.locator('.sm-reading').count(),1);
    assert.equal(await page.locator('.sm-preview').textContent(),'Up next ·  Read Isaiah 41:10');
    await page.evaluate(()=>{plugin.close();window.obsidianLang='de';});
    assert.deepEqual(errors,[]);
    await testPresentation(page,check);
    await testWaveform(page);
    await testAudio(page);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'layout, controls, notes, timer and feature manuscript passed');
  } finally {await browser.close()}
}
