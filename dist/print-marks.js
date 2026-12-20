(function(root){
'use strict';
// Millimetres, relative to the full bleed-inclusive artwork.
// Keep marks in waste paper; never draw through the trimmed cover or label.
function sheetTiles(g,p,limit=Infinity){
 if(!p.fit||p.rows<=0||p.cols<=0)return [];
 const usedW=p.cols*g.totalW+(p.cols-1)*p.gap,usedH=p.rows*g.totalH+(p.rows-1)*p.gap;
 const ox=(p.pw-usedW)/2,oy=(p.ph-usedH)/2,tiles=[];
 const margin=Number(p.margin)||0,gap=Math.max(0,p.gap||0);
 for(let r=0;r<p.rows;r++)for(let c=0;c<p.cols;c++){
  if(tiles.length>=limit)return tiles;
  const x=ox+c*(g.totalW+gap),y=oy+r*(g.totalH+gap);
  tiles.push({x,y,space:{
   left:g.b+Math.max(0,c?gap/2:x-margin),
   right:g.b+Math.max(0,c<p.cols-1?gap/2:p.pw-margin-x-g.totalW),
   top:g.b+Math.max(0,r?gap/2:y-margin),
   bottom:g.b+Math.max(0,r<p.rows-1?gap/2:p.ph-margin-y-g.totalH)
  }});
 }
 return tiles;
}
function markSegments(g,space={left:g.b,right:g.b,top:g.b,bottom:g.b}){
 const lines=[],left=g.b,right=g.b+g.cutW,top=g.b,bottom=g.b+g.cutH;
 function mark(side,position,kind){
  const room=Math.max(0,Number(space[side])||0),maxLength=kind==='trim'?2.7:1.65;
  // Prefer wholly blank paper outside the bleed. If squeezed, use only discardable bleed.
  let start=Math.max(.35,g.b+.25),end=Math.min(start+maxLength,room-.15);
  if(end-start<.65){start=.35;end=Math.min(start+maxLength,room-.15)}
  if(end-start<.5)return;
  if(side==='left')lines.push({kind,side,x1:left-end,y1:position,x2:left-start,y2:position});
  else if(side==='right')lines.push({kind,side,x1:right+start,y1:position,x2:right+end,y2:position});
  else if(side==='top')lines.push({kind,side,x1:position,y1:top-end,x2:position,y2:top-start});
  else lines.push({kind,side,x1:position,y1:bottom+start,x2:position,y2:bottom+end});
 }
 for (const x of [left,right]){mark('top',x,'trim');mark('bottom',x,'trim')}
 for (const y of [top,bottom]){mark('left',y,'trim');mark('right',y,'trim')}
 if(g.regions.spine){
  // Only edge registration ticks; there is never a continuous spine or flap line on the print.
  const foldsX=[g.b+g.f,g.b+g.f+g.w,g.b+g.f+g.w+g.sp,g.b+g.f+2*g.w+g.sp];
  for(const x of new Set(foldsX))if(x>left+.01&&x<right-.01){mark('top',x,'fold');mark('bottom',x,'fold')}
  for(const y of new Set([g.b+g.f,g.b+g.f+g.h]))if(y>top+.01&&y<bottom-.01){mark('left',y,'fold');mark('right',y,'fold')}
 }
 return lines;
}
function drawPrintMarks(ctx,g,space){
 ctx.save();ctx.setLineDash([]);ctx.lineCap='butt';
 for(const line of markSegments(g,space)){
  ctx.lineWidth=line.kind==='trim'?.16:.13;
  ctx.strokeStyle=line.kind==='trim'?'#8b9196a8':'#9da3a9a0';
  ctx.beginPath();ctx.moveTo(line.x1,line.y1);ctx.lineTo(line.x2,line.y2);ctx.stroke();
 }
 ctx.restore();
}
const api={sheetTiles,markSegments,drawPrintMarks};if(typeof module!=='undefined')module.exports=api;else root.CoverPrintMarks=api;
})(typeof window!=='undefined'?window:globalThis);
