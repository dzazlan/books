const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {geometry,paperPlan}=require('../dist/geometry');
const {subjectVariant,initializeArtworkBindings,changeBinding,layerRenderPlan,withArtworkTransform,sourceX,backgroundPlan}=require('../dist/subject-batch');
const state={mode:'cover',binding:'left',bgBinding:'left',paper:'Auto',w:160,h:210,fold:20,bleed:3,spine:5,margin:5,subject:'English',layers:[]};
const g=geometry(state),front=g.regions.front;
const image={id:'wrap-image',type:'image',region:'front',x:(g.b+g.f-front[0])/front[2],y:0,w:(2*g.w+g.sp)/front[2],h:1,locked:true,src:'test-art'};
const label={id:'subject',type:'text',region:'front',role:'subject',text:'English',x:.16,y:.07,w:.68,h:.1};
const smallPlane={id:'plane',type:'image',region:'front',x:.22,y:.6,w:.3,h:.2};
const wrap={id:'other-wrap',type:'shape',region:'wrap',x:.8,y:.1,w:.1,h:.1};
const wrapText={id:'wrap-text',type:'text',region:'wrap',x:.62,y:.3,w:.3,h:.1,text:'STUDENT NAME'};
const source={...state,layers:[image,label,smallPlane,wrap,wrapText]};
const original=JSON.stringify(source),rtl=subjectVariant(source,'ދިވެހި'),rg=geometry(rtl);
assert.equal(rtl.binding,'right');
assert.equal(rtl.layers[0].artworkBinding,'left');
assert.equal(rtl.layers[3].artworkBinding,'left');assert.equal(rtl.layers[0].locked,true);
assert.equal(JSON.stringify(source),original);
assert.equal(layerRenderPlan(rtl,rtl.layers[1],rg).flip,false);
assert.equal(layerRenderPlan(rtl,rtl.layers[2],rg).flip,true);
assert.equal(layerRenderPlan(rtl,rtl.layers[4],rg).flip,false);
assert.equal(layerRenderPlan(rtl,rtl.layers[4],rg).offset,-(g.w+g.sp));
assert.equal(rg.regions.front[0],g.regions.back[0]);
assert.equal(layerRenderPlan(rtl,rtl.layers[0],rg).geometry.regions.front[0],front[0]);
assert.equal(backgroundPlan(rtl).flip,true);
const app=fs.readFileSync(require.resolve('../dist/app.js'),'utf8');
const drawCode=app.slice(app.indexOf('function drawArtworkLayer('),app.indexOf('function drawGuides('));
// Every pixel encodes its source X. Any strip swap, crop or missing pixel fails.
function raster(project,layer,full=false){
 const geom=geometry(project),pixels=Array(geom.totalW).fill(null),stack=[];
 let tx=0,sx=1;
 const ctx={save(){stack.push([tx,sx])},restore(){[tx,sx]=stack.pop()},translate(x){tx+=sx*x},scale(x){sx*=x}};
 function paintLayer(ctx,l,lg){
  const r=lg.regions[l.region]||lg.regions.wrap;
  const a=full?0:r[0]+l.x*r[2],b=full?lg.totalW:a+l.w*r[2];
  for(let x=0;x<pixels.length;x++){const src=(x+.5-tx)/sx;if(src>=a&&src<b)pixels[x]=Math.floor(src)}
 }
 vm.runInNewContext(drawCode+'\ndrawArtworkLayer(ctx,layer,geom,S)',{S:project,ctx,layer,geom,layerRenderPlan,withArtworkTransform,drawLayer:paintLayer,background(){}});
 return pixels;
}
const normal=raster(source,image),flipped=raster(rtl,rtl.layers[0]);
assert.deepEqual(flipped,[...normal].reverse());
assert.equal(flipped.filter(x=>x!==null).length,normal.filter(x=>x!==null).length);
assert.deepEqual(raster(rtl,rtl.layers[2]),[...raster(source,smallPlane)].reverse());
assert.deepEqual(raster(rtl,rtl.layers[3]),[...raster(source,wrap)].reverse());
// The linked text is not reversed; its source coordinates move by the panel distance.
const panelText=raster(rtl,rtl.layers[1]);const start=panelText.findIndex(x=>x!==null);
assert.ok(start<rg.regions.spine[0]);assert.ok(panelText[start+1]>panelText[start]);
const movedText=raster(rtl,rtl.layers[4]),first=movedText.findIndex(x=>x!==null);
assert.ok(first<rg.regions.spine[0]);assert.ok(movedText[first+1]>movedText[first]);
// Full-sheet artwork including flaps, spine and bleed is reflected continuously.
const fullLayer={...image,region:'wrap',x:0,y:0,w:1,h:1},fullSource={...state,layers:[fullLayer,label]};
const fullRTL=subjectVariant(fullSource,'ޢަރަބް'),all=raster(fullRTL,fullRTL.layers[0],true);
assert.deepEqual(all,Array.from({length:g.totalW},(_,x)=>g.totalW-1-x));
const legacy={...source,binding:'right',layers:source.layers.map(l=>({...l}))};
initializeArtworkBindings(legacy);
assert.equal(legacy.layers[0].artworkBinding,'left');
assert.deepEqual(raster(legacy,legacy.layers[0]),flipped);
changeBinding(legacy,'left');assert.deepEqual(raster(legacy,legacy.layers[0]),normal);
changeBinding(legacy,'right');assert.deepEqual(raster(legacy,legacy.layers[0]),flipped);
assert.deepEqual(paperPlan(rtl),paperPlan(source));
assert.equal(sourceX(layerRenderPlan(rtl,rtl.layers[0]),rg,15),rg.totalW-15);
assert.equal(sourceX(layerRenderPlan(rtl,rtl.layers[4]),rg,50),50+g.w+g.sp);
// New artwork uploaded while RTL is authored in RTL and can be edited normally.
const newLayer={...smallPlane,id:'new'};rtl.layers.push(newLayer);initializeArtworkBindings(rtl);
assert.equal(newLayer.artworkBinding,'right');assert.equal(layerRenderPlan(rtl,newLayer).flip,false);
console.log('RTL artwork: exact horizontal pixel reflection with complete spread, readable text, pointer coordinates, migration and unchanged paper size.');
