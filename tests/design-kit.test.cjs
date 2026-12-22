const assert=require('node:assert/strict'),fs=require('node:fs');
const {templates,themes,themeFor,filterTemplates,buildKitLayers,paintKitBackground}=require('../dist/design-kit.js');
const {subjectStyle,subjectVariant,initializeArtworkBindings}=require('../dist/subject-batch.js');
const {geometry}=require('../dist/geometry.js');
assert.equal(templates.length,17);assert.equal(themes.length,12);assert.equal(new Set(templates.map(t=>t.id)).size,templates.length);
assert.deepEqual(filterTemplates('aviation').map(t=>t.id),['flight-journal']);
assert.deepEqual(filterTemplates('island','Nature').map(t=>t.id),['atoll-escape']);
assert.deepEqual(filterTemplates('','Favorites',['varsity','blank']).map(t=>t.id),['varsity','blank']);
assert(!filterTemplates('nonexistent').length);
let id=0;
const tools={text:(text,region,x,y,w,h,size,color,extra)=>({id:String(++id),type:'text',text,region,x,y,w,h,size,color,...extra}),rect:(region,x,y,w,h,color,extra)=>({id:String(++id),type:'shape',shape:'rectangle',region,x,y,w,h,color,...extra}),profile:role=>({school:'School',student:'Student',class:'Class: 4A',studentId:'26-0925'})[role],subjectStyle};
const ctx=new Proxy({createLinearGradient(){return{addColorStop(){}}}},{get(t,k){if(k in t)return t[k];if(k==='fillStyle'||k==='strokeStyle'||k==='lineWidth')return '';return()=>{}},set(t,k,v){t[k]=v;return true}});
for(const theme of themes){
 assert.equal(themeFor(theme.id),theme);
 for(const mode of ['cover','tag']){
  const state={mode,binding:'left',w:mode==='cover'?148:70,h:mode==='cover'?210:30,spine:5,fold:20,bleed:3,background:theme.id,subject:'Mathematics',color:theme.base};
  state.layers=buildKitLayers(theme,state,tools);
  assert.equal(state.layers.filter(l=>l.role==='subject').length,1);
  assert(state.layers.some(l=>l.role==='student'&&l.text==='Student'));
  if(mode==='cover')for(const role of ['school','class','studentId'])assert(state.layers.some(l=>l.role===role));
  assert(state.layers.every(l=>l.w>0&&l.h>0&&l.x>=0&&l.y>=0&&l.x+l.w<=1.01&&l.y+l.h<=1.01));
  assert(paintKitBackground(ctx,geometry(state),state));
  initializeArtworkBindings(state);const rtl=subjectVariant(state,'ދިވެހި');
  const field=rtl.layers.find(l=>l.role==='subject');assert.equal(field.font,'Faruma');assert.equal(field.direction,'rtl');assert.equal(field.text,'ދިވެހި');
  if(mode==='cover')assert.equal(rtl.binding,'right');
 }
}
assert(!paintKitBackground(ctx,{}, {background:'unknown'}));
const app=fs.readFileSync(require.resolve('../dist/app.js'),'utf8'),index=fs.readFileSync(require.resolve('../dist/index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../dist/sw.js'),'utf8');
assert(app.includes('function paintTemplatePreviews()'));assert(app.includes('data-favorite-template'));assert(app.includes('drawDesign(c,g,state)'));
assert(index.includes('design-kit.js?v=4.0.0'));assert(sw.includes('design-kit.js?v=4.0.0'));
console.log('17 searchable templates, editable fields, label layouts, theme artwork and RTL variants passed.');
