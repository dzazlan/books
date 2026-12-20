const assert=require('node:assert/strict');
const {fitSubjectText}=require('../dist/text-fit');
const {SUBJECTS,rtlSubject}=require('../dist/subject-batch');
let size=12;
const ctx={textAlign:'center',textBaseline:'top',measureText(text){
 // Stress Faruma-style glyph overhang and tall marks, including a descent.
 const n=[...text].length;
 return {width:n*size*.58,actualBoundingBoxLeft:size*.32,actualBoundingBoxRight:n*size*.58+size*.2,actualBoundingBoxAscent:size*1.74,actualBoundingBoxDescent:size*.42}
}};
for(const subject of SUBJECTS.filter(rtlSubject)){
 for(const align of ['left','center','right']){
  const layout=fitSubjectText(ctx,subject,42,4,12,f=>{size=f},align),m=ctx.measureText(subject);
  assert.ok(layout.x-m.actualBoundingBoxLeft>=0);
  assert.ok(layout.x+m.actualBoundingBoxRight<=42);
  assert.ok(layout.baseline-m.actualBoundingBoxAscent>=0);
  assert.ok(layout.baseline+m.actualBoundingBoxDescent<=4);
  assert.ok(layout.size<12);
  assert.equal(ctx.textBaseline,'alphabetic');
  assert.equal(ctx.textAlign,'left');
 }
}
const noMetrics={measureText:t=>({width:t.length*size*.8})};
const result=fitSubjectText(noMetrics,'ދިވެހި',25,3,9,f=>size=f);
assert.ok(result.bounds.height<=3);assert.ok(result.bounds.width<=25);
console.log('Text fitting: every Thaana subject with large ascenders/descenders, all horizontal alignments and metrics fallback.');
