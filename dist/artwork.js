(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function noiseGrid(cols,rows,seed){const random=rng(seed),grid=Float32Array.from({length:(cols+1)*(rows+1)},random);return(x,y)=>{const xx=clamp(x)*cols,yy=clamp(y)*rows,i=Math.min(cols-1,Math.floor(xx)),j=Math.min(rows-1,Math.floor(yy)),u=smooth(0,1,xx-i),v=smooth(0,1,yy-j),k=j*(cols+1)+i,a=grid[k]*(1-u)+grid[k+1]*u,b=grid[k+cols+1]*(1-u)+grid[k+cols+2]*u;return a*(1-v)+b*v}}
function skyPixels(w,h,seed=4387){
 const a=noiseGrid(5,5,seed),b=noiseGrid(16,13,seed+1),c=noiseGrid(55,45,seed+2),d=noiseGrid(160,130,seed+3),r=rng(seed+4);
 const out=new Uint8ClampedArray(w*h*4);
 const groups=[[.13,.78,.24,.095],[.35,.96,.30,.11],[.86,.66,.26,.12],[.69,.92,.26,.09],[.38,.32,.17,.045],[.88,.06,.23,.085],[.07,.10,.15,.07]];
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
  const u=x/(w-1||1),v=y/(h-1||1),broad=a(u,v),mid=b(u,v),fine=c(u,v),fiber=d(u,v),grain=r()-.5;
  let cloud=0;
  for(const [cx,cy,rx,ry] of groups){const xx=(u-cx)/rx,yy=(v-cy)/ry;const field=1-xx*xx-yy*yy;cloud=Math.max(cloud,smooth(-.08,.62,field+(mid-.5)*.8+(fine-.5)*.19))}
  const wash=clamp(.17+broad*.55+mid*.26+(fine-.5)*.13+(v-.4)*.16);
  const pale=clamp(cloud*.86+smooth(.70,.98,broad)*.26);
  const texture=(fine-.5)*9+(fiber-.5)*15+grain*15;
  out[k]=30+wash*100+(233-(30+wash*100))*pale+texture;
  out[k+1]=115+wash*72+(242-(115+wash*72))*pale+texture;
  out[k+2]=154+wash*61+(241-(154+wash*61))*pale+texture;
  out[k+3]=255;
 }
 return out;
}
function paperPixels(w,h,seed=54){const a=noiseGrid(15,8,seed),b=noiseGrid(100,50,seed+1),r=rng(seed+2),out=new Uint8ClampedArray(w*h*4);for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){let v=241+(a(x/(w-1||1),y/(h-1||1))-.5)*12+(b(x/(w-1||1),y/(h-1||1))-.5)*15+(r()-.5)*16;out[k]=out[k+1]=out[k+2]=v;out[k+3]=255}return out}
function tornEdges(seed=73,count=68){const random=rng(seed);return Array.from({length:2},()=>{let last=.5;return Array.from({length:count+1},(_,i)=>{last=clamp(last+(random()-.5)*.28,.12,.88);return[i/count,clamp(last*.7+random()*.3)]})})}
function coverRect(destW,destH,imageW,imageH,zoom=1,panX=.5,panY=.5){const z=Math.max(destW/imageW,destH/imageH)*Math.max(1,zoom),w=imageW*z,h=imageH*z;return [(destW-w)*clamp(panX)||0,(destH-h)*clamp(panY)||0,w,h]}
const api={skyPixels,paperPixels,tornEdges,coverRect};if(typeof module!=='undefined')module.exports=api;else root.CoverArtwork=api;
})(typeof window!=='undefined'?window:globalThis);
