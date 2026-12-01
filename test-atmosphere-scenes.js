// Small, browser-free regression check for the scene lifecycle.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const animations = [];
function animation(keyframes, options) {
  let resolve;
  const result = { keyframes, options, finished:new Promise(r => resolve=r), cancel(){this.cancelled=true;resolve()}, finish(){resolve()} };
  animations.push(result); return result;
}
class FakeImage {
  constructor(){this.style={};this.attributes={};this.classList={remove(){}};this.hidden=false;this.animate=animation;}
  set src(value){this.attributes.src=value;queueMicrotask(()=>this.onload?.())}
  get src(){return this.attributes.src}
  getAttribute(key){return this.attributes[key]}
  removeAttribute(key){delete this.attributes[key]}
  decode(){return Promise.resolve()}
}
const overlay={hidden:true,children:[],appendChild(img){this.children.push(img)},replaceChildren(){this.children=[]}};
const root={hidden:true,querySelector(){return overlay}};
const image=new FakeImage();image.parentElement=root;
const preference={matches:false,addEventListener(type,fn){this.change=fn}};
const context={window:{matchMedia:()=>preference},Image:FakeImage,setTimeout,clearTimeout,Promise};
vm.runInNewContext(fs.readFileSync('atmosphere-scenes.js','utf8'),context);
const sources={5:'images/atmosphere/q6-cafe-atmosphere.webp',8:'images/atmosphere/q9-night-street-atmosphere.webp'};
const scene=context.window.createAtmosphereScene(image,sources);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
  scene.show(5);assert(!image.hidden&&overlay.hidden,'uncached scene stays original');
  assert(await scene.preload(5));scene.reset();scene.show(5);
  assert.equal(overlay.children.length,4);assert(image.hidden);
  assert.deepEqual(animations.slice(-3).map(a=>a.options.delay),[300,700,1100]);
  assert(animations.every(a=>a.options.duration===1400&&a.keyframes.every(f=>Object.keys(f).join()==='opacity')));
  animations.slice(-3).forEach(a=>a.finish());await settle();
  assert(!image.hidden&&overlay.hidden&&image.src===sources[5],'finishes on original');
  const count=animations.length;scene.show(0);scene.show(5);assert.equal(animations.length,count,'back does not replay');
  assert(await scene.preload(8));scene.show(8);
  assert.deepEqual(animations.slice(-2).map(a=>a.options.delay),[400,1000]);
  scene.show(6);await settle();assert(root.hidden&&image.hidden&&!image.src,'leaving clears image');
  assert(animations.slice(-2).every(a=>a.cancelled),'leaving cancels old animations');
  scene.reset();scene.show(5);scene.finish();scene.finish();await settle();
  assert(!image.hidden&&overlay.hidden&&image.src===sources[5],'one click skips immediately to the original');
  assert(animations.slice(-3).every(a=>a.cancelled),'skip cancels all pending layer animations');
  scene.show(6);scene.finish();assert(root.hidden&&image.hidden,'skip outside atmosphere questions leaves image hidden');
  scene.reset();preference.matches=true;const before=animations.length;scene.show(8);
  assert(!image.hidden&&overlay.hidden&&animations.length===before,'reduced motion uses original');
  preference.matches=false;scene.reset();scene.show(8);preference.matches=true;preference.change({matches:true});await settle();
  assert(!image.hidden&&overlay.hidden,'preference change settles to original');
  console.log('PASS: Q6/Q9 layer order/timing, opacity-only animation, final original, back, cancellation, cold-load fallback and reduced motion.');
})().catch(error=>{console.error(error);process.exitCode=1});
