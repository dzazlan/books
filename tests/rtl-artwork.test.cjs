const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {geometry,paperPlan}=require('../dist/geometry');
const {subjectVariant,initializeArtworkBindings,changeBinding,layerRenderPlan,backgroundSlices,withPanelSwap}=require('../dist/subject-batch');
const state={mode:'cover',binding:'left',bgBinding:'left',paper:'Auto',w:148,h:210,fold:20,bleed:3,spine:5,margin:5,subject:'English',layers:[]};
const g=geometry(state),front=g.regions.front;
// Reproduce a complete uploaded spread that was resized while still attached to
// the front panel. Negative X is intentional and valid in the original design.
const image={id:'wrap-image',type:'image',region:'front',x:(g.b+g.f-front[0])/front[2],y:0,w:(2*g.w+g.sp)/front[2],h:1,locked:true,src:'test-art'};
const label={id:'subject',type:'text',region:'front',role:'subject',text:'English',x:.16,y:.07,w:.68,h:.1};
const wrap={id:'other-wrap',type:'shape',region:'wrap',x:.8,y:.1,w:.1,h:.1};
const source={...state,layers:[image,label,wrap]};
const original=JSON.stringify(source),rtl=subjectVariant(source,'ދިވެހި'),rg=geometry(rtl);
assert.equal(rtl.binding,'right');
assert.equal(rtl.layers[0].artworkBinding,'left');
assert.equal(rtl.layers[2].artworkBinding,'left');
assert.equal(rtl.layers[0].locked,true);
assert.equal(JSON.stringify(source),original);
assert.equal(layerRenderPlan(rtl,rtl.layers[1],rg).slices,null);
assert.equal(rg.regions.front[0],g.regions.back[0]);
assert.equal(layerRenderPlan(rtl,rtl.layers[0],rg).geometry.regions.front[0],front[0]);
// Test the actual renderer wrappers with a lightweight pixel canvas. Pixels
// encode the original X position so mirroring, cropping, holes, and shifts fail.
const app=fs.readFileSync(require.resolve('../dist/app.js'),'utf8');
const drawCode=app.slice(app.indexOf('function drawArtworkLayer('),app.indexOf('function drawGuides('));
function raster(project,layer,full=false){
 const geom=geometry(project),pixels=Array(geom.totalW).fill(null),stack=[];
 let tx=0,clip=[0,geom.totalW],path;
 const ctx={
  save(){stack.push([tx,[...clip]])},restore(){[tx,clip]=stack.pop()},
  beginPath(){path=null},rect(x,y,w,h){path=[x+tx,x+tx+w]},
  clip(){clip=[Math.max(clip[0],path[0]),Math.min(clip[1],path[1])]},
  translate(x){tx+=x},
 };
 function paintLayer(ctx,l,lg){
  const r=lg.regions[l.region]||lg.regions.wrap;
  const a=full?0:r[0]+l.x*r[2],b=full?lg.totalW:a+l.w*r[2];
  for(let x=0;x<pixels.length;x++){const src=x+.5-tx;if(x+.5>=clip[0]&&x+.5<clip[1]&&src>=a&&src<b)pixels[x]=Math.floor(src)}
 }
 const context={S:project,ctx,layer,geom,layerRenderPlan,withPanelSwap,drawLayer:paintLayer,background(){}};
 vm.runInNewContext(drawCode+'\ndrawArtworkLayer(ctx,layer,geom,S)',context);
 return pixels;
}
const normal=raster(source,image),swapped=raster(rtl,rtl.layers[0]);
const expected=normal.map((_,x)=>{
 const slice=backgroundSlices(rg).find(s=>x>=s.x&&x<s.x+s.width);
 return normal[x-slice.offset];
});
assert.deepEqual(swapped,expected);
assert.equal(swapped.filter(x=>x!==null).length,normal.filter(x=>x!==null).length);
assert.equal(swapped[rg.regions.front[0]],normal[g.regions.front[0]]);
assert.equal(swapped[rg.regions.back[0]],normal[g.regions.back[0]]);
assert.equal(swapped[rg.regions.spine[0]],normal[g.regions.spine[0]]);
// Real front/back interior borders align with the book, unlike the previous
// two half swap that moved the panel by the flap width.
for(let x=0;x<g.w;x++){
 assert.equal(swapped[rg.regions.front[0]+x],normal[g.regions.front[0]+x]);
 assert.equal(swapped[rg.regions.back[0]+x],normal[g.regions.back[0]+x]);
}
// Full-sheet art including flaps must be filled at every pixel after swapping.
const fullLayer={...image,region:'wrap',x:0,y:0,w:1,h:1},fullSource={...state,layers:[fullLayer,label]};
const fullRTL=subjectVariant(fullSource,'ޢަރަބް'),all=raster(fullRTL,fullRTL.layers[0],true);
assert.ok(all.every(x=>x!==null));assert.equal(new Set(all).size,g.totalW);
// A legacy file saved in the cropped right-bound state is automatically recovered.
const legacy={...source,binding:'right',layers:source.layers.map(l=>({...l}))};
initializeArtworkBindings(legacy);
assert.equal(legacy.layers[0].artworkBinding,'left');
assert.deepEqual(raster(legacy,legacy.layers[0]),swapped);
changeBinding(legacy,'left');assert.deepEqual(raster(legacy,legacy.layers[0]),normal);
changeBinding(legacy,'right');assert.deepEqual(raster(legacy,legacy.layers[0]),swapped);
assert.deepEqual(paperPlan(rtl),paperPlan(source));
// No flaps or spine: both panels still swap exactly, including reverse switching.
const compact={...state,spine:0,fold:0,bleed:0},cg=geometry(compact);
assert.deepEqual(backgroundSlices(cg),[{x:0,width:148,offset:-148},{x:148,width:148,offset:148}]);
console.log('RTL artwork pixel regression passed: full spread, exact panel placement, no missing pixels, legacy recovery, unchanged paper geometry.');
