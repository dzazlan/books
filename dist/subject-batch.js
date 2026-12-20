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
 // A right-bound sheet is a single horizontal reflection of artwork. Never
 // slice the image into panels: a reflection preserves continuous landscapes,
 // exact outer flaps, bleed and spine at every size.
 function layerBounds(l,g){
  const r=g.regions[l.region]||g.regions.wrap;
  const w=l.w*r[2],h=l.h*r[3],cx=r[0]+l.x*r[2]+w/2;
  const a=(l.rotation||0)*Math.PI/180,half=(Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)))/2;
  return [cx-half,cx+half];
 }
 function coverage(l,g){const [a,b]=layerBounds(l,g);return Math.max(0,Math.min(g.totalW,b)-Math.max(0,a))}
 function spansWrap(l,g){
  if(l.region==='wrap')return true;
  if(!['front','back'].includes(l.region)||l.type==='text')return false;
  const [a,b]=layerBounds(l,g),edge=g.b+g.f,r=edge+g.w+g.sp;
  return b-a>g.w*1.15||(a<edge+g.w-g.w*.08&&b>r+g.w*.08);
 }
 function initializeArtworkBindings(state){
  if(state.mode!=='cover')return state;
  const current=bindingOf(state),legacy=state.artworkLayoutVersion!==3;
  const g=geometry(state),alt=opposite(current),other=geometry({...state,binding:alt});
  const original=legacy&&['left','right'].includes(state.bgBinding)?state.bgBinding:current;
  for(const l of state.layers){
   if(l.type==='text'&&l.region!=='wrap'){delete l.artworkBinding;continue}
   if(['left','right'].includes(l.artworkBinding))continue;
   // Restore oversized layers in legacy projects authored on the other side
   // before the previous binding implementation shifted them off the sheet.
   const recover=legacy&&coverage(l,other)>coverage(l,g)+g.w*.15&&spansWrap(l,other)&&original===alt;
   l.artworkBinding=recover?alt:original;
  }
  state.artworkLayoutVersion=3;return state;
 }
 function changeBinding(state,target){
  initializeArtworkBindings(state);
  if(!state.bgBinding)state.bgBinding=bindingOf(state);
  state.binding=target==='right'?'right':'left';
 }
 function layerRenderPlan(state,l,g=geometry(state)){
  const native=l.artworkBinding;
  if(state.mode!=='cover'||!native||native===bindingOf(state))return {geometry:g,flip:false,offset:0};
  const source=geometry({...state,binding:native});
  if(l.type!=='text')return {geometry:source,flip:true,offset:0};
  // Panel-bound text uses the new front/back region with normal glyphs.
  if(l.region!=='wrap')return {geometry:g,flip:false,offset:0};
  // Wrap-anchored text moves to the corresponding opposite panel, preserving
  // the left-to-right ordering of its letters and its local panel alignment.
  const center=(l.x+l.w/2)*g.totalW,cut=g.b+g.f+g.w;
  const offset=center<cut?g.w+g.sp:center>cut+g.sp?-(g.w+g.sp):0;
  return {geometry:source,flip:false,offset};
 }
 function withArtworkTransform(ctx,g,plan,draw){
  if(!plan.flip&&!plan.offset){draw();return}
  ctx.save();
  if(plan.flip){ctx.translate(g.totalW,0);ctx.scale(-1,1)}
  else ctx.translate(plan.offset,0);
  draw();ctx.restore();
 }
 function sourceX(plan,g,x){return plan.flip?g.totalW-x:x-(plan.offset||0)}
 function backgroundPlan(state){return {flip:state.mode==='cover'&&!!state.bgBinding&&state.bgBinding!==bindingOf(state),offset:0}}
 const api={SUBJECTS,rtlSubject,isLocked,editable,subjectFields,subjectStyle,applySubject,subjectVariant,selectedSubjects,pageCount,initializeArtworkBindings,changeBinding,layerRenderPlan,withArtworkTransform,sourceX,backgroundPlan,spansWrap};
 if(typeof module!=='undefined')module.exports=api;else root.CoverSubjects=api;
})(typeof window!=='undefined'?window:globalThis);
