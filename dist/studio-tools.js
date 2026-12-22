(function(root){
'use strict';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(n))?Number(n):min));
const units=['cm','mm'];
const toDisplay=(mm,unit='cm')=>Number((Number(mm)/(unit==='cm'?10:1)).toFixed(3));
const toMM=(value,unit='cm')=>Number(value)*(unit==='cm'?10:1);
const formatLength=(mm,unit='cm')=>toDisplay(mm,unit)+' '+unit;
const formatDimensions=(w,h,unit='cm')=>toDisplay(w,unit)+' × '+toDisplay(h,unit)+' '+unit;
const frameShapes=[['rectangle','Rectangle'],['rounded','Rounded'],['ellipse','Oval / circle'],['arch','Arch']];
function imageSettings(l){return{frame:frameShapes.some(([id])=>id===l.imageFrame)?l.imageFrame:'rectangle',zoom:clamp(l.cropZoom??100,100,400),x:clamp(l.cropX??50,0,100),y:clamp(l.cropY??50,0,100),flipX:l.flipX===true,flipY:l.flipY===true,fit:l.fit==='cover'?'cover':'contain'}}
function imageFrameRect(w,h,iw,ih,l){
 const e=imageSettings(l),scale=(e.fit==='cover'?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih))*e.zoom/100;
 const dw=iw*scale,dh=ih*scale;
 // Pan only on dimensions that overflow frame; center smaller dimensions.
 return [(w-dw)*(dw>w?e.x/100:.5)||0,(h-dh)*(dh>h?e.y/100:.5)||0,dw,dh];
}
function clipFrame(ctx,w,h,frame){
 ctx.beginPath();
 if(frame==='ellipse')ctx.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);
 else if(frame==='rounded'){const r=Math.min(w,h)*.13;ctx.roundRect(0,0,w,h,r)}
 else if(frame==='arch'){const r=Math.min(w/2,h*.75);ctx.moveTo(0,h);ctx.lineTo(0,r);ctx.quadraticCurveTo(0,0,w/2,0);ctx.quadraticCurveTo(w,0,w,r);ctx.lineTo(w,h);ctx.closePath()}
 else ctx.rect(0,0,w,h);
 ctx.clip();
}
function paintImageFrame(ctx,img,w,h,l){
 if(!img||!img.naturalWidth||!img.naturalHeight)return;
 const e=imageSettings(l);ctx.save();clipFrame(ctx,w,h,e.frame);
 // Crop offsets describe the visible source before local flipping. Clip follows
 // the frame, not the bitmap, so both flips remain centered within the frame.
 if(e.flipX||e.flipY){ctx.translate(e.flipX?w:0,e.flipY?h:0);ctx.scale(e.flipX?-1:1,e.flipY?-1:1)}
 ctx.drawImage(img,...imageFrameRect(w,h,img.naturalWidth,img.naturalHeight,l));ctx.restore();
}
function resetCrop(l){for(const k of ['cropZoom','cropX','cropY','flipX','flipY','imageFrame'])delete l[k];l.fit='contain'}
function rotatedBounds(box,rotation=0){
 const [x,y,w,h]=box,a=rotation*Math.PI/180,bw=Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)),bh=Math.abs(w*Math.sin(a))+Math.abs(h*Math.cos(a));
 return [x+(w-bw)/2,y+(h-bh)/2,bw,bh];
}
function alignBox(box,region,action,rotation=0){
 const [x,y,w,h]=box,[rx,ry,rw,rh]=region,[bx,by,bw,bh]=rotatedBounds(box,rotation);
 let dx=0,dy=0;switch(action){case'left':dx=rx-bx;break;case'hcenter':dx=rx+rw/2-(bx+bw/2);break;case'right':dx=rx+rw-(bx+bw);break;case'top':dy=ry-by;break;case'vcenter':dy=ry+rh/2-(by+bh/2);break;case'bottom':dy=ry+rh-(by+bh);break;}
 return [x+dx,y+dy,w,h];
}
function snapBox(box,region,peers=[],tolerance=2,rotation=0){
 const b=rotatedBounds(box,rotation),axis=(r,i)=>[r[i],r[i]+r[i+2]/2,r[i]+r[i+2]],sources=[region,...peers];
 function snap(i){
  let best={delta:0,guide:null,error:tolerance+1};
  for(const value of axis(b,i))for(const peer of sources)for(const target of axis(peer,i)){
   const delta=target-value,error=Math.abs(delta);if(error<=tolerance&&error<best.error)best={delta,guide:target,error};
  }
  return best;
 }
 const sx=snap(0),sy=snap(1);
 return {box:[box[0]+sx.delta,box[1]+sy.delta,box[2],box[3]],x:sx.guide,y:sy.guide};
}
function designColors(layers){return [...new Set(layers.filter(l=>!l.locked&&['text','shape'].includes(l.type)&&/^#[0-9a-f]{6}$/i.test(l.color||'')).map(l=>l.color.toLowerCase()))]}
function replaceColor(layers,from,to){if(!/^#[0-9a-f]{6}$/i.test(from)||!/^#[0-9a-f]{6}$/i.test(to)||from.toLowerCase()===to.toLowerCase())return 0;let n=0;for(const l of layers){if(!l.locked&&['text','shape'].includes(l.type)&&String(l.color).toLowerCase()===from.toLowerCase()){l.color=to;n++}}return n}
const api={units,toDisplay,toMM,formatLength,formatDimensions,frameShapes,imageSettings,imageFrameRect,clipFrame,paintImageFrame,resetCrop,rotatedBounds,alignBox,snapBox,designColors,replaceColor};
if(typeof module!=='undefined')module.exports=api;else root.CoverStudioTools=api;
})(typeof globalThis!=='undefined'?globalThis:this);
