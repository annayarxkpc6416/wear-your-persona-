/* Shared result panel; navigation never changes the measured quiz scores. */
function rankPersonaScores(values, primary) {
  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  const ranked = Object.keys(values).sort((a, b) => values[b] - values[a] || primary[b] - primary[a]);
  const highest = values[ranked[0]];
  const tied = ranked.filter(key => values[key] === highest);
  const mostPrimary = Math.max(...tied.map(key => primary[key]));
  const leaders = tied.filter(key => primary[key] === mostPrimary);
  const secondaryScore = values[ranked[1]];
  const secondary = ranked.filter(key => !leaders.includes(key) && values[key] === secondaryScore);
  return { total, ranked, tied, leaders, secondary, gap: highest - secondaryScore };
}

function personaEscape(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function renderPersonaResults(values, primary) {
  const data = window.WYP_RESULTS;
  const rank = rankPersonaScores(values, primary);
  if (rank.total !== 30) return;
  const esc = personaEscape;
  const name = key => `${key}｜${data[key].title}`;
  const percentage = key => (values[key] / rank.total * 100).toFixed(1);
  let summary;
  if (rank.leaders.length > 1) summary = `並列風格：${rank.leaders.map(name).join('、')}。總分與主風格加分次數皆相同，完整保留並列結果。`;
  else if (rank.tied.length > 1) summary = `主風格：${name(rank.leaders[0])}。${rank.tied.map(name).join('、')}總分同分；以主風格 +2 次數較多者優先呈現。`;
  else summary = `主風格：${name(rank.leaders[0])}。${rank.gap === 1 ? '與次高風格僅差一分，兩種傾向都值得探索。' : '主風格較為突出。'}`;
  const scoreRows = rank.ranked.map(key => {
    const label = rank.leaders.includes(key) ? (rank.leaders.length > 1 ? '並列主風格' : '主風格') : rank.secondary.includes(key) ? '副風格' : '其他風格';
    return `<div class="persona-score ${rank.leaders.includes(key) ? 'persona-score-lead' : ''}"><div><span>${label} ${esc(name(key))}</span><strong>${percentage(key)}%</strong></div><div class="persona-track"><i style="width:${percentage(key)}%;background:${data[key].theme.accent}"></i></div><small>${values[key]} 分 · 主風格加分 ${primary[key]} 次</small></div>`;
  }).join('');
  const resultKeys = [...rank.leaders, ...rank.secondary.filter(key => values[key] > 0)];
  const resultLabel = key => rank.leaders.includes(key) ? (rank.leaders.length > 1 ? '並列主風格' : '主風格') : (rank.secondary.length > 1 ? '並列副風格' : '副風格');
  const renderProfile = key => {
    const r = data[key];
    const heading = title => `<h3>${title}</h3>`;
    const articles = r.tips.map(t => `<article><h4>${esc(t.title)}</h4><p>${esc(t.description)}</p></article>`).join('');
    const card = r.collectionCard ? `<img class="persona-card" src="${esc(r.collectionCard)}" alt="${esc(r.title)}人格收藏卡"><a class="persona-btn" href="${esc(r.collectionCard)}" download="WYP-${key}-collection-card.png">下載人格收藏卡</a>` : '<p class="persona-note">正式人格收藏卡尚未提供，下載暫未開放。</p>';
    return `<article class="persona-profile" style="--persona-accent:${r.theme.accent}" aria-labelledby="persona-title-${key}">
      <div class="persona-hero"><div class="persona-heading"><div class="persona-letter" aria-hidden="true">${key}</div><h2 id="persona-title-${key}" tabindex="-1">${esc(r.title)}</h2><p class="persona-english">${esc(r.english)}</p><p class="persona-tagline">${esc(r.tagline)}</p><div class="persona-keywords">${r.keywords.map(k => `<span>${esc(k)}</span>`).join('')}</div></div>
      <img class="persona-portrait" src="${esc(r.character)}" alt="${esc(r.title)}完整人物插畫${key === 'B' || key === 'C' ? '，保留原有座椅' : ''}">
      <div class="persona-scores"><h3>風格得分占比</h3><p>${esc(summary)}</p>${scoreRows}<p class="persona-note">各風格原始得分 ÷ 總分 30，顯示至小數一位；四捨五入後合計可能有差異。</p></div></div>
      <section class="persona-block persona-split"><div>${heading('你的風格特質')}${r.description.map(p => `<p>${esc(p)}</p>`).join('')}</div><div>${heading('你的代表色')}<div class="persona-swatches">${r.colors.map(c => `<div><i style="background:${c.hex}"></i><strong>${esc(c.name)}</strong><small>${c.hex}</small></div>`).join('')}</div><p>${esc(r.paletteDescription)}</p><h4>材質與服裝輪廓</h4><p>${esc(r.materials)}</p><p>${esc((r.tips.find(t => /輪廓|比例|剪裁|空間/.test(t.title)) || { description: r.description[1] }).description)}</p></div></section>
      <section class="persona-block">${heading('你的推薦單品')}<div class="persona-items">${r.items.map(item => `<article><img loading="lazy" src="${esc(item.image)}" alt="${esc(item.name)}完整單品插畫"><h4>${esc(item.name)}</h4><p>${esc(item.description)}</p></article>`).join('')}</div></section>
      <section class="persona-block">${heading('專屬穿搭建議')}<div class="persona-tips">${articles}</div></section>
      <section class="persona-block persona-split"><div>${heading('代表品牌')}<h4>${esc(r.brand.name)}</h4><p>${esc(r.brand.description)}</p><a href="${esc(r.brand.url)}" target="_blank" rel="noopener noreferrer">品牌官網</a></div><div>${heading('風格人物')}${r.people.map(p => `<h4>${esc(p.name)}</h4><p>${esc(p.description)}</p>`).join('')}</div></section>
      <section class="persona-block">${heading('收藏你的衣格人格')}${card}</section></article>`;
  };
  const page = document.querySelector('#result-page');
  document.querySelector('.app').classList.add('showing-results');
  page.innerHTML = `<header class="persona-header"><img src="images/brand/wyp-logo-cis.png" alt="衣格人格 Wear Your Persona 正式商標"><span>你的穿搭人格</span></header>
    <nav class="persona-navigation" aria-label="結果頁切換"><div class="persona-tabs" role="tablist" aria-label="你的測驗結果">${resultKeys.map((key, index) => `<button type="button" class="persona-tab" role="tab" id="persona-tab-${key}" aria-controls="persona-profile-host" aria-selected="${index === 0}" tabindex="${index === 0 ? '0' : '-1'}" data-persona="${key}"><small>${resultLabel(key)}</small><span>${esc(name(key))}</span></button>`).join('')}</div><div class="persona-explore"><label for="persona-explore-select">查看其他風格</label><select id="persona-explore-select"><option value="">選擇風格</option>${Object.keys(data).filter(key => !resultKeys.includes(key)).map(key => `<option value="${key}">${esc(name(key))}</option>`).join('')}</select></div></nav>
    <p id="persona-view-status" class="persona-view-status" role="status">正在查看你的${resultLabel(resultKeys[0])} · ${percentage(resultKeys[0])}%</p>
    <div id="persona-profile-host" role="tabpanel" aria-labelledby="persona-tab-${resultKeys[0]}">${renderProfile(resultKeys[0])}</div>
    <div class="persona-actions"><button class="persona-btn" id="persona-restart" type="button">重新測驗</button><button class="persona-btn persona-outline" id="persona-share" type="button">分享結果</button></div><p id="persona-share-status" role="status"></p><textarea id="persona-share-text" aria-label="可複製的分享內容" readonly hidden></textarea>
    <details class="persona-references"><summary>關於測驗與參考資料</summary><p>本測驗以個人審美與穿搭偏好為分類依據，僅供風格探索及穿搭參考，非專業心理衡鑑。風格得分占比不代表人格機率或測驗準確率。</p><p>每題主風格 +2、副風格 +1，十題總分 30。最高分同分時比較主風格加分次數，仍無法區分則並列。各風格在選項中的曝光並不完全相同，結果僅供探索。</p><p>內容與圖片依提供的重建交接資料整理；人物風格歸類為專題詮釋，人物資料引用來源仍待補齊。</p><ul>${rank.leaders.map(k => `<li><a href="${esc(data[k].brand.url)}" target="_blank" rel="noopener noreferrer">${esc(data[k].brand.name)} 官方網站</a></li>`).join('')}</ul></details>`;
  const host = document.querySelector('#persona-profile-host');
  const tabs = page.querySelectorAll('.persona-tab');
  const explore = document.querySelector('#persona-explore-select');
  const selectProfile = (key, focusHeading = false) => {
    if (!data[key]) return;
    const isResult = resultKeys.includes(key);
    host.innerHTML = renderProfile(key);
    host.setAttribute('aria-labelledby', isResult ? `persona-tab-${key}` : 'persona-explore-select');
    tabs.forEach(tab => { const selected = tab.dataset.persona === key; tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1; });
    if (!isResult && tabs.length) tabs[0].tabIndex = 0;
    explore.value = isResult ? '' : key;
    document.querySelector('#persona-view-status').textContent = isResult ? `正在查看你的${resultLabel(key)} · ${percentage(key)}%` : `正在瀏覽其他風格：${name(key)}。此為風格介紹，你的測驗結果維持不變。`;
    document.querySelector('#persona-share-status').textContent = '';
    document.querySelector('#persona-share-text').hidden = true;
    if (focusHeading) host.querySelector('h2').focus({ preventScroll: true });
    // Keep the navigation in view after switching from the bottom of a result.
    const navigation = page.querySelector('.persona-navigation');
    if (navigation.getBoundingClientRect().top < 0) navigation.scrollIntoView({ block: 'start' });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectProfile(tab.dataset.persona));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault(); selectProfile(tabs[next].dataset.persona); tabs[next].focus();
    });
  });
  explore.addEventListener('change', () => { if (explore.value) selectProfile(explore.value, true); });
  document.querySelector('#persona-restart').addEventListener('click', restartQuiz);
  document.querySelector('#persona-share').addEventListener('click', async () => {
    const url = new URL(location.href); url.hash = ''; url.search = '';
    const share = { title: '衣格人格｜Wear Your Persona', text: `${summary}\n風格得分占比：${rank.ranked.map(k => `${name(k)} ${percentage(k)}%`).join('、')}\n一起探索你的穿搭風格：`, url: url.href };
    const status = document.querySelector('#persona-share-status');
    try {
      if (navigator.share) { await navigator.share(share); status.textContent = '已完成分享。'; }
      else if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(`${share.text}\n${share.url}`); status.textContent = '結果與測驗連結已複製。'; }
      else throw new Error('manual-copy');
    } catch (error) {
      if (error.name === 'AbortError') { status.textContent = '已取消分享。'; return; }
      const field = document.querySelector('#persona-share-text'); field.hidden = false; field.value = `${share.text}\n${share.url}`; field.focus(); field.select(); status.textContent = '請複製下方結果與測驗連結。';
    }
  });
}
