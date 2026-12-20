(function(root){
 const geometry=typeof module!=='undefined'?require('./geometry.js').geometry:root.CoverGeometry.geometry;
 const bindingOf=s=>s.binding==='right'?'right':'left';
 const opposite=b=>b==='right'?'left':'right';
 const SUBJECTS=['English','Mathematics','ދިވެހި','ޤުރްއާން','އިސްލާމް','Science','Social studies','Health & PE','ޤައުމިއްޔަތު','ޢަރަބް'];
 const rtlSubject=text=>/[\u0780-\u07bf\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(text);
 const normalize=text=>String(text||'').trim().normalize('NFC').toLowerCase();
 const isLocked=l=>!!l?.locked;
 const editable=l=>!!l&&!isLocked(l);
 const explicit=l=>l.type==='text'&&l.role==='subject';
 function subjectFields(state){
  const linked=state.layers.filter(explicit);
  if(linked.length)return linked;
  const legacy=state.layers.find(l=>l.type==='text'&&!l.subjectDisabled&&!l.role&&l.region===(state.mode==='tag'?'tag':'front')&&(SUBJECTS.some(t=>normalize(t)===normalize(l.text))||normalize(l.text)==='class • subject'));
  return legacy?[legacy]:[];
 }
 function subjectStyle(title){const rtl=rtlSubject(title);return {font:rtl?'Faruma':'Times New Roman',direction:rtl?'rtl':'ltr',binding:rtl?'right':'left'}}
 function applySubject(state,title){
  title=String(title).trim();if(!title)return state;
  const style=subjectStyle(title),fields=new Set(subjectFields(state));
  if(state.mode==='cover'){
   changeBinding(state,style.binding);
  }
  state.subject=title;
  for(const l of fields){
   if(!l.role&&/[A-Z]/.test(l.text)&&l.text===l.text.toUpperCase())l.subjectCase='upper';
   l.role='subject';
   l.text=l.subjectCase==='upper'&&!rtlSubject(title)?title.toUpperCase():title;
   l.font=style.font;l.direction=style.direction;
  }
  return state;
 }
 function subjectVariant(state,title){
  if(!subjectFields(state).length)throw new Error('Link a subject field first.');
  return applySubject({...state,layers:state.layers.map(l=>({...l}))},title);
 }
 function selectedSubjects(titles){
  const seen=new Set();return titles.map(t=>String(t).trim()).filter(t=>{const key=normalize(t);if(!key||seen.has(key))return false;seen.add(key);return true});
 }
 function pageCount(state,plan,subjectCount=1){return plan.fit&&plan.count>0?Math.ceil((state.mode==='tag'?Math.max(1,Number(state.tagCount)||1):1)/plan.count)*subjectCount:0}
 // Map physical panels to the opposite side, NOT the outer flap + panel as a
 // single block. That would take the right flap into the book's front panel.
 function backgroundSlices(g){
  const edge=g.b+g.f,w=g.w,sp=g.sp,total=g.totalW,right=edge+w+sp;
  return [
   {x:0,width:edge,offset:-(total-edge)},
   {x:edge,width:w,offset:-(w+sp)},
   {x:edge+w,width:sp,offset:0},
   {x:right,width:w,offset:w+sp},
   {x:total-edge,width:edge,offset:total-edge}
  ].filter(s=>s.width>0);
 }
 function layerBounds(l,g){
  const r=g.regions[l.region]||g.regions.wrap;
  const w=l.w*r[2],h=l.h*r[3],cx=r[0]+l.x*r[2]+w/2;
  const a=(l.rotation||0)*Math.PI/180,half=(Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)))/2;
  return [cx-half,cx+half];
 }
 function coverage(l,g){
  const [a,b]=layerBounds(l,g);
  return Math.max(0,Math.min(g.totalW,b)-Math.max(0,a));
 }
 function spansWrap(l,g){
  if(l.region==='wrap')return true;
  if(!['front','back'].includes(l.region)||l.type==='text')return false;
  const [a,b]=layerBounds(l,g),edge=g.b+g.f,r=edge+g.w+g.sp;
  // A full spread might have been imported as a front-panel image and resized.
  // Include crossing artwork even if its box is labeled front or back.
  return b-a>g.w*1.15||(a<edge+g.w-g.w*.08&&b>r+g.w*.08);
 }
 function initializeArtworkBindings(state){
  if(state.mode!=='cover')return state;
  const current=bindingOf(state),legacy=state.artworkLayoutVersion!==2;
  const g=geometry(state),alt=opposite(current),other=geometry({...state,binding:alt});
  for(const l of state.layers){
   if(['left','right'].includes(l.artworkBinding))continue;
   if(l.region==='wrap'){
    // V1.5 never moved wrap-anchored layers. Preserve their prior authored side
    // for an old project already switched from its original binding.
    l.artworkBinding=legacy&&['left','right'].includes(state.bgBinding)?state.bgBinding:current;
   }else if(spansWrap(l,g)||spansWrap(l,other)){
    // Recover V1.5 projects saved while the oversized layer was off-sheet.
    const recover=legacy&&coverage(l,other)>coverage(l,g)+g.w*.15&&
      spansWrap(l,other)&&state.bgBinding===alt;
    l.artworkBinding=recover?alt:current;
   }
  }
  state.artworkLayoutVersion=2;return state;
 }
 function changeBinding(state,target){
  initializeArtworkBindings(state);
  if(!state.bgBinding)state.bgBinding=bindingOf(state);
  state.binding=target==='right'?'right':'left';
 }
 function layerRenderPlan(state,l,g=geometry(state)){
  if(state.mode!=='cover'||!l.artworkBinding||l.artworkBinding===bindingOf(state))return {geometry:g,slices:null};
  return {geometry:geometry({...state,binding:l.artworkBinding}),slices:backgroundSlices(g)};
 }
 function withPanelSwap(ctx,g,slices,draw){
  if(!slices){draw();return}
  for(const slice of slices){
   ctx.save();ctx.beginPath();ctx.rect(slice.x,0,slice.width,g.totalH);ctx.clip();
   ctx.translate(slice.offset,0);draw();ctx.restore();
  }
 }
 const api={SUBJECTS,rtlSubject,isLocked,editable,subjectFields,subjectStyle,applySubject,subjectVariant,selectedSubjects,pageCount,backgroundSlices,initializeArtworkBindings,changeBinding,layerRenderPlan,withPanelSwap,spansWrap};
 if(typeof module!=='undefined')module.exports=api;else root.CoverSubjects=api;
})(typeof window!=='undefined'?window:globalThis);
