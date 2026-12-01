const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const source = fs.readFileSync('script.js','utf8').replace(/\r\n/g,'\n');
const resultSource = fs.readFileSync('result-page.js','utf8').replace(/\r\n/g,'\n');
const invariants = JSON.parse(fs.readFileSync('qa/final-invariants.json','utf8'));
for (const [file, sha] of Object.entries(invariants)) {
  if (file === 'questions') assert.equal(digest(source.match(/const questions = (\[[\s\S]*?\n\]);/)[1]),sha);
  else if (file === 'rank') assert.equal(digest(resultSource.slice(resultSource.indexOf('function rankPersonaScores'),resultSource.indexOf('\nfunction personaEscape'))),sha);
  else if(file.endsWith('.js'))assert.equal(digest(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')),sha,file);
  else assert.equal(digest(fs.readFileSync(file)),sha,file);
}
const elements = new Map();
let clock=1000,nextTimer=0;
let createdElement=0;
const timers=new Map();
function el(selector) {
  if(!elements.has(selector)){
    const classes=new Set();
    elements.set(selector,{ textContent:'',innerHTML:'',hidden:false,disabled:false,style:{},attributes:{},dataset:{},children:[],
      classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c),toggle(c,on){if(on)classes.add(c);else classes.delete(c)}},
      setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return k==='src'?this.src:this.attributes[k]},removeAttribute(k){delete this.attributes[k];if(k==='src')delete this.src},
      addEventListener(k,fn){this[k]=fn},appendChild(child){this.children.push(child)},focus(){},select(){},replaceChildren(){this.innerHTML=''},
      querySelector(){return el('heading')},querySelectorAll(){return []}
    });
  }
  return elements.get(selector);
}
const context=vm.createContext({
  document:{querySelector:el,createElement:tag=>el('created-'+tag+'-'+(++createdElement))},
  window:{matchMedia:()=>({matches:true,addEventListener(){}}),scrollTo(){}},navigator:{},Image:class{},
  Date:class extends Date {static now(){return clock}},
  setTimeout:(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,due:clock+ms});return id},clearTimeout:id=>timers.delete(id),
  preparePersonaAssets:async()=>true,loadPersonaAsset(){},renderPersonaResults(){},rankPersonaScores:()=>({ranked:[...'ABCDEF'],leaders:['A']})
});
vm.runInContext(source,context);
const run=code=>vm.runInContext(code,context);
function advance(ms){clock+=ms;for(let count=0;count<100;count++){const task=[...timers].find(([,t])=>t.due<=clock);if(!task)return;timers.delete(task[0]);task[1].fn()}throw Error('Timer loop')}
function answer(index=0){clock+=130;run(`chooseOption(questions[currentQuestionIndex].options[${index}].scores,currentQuestionIndex)`);advance(180)}
run('startQuiz()');assert(el('#previous-question').hidden);
for(let i=0;i<5;i++)answer();
assert.equal(el('#question-atmosphere').src,'images/atmosphere/q6-cafe-atmosphere.webp');
const questionAtSix=run('currentQuestionIndex');
clock+=130;run('chooseOption(questions[5].options[0].scores,5);chooseOption(questions[5].options[1].scores,5);previousQuestion()');
assert.equal(run('currentQuestionIndex'),questionAtSix,'No double click or back during answer feedback');
advance(180);assert(el('#question-atmosphere').hidden);
clock+=130;run('previousQuestion()');assert.equal(run('answers[5]'),0);
answer(1);assert.equal(run('Object.values(scores).reduce((a,b)=>a+b,0)'),18);
for(let i=0;i<3;i++){
 clock+=130;run('previousQuestion()');answer(i%2);
 assert.equal(run('Object.values(scores).reduce((a,b)=>a+b,0)'),18,'Answer replacement remains 18 points');
}
answer();answer();assert.equal(el('#question-atmosphere').src,'images/atmosphere/q9-night-street-atmosphere.webp');
answer(1);answer();
assert.equal(run('Object.values(scores).reduce((a,b)=>a+b,0)'),30);
assert.equal(run('Object.values(primaryCounts).reduce((a,b)=>a+b,0)'),10);
run('restartQuiz()');assert.equal(run('Object.values(scores).reduce((a,b)=>a+b,0)'),0);assert.equal(run('Object.values(primaryCounts).reduce((a,b)=>a+b,0)'),0);
// Restart cancels a pending delayed advance.
run('startQuiz();chooseOption(questions[0].options[0].scores,0);restartQuiz()');advance(1000);assert.equal(run('currentQuestionIndex'),0);
context.window.matchMedia=()=>({matches:false,addEventListener(){}});
run('startQuiz()');assert.notEqual(el('#question-title').textContent,run('questions[0].text'));
el('#question-title').click();assert.equal(el('#question-title').textContent,run('questions[0].text'));
advance(2000);assert.equal(el('#question-title').textContent,run('questions[0].text'));
const renderContext=vm.createContext({});vm.runInContext(resultSource,renderContext);
// Exercise the real click handlers, including shuffled display-to-score mapping.
context.rankPersonaScores=renderContext.rankPersonaScores;
context.preparePersonaAssets=()=>new Promise(()=>{}); // images never finish
let capturedResult;
context.renderPersonaResults=(scores,counts)=>{capturedResult=renderContext.rankPersonaScores(scores,counts)};
el('#options').querySelectorAll=selector=>selector==='button'?el('#options').children.slice(-4):[];
for(const key of 'ABCDEF') {
  run('restartQuiz();startQuiz()');
  const orders=run('JSON.stringify(optionOrders)');
  for(let q=0;q<10;q++) {
    const option=run(`questions[${q}].options.reduce((best,option,i,all)=>(option.scores['${key}']||0)>(all[best].scores['${key}']||0)?i:best,0)`);
    const button=el('#options').children.slice(-4).find(b=>Number(b.dataset.optionIndex)===option);
    assert(button,'Shuffled option still has its original identity');
    clock+=130;button.click();advance(180);
    assert.equal(button.attributes['aria-pressed'],'true');
    if(q===1){clock+=130;run('previousQuestion()');assert.equal(run('JSON.stringify(optionOrders)'),orders);clock+=130;el('#options').children.slice(-4).find(b=>b.attributes['aria-pressed']==='true').click();advance(180)}
  }
  assert(capturedResult.leaders.includes(key),`Real clicks can produce ${key}`);
  assert(el('#result-page').classList.contains('active'),'Results appear even with indefinitely stalled artwork');
  assert.equal(capturedResult.total,30);
}
console.log('PASS: real shuffled button handlers reach all six personas; back preserves order/selection; stalled images cannot block results.');
const contentContext={window:{}};vm.runInNewContext(fs.readFileSync('result-content.js','utf8'),contentContext);
for(const r of Object.values(contentContext.window.WYP_RESULTS)){
 const own=renderContext.personaModeCopy(r,true),other=renderContext.personaModeCopy(r,false);
 assert.equal(own.collect,'收藏我的衣格人格');assert.equal(other.collect,'收藏'+r.title);assert.equal(other.share,'分享此風格');
 for(const text of r.description)assert(!other.prose(text).includes('你'));
 assert(fs.readFileSync(r.collectionCard).toString('ascii',8,12)==='WEBP');
}
const luminance=hex=>{const rgb=hex.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const contrasts={primaryOnWhite:contrast('486581','ffffff'),mutedOnPaper:contrast('565d65','f8f4ec'),hexOnPaper:contrast('666970','f8f4ec')};
for(const value of Object.values(contrasts))assert(value>=4.5);
fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/final-static-checks.json',JSON.stringify({invariantsVerified:Object.keys(invariants).length,quizTotal:30,primaryCount:10,contrastRatios:contrasts,notes:'Sample text color pairs, not a full WCAG audit; browser suite recorded separately.'},null,2)+'\n');
console.log('PASS: all original images, article data, V2 bank and ranking unchanged; delayed answer guard, back/edit/reset, typing reveal, dynamic copy and sample contrast checks.');
