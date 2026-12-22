// Synthetic boundary cases and a no-lookahead check against every historical window.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const window = {};
for (const source of ['market', 'rules']) {
  const file = new URL('../tutorial/pages/' + source + '.js', import.meta.url);
  runInNewContext(readFileSync(file,'utf8'), { window });
}
const { read, simulate, size } = window.priceRules;
const sample = window.dailySample;
assert.equal(sample.length, 506);
for (const [i, [date, open, high, low, close, volume]] of sample.entries()) {
  assert(!i || sample[i-1][0] < date);
  assert(low > 0 && low <= Math.min(open, close) && Math.max(open, close) <= high && volume >= 0);
}
const counts = Array(7).fill(0);
for (let i=17; i<sample.length-5; i++) {
  const p=read(sample,i);
  assert.deepEqual(p,read(sample.slice(0,i+1),i));
  counts[p.id]++;
  const n=size(p,500000,10000,10);
  assert(n*p.entry<=500000 && n*(p.risk+10)<=10000);
  for(let day=1;day<=5;day++) {
    const r=simulate(sample,p,n,10,day);
    assert.deepEqual(r,simulate(sample.slice(0,i+day+1),p,n,10,day));
    if(!r.filled)continue;
    assert.equal(r.log.reduce((sum,f)=>sum+f.n,r.left),n);
    assert.equal(r.net,r.log.reduce((sum,f)=>sum+f.n*((f.px-p.entry)*p.dir-10),0));
    if(day===5)assert.equal(r.left,0);
  }
}
assert.deepEqual(counts,[423,0,2,3,4,30,22]);
const bar=(o,h,l,c,v=100)=>['',o,h,l,c,v];
const base=Array(12).fill(bar(110,130,99,112));
const range=read([...base,bar(104,108,100,107)],12);
assert.equal(range.id,1);
assert.equal(read([...Array(12).fill(bar(110,129,99,112)),bar(104,108,100,107)],12).id,0);
assert.equal(read([...base,bar(128,134,127,133,100)],12).id,0);
assert.equal(read([...base,bar(128,134,127,133,101)],12).id,5);
const plan={id:3,kind:2,dir:1,i:0,entry:100,stop:95,target:110,risk:5};
const play=(bars,p=plan)=>simulate([null,...bars],p,10,1,bars.length);
const first=bar(99,104,98,102);
assert.equal(play([bar(101,105,99,103)]).filled,false);
assert.equal(play([bar(98,99,94,95)]).filled,false);
assert.equal(play([first,bar(90,98,89,97)]).net,-110);
const ambiguous=play([first,bar(101,112,94,109)]);
assert(ambiguous.uncertain);
assert.equal(ambiguous.net,-60);
const partial=play([bar(99,112,98,108),bar(108,110,104,108),bar(108,109,101,104),bar(104,111,103,106)]);
assert.equal(partial.stop,100);
assert.equal(partial.left,5);
assert.equal(partial.net,45);
assert.equal(play([bar(101,104,98,102),bar(102,106,100,104)],{...plan,id:4,dir:-1,stop:105,target:90}).net,-60);
console.log('Replay rules, gaps, ambiguous bars, partial exits and all 484 historical windows passed.');
