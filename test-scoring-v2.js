/* Run: node test-scoring-v2.js. Each of the 4^10 response paths is equally likely. */
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const keys = [...'ABCDEF'];
const currentSource = fs.readFileSync('script.js', 'utf8');
const beforeSource = cp.execFileSync('git', ['show', '63a103b:script.js'], { encoding: 'utf8' });
function bank(source) {
  const value = source.match(/const questions = (\[[\s\S]*?\n\]);/)[1];
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${value})`)));
}
const before = bank(beforeSource), after = bank(currentSource);
const expected = [
  ['A2 E1','B2 C1','C2 B1','D2 A1'],
  ['A2 C1','B2 F1','C2 B1','F2 E1'],
  ['D2 A1','B2 C1','C2 A1','E2 F1'],
  ['A2 D1','B2 C1','F2 E1','E2 A1'],
  ['F2 E1','B2 C1','C2 D1','E2 F1'],
  ['A2 D1','B2 F1','D2 A1','E2 F1'],
  ['D2 C1','B2 D1','C2 B1','E2 F1'],
  ['A2 D1','D2 E1','C2 A1','F2 E1'],
  ['A2 F1','D2 E1','E2 D1','F2 B1'],
  ['A2 D1','B2 F1','C2 D1','F2 E1']
].map(row => row.map(text => Object.fromEntries(text.split(' ').map(pair => [pair[0], Number(pair[1])]))));
const allowedScores = new Set(['1:2','3:2','4:0','8:1']);
const allowedTexts = new Map([
  ['4:0', '棉麻或法蘭絨（帶毛絨感、柔軟保暖的厚織布），舒服又實穿，讓身體可以自在活動、放鬆呼吸。'],
  ['8:1', '一件深色長外套與耐走的厚底皮靴，像把情緒收進衣料深處，暫時不讓任何人碰到。']
]);
assert.equal(after.length, 10);
after.forEach((question, q) => {
  assert.equal(question.options.length, 4);
  assert.equal(question.question, before[q].question); assert.equal(question.text, before[q].text);
  question.options.forEach((option, o) => {
    const id = `${q}:${o}`;
    assert.deepEqual(option.scores, expected[q][o], `V2 table Q${q+1} option ${o+1}`);
    if (!allowedScores.has(id)) assert.deepEqual(option.scores, before[q].options[o].scores);
    else assert.notDeepEqual(option.scores, before[q].options[o].scores);
    assert.equal(option.text, allowedTexts.get(id) || before[q].options[o].text);
    assert.equal(option.image, before[q].options[o].image);
  });
});
const scoringContext = vm.createContext({});
vm.runInContext(fs.readFileSync('result-page.js', 'utf8'), scoringContext);
const rank = scoringContext.rankPersonaScores;
const pct = count => Number((count / 1048576 * 100).toFixed(6));
function exposure(questions) {
  const result = Object.fromEntries(keys.map(k => [k, { primary:0, secondary:0, weighted:0 }]));
  for (const q of questions) for (const o of q.options) {
    assert.equal(Object.keys(o.scores).length, 2);
    assert.deepEqual(Object.values(o.scores).sort(), [1,2]);
    for (const [k,value] of Object.entries(o.scores)) {
      assert(keys.includes(k)); result[k][value === 2 ? 'primary' : 'secondary']++; result[k].weighted += value;
    }
  }
  return result;
}
const exposureAfter = exposure(after);
const counts = [[7,6],[8,4],[7,6],[6,8],[6,8],[6,8]];
keys.forEach((k,i) => assert.deepEqual(exposureAfter[k], { primary:counts[i][0], secondary:counts[i][1], weighted:20 }));
function enumerate(questions, verify) {
  const scores = Object.fromEntries(keys.map(k => [k,0]));
  const primary = { ...scores };
  const units = { ...scores }, presence = { ...scores };
  const stats = { combinations:0, maxScoreTie:0, gapOne:0, gapAtLeastTwo:0, coLeaders:0, coSecondary:0, resolvedTopTie:0, retainedSameScore:0 };
  function visit(q) {
    if (q < 10) {
      for (const option of questions[q].options) {
        for (const [k,v] of Object.entries(option.scores)) { scores[k] += v; if(v===2) primary[k]++; }
        visit(q+1);
        for (const [k,v] of Object.entries(option.scores)) { scores[k] -= v; if(v===2) primary[k]--; }
      }
      return;
    }
    const result = rank(scores, primary);
    stats.combinations++;
    const orderedScores = Object.values(scores).sort((a,b)=>b-a);
    const high = orderedScores[0], gap = high-orderedScores[1];
    const top = keys.filter(k=>scores[k]===high);
    const primaryMax = Math.max(...top.map(k=>primary[k]));
    const leaders = top.filter(k=>primary[k]===primaryMax);
    const sameScore = top.filter(k=>primary[k]!==primaryMax);
    const secondary = top.length===1 && gap===1 ? keys.filter(k=>scores[k]===high-1) : [];
    if (verify) {
      assert.equal(Object.values(scores).reduce((a,b)=>a+b,0),30);
      assert.equal(Object.values(primary).reduce((a,b)=>a+b,0),10);
      assert(keys.every(k=>Number.isInteger(scores[k])&&scores[k]>=0));
      assert.equal(result.total,30); assert.equal(result.gap,gap);
      assert.equal([...result.leaders].sort().join(),leaders.sort().join());
      assert.equal([...result.sameScore].sort().join(),sameScore.sort().join());
      assert.equal([...result.secondary].sort().join(),secondary.sort().join());
      assert.equal([...result.tied].sort().join(),top.sort().join());
      assert.equal(new Set([...result.leaders,...result.sameScore,...result.secondary]).size,result.leaders.length+result.sameScore.length+result.secondary.length);
    }
    if (gap===0) stats.maxScoreTie++; else if(gap===1)stats.gapOne++;else stats.gapAtLeastTwo++;
    if(leaders.length>1)stats.coLeaders++;
    if(secondary.length>1)stats.coSecondary++;
    if(top.length>1&&leaders.length===1)stats.resolvedTopTie++;
    if(sameScore.length)stats.retainedSameScore++;
    for(const k of leaders){units[k]+=60/leaders.length;presence[k]++;}
  }
  visit(0);
  assert.equal(stats.combinations,1048576);
  assert.equal(stats.maxScoreTie+stats.gapOne+stats.gapAtLeastTwo,stats.combinations);
  assert.equal(Object.values(units).reduce((a,b)=>a+b,0),1048576*60);
  assert(keys.every(k=>presence[k]>0));
  return { exposure:exposure(questions), stats, mainStyle:Object.fromEntries(keys.map(k=>[k,{ fractionalCount:units[k]/60, percent:pct(units[k]/60), includedAsMainCount:presence[k] }])), rates:Object.fromEntries(Object.entries(stats).filter(([k])=>k!=='combinations').map(([k,v])=>[k,pct(v)])) };
}
const started=performance.now();
console.log('Enumerating V1 baseline (63a103b) ...');
const old=enumerate(before,false);
console.log('Enumerating V2 and checking every classification ...');
const current=enumerate(after,true);
// Reversing key insertion order must preserve classification sets.
for(const [s,p] of [
 [{A:10,B:10,C:4,D:3,E:2,F:1},{A:3,B:4,C:1,D:1,E:0,F:1}],
 [{A:8,B:8,C:8,D:2,E:2,F:2},{A:3,B:3,C:2,D:1,E:1,F:0}],
 [{A:10,B:9,C:9,D:1,E:1,F:0},{A:4,B:3,C:2,D:1,E:0,F:0}]
]) {
  const a=rank(s,p),b=rank(Object.fromEntries(Object.entries(s).reverse()),Object.fromEntries(Object.entries(p).reverse()));
  for(const k of ['leaders','sameScore','secondary'])assert.equal([...a[k]].sort().join(),[...b[k]].sort().join());
}
const report = { assumptions:'Each option is equally likely; co-leading styles split one result equally. Baseline scores: commit 63a103b. Both versions use +2 count to order top ties; winner fractions do not depend on secondary labels.', combinationsPerVersion:1048576, scoringVersion:'2.0', sourceSha256:crypto.createHash('sha256').update(currentSource).digest('hex'), elapsedSeconds:Number(((performance.now()-started)/1000).toFixed(3)), before:old, after:current };
fs.mkdirSync('reports',{recursive:true});
fs.writeFileSync('reports/scoring-v2-results.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
console.log('PASS: all 1,048,576 V2 paths verified; full before/after data saved in reports/scoring-v2-results.json');
