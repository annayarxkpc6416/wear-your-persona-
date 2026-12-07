/* Shared result panel; navigation never changes the measured quiz scores. */
function rankPersonaScores(values, primary) {
  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  const ranked = Object.keys(values).sort((a, b) => values[b] - values[a] || primary[b] - primary[a]);
  const highest = values[ranked[0]];
  const tied = ranked.filter(key => values[key] === highest);
  const mostPrimary = Math.max(...tied.map(key => primary[key]));
  const leaders = tied.filter(key => primary[key] === mostPrimary);
  const secondaryScore = values[ranked[1]];
  const gap = highest - secondaryScore;
  const sameScore = tied.filter(key => !leaders.includes(key));
  const secondary = tied.length === 1 && gap === 1 ? ranked.filter(key => values[key] === secondaryScore) : [];
  return { total, ranked, tied, leaders, sameScore, secondary, gap };
}

function personaEscape(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function personaIcon(type) {
  const paths = {
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
    share: '<path d="M12 16V3m-4 4 4-4 4 4M5 12v9h14v-9"/>',
    top: '<path d="m5 14 7-7 7 7M5 3h14"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    restart: '<path d="M4 10a8 8 0 1 1 0 5M4 4v6h6"/>',
    atlas: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    external: '<path d="M14 3h7v7m0-7-10 10M10 3H3v18h18v-7"/>'
  };
  return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[type] || ''}</svg>`;
}

function personaModeCopy(result, own) {
  return {
    traits: own ? '你的風格特質' : `${result.title}的風格特質`,
    palette: own ? '你的代表色' : `${result.title}的代表色`,
    items: own ? '你的推薦單品' : `${result.title}的推薦單品`,
    tips: own ? '專屬穿搭建議' : `${result.title}的穿搭建議`,
    collect: own ? '收藏我的衣格人格' : `收藏${result.title}`,
    cardTitle: own ? '你的風格收藏卡' : `${result.title}收藏卡`,
    download: '下載收藏卡',
    returnLabel: '返回我的測驗結果',
    share: own ? '分享我的衣格人格' : '分享此風格',
    prose: text => own ? text : text.replaceAll('你的', `${result.title}的`).replaceAll('你', '這類風格的穿著者').replaceAll('我的', '此風格的').replaceAll('專屬', '風格')
  };
}

function renderPersonaResults(values, primary, v42 = null) {
  if (window.personaMenuCleanup) window.personaMenuCleanup();
  if (v42 && !v42.sufficient) { renderInsufficientResult(v42); return; }
  values = Object.freeze({ ...values });
  primary = Object.freeze({ ...primary });
  const data = window.WYP_RESULTS;
  const rank = v42 ? v42ResultRank(v42) : rankPersonaScores(values, primary);
  if (!v42 && rank.total !== 30) return;
  const esc = personaEscape;
  const labelColors = { A:"#6E96C8", B:"#F0C8C8", C:"#A0BEDC", D:"#000000", E:"#DCDCDC", F:"#DCC8BE" };
  const copyExploreLabel = '\u98a8\u683c\u63a2\u7d22';
  const copyBrowsingLabel = '\u76ee\u524d\u700f\u89bd\u4e2d';
  const name = key => `${key}｜${data[key].title}`;
  const percentage = key => (values[key] / (v42 ? 92 : 30) * 100).toFixed(1);
  const resultKeys = [...rank.leaders, ...rank.sameScore, ...rank.secondary];
  const resultLabel = key => v42 && !v42.sufficient ? '參考風格' : v42 && v42.win === null ? '混合傾向' : rank.leaders.includes(key) ? (rank.leaders.length > 1 ? '並列主要風格' : '主要風格') : rank.sameScore.includes(key) ? '同分風格' : rank.secondary.includes(key) ? (rank.secondary.length > 1 ? '並列次要風格' : '次要風格') : '';
  const summary = `${rank.leaders.length > 1 ? '並列主要風格' : '主要風格'}：${rank.leaders.map(name).join('、')}。${rank.sameScore.length ? `同分風格：${rank.sameScore.map(name).join('、')}。` : ''}${rank.secondary.length ? `${rank.secondary.length > 1 ? '並列次要風格' : '次要風格'}：${rank.secondary.map(name).join('、')}。` : ''}`;
  const dimensions = { A:[1086,1448], B:[1097,1434], C:[1086,1448], D:[1024,1536], E:[1153,1364], F:[1024,1536] };
  let selectedKey = rank.leaders[0];
  let version = 0;
  let disposed = false;
  const page = document.querySelector('#result-page');
  document.querySelector('.app').classList.add('showing-results');
  const scoreRow = (key, raw = false) => `<div class="persona-score ${rank.leaders.includes(key) ? 'persona-score-lead' : ''}"><div><button type="button" class="persona-score-link" data-style="${key}">${resultLabel(key)} ${esc(name(key))}</button><strong>${raw && !v42 ? `${values[key]} 分 · ` : ''}${v42 ? values[key].toFixed(2) + " 分" : percentage(key) + "%"}</strong></div><div class="persona-track" aria-hidden="true"><i style="width:${percentage(key)}%;background:${data[key].theme.accent}"></i></div></div>`;
  // Original statistics are produced once, independently of the article being explored.
  const statistics = `<h3>你的風格分布</h3>${!v42 && rank.tied.length > 1 ? `<p class="persona-note">${esc(summary)}</p>` : ''}${resultKeys.map(key => scoreRow(key)).join('')}<details class="persona-distribution"><summary>查看完整風格分布</summary>${rank.ranked.map(key => scoreRow(key, true)).join('')}</details>${v42 ? v42TrialDetails(v42) : ''}`;
  const renderStatistics = own => own ? statistics : `<details class="persona-original-statistics"><summary>你的原始測驗結果</summary>${statistics}</details>`;
  const renderIntro = (key, own) => {
    const r = data[key], size = dimensions[key];
    return `<div class="persona-hero"><div class="persona-heading" style="--style-label:${labelColors[key]}"><p class="persona-identity">${own ? (v42 && v42.mixed ? '你的風格' : `你的${resultLabel(key)}`) : '其他風格探索'}</p>${!own ? `<p class="persona-exploration-note">正在探索${esc(r.title)}，此為風格介紹，不會改變你的測驗結果。</p><button class="ui-btn ui-btn-text persona-return" type="button" data-return>返回我的測驗結果</button>` : ''}<div class="persona-letter" aria-hidden="true">${key}</div><h2 id="persona-title-${key}" tabindex="-1">${esc(r.title)}</h2>${v42 && own && v42.mixed ? '<p class="v42-mixed-label">混合風格傾向</p>' : ''}<p class="persona-english">${esc(r.english)}</p><p class="persona-tagline">${esc(r.tagline)}</p><div class="persona-keywords">${r.keywords.map(k => `<span>${esc(k)}</span>`).join('')}</div></div><div class="persona-portrait-wrap"><img class="persona-portrait" width="${size[0]}" height="${size[1]}" fetchpriority="high" src="${esc(r.character)}" alt="${esc(r.title)}完整人物插畫${key === 'B' || key === 'C' ? '，保留原有座椅' : ''}"></div></div>`;
  };
  const renderArticle = (key, own) => {
    const r = data[key], copy = personaModeCopy(r, own);
    const prose = text => esc(copy.prose(text));
    const card = r.collectionCard ? `<img class="persona-card" src="${esc(r.collectionCard)}" width="1013" height="1553" loading="lazy" decoding="async" alt="${esc(r.title)}人格收藏卡">` : '<p class="persona-note">正式人格收藏卡尚未提供，收藏暫未開放。</p>';
    return `<section class="persona-block persona-split"><div><h3>${copy.traits}</h3>${r.description.map(p => `<p>${prose(p)}</p>`).join('')}</div><div><h3>${copy.palette}</h3><div class="persona-swatches">${r.colors.map(c => `<div><i style="background:${c.hex}"></i><strong>${esc(c.name)}</strong><small>${c.hex}</small></div>`).join('')}</div><p>${prose(r.paletteDescription)}</p><h4>材質與服裝輪廓</h4><p>${prose(r.materials)}</p><p>${prose((r.tips.find(t => /輪廓|比例|剪裁|空間/.test(t.title)) || {description:r.description[1]}).description)}</p></div></section>
      <section class="persona-block"><h3>${copy.items}</h3><div class="persona-items">${r.items.map(item => `<article><img loading="lazy" decoding="async" width="1024" height="1024" src="${esc(item.image)}" alt="${esc(item.name)}完整單品插畫"><h4>${esc(item.name)}</h4><p>${prose(item.description)}</p></article>`).join('')}</div></section>
      <section class="persona-block"><h3>${copy.tips}</h3>${v42 && own ? v42PersonalTips() : ''}<div class="persona-tips">${r.tips.map(t => `<article><h4>${esc(t.title)}</h4><p>${prose(t.description)}</p></article>`).join('')}</div></section>
      <section class="persona-block persona-split"><div><h3>代表品牌</h3><h4>${esc(r.brand.name)}</h4><p>${prose(r.brand.description)}</p><a class="ui-btn ui-btn-text" href="${esc(r.brand.url)}" target="_blank" rel="noopener noreferrer">${personaIcon('external')}探索品牌官網</a></div><div><h3>風格人物</h3>${r.people.map(p => `<h4>${esc(p.name)}</h4><p>${prose(p.description)}</p>`).join('')}</div></section>
      <section class="persona-block" id="persona-collection"><div class="persona-collection">${card}<div class="persona-collection-content"><h3>${copy.cardTitle}</h3><div class="persona-collection-actions">${v42 && own ? resultEditButton() : ''}${r.collectionCard ? `<a class="ui-btn ui-btn-primary" href="${esc(r.collectionCard)}" download="WYP-${key}-collection-card.webp" target="_blank" rel="noopener noreferrer">${personaIcon('download')}${copy.download}</a>` : ''}<button class="ui-btn ui-btn-secondary" id="persona-share" type="button">${personaIcon('share')}${copy.share}</button>${own ? `<button class="ui-btn ui-btn-text" id="persona-restart" type="button">${personaIcon('restart')}重新探索</button>` : `<button class="ui-btn ui-btn-text" type="button" data-return>${copy.returnLabel}</button>`}</div><p id="persona-share-status" role="status" aria-live="polite"></p><textarea id="persona-share-text" aria-label="可複製的分享內容" readonly hidden></textarea></div></div></section>`;
  };
  page.innerHTML = `<div class="persona-header-frame"><header class="persona-header"><div class="persona-header-top"><img src="images/brand/wyp-logo-cis.png" width="799" height="906" alt="衣格人格 Wear Your Persona 正式商標"><button id="persona-explore-toggle" class="ui-btn ui-btn-secondary" type="button" aria-haspopup="dialog" aria-controls="persona-style-atlas" aria-expanded="false">${personaIcon('atlas')}探索更多衣格人格</button></div><nav class="persona-quick-nav" aria-label="我的測驗結果">${resultKeys.map(key => `<button type="button" class="ui-btn ui-btn-text persona-quick-choice" style="--style-label:${labelColors[key]}" data-style="${key}" aria-pressed="${key===selectedKey}"><span>${esc(name(key))}</span></button>`).join('')}</nav><p id="persona-current-style" class="sr-only" aria-live="polite"></p></header></div>
    <div id="persona-view" class="persona-profile" style="--persona-accent:${data[selectedKey].theme.accent}"><div id="persona-intro-host">${renderIntro(selectedKey,true)}</div><section id="persona-statistics" class="persona-statistics" aria-label="原始測驗統計">${renderStatistics(true)}</section><div id="persona-profile-host" role="region" aria-label="風格完整介紹">${renderArticle(selectedKey,true)}</div></div>
    <details class="persona-references"><summary>關於本測驗與設計依據</summary><p>本測驗採主要風格加權 2 分、次要風格加權 1 分的計分方式，透過十道情境題探索使用者的穿搭與審美偏好。六種風格的加權曝光量皆為 20，以降低題庫配分不均造成的偏差。測驗結果僅供穿搭風格探索與參考，非專業心理衡鑑。</p><p>十題總分 30。你的風格分布以各風格原始得分 ÷ 30 × 100 計算，顯示至小數一位，四捨五入後合計可能有差異。</p><p>最高與次高分差兩分以上只突出主要風格；唯一最高分與次高分差一分時顯示次要風格。最高分同分時比較主要風格加分次數，仍相同則並列主要風格；其他最高分同分者保留為同分風格，不將較低分風格列為次要風格。</p><p>計分版本 V2.0。加權曝光量平衡不代表六種風格的實際分型機率相同，也不代表測驗已具備經過驗證的心理計量信效度。風格分布不是人格機率、測驗準確率或心理相似度。</p><p>內容與圖片依提供的交接資料整理；人物風格歸類為專題詮釋，人物資料引用來源仍待補齊。</p><ul>${Object.keys(data).map(k=>`<li><a href="${esc(data[k].brand.url)}" target="_blank" rel="noopener noreferrer">${esc(data[k].brand.name)} 官方網站</a></li>`).join('')}</ul></details>
    <button id="persona-back-top" class="ui-btn ui-btn-secondary" type="button" aria-label="返回頂部" hidden>${personaIcon('top')}<span class="sr-only">返回頂部</span></button>
    <dialog id="persona-style-atlas" class="persona-dialog" aria-labelledby="persona-atlas-title"><div class="persona-dialog-heading"><h2 id="persona-atlas-title">探索更多衣格人格</h2><button class="ui-btn ui-btn-text persona-dialog-close" type="button" data-close-atlas aria-label="關閉風格圖鑑">${personaIcon('close')}</button></div><div class="persona-atlas-grid">${Object.keys(data).map(key=>`<button type="button" class="persona-atlas-choice" data-style="${key}" ${key===selectedKey?'aria-current="true"':''}><span class="persona-atlas-art"><img src="${esc(data[key].character)}" width="${dimensions[key][0]}" height="${dimensions[key][1]}" loading="lazy" decoding="async" alt="${esc(data[key].title)}完整人物插圖"></span><span>${esc(name(key))}</span><em>${esc(data[key].english)}</em><small class="persona-relation">${resultLabel(key)||copyExploreLabel}</small><span class="persona-browsing">${copyBrowsingLabel}</span></button>`).join('')}</div></dialog>
    <dialog id="persona-restart-confirm" class="persona-dialog persona-confirm" aria-labelledby="persona-confirm-title"><h2 id="persona-confirm-title">重新探索</h2><p>重新探索將清除目前的測驗結果，是否繼續？</p><div class="persona-confirm-actions"><button class="ui-btn ui-btn-secondary" id="cancel-restart" type="button">取消</button><button class="ui-btn ui-btn-primary" id="confirm-restart" type="button">繼續重新探索</button></div></dialog>`;
  if (v42) {
    page.querySelector('.persona-references').remove();
    page.onclick=event=>{
      if(event.target.closest('[data-edit]')){currentQuestionIndex=9;showPage('quiz');renderQuestion()}
      if(event.target.closest('[data-export]'))exportTrial();
    };
  }
  const view = page.querySelector('#persona-view');
  const intro = page.querySelector('#persona-intro-host');
  const body = page.querySelector('#persona-profile-host');
  const stats = page.querySelector('#persona-statistics');
  const atlas = page.querySelector('#persona-style-atlas');
  const confirmation = page.querySelector('#persona-restart-confirm');
  const toggle = page.querySelector('#persona-explore-toggle');
  const backTop = page.querySelector('#persona-back-top');
  const currentStyle = page.querySelector('#persona-current-style');
  const header = page.querySelector('.persona-header');
  const headerFrame = page.querySelector('.persona-header-frame');
  let fullHeaderHeight = 0;
  let switchingProfile = false;
  let skipAtlasRestore = false;
  let dialogOpener = null;
  let scrollLock = null;
  function unlockBackground() {
    if (!scrollLock) return;
    document.documentElement.style.overflow = scrollLock.root;
    document.body.style.overflow = scrollLock.body;
    scrollLock = null;
  }
  function openDialog(dialog) {
    dialogOpener = document.activeElement;
    if(!scrollLock)scrollLock = { root:document.documentElement.style.overflow, body:document.body.style.overflow };
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    dialog.showModal();
  }
  function onDialogClose(event) {
    if (atlas.open || confirmation.open) return;
    unlockBackground();
    const skip=event?.target===atlas&&skipAtlasRestore;
    if(event?.target===atlas)skipAtlasRestore=false;
    if (!disposed && !skip && !switchingProfile && dialogOpener?.isConnected) dialogOpener.focus({preventScroll:true});
    updateBackTop();
  }
  function updateCurrent() {
    const own=resultKeys.includes(selectedKey);
    currentStyle.textContent=`${own?resultLabel(selectedKey):'正在探索'} · ${name(selectedKey)}`;
    page.querySelectorAll('.persona-quick-choice').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.style===selectedKey));
      button.setAttribute('aria-label',`${name(button.dataset.style)}\uff0c${resultLabel(button.dataset.style)}`);
      button.classList.toggle('persona-choice-enter',button.dataset.style===selectedKey);
    });
    const selected=page.querySelector('.persona-quick-choice[aria-pressed="true"]');
    const nav=page.querySelector('.persona-quick-nav');
    const selectedRect=selected?.getBoundingClientRect(),navRect=nav.getBoundingClientRect();
    if(selectedRect?.right>navRect.right)nav.scrollLeft+=selectedRect.right-navRect.right;
    else if(selectedRect?.left<navRect.left)nav.scrollLeft-=navRect.left-selectedRect.left;
    atlas.querySelectorAll('.persona-atlas-choice').forEach(button=>{if(button.dataset.style===selectedKey)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current')});
  }
  async function selectProfile(key) {
    if(!data[key])return;
    const ticket=++version;
    switchingProfile=true;
    skipAtlasRestore=atlas.open;
    atlas.close();toggle.setAttribute('aria-expanded','false');
    view.setAttribute('aria-busy','true');
    // Render text immediately; image recovery handles slow or failed artwork.
    if(disposed || ticket!==version || !view.isConnected)return;
    selectedKey=key;
    const own=resultKeys.includes(key);
    view.style.setProperty('--persona-accent',data[key].theme.accent);
    intro.innerHTML=renderIntro(key,own);stats.innerHTML=renderStatistics(own);body.innerHTML=renderArticle(key,own);
    view.setAttribute('aria-busy','false');updateCurrent();installPersonaImageRecovery(page);
    intro.querySelector('h2').focus({preventScroll:true});window.scrollTo({top:0,behavior:'auto'});
    switchingProfile=false;
    updateNavigation();
    updateBackTop();
  }
  async function shareCurrent(button) {
    const own=resultKeys.includes(selectedKey),r=data[selectedKey],copy=personaModeCopy(r,own),ticket=version;
    const status=page.querySelector('#persona-share-status'),field=page.querySelector('#persona-share-text');
    const url=new URL(location.href);url.hash='';url.search='';
    const publicUrl=(url.protocol==='file:' || ['127.0.0.1','localhost'].includes(url.hostname))?'https://annayarxkpc6416.github.io/wear-your-persona-/':url.href;
    const share=own?{title:'衣格人格｜Wear Your Persona',text:`${summary}\n你的風格分布：${rank.ranked.map(key=>`${name(key)} ${v42 ? values[key].toFixed(2) + " 分" : percentage(key) + "%"}`).join('、')}\n一起探索你的穿搭風格：`,url:publicUrl}:{title:`衣格人格｜${r.title}`,text:`${name(selectedKey)}\n${r.english}\n${r.tagline}\n${copy.prose(r.description[0])}\n探索更多衣格人格：`,url:publicUrl};
    const message=`${share.text}\n${share.url}`;
    status.textContent='';field.hidden=true;button.disabled=true;
    const valid=()=>!disposed&&ticket===version&&status.isConnected;
    try {
      if(navigator.share){
        try{await navigator.share(share);if(valid())status.textContent='已完成分享。';return}
        catch(error){if(error.name==='AbortError'){if(valid())status.textContent='已取消分享。';return}}
      }
      try{
        if(!navigator.clipboard || !window.isSecureContext)throw Error('manual-copy');
        await navigator.clipboard.writeText(message);
        if(valid())status.textContent='已複製分享文字與網站連結。';
      }catch(error){if(valid()){field.value=message;field.hidden=false;field.focus();field.select();status.textContent='無法自動分享，請複製下方文字與網站連結。'}}
    }finally{if(button.isConnected)button.disabled=false}
  }
  function updateBackTop(){
    const collection=page.querySelector('#persona-collection');
    const rect=collection?.getBoundingClientRect();
    const collectionVisible=rect&&rect.top<window.innerHeight&&rect.bottom>0;
    backTop.hidden=window.scrollY<600 || !!collectionVisible || atlas.open || confirmation.open;
  }
  const handleClick=event=>{
    const styleButton=event.target.closest('[data-style]');
    if(styleButton&&page.contains(styleButton)){selectProfile(styleButton.dataset.style);return}
    if(event.target.closest('[data-return]')){selectProfile(rank.leaders[0]);return}
    if(event.target.closest('#persona-explore-toggle')){openDialog(atlas);toggle.setAttribute('aria-expanded','true');atlas.querySelector('[aria-current="true"]')?.focus();updateBackTop();return}
    if(event.target.closest('[data-close-atlas]')){atlas.close();return}
    if(event.target.closest('#persona-share')){shareCurrent(page.querySelector('#persona-share'));return}
    if(event.target.closest('#persona-restart')){openDialog(confirmation);page.querySelector('#cancel-restart').focus();updateBackTop();return}
    if(event.target.closest('#cancel-restart')){confirmation.close();return}
    if(event.target.closest('#confirm-restart')){confirmation.close();restartQuiz();return}
    if(event.target.closest('#persona-back-top'))window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  };
  const closeBackdrop=event=>{const r=event.currentTarget.getBoundingClientRect();if(event.target===event.currentTarget&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))event.currentTarget.close()};
  atlas.addEventListener('click',closeBackdrop);confirmation.addEventListener('click',closeBackdrop);
  atlas.addEventListener('close',event=>{toggle.setAttribute('aria-expanded','false');onDialogClose(event)});confirmation.addEventListener('close',onDialogClose);
  atlas.addEventListener('keydown',event=>{
    const cards=[...atlas.querySelectorAll('.persona-atlas-choice')],index=cards.indexOf(document.activeElement),cols=window.innerWidth>760?3:2;
    if(index<0)return;
    const offsets={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols};
    let next=event.key==='Home'?0:event.key==='End'?cards.length-1:offsets[event.key]!==undefined?(index+offsets[event.key]+cards.length)%cards.length:undefined;
    if(next===undefined)return;event.preventDefault();cards[next].focus();
  });
  page.addEventListener('click',handleClick);
  function updateNavigation() {
    header.classList.toggle('is-compact',window.scrollY > fullHeaderHeight + 64);
    measureHeader();updateBackTop();
  }
  window.addEventListener('scroll',updateNavigation,{passive:true});
  const measureHeader=()=>{
    const height=header.getBoundingClientRect().height;
    page.style.setProperty('--result-nav-height',`${height}px`);
    if(!header.classList.contains('is-compact')) {
      fullHeaderHeight=height;headerFrame.style.height=`${height}px`;
    }
  };
  window.addEventListener('resize',measureHeader);
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measureHeader):null;observer?.observe(header);
  window.personaMenuCleanup=()=>{disposed=true;version++;if(atlas.open)atlas.close();if(confirmation.open)confirmation.close();unlockBackground();page.removeEventListener('click',handleClick);window.removeEventListener('scroll',updateNavigation);window.removeEventListener('resize',measureHeader);observer?.disconnect();window.personaMenuCleanup=null};
  updateCurrent();measureHeader();updateNavigation();installPersonaImageRecovery(page);
}
