const assert=require('node:assert/strict');
const {SUBJECTS,subjectFields,subjectVariant,applySubject,subjectStyle,isLocked,editable,selectedSubjects,pageCount,backgroundSlices}=require('../dist/subject-batch.js');
const {geometry,paperPlan}=require('../dist/geometry.js');
const master={mode:'cover',binding:'left',paper:'Auto',w:148,h:210,spine:5,fold:20,bleed:3,margin:5,subject:'English',background:'custom',bgImage:'example',layers:[
 {id:'subject',type:'text',region:'front',text:'ENGLISH',x:.1,y:.7,w:.8,h:.1,font:'Georgia',locked:true,align:'center',role:'subject',subjectCase:'upper'},
 {id:'name',type:'text',region:'front',text:'Student name',font:'Arial',locked:true,role:'student'},
 {id:'plane',type:'image',region:'front',src:'picture',locked:true,rotation:9,x:.1,y:.2,w:.5,h:.2},
 {id:'rear',type:'shape',region:'back',locked:false}
]};
const original=JSON.stringify(master),variants=SUBJECTS.map(s=>subjectVariant(master,s));
assert.equal(SUBJECTS.length,10);
assert.equal(JSON.stringify(master),original);
for(const [i,v] of variants.entries()){
 const title=SUBJECTS[i],style=subjectStyle(title),g=geometry(v),l=v.layers[0];
 assert.equal(l.font,style.font);assert.equal(l.direction,style.direction);assert.equal(v.binding,style.binding);
 assert.equal(l.text,style.direction==='rtl'?title:title.toUpperCase());
 assert.equal(l.locked,true);assert.equal(l.x,.1);assert.equal(l.w,.8);assert.equal(l.align,'center');
 assert.deepEqual(v.layers.slice(1),master.layers.slice(1));assert.equal(v.bgBinding,'left');
 assert.equal(g.regions.front[0]<g.regions.back[0],style.binding==='right');
 assert.deepEqual(paperPlan(v),paperPlan(master));
}
assert.equal(variants.filter(v=>v.binding==='right').length,5);
assert.equal(variants.filter(v=>v.binding==='left').length,5);
assert.equal(pageCount(master,paperPlan(master),10),10);
const legacy={...master,layers:[{type:'text',text:'ENGLISH',region:'front'},{type:'text',text:'Science',region:'back'}]};
assert.equal(subjectVariant(legacy,'Health & PE').layers[0].text,'HEALTH & PE');
assert.equal(subjectVariant(legacy,'ދިވެހި').layers[0].font,'Faruma');
legacy.layers[0].subjectDisabled=true;
assert.throws(()=>subjectVariant(legacy,'English'),/Link a subject/);
assert.deepEqual(selectedSubjects(['English',' english ','','Science','ދިވެހި']),['English','Science','ދިވެހި']);
assert.equal(isLocked(master.layers[0]),true);assert.equal(editable(master.layers[0]),false);assert.equal(editable(master.layers[3]),true);assert.equal(editable(null),false);
const slices=backgroundSlices(geometry(master)),g=geometry(master);
assert.equal(slices.reduce((sum,s)=>sum+s.width,0),g.totalW);
assert.equal(slices.length,5);
assert.equal(slices[0].x-slices[0].offset,slices[4].x);
assert.equal(slices[1].x-slices[1].offset,slices[3].x);
assert.equal(slices[3].x-slices[3].offset,slices[1].x);
assert.equal(slices[4].x-slices[4].offset,slices[0].x);
assert.equal(slices[2].offset,0);
const tag={...master,mode:'tag',w:70,h:30,tagCount:62,layers:[{type:'text',role:'subject',region:'tag',text:'English'}]};
const rtlTag=subjectVariant(tag,'އިސްލާމް');assert.equal(rtlTag.binding,'left');assert.equal(rtlTag.layers[0].font,'Faruma');
assert.equal(pageCount(tag,{fit:true,count:16},10),40);
const right={...master,binding:'right',layers:master.layers.map(l=>({...l}))};applySubject(right,'English');assert.equal(right.bgBinding,'right');assert.equal(right.binding,'left');applySubject(right,'ދިވެހި');assert.equal(right.bgBinding,'right');assert.equal(right.binding,'right');
console.log('Subject batch, locks, fonts, binding, wrap swaps and page count passed');

// Exercise the actual batch export loop and PDF page tree with a small mocked canvas.
// This checks that each variant reaches the renderer, without requiring a browser in CI.
const fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync(require.resolve('../dist/app.js'),'utf8');
const pdfCode=app.slice(app.indexOf('function pdfBytes('),app.indexOf('async function ensureExportImages('));
const exportCode=app.slice(app.indexOf("async function exportPDF("),app.indexOf("async function removeBackground("));
(async()=>{
 const rendered=[],downloads=[];
 const context={S:master,clone:x=>JSON.parse(JSON.stringify(x)),filename:()=>'test',geometry,paperPlan,subjectFields,subjectVariant,pageCount,
 rtlSubject:require('../dist/subject-batch.js').rtlSubject,exportBusy:false,
 document:{fonts:{ready:Promise.resolve()}},loadFonts:async()=>{},prepareFaruma:async()=>{},ensureExportImages:async()=>{},
 exportCanvas:(g,p,mode,sheet,limit,state)=>{rendered.push({state,g,mode,limit});return {width:100,height:80}},
 jpegPage:async c=>({width:c.width,height:c.height,bytes:new Uint8Array([255,216,255,217])}),
 download:(blob,name)=>downloads.push({blob,name}),setExportBusy:()=>{},toast:()=>{},$:()=>null,
 Blob,TextEncoder,setTimeout,console};
 vm.runInNewContext(pdfCode+exportCode+'\nexportPDF("minimal",SUBJECTS)',{...context,SUBJECTS}).then(async()=>{
  assert.equal(rendered.length,10);
  assert.equal(downloads.length,1);
  assert.equal(downloads[0].name,'test-subject-set.pdf');
  assert.match(await downloads[0].blob.text(),/\/Type \/Pages \/Count 10 /);
  assert.equal(rendered.filter(x=>x.g.regions.front[0]<x.g.regions.back[0]).length,5);
  assert.ok(rendered.every(r=>r.mode==='minimal'));
  assert.equal(JSON.stringify(master),original);
  console.log('Actual batch export loop produced ten PDF pages with the correct bindings');
 }).catch(e=>{console.error(e);process.exitCode=1});
})()
