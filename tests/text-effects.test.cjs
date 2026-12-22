const assert=require('node:assert/strict'),fs=require('node:fs');
const {TEXTURES,defaults,settings,setEffect,resetEffects,hasShadow,hasTexture,texturePixels,shadowMetrics,maskScale,paintTextWithEffects}=require('../dist/text-effects.js');
const {subjectVariant}=require('../dist/subject-batch.js');

assert.deepEqual(settings({}),defaults);
assert(!hasShadow(settings({})));
assert(!hasTexture(settings({})));
const l={type:'text',id:'subject',role:'subject',text:'English',region:'front',color:'#113355'};
setEffect(l,'shadowEnabled',true);
setEffect(l,'shadowOpacity',200);assert.equal(l.shadowOpacity,100);
setEffect(l,'shadowOpacity',45);
setEffect(l,'shadowBlur',1.5);
setEffect(l,'shadowX',2);setEffect(l,'shadowY',-1);
setEffect(l,'shadowColor','#bad');assert.equal(l.shadowColor,defaults.shadowColor);
setEffect(l,'shadowColor','#112233');
setEffect(l,'textureType','distressed');
setEffect(l,'textureAmount',80);
setEffect(l,'textureScale',150);
assert(hasShadow(settings(l))&&hasTexture(settings(l)));
assert(!setEffect(l,'text','Changed'));assert.equal(l.text,'English');
assert.equal(settings({textureType:'unknown'}).textureType,'none');
assert.equal(settings({shadowBlur:Infinity}).shadowBlur,defaults.shadowBlur);
assert.equal(settings({shadowX:-999}).shadowX,-6);
const m=shadowMetrics(settings(l),{a:0,b:3,c:-3,d:0});
assert.equal(m.x,3);assert.equal(m.y,6);
assert.equal(m.blur,4.5);assert.equal(m.color,'rgba(17,34,51,0.45)');
assert(maskScale(100,20,11.81)>11);
assert(maskScale(3000,3000,12)<1.1);
for(const [kind] of TEXTURES.slice(1)){
 const a=texturePixels(kind),b=texturePixels(kind);
 assert.deepEqual(a,b);
 assert.equal(a.data.length,96*96*4);
 assert(a.data.some((v,i)=>i%4===3&&v>10));
 assert(a.data.some((v,i)=>i%4===3&&v<10));
 assert(a.data.some((v,i)=>i%4===0&&v===255));
 assert(a.data.some((v,i)=>i%4===0&&v===0));
 assert.equal(a.knockout.some((v,i)=>i%4===3&&v>0),kind==='distressed');
}
function context(){
 const stack=[],records=[];
 return {
  records, globalAlpha:1,globalCompositeOperation:'source-over',shadowColor:'transparent',shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,
  save(){stack.push([this.globalAlpha,this.globalCompositeOperation,this.shadowColor,this.shadowBlur,this.shadowOffsetX,this.shadowOffsetY]);},restore(){[this.globalAlpha,this.globalCompositeOperation,this.shadowColor,this.shadowBlur,this.shadowOffsetX,this.shadowOffsetY]=stack.pop()},
  getTransform(){return {a:0,b:3,c:-3,d:0}},setTransform(...args){records.push(['transform',...args])},
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){},
  createPattern(){return {}},fillRect(){records.push(['fill',this.globalCompositeOperation,this.globalAlpha])},
  drawImage(...args){records.push(['image',this.shadowColor,this.shadowBlur,this.shadowOffsetX,this.shadowOffsetY,this.globalAlpha,...args])}
 };
}
let dest=context(),paint=0,created=[];
const factory=()=>{const c=context(),canvas={width:0,height:0,c,getContext(){return c}};created.push(canvas);return canvas};
paintTextWithEffects(dest,{},100,20,c=>{assert.equal(c,dest);paint++},factory);
assert.equal(paint,1);assert.equal(created.length,0);
paint=0;dest.globalAlpha=.65;
paintTextWithEffects(dest,l,100,20,c=>{assert.notEqual(c,dest);paint++},factory);
assert.equal(paint,1);
assert(created[0].width>=300&&created[0].height>=60);
assert(created[0].c.records.some(r=>r[0]==='fill'&&r[1]==='source-atop'));
assert(created[0].c.records.some(r=>r[0]==='fill'&&r[1]==='destination-out'));
const image=dest.records.find(r=>r[0]==='image');
assert.deepEqual(image.slice(1,6),['rgba(17,34,51,0.45)',4.5,3,6,.65]);
assert.equal(dest.shadowColor,'transparent');assert.equal(dest.globalAlpha,.65);
const state={mode:'cover',binding:'left',w:148,h:210,spine:5,fold:20,bleed:3,subject:'English',layers:[{...l,x:.1,y:.1,w:.8,h:.2,size:.08}]};
for(const title of ['Mathematics','ދިވެހި','ޢަރަބް']){
 const next=subjectVariant(state,title);
 assert.deepEqual(settings(next.layers[0]),settings(l));
 assert.equal(next.layers[0].direction,title==='Mathematics'?'ltr':'rtl');
}
resetEffects(l);assert.deepEqual(settings(l),defaults);assert.equal(l.text,'English');
const app=fs.readFileSync(require.resolve('../dist/app.js'),'utf8');
const index=fs.readFileSync(require.resolve('../dist/index.html'),'utf8');
const sw=fs.readFileSync(require.resolve('../dist/sw.js'),'utf8');
assert(app.includes('paintTextWithEffects(ctx,l,w,h,target=>drawTextGlyphs(target,l,r,w,h))'));
assert(app.includes('data-live-effect='));
assert(app.includes('textEffectsPanel(l)+placement'));
assert(app.includes('if(el.dataset.liveEffect)'));
assert(app.includes("case 'resetTextEffects'"));
assert(index.indexOf('text-effects.js?v=4.0.0')<index.indexOf('app.js?v=4.0.0'));
assert(sw.includes('text-effects.js?v=4.0.0'));
console.log('Text effects: legacy rendering, deterministic textures, grouped glyphs, shadow scaling, controls, and RTL subject variants passed.');
