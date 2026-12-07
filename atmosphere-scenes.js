/* Registered difference layers: opacity only, never move or resize independently. */
window.createAtmosphereScene = (image, sources, options = {}) => {
  const root = image.parentElement;
  const overlay = root.querySelector('.atmosphere-layers');
  const layers = {
    5: ['q6-00-background.webp', 'q6-01-table.webp', 'q6-02-book.webp', 'q6-03-coffee.webp'],
    6: ['q7-00-background.webp', 'q7-01-clothes.webp'],
    8: ['q9-00-background.webp', 'q9-01-streetlights.webp', 'q9-02-reflections.webp']
  };
  const delays = { 5: [0, 300, 700, 1100], 8: [0, 400, 1000] };
  const cache = new Map(), ready = new Map(), visited = new Set();
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let generation = 0, animations = [], finishPending = null;
  const sceneConfig = index => options.scene?.(index);
  const source = index => sceneConfig(index)?.source || sources[index];
  const paths = index => sceneConfig(index)?.layers || layers[index]?.map(name => `images/atmosphere/layers/${name}`) || [];
  function load(src) {
    if (cache.has(src)) return cache.get(src);
    const task = new Promise(resolve => {
      const img = new Image();
      img.fetchPriority = 'low'; img.decoding = 'async'; img.alt = '';
      let finished = false;
      const timer = setTimeout(() => finish(false), 4000);
      function finish(success) {
        if (finished) return;
        finished = true; clearTimeout(timer); img.onload = img.onerror = null;
        if (success) ready.set(src, img);
        resolve(success);
      }
      img.onload = () => img.decode ? img.decode().then(() => finish(true), () => finish(false)) : finish(true);
      img.onerror = () => finish(false);
      img.src = src;
    });
    cache.set(src, task);
    return task;
  }
  function preload(index) {
    if (!source(index)) return Promise.resolve(false);
    return Promise.all([source(index), ...paths(index)].map(load)).then(results => results.every(Boolean));
  }
  function stop() {
    generation++;
    animations.forEach(animation => animation.cancel()); animations = [];
    overlay.hidden = true; overlay.replaceChildren();
    image.hidden = false;
    if (finishPending) { const done=finishPending;finishPending=null;done(); }
  }
  function show(index) {
    stop();
    image.classList.remove('is-image-entering');
    const src = source(index);
    const config = sceneConfig(index);
    root.hidden = !src;
    if (!src) { image.hidden = true; image.removeAttribute('src'); return; }
    if (image.getAttribute('src') !== src) image.src = src;
    const seen = visited.has(index); visited.add(index);
    if (seen || preference.matches || typeof image.animate !== 'function') return;
    if (index === 6 || config?.awaitCompletion) {
      // Q7 and configured male Q6/Q9 share one registered opacity lifecycle.
      const ticket=generation;
      image.hidden=true;
      return new Promise(resolve=>{
        finishPending=resolve;
        const reveal=success=>{
          if(ticket!==generation)return;
          if(!success||preference.matches){stop();return;}
          const nodes=paths(index).map(path=>ready.get(path));
          nodes.forEach(node=>{node.style.opacity='0';overlay.appendChild(node)});
          overlay.hidden=false;
          animations=nodes.map((node,position)=>node.animate(
            [{opacity:0},{opacity:1}],
            {duration:1400,delay:config ? config.delays[position] : (position?1700:0),easing:'ease-in-out',fill:'forwards'}
          ));
          Promise.all(animations.map(a=>a.finished.catch(()=>{}))).then(()=>{if(ticket===generation)stop()});
        };
        const list=[src,...paths(index)];
        if(list.every(path=>ready.has(path)))reveal(true);else preload(index).then(reveal);
      });
    }
    const list = paths(index);
    // A slow connection keeps the original still image instead of revealing late.
    if (![src, ...list].every(path => ready.has(path))) { preload(index); return; }
    const ticket = generation;
    const nodes = list.map(path => ready.get(path));
    nodes.forEach((node, position) => {
      node.style.opacity = position ? '0' : '1';
      overlay.appendChild(node);
    });
    overlay.hidden = false; image.hidden = true;
    animations = nodes.slice(1).map((node, position) => node.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 1400, delay: delays[index][position + 1], easing: 'ease-in-out', fill: 'forwards' }
    ));
    Promise.all(animations.map(animation => animation.finished.catch(() => {}))).then(() => {
      if (ticket !== generation) return;
      stop(); // Final pixels always come from the original, unmodified WebP.
    });
  }
  preference.addEventListener?.('change', event => { if (event.matches) stop(); });
  return { show, preload, finish() { if (!root.hidden) stop(); }, reset() { visited.clear(); show(null); } };
};
