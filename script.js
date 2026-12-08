const pages = {
  home: document.querySelector("#home-page"),
  quiz: document.querySelector("#quiz-page"),
  direction: document.querySelector('#direction-page'),
  loading: document.querySelector("#loading-page"),
  result: document.querySelector("#result-page")
};

const startBtn = document.querySelector("#start-btn");
// Decode both preloaded mask assets before revealing each image/text group.
// This starts on the home page and never delays entering the selection page.
pages.direction.classList.add('entry-art-loading');
const entryArtworkReady = Promise.all(['women','men'].map(edition => new Promise(resolve => {
  const image = new Image();
  image.fetchPriority = 'high';
  image.onload = () => image.decode().catch(() => {}).then(resolve);
  image.onerror = resolve;
  image.src = `images/entry/entry-${edition}.webp`;
}))).then(() => {
  pages.direction.classList.replace('entry-art-loading','entry-art-ready');
});
const questionCount = document.querySelector("#question-count");
const questionTitle = document.querySelector("#question-title");
const optionsContainer = document.querySelector("#options");
const progressBar = document.querySelector("#progress-bar");
const homeIntro = document.querySelector("#home-page .intro");
const homeIntroText = homeIntro.textContent;

const typingTimeouts = new WeakMap();
const typingFullTexts = new WeakMap();

function finishTyping(element) {
  const animation = typingTimeouts.get(element);
  if (animation) {
    clearTimeout(animation.timeoutId);
    typingTimeouts.delete(element);
    animation.resolve();
  }
  if (typingFullTexts.has(element)) element.textContent = typingFullTexts.get(element);
  element.classList.remove('is-typing');
}

function typeText(element, text, speed = 30) {
  typingFullTexts.set(element, text);
  const previousAnimation = typingTimeouts.get(element);
  if (previousAnimation) {
    clearTimeout(previousAnimation.timeoutId);
    previousAnimation.resolve();
    typingTimeouts.delete(element);
  }

  element.classList.remove("is-typing");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = text;
    return Promise.resolve();
  }

  const characters = Array.from(text);
  element.textContent = "";
  element.classList.add("is-typing");

  return new Promise((resolve) => {
    let index = 0;
    const typeNextCharacter = () => {
      index += 1;
      element.textContent = characters.slice(0, index).join("");

      if (index >= characters.length) {
        element.classList.remove("is-typing");
        typingTimeouts.delete(element);
        resolve();
        return;
      }

      const timeoutId = setTimeout(typeNextCharacter, speed);
      typingTimeouts.set(element, { timeoutId, resolve });
    };

    typingTimeouts.set(element, { timeoutId: null, resolve });
    typeNextCharacter();
  });
}

