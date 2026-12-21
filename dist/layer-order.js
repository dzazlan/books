(function(root){
 'use strict';
 // The renderer paints from index 0 (back) to the final index (front).
 function availability(layers,id){
  const i=layers.findIndex(l=>l.id===id), editable=i>=0&&!layers[i].locked;
  return {front:editable&&i<layers.length-1,forward:editable&&i<layers.length-1,backward:editable&&i>0,back:editable&&i>0};
 }
 function reorder(layers,id,action,targetId){
  const i=layers.findIndex(l=>l.id===id);
  if(i<0||layers[i].locked)return layers;
  const next=layers.slice(),layer=next.splice(i,1)[0];
  let j;
  switch(action){
   case 'front':j=next.length;break;
   case 'forward':j=Math.min(i+1,next.length);break;
   case 'backward':j=Math.max(i-1,0);break;
   case 'back':j=0;break;
   case 'above':case 'below':{
    const target=next.findIndex(l=>l.id===targetId);
    if(target<0)return layers;
    j=target+(action==='above'?1:0);break;
   }
   default:return layers;
  }
  if(j===i)return layers;
  next.splice(j,0,layer);return next;
 }
 const api={availability,reorder};
 if(typeof module!=='undefined')module.exports=api;else root.CoverLayerOrder=api;
})(typeof globalThis!=='undefined'?globalThis:this);
