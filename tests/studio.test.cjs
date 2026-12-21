const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {sizes,geometry,paperPlan}=require('../dist/geometry.js');
const app=fs.readFileSync(require.resolve('../dist/app.js'),'utf8');
const index=fs.readFileSync(require.resolve('../dist/index.html'),'utf8');
const css=fs.readFileSync(require.resolve('../dist/style.css'),'utf8');
const presetsCode=app.slice(app.indexOf('const COVER_PRESETS='),app.indexOf('function sizeCards()'));
const result=vm.runInNewContext(presetsCode+'\nJSON.stringify({covers:COVER_PRESETS,tags:TAG_PRESETS,f5:sizeValues("F5 (Campap)"),tag:sizeValues("70 × 30")})',{sizes});
const data=JSON.parse(result);
assert.deepEqual(data.f5,[160,210]);
assert.deepEqual(data.tag,[70,30]);
assert.equal(data.covers.length,Object.keys(sizes).length);
for(const key of data.covers){
 assert(sizes[key]);
 const [w,h]=sizes[key];const state={mode:'cover',w,h,spine:5,fold:20,bleed:3,margin:5,paper:'Auto',orientation:'auto'};
 const p=paperPlan(state,geometry(state));assert(p.fit);
 if(key==='A5'||key==='F5 (Campap)')assert.deepEqual([p.name,p.orientation],['A3','Landscape']);
}
assert(!index.includes('book-catalog.js'));
assert(!app.includes('catalogDialog'));
for(const id of ['quickText','quickImage','quickBackground','replaceImageFile','selectionTools','panelSubtitle','modeSwitch','workspace','art','inspector','leftContent']){
 assert(index.includes('id="'+id+'"'),id);
}
assert(app.includes('data-quick-text'));
assert(app.includes("case 'quickText':case 'addText'"));
assert(app.includes("case 'replaceImage'"));
assert(css.includes('.app.inspector-open .left{display:none}'));
assert(css.includes('.app.drawer-left .left,.app.drawer-right .right{display:flex}'));
assert(css.includes('prefers-reduced-motion'));
console.log('Studio size presets, rapid text/image controls and responsive panel checks passed');