let activeVersion = null;
const femaleResults=window.WYP_RESULTS;
let engine = window.createV42Engine();
let currentQuestionIndex = 0;
let trialMode = false;
const previousQuestionBtn = document.querySelector('#previous-question');
const nextQuestionBtn = document.querySelector('#next-question');
const status = document.querySelector('#selection-status');
const feedback = document.querySelector('#question-feedback');
const atmosphereSources = {5:'images/atmosphere/q6-cafe-atmosphere.webp',6:'images/atmosphere/q7-closet-atmosphere.webp',8:'images/atmosphere/q9-night-street-atmosphere.webp'};
const questionScene = window.createAtmosphereScene(document.querySelector('#question-atmosphere'), atmosphereSources, {scene:index=>activeVersion==='men'?window.WYP_MEN_SCENES?.[index+1]:null});
const escapeHTML = personaEscape;
function showPage(name){Object.values(pages).forEach(p=>p.classList.remove('active'));pages[name].classList.add('active');document.querySelector('.app').classList.toggle('showing-quiz',name==='quiz')}
function startQuiz(version='women'){activeVersion=version==='men'?'men':'women';window.WYP_RESULTS=activeVersion==='men'?window.WYP_MEN_RESULTS:femaleResults;document.documentElement.dataset.version=activeVersion;document.querySelector('#version-indicator').textContent=activeVersion==='men'?'男性穿搭':'女性穿搭';engine=window.createV42Engine({version:activeVersion});currentQuestionIndex=0;trialMode=document.querySelector('#trial-mode').checked;questionScene.reset();document.querySelector('.app').classList.remove('showing-results');showPage('quiz');renderQuestion()}
const neutralOptions=document.querySelector('#neutral-options');
let presentationTicket=0,isScenePresenting=false,finishSceneRequested=false;
function updateSelection(message=''){
 const i=currentQuestionIndex,q=i===9?engine.q10:engine.D.questions[i];
 document.querySelectorAll('#quiz-page .option-btn').forEach(b=>{const selected=engine.answers[i].includes(Number(b.dataset.optionIndex));b.classList.toggle('is-selected',selected);b.setAttribute('aria-pressed',String(selected))});
 document.querySelector('#selection-count').textContent=`${engine.answers[i].length} / ${q.max}`;
 status.textContent=message||(i===9&&engine.q10Reset?'前面的答案已修改，第十題已更新，請重新選擇。':i===9&&q.kind==='low'?'目前線索較少，可補充選擇。':engine.skips[i]?'此題已略過':`最多選 ${q.max} 項`);
 status.classList.toggle('is-limit',!!message);
 nextQuestionBtn.disabled=isScenePresenting||(!engine.answers[i].length&&!engine.skips[i]);
}
function renderQuestion(animate=true){
 const i=currentQuestionIndex,q=i===9?engine.nextQuestion():engine.D.questions[i];
 const ticket=++presentationTicket;
 finishSceneRequested=false;questionTitle.style.minHeight='';
 const stem=i===2?'不考慮衣服款式，你最願意穿哪些顏色？':q.stem;
 const helper=document.querySelector('#question-helper');
 const hints={0:'以整體搭配感覺選擇，最多選兩項，不必每件單品都喜歡。',1:'以構圖與主題選擇，不必認同封面中的每件服裝。',2:'可選一至五色，不必選滿。',3:'以衣服外形選擇，先不考慮圖片配色與材質。',4:'以布面外觀選擇；點擊左上角放大鏡可查看細節。'};
 helper.hidden=!hints[i];helper.textContent=hints[i]||'';
 isScenePresenting=animate&&(i===6||activeVersion==='men'&&[5,8].includes(i));
 pages.quiz.classList.toggle('is-scene-presenting',isScenePresenting);
 document.querySelector('#quiz-page').dataset.question=String(i+1);
 document.querySelector('.app').dataset.question=String(i+1);
 questionCount.textContent=`Question ${i+1} / 10 · ${q.title}`;
 if(animate){
  if(isScenePresenting){finishTyping(questionTitle);questionTitle.textContent=stem;questionTitle.style.minHeight=questionTitle.getBoundingClientRect().height+'px';typingFullTexts.set(questionTitle,stem);questionTitle.textContent='';}
  else typeText(questionTitle,stem,45);
  questionTitle.setAttribute('aria-label',stem);
  Promise.resolve(questionScene.show(i)).then(()=>{
   if(!(i===6||activeVersion==='men'&&[5,8].includes(i))||ticket!==presentationTicket||currentQuestionIndex!==i)return;
   isScenePresenting=false;pages.quiz.classList.remove('is-scene-presenting');
   if(finishSceneRequested)questionTitle.textContent=stem;else typeText(questionTitle,stem,45);updateSelection();
  });
 }else{
  finishTyping(questionTitle);typingFullTexts.set(questionTitle,stem);questionTitle.textContent=stem;questionTitle.setAttribute('aria-label',stem);
 }
 progressBar.style.width=`${i*10}%`;
 previousQuestionBtn.hidden=false;previousQuestionBtn.disabled=i===0;
 optionsContainer.replaceChildren();neutralOptions.replaceChildren();
 optionsContainer.classList.toggle('has-images',q.opts.some(o=>assetPath(o.id)));
 q.opts.forEach((o,j)=>{
  const b=document.createElement('button');b.type='button';b.className='option-btn';b.dataset.optionId=o.id;b.dataset.optionIndex=j;
  const src=assetPath(o.id);if(src){const img=document.createElement('img');img.alt='';img.className='option-image';img.loading=j<2?'eager':'lazy';img.decoding='async';img.addEventListener('error',()=>{img.hidden=true;const note=document.createElement('span');note.className='option-image-error';note.textContent='圖片暫時無法載入，請參考下方描述。';b.prepend(note)},{once:true});img.src=src;b.append(img)}
  if(o.c){const swatch=document.createElement('i');swatch.className='v42-swatch';swatch.style.background=o.c;b.append(swatch)}
  const text=document.createElement('span');text.className='option-text';text.textContent=o.t;b.append(text);
  if(o.c){const hex=document.createElement('small');hex.className='swatch-hex';hex.textContent=o.c;hex.hidden=!trialMode;b.append(hex)}
  const mark=document.createElement('span');mark.className='selection-mark';mark.textContent='✓';mark.setAttribute('aria-hidden','true');b.append(mark);
  b.addEventListener('click',()=>{if(!engine.select(i,j)){updateSelection(`最多只能選 ${q.max} 項，請先取消一項。`);return}updateSelection()});
  const isNeutral=o.exclusive||o.neutral||i===2&&!o.c;
  if(i===0&&isNeutral){
   let pair=optionsContainer.querySelector('.q1-neutral-pair');if(!pair){pair=document.createElement('div');pair.className='q1-neutral-pair';optionsContainer.append(pair)}
   b.classList.add('text-only-choice');pair.append(b);
  }else if(i===2&&!o.c){b.classList.add('text-only-choice');optionsContainer.append(b)}else if(isNeutral){neutralOptions.append(b)}else if(i===4&&src){
   const card=document.createElement('div');card.className='material-card';card.append(b);
   const zoom=document.createElement('button');zoom.type='button';zoom.className='material-zoom';zoom.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.5 5.5M7 10h6M10 7v6"/></svg>';zoom.setAttribute('aria-label',`放大查看：${o.t}`);zoom.addEventListener('click',()=>openMaterial(src,o.t,zoom));card.append(zoom);optionsContainer.append(card);
  }else optionsContainer.append(b);
 });
 neutralOptions.hidden=!neutralOptions.children.length;
 document.querySelector('#trial-feedback').hidden=!trialMode;feedback.value=engine.notes[i];
 nextQuestionBtn.textContent=i===9?'查看結果':'下一題';
 if(i===4)questionScene.preload(5);if(i===5)questionScene.preload(6);if(i===7)questionScene.preload(8);
 updateSelection();
}
const materialDialog=document.querySelector('#material-dialog');let materialOpener=null,materialScrollLock=null;
function openMaterial(src,text,opener){if(materialDialog.open)return;materialOpener=opener;document.querySelector('#material-preview').src=src;document.querySelector('#material-caption').textContent=text;materialDialog.showModal();materialScrollLock={root:document.documentElement.style.overflow,body:document.body.style.overflow};document.documentElement.style.overflow='hidden';document.body.style.overflow='hidden'}
document.querySelector('#close-material').addEventListener('click',()=>materialDialog.close());
let materialBackdropDown=false;
function outsideMaterial(e){const r=materialDialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom}
materialDialog.addEventListener('pointerdown',e=>{materialBackdropDown=e.target===materialDialog&&outsideMaterial(e)});
materialDialog.addEventListener('click',e=>{if(materialBackdropDown&&e.target===materialDialog&&outsideMaterial(e))materialDialog.close();materialBackdropDown=false});
materialDialog.addEventListener('close',()=>{if(materialScrollLock){document.documentElement.style.overflow=materialScrollLock.root;document.body.style.overflow=materialScrollLock.body;materialScrollLock=null}if(materialOpener?.isConnected)materialOpener.focus({preventScroll:true})});

