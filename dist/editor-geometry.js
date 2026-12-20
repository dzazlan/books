(function(root){
'use strict';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function rotate(x,y,degrees){const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [x*c-y*s,x*s+y*c]}
const handles=[{name:'nw',sx:-1,sy:-1},{name:'n',sx:0,sy:-1},{name:'ne',sx:1,sy:-1},{name:'e',sx:1,sy:0},{name:'se',sx:1,sy:1},{name:'s',sx:0,sy:1},{name:'sw',sx:-1,sy:1},{name:'w',sx:-1,sy:0}];
function handlePoints(box,angle=0){const [x,y,w,h]=box,cx=x+w/2,cy=y+h/2;return handles.map(hd=>{let [dx,dy]=rotate(hd.sx*w/2,hd.sy*h/2,angle);return {...hd,x:cx+dx,y:cy+dy}})}
function hitHandle(box,angle,x,y,radius){let best=null,d=Infinity;for(let h of handlePoints(box,angle)){let dist=Math.hypot(x-h.x,y-h.y);if(dist<=radius&&dist<d){best=h;d=dist}}return best}
function resizeBox(box,angle,handle,deltaX,deltaY,lock=false,min=2,maxW=3000,maxH=3000){
 const [x,y,w,h]=box,{sx,sy}=handle;
 if(w<=0||h<=0)return box.slice();
 const [dx,dy]=rotate(deltaX,deltaY,-angle);
 let nw=sx?w+dx*sx:w,nh=sy?h+dy*sy:h;
 if(lock){let ratio=sx&&sy?(nw*w+nh*h)/(w*w+h*h):sx?nw/w:nh/h;ratio=clamp(ratio,Math.min(Math.max(min/w,min/h),Math.min(maxW/w,maxH/h)),Math.min(maxW/w,maxH/h));nw=w*ratio;nh=h*ratio}
 else{nw=clamp(nw,Math.min(min,maxW),maxW);nh=clamp(nh,Math.min(min,maxH),maxH)}
 // The side or corner opposite the active handle stays fixed, even on rotated objects.
 const [cxShift,cyShift]=rotate(sx*(nw-w)/2,sy*(nh-h)/2,angle);
 return [x+w/2+cxShift-nw/2,y+h/2+cyShift-nh/2,nw,nh];
}
function initialImageBox(region,imageW,imageH,fraction=.78){const [x,y,w,h]=region;if(!w||!h||!imageW||!imageH)return [x,y,0,0];const scale=Math.min(w*fraction/imageW,h*fraction/imageH),iw=imageW*scale,ih=imageH*scale;return [x+(w-iw)/2,y+(h-ih)/2,iw,ih]}
function normalizedBox(box,region){const [x,y,w,h]=box,[rx,ry,rw,rh]=region;return{x:(x-rx)/(rw||1),y:(y-ry)/(rh||1),w:w/(rw||1),h:h/(rh||1)}}
function pointerToDesign(clientX,clientY,rect,crop){return[crop[0]+(clientX-rect.left)*crop[2]/(rect.width||1),crop[1]+(clientY-rect.top)*crop[3]/(rect.height||1)]}
const api={rotate,handlePoints,hitHandle,resizeBox,initialImageBox,normalizedBox,pointerToDesign};if(typeof module!=='undefined')module.exports=api;else root.EditorGeometry=api;
})(typeof window!=='undefined'?window:globalThis);
