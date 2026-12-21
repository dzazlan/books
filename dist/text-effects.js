(function(root){
 'use strict';
 const TEXTURES=[['none','None'],['grain','Paper grain'],['watercolor','Watercolor'],['distressed','Distressed ink'],['metallic','Metallic sheen']];
 const defaults=Object.freeze({shadowEnabled:false,shadowColor:'#152335',shadowOpacity:45,shadowBlur:1.2,shadowX:.7,shadowY:.9,textureType:'none',textureAmount:55,textureScale:100});
 const limits={shadowOpacity:[0,100],shadowBlur:[0,6],shadowX:[-6,6],shadowY:[-6,6],textureAmount:[0,100],textureScale:[30,250]};
 const keys=Object.keys(defaults);
 function normalize(key,value){
  if(key==='shadowEnabled')return value===true;
  if(key==='shadowColor')return /^#[0-9a-f]{6}$/i.test(String(value))?String(value):defaults.shadowColor;
  if(key==='textureType')return TEXTURES.some(t=>t[0]===value)?value:'none';
  if(limits[key]){const n=Number(value);return Number.isFinite(n)?Math.max(limits[key][0],Math.min(limits[key][1],n)):defaults[key]}
  return undefined;
 }
 function settings(layer){return Object.fromEntries(keys.map(k=>[k,normalize(k,layer[k]??defaults[k])]))}
 function setEffect(layer,key,value){if(!keys.includes(key))return false;layer[key]=normalize(key,value);return true}
 function resetEffects(layer){for(const key of keys)delete layer[key]}
 function hasShadow(e){return e.shadowEnabled&&e.shadowOpacity>0}
 function hasTexture(e){return e.textureType!=='none'&&e.textureAmount>0}
 function rgba(hex,alpha){return 'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+alpha+')'}
 // A periodic, seeded grain tile is stable between rendering and print. Its size
 // is in millimetres rather than screen pixels.
 function noise(x,y,salt){let n=Math.imul(x+salt,374761393)+Math.imul(y+salt,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
 function texturePixels(kind,size=96){
  const data=new Uint8ClampedArray(size*size*4),knockout=new Uint8ClampedArray(size*size*4);
  const tau=Math.PI*2;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=(y*size+x)*4,u=x/size,v=y/size,n=noise(x,y,19)-.5;
   const wash=Math.sin(tau*(u*2+v))*Math.cos(tau*(v*2-u))*.38+Math.sin(tau*(u+v*3))*.22;
   let tone=0,cut=0;
   if(kind==='grain')tone=n*1.45+wash*.15;
   if(kind==='watercolor')tone=wash*1.12+n*.48+Math.sin(tau*(u*4-v*3))*.13;
   if(kind==='distressed'){tone=n*.76+wash*.5;cut=noise(x,y,83)>.87?.85:noise(Math.floor(x/3),Math.floor(y/3),101)>.94?.45:0}
   if(kind==='metallic')tone=(Math.cos(tau*(v*2+.1*u))*.68+Math.cos(tau*(v*4-.04*u))*.26+n*.12);
   const light=tone>=0?255:0;
   data[i]=data[i+1]=data[i+2]=light;data[i+3]=Math.min(255,Math.round(Math.abs(tone)*255));
   knockout[i]=knockout[i+1]=knockout[i+2]=0;knockout[i+3]=Math.round(cut*255);
  }
  return {data,knockout};
 }
 const tiles=new Map();
 function tile(kind,cut,makeCanvas){
  const key=kind+':'+cut;
  // Browser canvases are reusable in all 2D rendering contexts.
  if(tiles.has(key))return tiles.get(key);
  const size=96,canvas=makeCanvas();canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),image=c.createImageData(size,size),p=texturePixels(kind,size);
  image.data.set(cut?p.knockout:p.data);c.putImageData(image,0,0);tiles.set(key,canvas);return canvas;
 }
 function applyTexture(c,mask,e,scale,makeCanvas){
  const tileMM=(e.textureType==='metallic'?12:8)*e.textureScale/100;
  const factor=tileMM*scale/96;
  c.save();c.setTransform(factor,0,0,factor,0,0);c.globalAlpha=e.textureAmount/100;
  c.globalCompositeOperation='source-atop';c.fillStyle=c.createPattern(tile(e.textureType,false,makeCanvas),'repeat');c.fillRect(0,0,mask.width/factor,mask.height/factor);
  if(e.textureType==='distressed'){
   c.globalCompositeOperation='destination-out';c.globalAlpha=e.textureAmount/100*.85;
   c.fillStyle=c.createPattern(tile(e.textureType,true,makeCanvas),'repeat');c.fillRect(0,0,mask.width/factor,mask.height/factor);
  }
  c.restore();
 }
 function maskScale(w,h,scale){return Math.max(.03,Math.min(Math.max(1,scale),12,6000/(Math.max(w,h)+3),Math.sqrt(9e6/((w+3)*(h+3)))))}
 function shadowMetrics(e,m){
  const scale=Math.sqrt((m.a*m.a+m.b*m.b+m.c*m.c+m.d*m.d)/2)||1;
  return {color:rgba(e.shadowColor,e.shadowOpacity/100),blur:e.shadowBlur*scale,x:m.a*e.shadowX+m.c*e.shadowY,y:m.b*e.shadowX+m.d*e.shadowY,scale};
 }
 // Render the complete shaped text once to a transparent bitmap. This keeps
 // combining marks and RTL glyphs intact and avoids shadows on individual
 // letters overlapping each other. The destination transform determines how
 // many actual pixels are needed, including in 300-DPI exports.
 function paintTextWithEffects(ctx,layer,w,h,paint,makeCanvas=()=>document.createElement('canvas')){
  const e=settings(layer),shadow=hasShadow(e),texture=hasTexture(e);
  if(!shadow&&!texture){paint(ctx);return}
  const m=ctx.getTransform(),sm=shadowMetrics(e,m),scale=maskScale(w,h,sm.scale),pad=1.5;
  const mask=makeCanvas();mask.width=Math.max(1,Math.ceil((w+2*pad)*scale));mask.height=Math.max(1,Math.ceil((h+2*pad)*scale));
  const c=mask.getContext('2d');
  if(!c){paint(ctx);return}
  c.setTransform(scale,0,0,scale,pad*scale,pad*scale);
  c.save();paint(c);c.restore();
  if(texture)applyTexture(c,mask,e,scale,makeCanvas);
  ctx.save();
  if(shadow){ctx.shadowColor=sm.color;ctx.shadowBlur=sm.blur;ctx.shadowOffsetX=sm.x;ctx.shadowOffsetY=sm.y}
  ctx.drawImage(mask,-pad,-pad,mask.width/scale,mask.height/scale);
  ctx.restore();
 }
 const api={TEXTURES,defaults,keys,settings,setEffect,resetEffects,hasShadow,hasTexture,texturePixels,maskScale,shadowMetrics,paintTextWithEffects};
 if(typeof module!=='undefined')module.exports=api;else root.CoverTextEffects=api;
})(typeof globalThis!=='undefined'?globalThis:this);
