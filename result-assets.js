/* Reuse browser image cache; background work is deliberately low priority. */
const personaAssetCache = new Map();
const personaAssetQueue = [];
let personaAssetActive = 0;

function loadPersonaAsset(src) {
  if (personaAssetCache.has(src)) return personaAssetCache.get(src);
  const promise = new Promise(resolve => {
    personaAssetQueue.push({ src, resolve });
    pumpPersonaAssets();
  });
  personaAssetCache.set(src, promise);
  return promise;
}

function pumpPersonaAssets() {
  while (personaAssetActive < 2 && personaAssetQueue.length) {
    const task = personaAssetQueue.shift();
    personaAssetActive++;
    const img = new Image();
    img.fetchPriority = 'low'; img.decoding = 'async';
    let finished = false;
    const timer = setTimeout(() => finish(false), 6000);
    const finish = success => {
      if (finished) return;
      finished = true; clearTimeout(timer); img.onload = img.onerror = null;
      personaAssetActive--; task.resolve(success); pumpPersonaAssets();
    };
    img.onload = () => {
      if (img.decode) img.decode().then(() => finish(true), () => finish(false));
      else finish(true);
    };
    img.onerror = () => finish(false);
    img.src = task.src;
  }
}

async function preparePersonaAssets(keys) {
  const paths = keys.flatMap(key => {
    const result = window.WYP_RESULTS[key];
    return [result.character, ...result.items.map(item => item.image)];
  });
  let timer;
  const timeout = new Promise(resolve => { timer = setTimeout(() => resolve(false), 8000); });
  const ready = Promise.all([...new Set(paths)].map(loadPersonaAsset)).then(results => results.every(Boolean));
  const success = await Promise.race([ready, timeout]);
  clearTimeout(timer);
  return success;
}

function installPersonaImageRecovery(root) {
  root.querySelectorAll('.persona-profile img').forEach(img => {
    const revealPortrait = () => {
      if (img.classList.contains('persona-portrait') && img.naturalWidth) img.classList.add('is-image-entering');
    };
    const showFailure = () => {
      img.classList.remove('is-image-entering');
      img.classList.add('persona-image-failed');
      if (img.nextElementSibling?.classList.contains('persona-image-retry')) return;
      const retry = document.createElement('button');
      retry.type = 'button'; retry.className = 'persona-image-retry';
      retry.textContent = '圖片未能載入，點此重試';
      retry.addEventListener('click', () => {
        const src = img.getAttribute('src');
        personaAssetCache.delete(src);
        img.classList.remove('persona-image-failed'); retry.remove();
        // WebKit can retain a failed request for the same URL; a retry must fetch again.
        const retryUrl = new URL(src, document.baseURI);
        retryUrl.searchParams.set('wyp_retry', String(Date.now()));
        img.src = retryUrl.href;
      });
      img.insertAdjacentElement('afterend', retry);
    };
    img.addEventListener('error', showFailure);
    img.addEventListener('load', () => {
      revealPortrait();
      img.classList.remove('persona-image-failed');
      if (img.nextElementSibling?.classList.contains('persona-image-retry')) img.nextElementSibling.remove();
    });
    if (img.complete && !img.naturalWidth) showFailure();
    else if (img.complete) revealPortrait();
  });
}
