const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const m=require('./dist/map.js');
const sample=vm.runInNewContext(fs.readFileSync('dist/sample.js','utf8')+';flaskFiles');
assert.equal(sample.length,220);
const expected=m.plan(Array.from(sample));
assert.equal(expected.length,8);
assert.deepEqual(m.plan([...sample].reverse()),expected);
for(const paths of [sample,['one'],['a/a/a/a.txt','a/b/a.txt'],Array.from({length:50000},(_,i)=>'dir'+(i%901)+'/x/'+i)]){
  const groups=m.plan(paths);
  assert(groups.length<=8);
  assert.deepEqual(groups.flatMap(g=>g.stops.flat()).sort(),[...paths].sort());
  for(const g of groups)assert(g.stops.length<=6&&g.stops.every(s=>s.length));
  for(const theme of Object.keys(m.palettes)){
    const svg=m.render('<script> & " hi',groups,theme);
    assert(!svg.includes('<script>'));
    assert(svg.includes('&lt;script&gt;'));
    assert(!svg.includes('NaN'));
  }
}
assert.equal(m.repository('https://github.com/pallets/flask.git'),'pallets/flask');
for(const bad of ['a/..','a/b?x','https://example.com/foo','a/b/c','a/b#x','a/','a//b'])assert.throws(()=>m.repository(bad));
console.log('Determinism, escaping, grouping, URL parsing and 50k paths passed.');
