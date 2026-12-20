(function(root){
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
   // Retain the native side of the uploaded wrap background when the binding changes.
   if(!state.bgBinding)state.bgBinding=state.binding==='right'?'right':'left';
   state.binding=style.binding;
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
 function backgroundSlices(g){
  const side=g.b+g.f+g.w,sp=g.sp;
  return [{x:0,width:side,offset:-(side+sp)},{x:side,width:sp,offset:0},{x:side+sp,width:side,offset:side+sp}].filter(s=>s.width>0);
 }
 const api={SUBJECTS,rtlSubject,isLocked,editable,subjectFields,subjectStyle,applySubject,subjectVariant,selectedSubjects,pageCount,backgroundSlices};
 if(typeof module!=='undefined')module.exports=api;else root.CoverSubjects=api;
})(typeof window!=='undefined'?window:globalThis);
