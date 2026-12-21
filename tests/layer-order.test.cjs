const assert=require('node:assert/strict');
const fs=require('node:fs');
const {availability,reorder}=require('../dist/layer-order.js');
const {subjectVariant}=require('../dist/subject-batch.js');
const A={id:'a',type:'image',name:'Sky',x:.2,y:.3,region:'wrap'},B={id:'b',type:'shape',locked:true,region:'front'},C={id:'c',type:'text',role:'subject',text:'English',region:'front'},D={id:'d',type:'text',text:'Student',region:'front'};
const layers=Object.freeze([A,B,C,D]);
const ids=x=>x.map(l=>l.id).join('');
for(const [id,action,target,want] of [
 ['a','front',null,'bcda'],['d','back',null,'dabc'],['a','forward',null,'bacd'],['d','backward',null,'abdc'],
 ['a','above','c','bcad'],['d','below','b','adbc'],['c','above','d','abdc'],['a','below','d','bcad'],
 ['b','front',null,'abcd'],['b','back',null,'abcd'],['b','above','d','abcd'],
 ['a','back',null,'abcd'],['d','front',null,'abcd'],['c','above','c','abcd'],['c','above','unknown','abcd'],['unknown','front',null,'abcd'],['c','unexpected',null,'abcd']
]){
 const result=reorder(layers,id,action,target);
 assert.equal(ids(result),want,[id,action,target].join('/'));
 assert.equal(ids(layers),'abcd');
 assert(result.every(l=>layers.includes(l)));
 if(want==='abcd')assert.equal(result,layers,'no undo transaction for an unchanged order');
}
assert.deepEqual(availability(layers,'a'),{front:true,forward:true,backward:false,back:false});
assert.deepEqual(availability(layers,'d'),{front:false,forward:false,backward:true,back:true});
for(const id of ['b','missing',undefined])assert.deepEqual(availability(layers,id),{front:false,forward:false,backward:false,back:false});
const ordered=reorder(layers,'a','front');
const state={mode:'cover',binding:'left',w:148,h:210,spine:5,fold:20,bleed:3,subject:'English',layers:ordered};
assert.equal(ids(subjectVariant(state,'Mathematics').layers),'bcda');
assert.equal(ids(subjectVariant(state,'ދިވެހި').layers),'bcda');
const index=fs.readFileSync(require.resolve('../dist/index.html'),'utf8');
const app=fs.readFileSync(require.resolve('../dist/app.js'),'utf8');
const sw=fs.readFileSync(require.resolve('../dist/sw.js'),'utf8');
assert(index.includes('id="quickArrange"'));
assert(index.indexOf('layer-order.js?v=3.2.0')<index.indexOf('app.js?v=3.2.0'));
assert(sw.includes('layer-order.js?v=3.2.0'));
assert(app.includes("if(d.order){orderLayer(selected,d.order);return}"));
assert(app.includes('panel.setPointerCapture(e.pointerId)'));
assert(app.includes("mutate(()=>{S.layers=next;selected=id})"));
assert(app.includes('for(let l of state.layers)drawArtworkLayer'));
console.log('Layer order: front/back, one-step, drag insertion, locked layers, no-op, subject variants and editor wiring passed');