const maleLatestAssets={"q2_01": "images/men/variants/questions-v2-final/q2_01.webp", "q2_02": "images/men/variants/questions-v2-final/q2_02.webp", "q2_03": "images/men/variants/questions-v2-final/q2_03.webp", "q2_04": "images/men/variants/questions-v2-final/q2_04.webp", "q2_05": "images/men/variants/questions-v2-final/q2_05.webp", "q2_06": "images/men/variants/questions-v2-final/q2_06.webp", "q1_05": "images/men/variants/questions-v2-fit/q1_05.webp", "q1_06": "images/men/variants/questions-v2-fit/q1_06.webp", "q1_07": "images/men/variants/questions-v2-fit/q1_07.webp"};
function assetPath(id){if(activeVersion==='men'&&maleLatestAssets[id])return maleLatestAssets[id];if(activeVersion==='men'&&(/^q1_0[1-4]$/.test(id)||/^q2_0[1-6]$/.test(id)||/^q4_0[1-8]$/.test(id)))return `images/men/questions/${id}.webp`;const m=id.match(/^q(1|2|4|5)_(\d+)$/);if(!m)return '';const count={1:7,2:6,4:8,5:11};return Number(m[2])<=count[m[1]]?`images/v42/q0${m[1]}/${id}.webp`:''}
function previousQuestion(){if(currentQuestionIndex>0){currentQuestionIndex--;renderQuestion();window.scrollTo(0,0)}}
function nextQuestion(){if(!engine.answers[currentQuestionIndex].length&&!engine.skips[currentQuestionIndex])return;if(currentQuestionIndex===9){showResult();return}currentQuestionIndex++;renderQuestion();questionTitle.focus({preventScroll:true});window.scrollTo(0,0)}
function showResult(){const s=engine.decision();renderPersonaResults(Object.fromEntries(s.final.map((n,i)=>['ABCDEF'[i],n])),Object.fromEntries([...'ABCDEF'].map(k=>[k,0])),s);showPage('result');window.scrollTo(0,0)}
function v42ResultRank(s){const ranked=s.rank.map(x=>'ABCDEF'[x.i]),tied=s.rank.filter(x=>Math.abs(x.n-s.rank[0].n)<1e-8).map(x=>'ABCDEF'[x.i]);const leaders=s.win===null?tied:['ABCDEF'[s.win]];return {total:s.final.reduce((a,b)=>a+b,0),ranked,tied,leaders,sameScore:[],secondary:s.sufficient&&s.mixed?ranked.filter(k=>!leaders.includes(k)&&s.final[s.rank[0].i]-s.final['ABCDEF'.indexOf(k)]<=5+1e-8):[],gap:s.rank[0].n-s.rank[1].n}}
function v42TrialDetails(s){return trialMode ? `<details class="v42-trial-record"><summary>試測｜完整計分與判定紀錄</summary><p>${escapeHTML(s.why)}</p><p>前九題每類最高 87 分，Q10 最多加 5 分。Q6、Q7、Q8 不計分。分數代表偏好強度，並非機率。</p><button type="button" class="ui-btn ui-btn-text" data-export>匯出 TXT 作答紀錄</button></details>` : ''}
function v42PersonalTips(){const lines=[...engine.contextLines(),...engine.needLines()];return lines.length?`<div class="v42-personal-tips"><h4>依你的日常需求</h4><ul>${lines.map(t=>`<li>${escapeHTML(t)}</li>`).join('')}</ul></div>`:''}
function resultEditButton(){return '<button type="button" class="ui-btn ui-btn-text" data-edit>返回修改答案</button>'}
function bindV42Controls(page){page.querySelector('[data-export]')?.addEventListener('click',exportTrial);page.querySelector('[data-edit]')?.addEventListener('click',()=>{currentQuestionIndex=9;showPage('quiz');renderQuestion()})}
function renderInsufficientResult(s){const page=pages.result;page.onclick=null;document.querySelector('.app').classList.add('showing-results');page.innerHTML=`<div class="v42-insufficient"><h2 tabindex="-1">資訊不足</h2><p>目前的作答線索還不足以判定風格，試著補充前面的選擇。</p>${resultEditButton()}<button type="button" class="ui-btn ui-btn-text" data-restart>重新探索</button>${v42TrialDetails(s)}</div>`;bindV42Controls(page);page.querySelector('[data-restart]').addEventListener('click',restartQuiz)}
function exportTrial(){const s=engine.decision(),qs=[...engine.D.questions,engine.q10];const record={version:'V4.2',edition:activeVersion||'women',answers:engine.answers,optionIds:qs.map((q,i)=>engine.answers[i].map(j=>q.opts[j].id)),skips:engine.skips,notes:engine.notes,q10:engine.q10,key:engine.key10,result:s,suggestions:[...engine.contextLines(),...engine.needLines()]};const blob=new Blob(['\ufeff衣格人格 V4.2 試測紀錄\n'+JSON.stringify(record,null,2)],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=activeVersion==='men'?'衣格人格_V4.2_男版_作答紀錄.txt':'衣格人格_V4.2_作答紀錄.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function restartQuiz(){activeVersion=null;window.WYP_RESULTS=femaleResults;delete document.documentElement.dataset.version;presentationTicket++;isScenePresenting=false;pages.quiz.classList.remove('is-scene-presenting');questionScene.reset();engine=window.createV42Engine();currentQuestionIndex=0;window.personaMenuCleanup?.();document.querySelector('.app').classList.remove('showing-results');pages.result.replaceChildren();showPage('home');typeText(homeIntro,homeIntroText,45)}
startBtn.addEventListener('click',()=>{showPage('direction');document.querySelector('#direction-title').focus()});
document.querySelectorAll('[data-edition]').forEach(b=>b.addEventListener('click',()=>startQuiz(b.dataset.edition)));
document.querySelector('#direction-back').addEventListener('click',()=>{restartQuiz();startBtn.focus()});previousQuestionBtn.addEventListener('click',previousQuestion);nextQuestionBtn.addEventListener('click',nextQuestion);
document.querySelector('#skip-question').addEventListener('click',()=>{engine.skip(currentQuestionIndex);nextQuestion()});
feedback.addEventListener('input',()=>engine.notes[currentQuestionIndex]=feedback.value);
function finishQuestionPresentation(){finishSceneRequested=true;finishTyping(questionTitle);questionScene.finish()}
questionTitle.addEventListener('click',finishQuestionPresentation);
document.querySelector('#question-atmosphere-scene').addEventListener('click',finishQuestionPresentation);
for(const el of [questionTitle,document.querySelector('#question-atmosphere-scene')])el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();finishQuestionPresentation()}});
document.querySelector('#trial-mode').checked=new URLSearchParams(location.search).get('trial')==='1';
typeText(homeIntro,homeIntroText,45);
