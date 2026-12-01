/* Run with PLAYWRIGHT_MODULE pointing to an installed playwright package.
 * Optional ACCEPTANCE_URL runs the core smoke test against the deployed site. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const prefix = '/wear-your-persona-/';
const widths = [320,375,390,430,768,1024,1440,1920];
const report = { started: new Date().toISOString(), browsers: [], failures: [], assets: 0 };
const check = (value, label) => assert(value, label);
const scores = {A:10,B:9,C:5,D:3,E:2,F:1};
const counts = {A:4,B:3,C:1,D:1,E:1,F:0};
let server;
async function serve() {
  server = http.createServer((req,res)=>{
    const url = new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith(prefix)){res.writeHead(404).end();return}
    const file = path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length)) || 'index.html');
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
    fs.readFile(file,(error,body)=>{
      if(error){res.writeHead(404).end();return}
      const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'}[path.extname(file)]||'application/octet-stream';
      res.writeHead(200,{'Content-Type':type});res.end(body);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return `http://127.0.0.1:${server.address().port}${prefix}`;
}
async function fixture(page) {
  await page.evaluate(({scores,counts})=>{renderPersonaResults(scores,counts);showPage('result');window.scrollTo(0,0)}, {scores,counts});
}
async function noOverflow(page,label) {
  const result=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  check(result.scroll<=result.width+1,`${label}: horizontal overflow ${JSON.stringify(result)}`);
}
async function answer(page, original) {
  const selector=original===undefined?'.option-btn':`.option-btn[data-option-index="${original}"]`;
  await page.waitForTimeout(140); // application intentionally rejects accidental immediate double taps
  await page.locator(selector).first().click();
  await page.waitForTimeout(190);
}
async function complete(page,key='A') {
  await page.locator('#start-btn').click();
  let expected={A:0,B:0,C:0,D:0,E:0,F:0};
  for(let q=0;q<10;q++) {
    const selected=await page.evaluate(({q,key})=>{
      const opts=questions[q].options;
      const i=opts.reduce((best,o,i)=>(o.scores[key]||0)>(opts[best].scores[key]||0)?i:best,0);
      return {i,scores:opts[i].scores,text:opts[i].text,image:opts[i].image};
    },{q,key});
    const button=page.locator(`.option-btn[data-option-index="${selected.i}"]`);
    assert.equal(await button.locator('.option-text').textContent(),selected.text);
    if(selected.image)assert.equal(await button.locator('img').getAttribute('src'),selected.image);
    for(const [k,v] of Object.entries(selected.scores))expected[k]+=v;
    await answer(page,selected.i);
  }
  await page.locator('#result-page.active h2').first().waitFor({timeout:1800});
  const measured=await page.evaluate(()=>({...scores}));
  assert.deepEqual(measured,expected);
  assert.equal(Object.values(measured).reduce((a,b)=>a+b,0),30);
  check((await page.locator('.persona-identity').textContent()).includes('主要風格'),'result identity');
  return measured;
}
async function layout(page,record) {
  for(const width of widths) {
    await page.setViewportSize({width,height:width<768?844:1000});
    await page.evaluate(()=>restartQuiz());
    await noOverflow(page,`${width} home`);
    await page.locator('#start-btn').click();
    for(let q=0;q<10;q++) {
      await page.evaluate(q=>{currentQuestionIndex=q;renderQuestion();finishTyping(questionTitle)},q);
      await noOverflow(page,`${width} Q${q+1}`);
      const buttons=await page.locator('.option-btn').evaluateAll(buttons=>buttons.map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height})));
      check(buttons.every(b=>b.width>40&&b.height>=40),`${width}: touch targets`);
    }
    await fixture(page);
    for(const key of 'ABCDEF') {
      await page.locator('#persona-explore-toggle').click();
      await page.locator(`#persona-style-atlas .persona-atlas-choice[data-style="${key}"]`).click();
      await page.locator(`#persona-title-${key}`).waitFor();
      await noOverflow(page,`${width} result ${key}`);
      const data=await page.evaluate(key=>({title:document.querySelector('.persona-heading h2').textContent,expected:WYP_RESULTS[key].title,src:document.querySelector('.persona-portrait').getAttribute('src'),expectedSrc:WYP_RESULTS[key].character,busy:document.querySelector('#persona-view').getAttribute('aria-busy'),ratio:document.querySelector('.persona-card').getBoundingClientRect().width/document.querySelector('.persona-card').getBoundingClientRect().height}),key);
      assert.equal(data.title,data.expected);assert.equal(data.src,data.expectedSrc);assert.equal(data.busy,'false');
      check(Math.abs(data.ratio-1013/1553)<.005,`${width} ${key}: collection ratio`);
    }
    await page.locator('#persona-explore-toggle').click();
    check(await page.locator('#persona-style-atlas').evaluate(d=>d.open),'dialog opens');
    await page.locator('#persona-style-atlas').evaluate(d=>d.scrollTop=d.scrollHeight);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(30);
    check(await page.locator('#persona-style-atlas').evaluate(d=>!d.open),'dialog Escape closes');
    check(await page.evaluate(()=>document.documentElement.style.overflow!=='hidden'),'dialog releases scroll');
    await page.locator('.persona-tips').evaluate(e=>e.parentElement.scrollIntoView());
    await page.waitForTimeout(80);
    check(await page.evaluate(()=>document.querySelector('.persona-tips').parentElement.getBoundingClientRect().top>=document.querySelector('.persona-header').getBoundingClientRect().bottom-2),`${width} sticky header clears body`);
    record.widths.push(width);
  }
  for(const viewport of [{width:844,height:390},{width:1024,height:768}]) {
    await page.setViewportSize(viewport);await fixture(page);await noOverflow(page,`landscape ${viewport.width}`);
    await page.locator('#persona-explore-toggle').click();
    check(await page.locator('#persona-style-atlas').evaluate(d=>d.getBoundingClientRect().height<=innerHeight),'landscape dialog fits');
    await page.keyboard.press('Escape');
  }
  record.landscape=['844×390','1024×768'];
}
async function network(browser,base,record) {
  for(const mode of ['slow','failed','stalled']) {
    const ctx=await browser.newContext({viewport:{width:390,height:844}});
    const page=await ctx.newPage();let release;
    const blocked=new Promise(resolve=>release=resolve);
    await page.route('**/images/results/**',async route=>{
      if(mode==='failed')await route.abort();
      else if(mode==='slow'){await new Promise(r=>setTimeout(r,2200));await route.continue().catch(()=>{})}
      else {await blocked;await route.abort().catch(()=>{})}
    });
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await complete(page,'E');
    check(await page.locator('#persona-title-E').isVisible(),`${mode} result text visible`);
    await page.evaluate(()=>{
      for(const key of ['F','C','D','A','B','E'])document.querySelector(`.persona-atlas-choice[data-style="${key}"]`).click();
    });
    await page.waitForTimeout(50);
    check(await page.locator('#persona-title-E').isVisible(),`${mode} final selection wins`);
    assert.equal(await page.locator('.persona-portrait').getAttribute('src'),await page.evaluate(()=>WYP_RESULTS.E.character));
    if(mode==='failed')await page.locator('.persona-image-retry').first().waitFor();
    await page.locator('#persona-restart').click();await page.locator('#cancel-restart').click();
    check(await page.locator('#persona-title-E').isVisible(),`${mode} controls responsive`);
    release();await ctx.close();record.network.push(mode);
  }
}
async function interactions(page,record) {
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>restartQuiz());
  await page.locator('#start-btn').focus();await page.keyboard.press('Enter');
  const orders=await page.evaluate(()=>JSON.stringify(optionOrders));
  await answer(page,2);
  const before=await page.evaluate(()=>JSON.stringify(scores));
  await page.waitForTimeout(140);await page.locator('#previous-question').click();
  assert.equal(await page.evaluate(()=>JSON.stringify(optionOrders)),orders);
  assert.equal(await page.locator('.option-btn[aria-pressed="true"]').getAttribute('data-option-index'),'2');
  await answer(page,1);assert.notEqual(await page.evaluate(()=>JSON.stringify(scores)),before);
  await page.waitForTimeout(140);
  await page.evaluate(()=>{const stale=document.querySelector('.option-btn');stale.click();stale.click();previousQuestion()});
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(()=>currentQuestionIndex),2);
  const permutations=await page.evaluate(()=>{
    const original=JSON.stringify(questions);const samples=[];
    for(let i=0;i<30;i++){startQuiz();samples.push(optionOrders)}
    return {same:original===JSON.stringify(questions),samples,exposure:questions.flatMap(q=>q.options).reduce((sum,o)=>{for(const [k,v]of Object.entries(o.scores))sum[k]=(sum[k]||0)+v;return sum},{})};
  });
  check(permutations.same,'shuffle never mutates question bank');
  assert.deepEqual(permutations.exposure,{A:20,E:20,B:20,C:20,D:20,F:20});
  for(let q=0;q<10;q++) {
    const orders=permutations.samples.map(run=>run[q]);
    check(orders.every(order=>[...order].sort().join('')==='0123'),'every shuffle is a permutation');
    for(let option=0;option<4;option++)check(new Set(orders.map(order=>order.indexOf(option))).size===4,'each option reaches all four positions');
  }
  await fixture(page);
  await page.locator('.persona-distribution summary').click();check(await page.locator('.persona-distribution').evaluate(d=>d.open),'distribution opens');
  await page.locator('.persona-distribution summary').click();check(await page.locator('.persona-distribution').evaluate(d=>!d.open),'distribution closes');
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}});
  });
  await page.locator('#persona-share').click();await page.locator('#persona-share-text').waitFor({state:'visible'});
  check((await page.locator('#persona-share-text').inputValue()).includes('https://annayarxkpc6416.github.io/wear-your-persona-/'),'manual sharing contains public URL');
  const downloads=[];
  for(const key of 'ABCDEF') {
    await page.locator('#persona-explore-toggle').click();await page.locator(`.persona-atlas-choice[data-style="${key}"]`).click();
    await page.locator('.persona-card').evaluate(img=>{img.loading='eager';return img.decode()});
    if(record.name==='Firefox') {
      const link=page.locator('a[download]');
      assert.equal(await link.getAttribute('download'),`WYP-${key}-collection-card.webp`);
      const response=await page.request.get(new URL(await link.getAttribute('href'),page.url()).href);
      assert.equal(response.status(),200);
      assert.equal((await response.body()).toString('ascii',8,12),'WEBP');
      downloads.push(`WYP-${key}-collection-card.webp (HTTP/decode/filename; native event unavailable)`);
      continue;
    }
    const [download]=await Promise.all([page.waitForEvent('download',{timeout:20000}),page.locator('a[download]').click({timeout:5000})]);
    assert.equal(download.suggestedFilename(),`WYP-${key}-collection-card.webp`);
    check(!await download.failure(),'collection download completes');downloads.push(download.suggestedFilename());
  }
  await page.locator('[data-return]').first().click();
  await page.locator('#persona-restart').click();await page.locator('#cancel-restart').click();
  check(await page.locator('#persona-title-A').isVisible(),'cancel restart preserves results');
  await page.locator('#persona-restart').click();await page.locator('#confirm-restart').click();
  check(await page.locator('#home-page').evaluate(e=>e.classList.contains('active')),'confirm restart returns home');
  record.downloads=downloads;record.shuffle='30 runs; every question/option reaches all 4 positions; bank unchanged; exposures 20 each';
}
async function supplement(browser,page,base,record) {
  await fixture(page);
  for(const key of 'ABCDEF') {
    await page.locator('#persona-explore-toggle').click();await page.locator(`.persona-atlas-choice[data-style="${key}"]`).click();
    if(record.name!=='Firefox') {
      const [download]=await Promise.all([page.waitForEvent('download'),page.locator('a[download]').click()]);
      assert.equal(download.suggestedFilename(),`WYP-${key}-collection-card.webp`);check(!await download.failure(),'actual collection download');
    }
  }
  // If an embedded browser ignores download, the original result stays available.
  await page.locator('a[download]').evaluate(a=>a.removeAttribute('download'));
  const [popup]=await Promise.all([page.waitForEvent('popup'),page.locator('.persona-collection-actions a').click()]);
  await popup.waitForLoadState();check(popup.url().endsWith('f-natural-relaxed.webp'),'download fallback opens original image');
  check(await page.locator('#persona-title-F').isVisible(),'download fallback preserves result');await popup.close();
  if(record.name==='Edge') {
    const tracked=require('node:child_process').execFileSync('git',['ls-files','-z','images'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
    for(let i=0;i<tracked.length;i+=8)await Promise.all(tracked.slice(i,i+8).map(async name=>{
      const response=await page.request.get(base+name);assert.equal(response.status(),200,name);
      check((await response.body()).equals(fs.readFileSync(path.join(root,name))),name+' unchanged HTTP body');
    }));
    record.assets=tracked.length;
    const touchContext=await browser.newContext({hasTouch:true,viewport:{width:375,height:812}});
    const touch=await touchContext.newPage();await touch.goto(base,{waitUntil:'domcontentloaded'});
    await touch.locator('#start-btn').tap();
    for(let i=0;i<10;i++){await touch.waitForTimeout(140);await touch.locator('.option-btn').first().tap();await touch.waitForTimeout(190)}
    await touch.locator('#result-page.active h2').first().waitFor();
    assert.equal(await touch.evaluate(()=>Object.values(scores).reduce((a,b)=>a+b,0)),30);
    await touch.locator('#persona-explore-toggle').tap();await touch.locator('.persona-atlas-choice[data-style="E"]').tap();
    check(await touch.locator('#persona-title-E').isVisible(),'touch atlas selects profile');
    await touchContext.close();record.touch='375×812 emulated touch; 10 answers + atlas';
    const colors={A:'#6E96C8',B:'#F0C8C8',C:'#A0BEDC',D:'#000000',E:'#DCDCDC',F:'#DCC8BE'};
    await page.evaluate(()=>{renderPersonaResults({A:5,B:5,C:5,D:5,E:5,F:5},{A:2,B:2,C:2,D:2,E:1,F:1});showPage('result')});
    for(const width of [375,390,430]) {
      await page.setViewportSize({width,height:844});
      const visual=await page.evaluate(()=>{
        const style=e=>getComputedStyle(e);
        return {colors:Object.fromEntries([...document.querySelectorAll('.persona-quick-choice')].map(e=>[e.dataset.style,e.style.getPropertyValue('--style-label')])),button:style(document.querySelector('#persona-explore-toggle')).color,border:style(document.querySelector('#persona-explore-toggle')).borderTopColor,heading:style(document.querySelector('#persona-profile-host h3')).fontFamily,bodyWeight:style(document.querySelector('.persona-tips p')).fontWeight,bodySize:style(document.querySelector('.persona-tips p')).fontSize,audio:document.querySelectorAll('audio,video').length};
      });
      assert.deepEqual(visual.colors,colors);assert.equal(visual.button,'rgb(87, 72, 60)');assert.equal(visual.border,'rgb(113, 99, 87)');
      check(visual.heading.includes('Noto Serif TC'),'serif headings preserved');assert.equal(visual.bodyWeight,'400');assert.equal(visual.bodySize,'16px');assert.equal(visual.audio,0);
    }
    record.visual='CIS colors, brown outline, serif headings, regular 16px body, no sound';
  }
  record.downloadFallback='new image tab; original result preserved';
}
async function main() {
  const base=process.env.ACCEPTANCE_URL||await serve();
  const candidates=process.env.ACCEPTANCE_URL?[['Edge',chromium,{channel:'msedge'}]]:[['Chrome',chromium,{channel:'chrome'}],['Edge',chromium,{channel:'msedge'}],['Firefox',firefox,{}],['WebKit',webkit,{}]];
  const targets=candidates.filter(([name])=>!process.env.ACCEPTANCE_BROWSER||name===process.env.ACCEPTANCE_BROWSER);
  const output=process.env.ACCEPTANCE_URL?'live-acceptance.json':process.env.ACCEPTANCE_PHASE==='legacy'?'legacy-acceptance.json':process.env.ACCEPTANCE_PHASE==='supplement'?'supplement-acceptance.json':`browser-acceptance${process.env.ACCEPTANCE_BROWSER?'-'+process.env.ACCEPTANCE_BROWSER.toLowerCase():''}.json`;
  for(const [name,type,options]of targets) {
    const record={name,widths:[],network:[],runtimeErrors:[],httpErrors:[],consoleErrors:[]};report.browsers.push(record);
    let browser;
    try {
      browser=await type.launch({headless:true,...options});record.version=browser.version();
      const ctx=await browser.newContext({acceptDownloads:true,viewport:{width:390,height:844}});
      const page=await ctx.newPage();page.setDefaultTimeout(10000);
      page.on('pageerror',error=>record.runtimeErrors.push(error.message));
      page.on('console',message=>{if(message.type()==='error')record.consoleErrors.push(message.text())});
      page.on('response',res=>{if(res.status()>=400&&res.url().startsWith(base))record.httpErrors.push(res.status()+' '+res.url())});
      await page.goto(base,{waitUntil:'domcontentloaded'});
      if(process.env.ACCEPTANCE_URL){await complete(page,'F');record.smoke='homepage → ten answers → F result / total 30';}
      else if(process.env.ACCEPTANCE_PHASE==='supplement')await supplement(browser,page,base,record);
      else {
        if(process.env.ACCEPTANCE_PHASE!=='legacy') {
        if(process.env.ACCEPTANCE_PHASE!=='interactions'){await layout(page,record);console.log(name+': layout passed')}
        await interactions(page,record);console.log(name+': interactions passed');
        await network(browser,base,record);console.log(name+': network passed');
        await page.emulateMedia({reducedMotion:'reduce'});await fixture(page);
        check(await page.locator('.persona-heading h2').evaluate(e=>getComputedStyle(e).animationName==='none'),'reduced motion title');
        const fallbackContext=await browser.newContext({viewport:{width:390,height:844}});
        await fallbackContext.addInitScript(()=>{Element.prototype.animate=undefined;window.ResizeObserver=undefined;window.requestIdleCallback=undefined;HTMLImageElement.prototype.decode=undefined});
        const fallbackPage=await fallbackContext.newPage();
        fallbackPage.on('pageerror',error=>record.runtimeErrors.push(error.message));
        await fallbackPage.goto(base,{waitUntil:'domcontentloaded'});await complete(fallbackPage,'F');record.apiFallback='no animate/decode/ResizeObserver/requestIdleCallback still completes';
        await fallbackContext.close();
        }
        if(name==='Edge') {
          await page.goto(base+'qa/final-integration.html');await page.locator('#run').click();
          await page.waitForFunction(()=>/ALL PASS|FAILED/.test(document.querySelector('#status').textContent),{},{timeout:120000});
          record.legacy=await page.locator('#status').textContent();check(record.legacy.startsWith('ALL PASS'),record.legacy);
        }
      }
      assert.deepEqual(record.runtimeErrors,[],'no uncaught runtime errors');assert.deepEqual(record.httpErrors,[],'no local HTTP errors');
      await page.screenshot({path:path.join(root,'tmp',`acceptance-${name.toLowerCase()}.png`),fullPage:false});
      record.passed=true;
    } catch(error) {record.passed=false;record.error=error.stack;report.failures.push(name+': '+error.message);console.error(name+': '+error.stack)}
    finally {await browser?.close();fs.writeFileSync(path.join(root,'tmp',output),JSON.stringify(report,null,2))}
    console.log(name+': '+(record.passed?'PASS':'FAIL'));
  }
  report.finished=new Date().toISOString();
  fs.writeFileSync(path.join(root,'tmp',output),JSON.stringify(report,null,2));
  if(report.failures.length)process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server?.close());
