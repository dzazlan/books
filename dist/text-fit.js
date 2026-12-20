(function(root){
 // Use the painted glyph bounds, not font-size or advance width alone.
 // Faruma's fili extend substantially above/below the ordinary letter bodies.
 function fitSubjectText(ctx,text,width,height,preferred,setFont,align='center'){
  const pad=Math.max(.03,Math.min(.6,width*.035,height*.07));
  const aw=Math.max(.01,width-2*pad),ah=Math.max(.01,height-2*pad);
  let size=Math.max(.01,preferred),bounds;
  ctx.textBaseline='alphabetic';ctx.textAlign='left';
  function measure(){
   setFont(size);
   const m=ctx.measureText(text),finite=(v,d)=>Number.isFinite(v)?v:d;
   const left=Math.min(0,-finite(m.actualBoundingBoxLeft,0));
   const right=Math.max(m.width,finite(m.actualBoundingBoxRight,m.width));
   const ascent=Math.max(0,finite(m.actualBoundingBoxAscent,size*1.25));
   const descent=Math.max(0,finite(m.actualBoundingBoxDescent,size*.40));
   const high=ascent+descent||size;
   return {left,right,ascent,descent,width:Math.max(.01,right-left),height:high};
  }
  // Canvas font metrics are nonlinear around font hinting; remeasure after
  // shrinking rather than trusting a single scale ratio.
  for(let i=0;i<8;i++){
   bounds=measure();const ratio=Math.min(1,aw/bounds.width,ah/bounds.height);
   if(ratio>=.999)break;
   size=Math.max(.005,size*ratio*.98);
  }
  bounds=measure();
  const x=align==='left'?pad-bounds.left:align==='right'?width-pad-bounds.right:(width-bounds.width)/2-bounds.left;
  const baseline=(height-bounds.height)/2+bounds.ascent;
  return {size,x,baseline,bounds,pad};
 }
 const api={fitSubjectText};if(typeof module!=='undefined')module.exports=api;else root.CoverTextFit=api;
})(typeof window!=='undefined'?window:globalThis);
