async function runReleaseChecks(w,d,frame,check,until,sleep) {
  const q=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)];
  const scores={A:10,B:9,C:5,D:3,E:2,F:1},counts={A:4,B:3,C:1,D:1,E:1,F:0};
  w.renderPersonaResults(scores,counts);w.showPage('result');w.scrollTo(0,0);
  for(const width of [360,390,768,1024,1440]) {
    frame.width=width;await sleep(80);w.scrollTo(0,0);await sleep(40);
    const heroTop=q('.persona-hero').getBoundingClientRect().top+w.scrollY;
    q('#persona-explore-toggle').focus();q('#persona-explore-toggle').click();await sleep(40);
    check(d.documentElement.style.overflow==='hidden'&&d.body.style.overflow==='hidden',width+' dialog locks background');
    const arts=all('.persona-atlas-art');
    check(arts.length===6&&arts.every(e=>Math.abs(e.getBoundingClientRect().height-arts[0].getBoundingClientRect().height)<1),width+' equal portrait areas');
    for(const key of 'ABCDEF') {
      const tile=q('.persona-atlas-choice[data-style="'+key+'"]'),img=tile.querySelector('img');
      img.loading='eager';await img.decode();
      check(img.getAttribute('src')===w.WYP_RESULTS[key].character&&w.getComputedStyle(img).objectFit==='contain',width+' '+key+' original full portrait');
      check(tile.querySelector('em').textContent===w.WYP_RESULTS[key].english,width+' '+key+' English name');
      check(tile.querySelector('.persona-relation').textContent===(key==='A'?'主要風格':key==='B'?'次要風格':'風格探索'),width+' '+key+' immutable identity');
    }
    if(width>760)check(q('#persona-style-atlas').scrollHeight<=q('#persona-style-atlas').clientHeight+1,width+' six styles fit normal desktop height');
    q('[data-close-atlas]').click();await sleep(40);
    check(d.documentElement.style.overflow!=='hidden'&&d.body.style.overflow!=='hidden'&&d.activeElement===q('#persona-explore-toggle'),width+' close restores scroll and focus');
    w.scrollTo(0,900);await sleep(70);
    const header=q('.persona-header'),height=header.getBoundingClientRect().height;
    check(header.classList.contains('is-compact')&&Math.abs(header.getBoundingClientRect().top)<1,width+' compact navigation sticks');
    if(width>760)check(height>=60&&height<=76,width+' compact height '+height);
    check(Math.abs(q('.persona-hero').getBoundingClientRect().top+w.scrollY-heroTop)<1,width+' collapse causes no document layout shift');
    q('#persona-profile-host section').scrollIntoView();await sleep(70);
    check(q('#persona-profile-host section').getBoundingClientRect().top>=header.getBoundingClientRect().bottom-1,width+' heading clear of sticky navigation');
    check(d.documentElement.scrollWidth<=w.innerWidth,width+' compact navigation no overflow');
    w.scrollTo(0,0);await sleep(70);
    check(!header.classList.contains('is-compact'),width+' top restores complete navigation');
    check(q('#persona-collection h3').textContent==='你的風格收藏卡'&&q('a[download]').textContent.includes('下載收藏卡'),width+' own collection copy');
    check(Math.abs(q('a[download]').getBoundingClientRect().width-q('#persona-share').getBoundingClientRect().width)<1,width+' collection button widths match');
  }
  q('#persona-explore-toggle').click();q('.persona-atlas-choice[data-style="E"]').click();
  await until(()=>q('#persona-title-E')&&q('#persona-view').getAttribute('aria-busy')==='false');await sleep(40);
  check(d.activeElement===q('#persona-title-E'),'switch focuses new style heading');
  check(w.scrollY===0,'switch returns to visual start');
  check(q('#persona-collection h3').textContent==='街頭機能系收藏卡'&&!q('#persona-restart')&&q('#persona-collection [data-return]'),'explore collection returns to original result');
  check(!/[你我]|專屬/.test(q('#persona-profile-host').textContent.replaceAll('返回我的測驗結果','')),'explore article and actions use objective copy');
  const fixture={A:10,B:10,C:4,D:3,E:2,F:1};w.renderPersonaResults(fixture,{A:4,B:3,C:1,D:1,E:1,F:0});
  check(q('.persona-atlas-choice[data-style="A"] .persona-relation').textContent==='主要風格'&&q('.persona-atlas-choice[data-style="B"] .persona-relation').textContent==='同分風格','secondary tie-break retains same-score identity');
  w.renderPersonaResults(fixture,{A:3,B:3,C:1,D:1,E:1,F:1});
  check(q('.persona-atlas-choice[data-style="A"] .persona-relation').textContent==='並列主要風格'&&q('.persona-atlas-choice[data-style="B"] .persona-relation').textContent==='並列主要風格','equal tie-break keeps co-main identities');
  w.renderPersonaResults(scores,counts);w.scrollTo(0,0);
}
