'use strict';
const {sheetTiles,drawPrintMarks}=CoverPrintMarks;
const {skyPixels,paperPixels,tornEdges,coverRect}=CoverArtwork;
const {handlePoints,hitHandle,resizeBox,initialImageBox,normalizedBox,pointerToDesign}=EditorGeometry;
const $=id=>document.getElementById(id),{sizes,papers,geometry,paperPlan,num}=CoverGeometry;
const {SUBJECTS,rtlSubject,isLocked,editable,subjectFields,subjectStyle,applySubject,subjectVariant,selectedSubjects,pageCount,initializeArtworkBindings,changeBinding,layerRenderPlan,withArtworkTransform,sourceX,backgroundPlan}=CoverSubjects;
const {fitSubjectText}=CoverTextFit;
const {TEXTURES,settings:textEffectSettings,setEffect:setTextEffect,resetEffects:resetTextEffects,paintTextWithEffects}=CoverTextEffects;
const {availability:layerOrderAvailability,reorder:reorderLayers}=CoverLayerOrder;
const {templates:designTemplates,themes:kitThemes,themeFor,filterTemplates,buildKitLayers,paintKitBackground}=CoverDesignKit;
const {toDisplay,toMM,formatLength,formatDimensions,frameShapes,imageSettings,paintImageFrame,resetCrop,rotatedBounds,alignBox,snapBox,designColors,replaceColor}=CoverStudioTools;
const preference=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('covercraft-'+key))??fallback}catch{return fallback}};
const savePreference=(key,value)=>{try{localStorage.setItem('covercraft-'+key,JSON.stringify(value))}catch{}};
let displayUnit=preference('units','cm')==='mm'?'mm':'cm',snapEnabled=preference('snap',true)!==false,templateSearch='',templateCategory='All',templateFavorites=preference('template-favorites',[]),pendingImageFrame='rectangle';
if(!Array.isArray(templateFavorites))templateFavorites=[];
const lengthLabel=mm=>formatLength(mm,displayUnit),dimensionsLabel=(w,h)=>formatDimensions(w,h,displayUnit);
const clone=v=>JSON.parse(JSON.stringify(v)), uid=()=>Math.random().toString(36).slice(2,10), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const textLayer=(text,region,x,y,w,h,size,color='#fff',extra={})=>({id:uid(),type:'text',text,region,x,y,w,h,size,color,font:'Arial',weight:'700',align:'left',direction:'auto',rotation:0,opacity:1,...extra});
const rectLayer=(region,x,y,w,h,color,extra={})=>({id:uid(),type:'shape',shape:'rectangle',region,x,y,w,h,color,rotation:0,opacity:1,...extra});
const defaultState=()=>({version:1,name:'My school book',mode:'cover',preset:'A5',subject:'Mathematics',binding:'left',orientation:'auto',w:148,h:210,spine:5,fold:20,bleed:3,margin:5,gap:4,paper:'Auto',background:'ocean',color:'#0d486a',layers:[],fonts:[],tagCount:12});
let modeDrafts={},S=defaultState(),selected=null,tab='text',view='design',guides=false,zoom=1,undoStack=[],redoStack=[],imgCache=new Map(),saveTimer,drag=null,focusSurface=matchMedia('(max-width:900px)').matches?'front':'wrap',canvasCrop=[0,0,1,1],canvasCssScale=1,drawer=null,focusMode=false,inspectorOpen=false;
const disclosures=new Map();
const PROFILE_FIELDS=[['school','School name','SCHOOL NAME'],['student','Student name','STUDENT NAME'],['studentId','Student ID','STUDENT ID'],['class','Class','CLASS']];
const profileText=(role,state=S)=>{const entry=PROFILE_FIELDS.find(x=>x[0]===role);const value=state.profile?.[role];return role==='class'?(value?'CLASS: '+value:'CLASS'):value||entry[2]};
let skyCanvas=null,paperCanvas=null;
function texture(kind){
 let cached=kind==='sky'?skyCanvas:paperCanvas;if(cached)return cached;
 let c=document.createElement('canvas');c.width=kind==='sky'?1600:840;c.height=kind==='sky'?1120:300;
 let ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);pixels.data.set(kind==='sky'?skyPixels(c.width,c.height):paperPixels(c.width,c.height));ctx.putImageData(pixels,0,0);
 if(kind==='sky')skyCanvas=c;else paperCanvas=c;return c;
}
function makeTemplate(which,mode=S.mode,state=S){const region=mode==='tag'?'tag':'front';const t=mode==='tag';
 const kit=themeFor(which);if(kit){state.bgImage=null;state.bgBinding=state.binding||'left';state.background=which;state.color=kit.base;state.layers=buildKitLayers(kit,state,{text:textLayer,rect:rectLayer,profile:role=>profileText(role,state),subjectStyle});if(state===S)selected=null;return}
 const colors=which==='editorial'?['#152b3f','#25394b']:which==='bloom'?['#493d65','#5a4770']:['#fff','#e3f5fa'];
 state.bgImage=null;state.bgBinding=state.binding||'left';state.background=which; state.color=which==='blank'?'#ffffff':which==='editorial'?'#f2ede4':which==='bloom'?'#d9c8dd':'#103f66';
 if(which==='watercolor'){
 const ink='#183b4e',style={align:'center',direction:'auto',font:'Arial',weight:'400',tracking:.18};
 const info=(role,x,y,w,h,size,tracking,weight='400')=>textLayer(profileText(role,state),region,x,y,w,h,size,ink,{...style,tracking,weight,role});
 state.color='#87bbc9';
 state.layers=t?[
 rectLayer(region,.02,.1,.96,.8,'#f6f3eb',{shape:'torn',roughness:.65}),
 info('student',.07,.2,.86,.27,.23,.12,'700'),
 textLayer(state.subject||'Mathematics',region,.08,.55,.84,.30,.17,ink,{...style,role:'subject',font:subjectStyle(state.subject||'Mathematics').font,direction:subjectStyle(state.subject||'Mathematics').direction})
 ]:[
 info('school',.05,.06,.90,.075,.025,.22),
 rectLayer(region,-.025,.226,1.05,.34,'#f7f4ed',{shape:'torn',roughness:.72}),
 info('studentId',.08,.286,.84,.075,.028,.23),
 info('student',.045,.36,.91,.10,.050,.21,'700'),
 info('class',.09,.46,.82,.08,.037,.2,'700'),
 textLayer(state.subject||'Mathematics',region,.065,.80,.87,.105,.052,ink,{...style,role:'subject',font:subjectStyle(state.subject||'Mathematics').font,weight:'700',tracking:.065,direction:rtlSubject(state.subject||'')?'rtl':'ltr'})
 ];
 if(state===S)selected=null;return;
 }
 state.layers=which==='blank'?[]:t?[
 rectLayer(region,.035,.06,.93,.88,which==='ocean'?'#103f66':'#ffffff',{opacity:.87,shape:'round'}),
 textLayer(profileText('student',state),region,.09,.20,.82,.28,.27,colors[0],{align:'center',role:'student'}),
 textLayer(state.subject||'Mathematics',region,.09,.56,.82,.23,.16,colors[1],{weight:'400',align:'center',role:'subject',font:subjectStyle(state.subject||'Mathematics').font,direction:rtlSubject(state.subject||'')?'rtl':'ltr'})
 ]:[
 textLayer(profileText('school',state),region,.10,.075,.8,.09,.035,colors[1],{weight:'600',role:'school'}),
 textLayer(state.subject||'Mathematics',region,.095,.17,.83,.19,.085,colors[0],{role:'subject',font:subjectStyle(state.subject||'Mathematics').font,direction:rtlSubject(state.subject||'')?'rtl':'ltr',align:rtlSubject(state.subject||'')?'right':'left'}),
 rectLayer(region,.10,.68,.80,.21,which==='ocean'?'#ffffff':'#ffffff',{shape:'round',opacity:.90}),
 textLayer(profileText('student',state),region,.15,.708,.70,.065,.042,'#1d3847',{role:'student'}),
 textLayer(profileText('class',state),region,.15,.780,.70,.055,.029,'#42606d',{weight:'400',role:'class'}),
 textLayer(profileText('studentId',state),region,.15,.838,.70,.04,.025,'#42606d',{weight:'400',role:'studentId'}),
 textLayer('LEARNING JOURNEY', 'back',.10,.84,.8,.07,.03,colors[1],{align:'center',weight:'400'})
 ]; if(state===S)selected=null;
}
makeTemplate('ocean');
function valid(p){return p&&p.version===1&&['cover','tag'].includes(p.mode)&&Array.isArray(p.layers)&&Array.isArray(p.fonts)&&p.layers.every(l=>['text','shape','image'].includes(l.type)&&typeof l.id==='string'&&['front','back','spine','wrap','tag'].includes(l.region)&&['x','y','w','h'].every(k=>Number.isFinite(l[k])))}
try{let data=JSON.parse(localStorage.getItem('covercraft-current')||'null');if(valid(data))S=data}catch{}
initializeArtworkBindings(S);
function subjectLayer(){return subjectFields(S)[0]}
function setSubject(title){
 let l=subjectLayer();
 if(!l){const region=S.mode==='tag'?'tag':'front';l=textLayer(title,region,.08,.18,.84,.28,S.mode==='tag'?.19:.075,['blank','editorial','watercolor'].includes(S.background)?'#182331':'#ffffff',{role:'subject',align:'center'});S.layers.push(l)}
 applySubject(S,title);return l;
}
function subjectControl(){const l=subjectLayer(),current=SUBJECTS.find(t=>t.toLowerCase()===String(l?.text||S.subject||'').toLowerCase())||l?.text||S.subject||'';
 return '<div class="subject-control">'+selectField('School subject','subject',option('','Choose subject',current)+(!SUBJECTS.includes(current)&&current?option(current,current,current):'')+SUBJECTS.map(t=>option(t,t,current)).join(''))+
 '<div class="row"><button class="small-btn" id="selectSubjectField">'+(l?'Edit title style':'Add title')+'</button><button class="small-btn" id="batchSetup">All subjects ↓</button></div></div>';
}
function selectSubjectField(){let l=subjectLayer();if(!l){mutate(()=>{l=setSubject(S.subject||SUBJECTS[0]);selected=l.id;showLayer(l)})}else{selected=l.id;showLayer(l);refresh()}openInspector(false)}
function toggleSubjectField(l){if(!editable(l)||l.type!=='text')return;mutate(()=>{if(subjectFields(S).includes(l)){delete l.role;l.subjectDisabled=true;delete l.subjectCase}else{if(S.mode==='cover'&&l.region==='wrap'){const g=layerRenderPlan(S,l,geometry(S)).geometry,box=boxFor(l,g),center=box[0]+box[2]/2,fr=g.regions.front,br=g.regions.back,near=Math.abs(center-(fr[0]+fr[2]/2))<=Math.abs(center-(br[0]+br[2]/2))?fr:br;Object.assign(l,normalizedBox(box,near),{region:'front'});delete l.artworkBinding}l.role='subject';delete l.subjectDisabled;if(/[A-Z]/.test(l.text)&&l.text===l.text.toUpperCase())l.subjectCase='upper';setSubject(l.text.trim()||S.subject||SUBJECTS[0])}})}
function toggleLock(l){if(!l)return;mutate(()=>{l.locked=!isLocked(l)});toast(l.locked?'Element locked':'Element unlocked')}
function persist(){clearTimeout(saveTimer);$('saveStatus').textContent='Saving…';saveTimer=setTimeout(()=>{try{localStorage.setItem('covercraft-current',JSON.stringify(S));$('saveStatus').textContent='Saved on this device'}catch{$('saveStatus').textContent='Storage full — export project'}},350)}
function checkpoint(){undoStack.push(clone(S));if(undoStack.length>50)undoStack.shift();redoStack=[];updateUndo()}
function undo(){if(!undoStack.length)return;redoStack.push(clone(S));S=undoStack.pop();selected=null;inspectorOpen=false;closeDrawer();refresh()}
function redo(){if(!redoStack.length)return;undoStack.push(clone(S));S=redoStack.pop();selected=null;inspectorOpen=false;closeDrawer();refresh()}
function updateUndo(){$('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length}
function mutate(fn){checkpoint();fn();refresh()}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function fileRead(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
function img(src){if(!src)return null;if(!imgCache.has(src)){let i=new Image();i.onload=()=>render();i.src=src;imgCache.set(src,i)}let i=imgCache.get(src);return i.complete&&i.naturalWidth?i:null}
async function loadFonts(){for(let f of S.fonts){if(![...document.fonts].some(x=>x.family===f.family)){try{let ff=new FontFace(f.family,'url('+f.data+')');await ff.load();document.fonts.add(ff)}catch{}}}render()}
loadFonts();
let farumaStatus='loading';
async function prepareFaruma(){
 try{
  await document.fonts.load('400 18px "Faruma (uploaded)"','ދިވެހި');
  await Promise.allSettled([document.fonts.load('400 18px Faruma','ދިވެހި'),document.fonts.load('400 18px "Faruma Local"','ދިވެހި')]);
  farumaStatus=[...document.fonts].some(f=>['Faruma','Faruma Local','Faruma (uploaded)'].includes(f.family.replace(/["']/g,''))&&f.status==='loaded')?'ready':'fallback';
 }catch{farumaStatus='fallback'}
 render();updateBatchCount();
}
const remoteFont=$('farumaStylesheet');
remoteFont?.addEventListener('load',()=>{remoteFont.media='all';prepareFaruma()});remoteFont?.addEventListener('error',prepareFaruma);
prepareFaruma();
Promise.all([document.fonts.load('700 18px "Noto Sans Thaana"','ދިވެހި'),document.fonts.load('400 18px "Noto Sans Thaana"','ދިވެހި'),document.fonts.load('700 18px "Noto Sans Arabic"','عربي'),document.fonts.load('400 18px "Noto Sans Arabic"','عربي')]).then(()=>render()).catch(()=>{});
function background(ctx,g,state=S){withArtworkTransform(ctx,g,backgroundPlan(state),()=>drawBackground(ctx,g,state))}
function drawBackground(ctx,g,state){const {totalW:w,totalH:h}=g;ctx.fillStyle=state.color;ctx.fillRect(0,0,w,h);
 if(paintKitBackground(ctx,g,state))return;
 if(state.background==='watercolor'){const c=texture('sky');ctx.drawImage(c,...coverRect(w,h,c.width,c.height))}
 if(state.background==='custom'&&state.bgImage){const i=img(state.bgImage);if(i){const rect=coverRect(w,h,i.naturalWidth,i.naturalHeight,(state.bgZoom||100)/100,(state.bgX??50)/100,(state.bgY??50)/100);
  ctx.drawImage(i,...rect)}}
 if(state.background==='ocean'){let grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#082d4b');grad.addColorStop(.45,'#0d5674');grad.addColorStop(.74,'#258b9d');grad.addColorStop(1,'#a9e0cf');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(0,h*(.54+i*.11));ctx.bezierCurveTo(w*.29,h*(.80+i*.10),w*.56,h*(.22+i*.1),w,h*(.56+i*.08));ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fillStyle=['#043d5d22','#b8ead21c','#e1fff214'][i%3];ctx.fill()}let r=ctx.createRadialGradient(w*.83,h*.8,0,w*.83,h*.8,w*.48);r.addColorStop(0,'#a5f4d055');r.addColorStop(1,'#ffffff00');ctx.fillStyle=r;ctx.fillRect(0,0,w,h)}
 if(state.background==='editorial'){ctx.fillStyle='#f2ede4';ctx.fillRect(0,0,w,h);ctx.fillStyle='#18384c';ctx.beginPath();ctx.moveTo(0,h*.85);ctx.lineTo(w,h*.27);ctx.lineTo(w,h*.43);ctx.lineTo(0,h);ctx.fill();ctx.fillStyle='#c7a478';ctx.beginPath();ctx.moveTo(0,h*.73);ctx.lineTo(w,h*.15);ctx.lineTo(w,h*.18);ctx.lineTo(0,h*.76);ctx.fill()}
 if(state.background==='bloom'){let grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#f3e4e2');grad.addColorStop(1,'#a69cc9');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(w*(.08+i*.133),h*(i%2?.52:.12),h*.23,0,Math.PI*2);ctx.fillStyle=['#fff5','#8571a322','#ffd7d455'][i%3];ctx.fill()}}
}
function boxFor(l,g){let r=g.regions[l.region]||g.regions.wrap;return [r[0]+l.x*r[2],r[1]+l.y*r[3],l.w*r[2],l.h*r[3]]}
function round(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function tornPaperPath(ctx,w,h,roughness=.7,offset=0){
 const [top,bottom]=tornEdges(73,72),edge=Math.min(w*.05,h*.18)*roughness;
 ctx.beginPath();top.forEach(([x,y],i)=>{const py=y*edge+offset;if(!i)ctx.moveTo(x*w,py);else ctx.lineTo(x*w,py)});
 [...bottom].reverse().forEach(([x,y])=>ctx.lineTo(x*w,h-y*edge+offset));ctx.closePath();
}
function drawTornPaper(ctx,l,w,h){
 let amount=l.roughness??.72;ctx.save();
 tornPaperPath(ctx,w,h,amount,Math.min(h*.05,1.3));ctx.fillStyle='#28435733';ctx.fill();
 tornPaperPath(ctx,w,h,amount);ctx.fillStyle=l.color;ctx.fill();ctx.clip();
 ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha*=.55;ctx.drawImage(texture('paper'),0,0,w,h);ctx.restore();
 ctx.restore();
}
function drawLayer(ctx,l,g){const [x,y,w,h]=boxFor(l,g);if(w<=0||h<=0)return;ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate((l.rotation||0)*Math.PI/180);ctx.translate(-w/2,-h/2);ctx.globalAlpha=l.opacity??1;
 if(l.type==='shape'){ctx.fillStyle=l.color;if(l.shape==='torn'){drawTornPaper(ctx,l,w,h)}else if(l.shape==='circle'){ctx.beginPath();ctx.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);ctx.fill()}else if(l.shape==='round'){round(ctx,0,0,w,h,Math.min(w,h)*.13);ctx.fill()}else ctx.fillRect(0,0,w,h)}
 if(l.type==='image'){const i=img(l.src);if(i)paintImageFrame(ctx,i,w,h,l)}
 if(l.type==='text'){const r=g.regions[l.region]||g.regions.wrap;paintTextWithEffects(ctx,l,w,h,target=>drawTextGlyphs(target,l,r,w,h))}
 ctx.restore();
}
function drawTextGlyphs(ctx,l,r,w,h){let f=Math.max(.2,(l.size||.05)*r[3]);const fontName=(l.font||'Arial').replace(/"/g,'');const fontStack=fontName==='Faruma'?'"Faruma (uploaded)", "Faruma", "Faruma Local", "Noto Sans Thaana", "Noto Sans Arabic", sans-serif':fontName==='Times New Roman'?'"Times New Roman", Times, "Liberation Serif", "Noto Sans Thaana", "Noto Sans Arabic", serif':'"'+fontName+'", "Noto Sans Thaana", "Noto Sans Arabic", sans-serif';const setFont=()=>ctx.font=(l.italic?'italic ':'')+(l.weight||'400')+' '+f+'px '+fontStack;setFont();ctx.textBaseline='top';ctx.textAlign=l.align||'left';ctx.direction=l.direction==='rtl'?'rtl':l.direction==='ltr'?'ltr':'inherit';ctx.fillStyle=l.color;let track=(Number(l.tracking)||0)*f,rtl=/[\u0780-\u07bf\u0600-\u06ff]/.test(l.text||'');if('letterSpacing' in ctx)ctx.letterSpacing=(rtl?0:track)+'px';
 if(l.role==='subject'){
 const title=(l.text||'').replace(/\s+/g,' ').trim();
 // No clipping rectangle or maxWidth compression for shaped subject text.
 // Real extent includes Faruma's marks even in an unusually shallow text box.
 const result=fitSubjectText(ctx,title,w,h,f,size=>{f=size;track=(Number(l.tracking)||0)*f;setFont();if('letterSpacing' in ctx)ctx.letterSpacing=(rtl?0:track)+'px'},l.align||'center');
 ctx.fillText(title,result.x,result.baseline);
 if(l.underline&&title){const y=Math.min(h-.12,result.baseline+result.bounds.descent+f*.06);ctx.fillRect(result.x+result.bounds.left,y,result.bounds.width,Math.max(.1,f*.045))}
 return;
 }
 const fallback=track!==0&&!rtl&&!('letterSpacing' in ctx),measure=t=>ctx.measureText(t).width+(fallback?Math.max(0,[...t].length-1)*track:0);
 let lines=[];for(let para of (l.text||'').split('\n')){let current='';for(let word of para.split(/\s+/)){let test=(current?current+' ':'')+word;if(current&&measure(test)>w){lines.push(current);current=word}else current=test}lines.push(current)}let pos=l.align==='center'?w/2:l.align==='right'?w:0;ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();lines.forEach((line,i)=>{let y=i*f*(Number(l.lineSpacing)||1.18);if(l.underline&&line&&y+f*1.04<=h){const len=Math.min(w,measure(line)),left=l.align==='center'?pos-len/2:l.align==='right'?pos-len:pos;ctx.fillRect(left,y+f*1.04,len,Math.max(.1,f*.045))}
 if(!fallback){ctx.fillText(line,pos,y,w);return}let len=measure(line),ratio=Math.min(1,w/Math.max(1,len)),x=l.align==='center'?pos-len*ratio/2:l.align==='right'?pos-len*ratio:pos;ctx.save();ctx.translate(x,y);ctx.scale(ratio,1);ctx.textAlign='left';let advance=0;for(const ch of [...line]){ctx.fillText(ch,advance,0);advance+=ctx.measureText(ch).width+track}ctx.restore()})
}
function drawArtworkLayer(ctx,l,g,state=S){const plan=layerRenderPlan(state,l,g);withArtworkTransform(ctx,g,plan,()=>drawLayer(ctx,l,plan.geometry))}
function drawDesign(ctx,g,state=S){ctx.save();ctx.beginPath();ctx.rect(0,0,g.totalW,g.totalH);ctx.clip();background(ctx,g,state);for(let l of state.layers)drawArtworkLayer(ctx,l,g,state);ctx.restore()}
function drawGuides(ctx,g,labels=false,state=S){let {b,f,w,h,sp,cutW,cutH,totalW,totalH}=g;ctx.save();ctx.lineWidth=.45;ctx.strokeStyle='#ec654f';ctx.setLineDash([]);ctx.strokeRect(b,b,cutW,cutH);if(state.mode==='cover'){if(labels){ctx.fillStyle='#ffffff33';ctx.fillRect(b,b,cutW,f);ctx.fillRect(b,b+f+h,cutW,f);ctx.fillRect(b,b+f,f,h);ctx.fillRect(b+f+2*w+sp,b+f,f,h)}ctx.strokeStyle='#4cc6e4';ctx.setLineDash([3,2]);let line=(x,y,x2,y2)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()};[b+f,b+f+w,b+f+w+sp,b+f+2*w+sp].forEach(x=>line(x,b,x,b+cutH));[b+f,b+f+h].forEach(y=>line(b,y,b+cutW,y));
 // Optional corner relief cuts from cut corners to fold intersections
 ctx.strokeStyle='#ef795d';ctx.setLineDash([1.5,1.5]);if(f>0){line(b,b,b+f,b+f);line(b+cutW,b,b+cutW-f,b+f);line(b,b+cutH,b+f,b+cutH-f);line(b+cutW,b+cutH,b+cutW-f,b+cutH-f)}
 if(labels){ctx.setLineDash([]);const label=(text,x,y)=>{ctx.font='bold '+Math.max(3,Math.min(5,h*.023))+'px Arial';ctx.textAlign='center';let wid=ctx.measureText(text).width+6;ctx.fillStyle='#122f42dc';round(ctx,x-wid/2,y-3,wid,7,2);ctx.fill();ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(text,x,y+.5)};label('BACK',g.regions.back[0]+w/2,b+f+h/2);label('FRONT',g.regions.front[0]+w/2,b+f+h/2);if(f>=8){label('FOLD '+lengthLabel(f),b+cutW/2,b+f/2);label('FOLD '+lengthLabel(f),b+cutW/2,b+cutH-f/2)}}}
 ctx.restore()}
function canvasScale(canvas,w,h,scale){canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));const ctx=canvas.getContext('2d');ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);return ctx}
function mobileLayout(){return matchMedia('(max-width:900px)').matches}
const TOOL_TITLES={setup:['Book size','Choose a size and print paper'],text:['Text','Edit the words on your design'],elements:['Images','Add, replace or edit artwork'],templates:['Styles','Browse templates, colors and shapes'],layers:['Layers','Arrange and lock elements']};
function setDrawer(name){
 drawer=name;const app=document.querySelector('.app');
 if(name==='inspector')inspectorOpen=true;else if(name)inspectorOpen=false;
 app.classList.toggle('inspector-open',inspectorOpen);
 app.classList.toggle('drawer-left',!!name&&name!=='inspector');app.classList.toggle('drawer-right',name==='inspector');
 document.querySelectorAll('[data-dock]').forEach(b=>b.classList.toggle('active',b.dataset.dock===name));
}
function closeDrawer(){setDrawer(null)}
function regionForNew(){return S.mode==='tag'?'tag':focusSurface==='back'?'back':focusSurface==='spine'&&S.spine>0?'spine':'front'}
function showLayer(l){if(S.mode==='cover'&&focusSurface!=='wrap')focusSurface=l.region;view='design'}
function openTool(name){
 tab=name;inspectorOpen=false;focusMode=false;document.querySelector('.app').classList.remove('focus-mode');
 renderLeft();render();if(mobileLayout())setDrawer(name);else closeDrawer();
}
function openInspector(focusText=false){
 inspectorOpen=true;focusMode=false;document.querySelector('.app').classList.remove('focus-mode');
 renderInspector();render();if(mobileLayout())setDrawer('inspector');
 if(focusText){const el=$('l-text');if(el){el.focus();el.select()}}
}
function renderEditorControls(g,p){
 const l=S.layers.find(x=>x.id===selected),isDesign=view==='design',app=document.querySelector('.app');
 $('editbar').hidden=!isDesign||S.mode!=='cover';$('panelSwitch').hidden=S.mode!=='cover';$('selectionBar').hidden=!isDesign;
 $('quickAdd').hidden=!!l;$('selectionTools').hidden=!l;
 app.classList.toggle('inspector-open',inspectorOpen);app.classList.toggle('has-selection',!!l);document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab&&!inspectorOpen));
 $('paperChipText').textContent=p.name+' · '+(p.orientation||'Custom');$('printDetailsButton').classList.toggle('paper-warning',!p.fit);
 $('printDetailsButton').setAttribute('aria-pressed',String(inspectorOpen&&!l));
 document.querySelectorAll('[data-focus]').forEach(b=>{b.classList.toggle('active',b.dataset.focus===focusSurface);b.setAttribute('aria-pressed',String(b.dataset.focus===focusSurface));b.disabled=b.dataset.focus==='spine'&&!g.sp});
 if(l){let box=boxFor(l,g);$('selectionName').textContent=(isLocked(l)?'Locked · ':'')+(l.type==='image'?'Image':l.type==='text'?'Text':'Shape')+' · '+dimensionsLabel(box[2],box[3]);$('editLabel').textContent=isLocked(l)?'Unlock / edit':l.type==='text'?'Edit text':l.type==='image'?'Edit image':'Edit shape'}
 $('quickDuplicate').disabled=$('quickDelete').disabled=isLocked(l);
 $('quickLock').title=isLocked(l)?'Unlock element':'Lock element';$('quickLock').setAttribute('aria-label',$('quickLock').title);$('quickLock').setAttribute('aria-pressed',String(isLocked(l)));
 $('dockInspector').textContent=l?'Edit':'Details';$('workspaceSubtitle').textContent=dimensionsLabel(S.w,S.h)+(S.mode==='cover'?' closed':' label');
 document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-pressed',String(b.dataset.view===view));b.disabled=S.mode==='tag'&&b.dataset.view==='three'});
}
function drawSelection(ctx,l,g,cssScale,outlineOnly=false){
 const box=boxFor(l,g),[x,y,w,h]=box;
 if(w<=0||h<=0)return;
 ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate((l.rotation||0)*Math.PI/180);
 ctx.lineWidth=2/Math.max(cssScale,.05);ctx.strokeStyle='#fff';ctx.strokeRect(-w/2,-h/2,w,h);
 ctx.lineWidth=1.5/Math.max(cssScale,.05);ctx.setLineDash([5/cssScale,3/cssScale]);ctx.strokeStyle='#7655cf';ctx.strokeRect(-w/2,-h/2,w,h);ctx.restore();
 if(isLocked(l)||outlineOnly)return;
 const half=(mobileLayout()?7:5.5)/Math.max(cssScale,.05);for(const pt of handlePoints(box,l.rotation||0)){ctx.save();ctx.fillStyle='#fff';ctx.strokeStyle='#7655cf';ctx.lineWidth=1.5/Math.max(cssScale,.05);ctx.fillRect(pt.x-half,pt.y-half,half*2,half*2);ctx.strokeRect(pt.x-half,pt.y-half,half*2,half*2);ctx.restore()}
}
function drawSnapGuides(ctx,g){
 if(!drag?.snap||drag.mode!=='move'||!drag.moved)return;const snap=drag.snap;
 ctx.save();ctx.strokeStyle='#ff65c4';ctx.lineWidth=1.2/Math.max(canvasCssScale,.05);ctx.setLineDash([4/canvasCssScale,3/canvasCssScale]);
 if(snap.x!==null){const x=drag.plan.flip?g.totalW-snap.x:snap.x+(drag.plan.offset||0);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,g.totalH);ctx.stroke()}
 if(snap.y!==null){ctx.beginPath();ctx.moveTo(0,snap.y);ctx.lineTo(g.totalW,snap.y);ctx.stroke()}
 ctx.restore();
}
function render(){
 const g=geometry(S),p=paperPlan(S,g),canvas=$('art');
 if(S.mode==='cover'&&focusSurface==='spine'&&!g.sp)focusSurface='front';
 renderEditorControls(g,p);
 $('workTitle').textContent=S.mode==='tag'?'Name tag':'Book cover';$('dimensions').textContent=dimensionsLabel(g.cutW,g.cutH);$('showGuides').checked=guides;
 $('canvasArea').hidden=view==='three';$('threeArea').hidden=view!=='three';
 if(view==='three'){render3D(g);return}
 const sheet=view==='guide'&&p.fit;
 const cropped=view==='design'&&S.mode==='cover'&&focusSurface!=='wrap'&&g.regions[focusSurface];
 canvasCrop=sheet?[0,0,p.pw,p.ph]:cropped?[...g.regions[focusSurface]]:[0,0,g.totalW,g.totalH];
 const [ox,oy,dw,dh]=canvasCrop;
 $('surfaceLabel').textContent=view==='guide'?'CUT & FOLD REFERENCE':S.mode==='tag'?'SINGLE LABEL':cropped?focusSurface.toUpperCase()+' PANEL':'FULL WRAP';
 $('artSize').textContent=sheet?p.name+' · '+p.orientation+' · '+dimensionsLabel(p.pw,p.ph):dimensionsLabel(dw,dh)+(cropped?'':' (incl. bleed)');
 const pad=mobileLayout()?22:40,maxW=Math.max(80,$('workspace').clientWidth-pad),maxH=Math.max(38,$('workspace').clientHeight-(mobileLayout()&&drawer?24:mobileLayout()?66:76));
 const fit=Math.min(maxW/dw,maxH/dh),cssScale=fit*zoom;canvasCssScale=cssScale;
 canvas.style.width=dw*cssScale+'px';canvas.style.height=dh*cssScale+'px';
 const sc=Math.min(cssScale*Math.min(2,devicePixelRatio||1),4500/Math.max(dw,dh));
 const ctx=canvasScale(canvas,dw,dh,sc);canvas.dataset.w=dw;canvas.dataset.h=dh;
 if(sheet)drawSheet(ctx,g,p,'reference',S.mode==='tag'?S.tagCount:1);
 else{ctx.save();ctx.translate(-ox,-oy);drawDesign(ctx,g);if(guides||view==='guide')drawGuides(ctx,g,view==='guide');if(view==='design'){const l=S.layers.find(x=>x.id===selected);if(l){const plan=layerRenderPlan(S,l,g);withArtworkTransform(ctx,g,plan,()=>drawSelection(ctx,l,plan.geometry,cssScale))}drawSnapGuides(ctx,g)}ctx.restore()}
 $('underCanvas').innerHTML=view==='guide'?'<span class="legend"><i></i> Cut line</span>'+(S.mode==='cover'?'<span class="legend fold"><i></i> Fold line</span>':'')+'<span>Reference only · lines do not appear on print artwork</span>':cropped?'<span>Editing '+focusSurface+' only · Export includes full wrap</span>':guides?'<span class="legend"><i></i> Cut line</span>'+(S.mode==='cover'?'<span class="legend fold"><i></i> Fold line</span>':''):'<span>Tap text or an image to edit · drag handles to resize</span>';
}
function drawSheet(ctx,g,p,mode='clean',limit=Infinity,state=S){
 ctx.fillStyle='#fff';ctx.fillRect(0,0,p.pw,p.ph);
 const tiles=sheetTiles(g,p,limit);
 for(const tile of tiles){ctx.save();ctx.translate(tile.x,tile.y);drawDesign(ctx,g,state);ctx.restore()}
 for(const tile of tiles){
  ctx.save();ctx.translate(tile.x,tile.y);
  if(mode==='reference')drawGuides(ctx,g,true,state);
  else if(mode==='minimal')drawPrintMarks(ctx,g,tile.space);
  ctx.restore();
 }
 if(mode==='reference'){ctx.save();ctx.strokeStyle='#a0aab0';ctx.lineWidth=.2;ctx.setLineDash([2,2]);ctx.strokeRect(p.margin,p.margin,p.pw-p.margin*2,p.ph-p.margin*2);ctx.restore()}
}
function render3D(g){if(S.mode==='tag'){view='design';refresh();return}const maxH=Math.min(385,$('workspace').clientHeight*.70),q=Math.min(maxH/g.h,280/g.w),bw=g.w*q,bh=g.h*q,bs=Math.max(2,g.sp*q);let b=$('book');b.classList.toggle('right-bound',S.binding==='right');b.style.width=bw+'px';b.style.height=bh+'px';b.style.setProperty('--bw',bw+'px');b.style.setProperty('--bh',bh+'px');b.style.setProperty('--bs',bs+'px');let off=document.createElement('canvas'),ct=canvasScale(off,g.totalW,g.totalH,3);drawDesign(ct,g);for(let k of ['front','back','spine']){let r=g.regions[k],c=$(k);c.width=Math.max(1,Math.round(r[2]*3));c.height=Math.max(1,Math.round(r[3]*3));let cc=c.getContext('2d');if(r[2]>0)cc.drawImage(off,r[0]*3,r[1]*3,r[2]*3,r[3]*3,0,0,c.width,c.height);else{cc.fillStyle=S.color;cc.fillRect(0,0,c.width,c.height)}}}
function option(v,t,sel){return '<option value="'+esc(v)+'" '+(String(v)===String(sel)?'selected':'')+'>'+esc(t)+'</option>'}
function field(label,key,value,type='number',attrs=''){return '<div class="field"><label for="f-'+key+'">'+label+'</label><input id="f-'+key+'" data-s="'+key+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></div>'}
function mmField(label,key,mm,min,max,step=.1){
 return '<div class="field"><label for="f-'+key+'">'+label+' ('+displayUnit+')</label><input id="f-'+key+'" data-s="'+key+'" data-mm="1" type="number" inputmode="decimal" min="'+toDisplay(min,displayUnit)+'" max="'+toDisplay(max,displayUnit)+'" step="'+toDisplay(step,displayUnit)+'" value="'+toDisplay(mm,displayUnit)+'"></div>';
}
function unitsControl(){return '<div class="units-control"><span>Measurements</span><div role="group" aria-label="Measurement units"><button data-unit="cm" aria-pressed="'+(displayUnit==='cm')+'" class="'+(displayUnit==='cm'?'active':'')+'">cm</button><button data-unit="mm" aria-pressed="'+(displayUnit==='mm')+'" class="'+(displayUnit==='mm'?'active':'')+'">mm</button></div></div>'}
function selectField(label,key,html){return '<div class="field"><label for="f-'+key+'">'+label+'</label><select id="f-'+key+'" data-s="'+key+'">'+html+'</select></div>'}
function card(key,title,body,open=true,summary=''){return '<details class="settings-card" data-section="'+key+'" '+((disclosures.has(key)?disclosures.get(key):open)?'open':'')+'><summary><span>'+title+'</span>'+(summary?'<small>'+esc(summary)+'</small>':'')+'</summary><div class="settings-body">'+body+'</div></details>'}
document.addEventListener('toggle',e=>{if(e.target.matches('details[data-section]'))disclosures.set(e.target.dataset.section,e.target.open)},true);
const COVER_PRESETS=['A5','F5 (Campap)','A4','B5','150 × 210 notebook','165 × 210 exercise book','170 × 220 notebook','180 × 240 notebook','200 × 250 notebook','210 × 280 notebook','150 × 150 square','240 × 170 landscape','A6','B6','A7','B7','Letter','Legal','B4','A3'];
const TAG_PRESETS=['70 × 30','90 × 40','60 × 25','50 × 20','60 × 30','80 × 30','100 × 50'];
const sizeName=k=>k==='F5 (Campap)'?'F5':/^\d+ × \d+/.test(k)?k.replace(/^(\d+) × (\d+)/,(_,w,h)=>toDisplay(Number(w),displayUnit)+' × '+toDisplay(Number(h),displayUnit)).replace(/ (notebook|exercise book)$/,''):k;
function sizeValues(k){return sizes[k]||TAG_PRESETS.includes(k)&&k.split('×').map(Number)||null}
function sizeCards(){const keys=S.mode==='cover'?COVER_PRESETS:TAG_PRESETS;
 return '<div class="size-grid">'+keys.map(k=>{const [w,h]=sizeValues(k);return '<button class="size-card '+(S.preset===k?'active':'')+'" data-size="'+esc(k)+'" aria-pressed="'+(S.preset===k)+'"><span class="size-icon"></span><strong>'+esc(sizeName(k))+'</strong><small>'+dimensionsLabel(w,h)+'</small></button>'}).join('')+'<button class="size-card custom '+(S.preset==='Custom'?'active':'')+'" id="customSize"><span class="size-icon"></span><strong>Custom</strong><small>Enter dimensions</small></button></div>';
}
function backgroundControls(){return '<div class="section background-controls"><h3>Background style</h3>'+selectField('Style','background',[['blank','Solid color'],['watercolor','Watercolor sky'],['ocean','Oceanic'],['editorial','Editorial'],['bloom','Soft gradient'],...kitThemes.map(t=>[t.id,t.name]),...(S.bgImage?[['custom','Uploaded image']]:[])].map(([k,n])=>option(k,n,S.background)).join(''))+(S.background==='custom'&&S.bgImage?'<div class="row">'+field('Zoom (%)','bgZoom',S.bgZoom||100,'number','min="100" max="400" step="5"')+field('Horizontal (%)','bgX',S.bgX??50,'number','min="0" max="100" step="5"')+'</div>'+field('Vertical (%)','bgY',S.bgY??50,'number','min="0" max="100" step="5"')+'<button class="block-button" id="clearBackground">Remove uploaded background</button>':field('Solid color','color',S.color,'color'))+'</div>'}
function textName(l,i){const role=PROFILE_FIELDS.find(x=>x[0]===l.role);if(role)return role[1];if(/student name/i.test(l.text))return 'Student name';if(/class.*student id/is.test(l.text))return 'Class & student details';if(/school (name|collection)/i.test(l.text))return 'School';return l.region==='back'?'Back text':l.region==='spine'?'Spine text':'Text '+(i+1)}
function textFields(){const ls=S.layers.filter(l=>l.type==='text'&&!subjectFields(S).includes(l));
 return '<div class="text-fields">'+ls.map((l,i)=>'<div class="text-field-card '+(isLocked(l)?'locked':'')+'"><div class="text-field-head"><label for="quick-text-'+esc(l.id)+'">'+esc(textName(l,i))+'</label><button data-layer="'+esc(l.id)+'" aria-label="Style '+esc(textName(l,i))+'">'+(isLocked(l)?'Locked':'Style ↗')+'</button></div><textarea id="quick-text-'+esc(l.id)+'" data-quick-text="'+esc(l.id)+'" dir="auto" rows="'+(l.text.includes('\n')?2:1)+'" '+(isLocked(l)?'disabled':'')+'>'+esc(l.text)+'</textarea></div>').join('')+'</div>'+(ls.length?'':'<p class="hint">No other text yet. Add a text box to your cover.</p>');
}
function layerName(l){return l.type==='text'?(l.text||'Empty text'):l.type==='image'?(l.name||'Image'):(l.shape||'Shape')}
function arrangeButtons(l){
 const available=layerOrderAvailability(S.layers,l?.id);
 return '<div class="arrange-actions" role="group" aria-label="Layer order">'+[['front','⇈','Bring to front'],['forward','↑','Bring forward'],['backward','↓','Send backward'],['back','⇊','Send to back']].map(([action,icon,label])=>'<button class="small-btn arrange-button" data-order="'+action+'" '+(available[action]?'':'disabled')+'><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join('')+'</div>';
}
function renderLayerPanel(){
 const l=S.layers.find(x=>x.id===selected),fields=new Set(subjectFields(S));
 return '<div class="layer-heading"><h3>'+S.layers.length+' elements</h3><span class="muted">'+S.layers.filter(isLocked).length+' locked</span></div><div class="arrange-card"><div class="arrange-heading"><h3>Arrange layers</h3><button id="layerEditSelected" class="small-btn" '+(l?'':'disabled')+'>Edit</button></div><p class="arrange-selected" aria-live="polite">'+(l?esc(layerName(l))+(isLocked(l)?' · Locked':''):'Select an element below')+'</p>'+arrangeButtons(l)+'</div><p class="hint">Drag a handle to reorder. The top layer appears in front.</p><div class="lock-actions"><button class="small-btn" id="lockArtwork">Lock artwork</button><button class="small-btn" id="unlockAll">Unlock all</button></div>'+(S.layers.length?'<div class="stack-edge">FRONT <span>Top of stack</span></div><div class="layer-list">'+[...S.layers].reverse().map(l=>'<div class="layer-row '+(l.id===selected?'selected-row':'')+'" data-layer-id="'+esc(l.id)+'"><button class="layer-grip" data-layer-grip="'+esc(l.id)+'" '+(isLocked(l)?'disabled':'')+' title="Drag to reorder" aria-label="Drag '+esc(layerName(l))+' to reorder"><svg viewBox="0 0 16 20" width="16" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="4" r="1.4"/><circle cx="11" cy="4" r="1.4"/><circle cx="5" cy="10" r="1.4"/><circle cx="11" cy="10" r="1.4"/><circle cx="5" cy="16" r="1.4"/><circle cx="11" cy="16" r="1.4"/></svg></button><button class="layer '+(l.id===selected?'active':'')+'" data-layer-select="'+esc(l.id)+'" aria-pressed="'+(l.id===selected)+'"><span class="layer-thumbnail">'+(l.type==='image'&&l.src?'<img src="'+esc(l.src)+'" alt="">':l.type==='text'?'T':'■')+'</span><span class="lname">'+esc(layerName(l))+(fields.has(l)?'<small class="subject-chip">Subject</small>':'')+'</span><small>'+esc(l.region)+'</small></button><button class="layer-lock '+(isLocked(l)?'locked':'')+'" data-toggle-lock="'+esc(l.id)+'" title="'+(isLocked(l)?'Unlock':'Lock')+' element" aria-label="'+(isLocked(l)?'Unlock':'Lock')+' '+esc(layerName(l))+'" aria-pressed="'+isLocked(l)+'">'+(isLocked(l)?'🔒':'🔓')+'</button></div>').join('')+'</div><div class="stack-edge">BACK <span>Bottom of stack</span></div>':'<p class="hint">Add text or an image to start designing.</p>')+'<div class="fixed-background"><span aria-hidden="true">▧</span><div><b>Background</b><small>Always behind all elements</small></div></div>';
}
function selectLayerForArrange(id){
 const l=S.layers.find(x=>x.id===id);if(!l)return;
 selected=id;showLayer(l);inspectorOpen=false;tab='layers';renderLeft();renderInspector();render();
}
function orderLayer(id,action,targetId){
 const next=reorderLayers(S.layers,id,action,targetId);
 if(next===S.layers)return false;
 const scroll=$('leftContent').scrollTop;
 mutate(()=>{S.layers=next;selected=id});
 if(tab==='layers'&&!inspectorOpen)$('leftContent').scrollTop=scroll;
 return true;
}
// Use a pointer-captured drag handle, so sorting also works on touch screens.
let layerSort=null;
function updateLayerDrop(y){
 if(!layerSort)return;
 const rows=[...$('leftContent').querySelectorAll('.layer-row')].filter(row=>row.dataset.layerId!==layerSort.id);
 for(const row of rows)row.classList.remove('drop-before','drop-after');
 if(!rows.length)return;
 const target=rows.find(row=>{const r=row.getBoundingClientRect();return y<r.top+r.height/2;});
 const row=target||rows[rows.length-1],action=target?'above':'below';
 row.classList.add(target?'drop-before':'drop-after');
 layerSort.targetId=row.dataset.layerId;layerSort.action=action;
}
function sortScroll(){
 if(!layerSort||!layerSort.moved)return;
 const panel=$('leftContent'),r=panel.getBoundingClientRect(),y=layerSort.y;
 const speed=y<r.top+42?-Math.min(15,(r.top+42-y)/3):y>r.bottom-42?Math.min(15,(y-r.bottom+42)/3):0;
 if(speed){panel.scrollTop+=speed;updateLayerDrop(y)}
 layerSort.raf=requestAnimationFrame(sortScroll);
}
$('leftContent').addEventListener('pointerdown',e=>{
 const grip=e.target.closest('[data-layer-grip]');
 if(!grip||grip.disabled||e.button>0||layerSort)return;
 e.preventDefault();const panel=$('leftContent');
 layerSort={id:grip.dataset.layerGrip,pointer:e.pointerId,startY:e.clientY,y:e.clientY,moved:false};
 panel.setPointerCapture(e.pointerId);
});
$('leftContent').addEventListener('pointermove',e=>{
 if(!layerSort||layerSort.pointer!==e.pointerId)return;
 e.preventDefault();layerSort.y=e.clientY;
 if(!layerSort.moved&&Math.abs(e.clientY-layerSort.startY)<5)return;
 if(!layerSort.moved){layerSort.moved=true;const source=[...$('leftContent').querySelectorAll('.layer-row')].find(row=>row.dataset.layerId===layerSort.id);source?.classList.add('sorting-source');$('leftContent').classList.add('sorting-active');sortScroll()}
 updateLayerDrop(e.clientY);
});
function finishLayerSort(e,commit){
 if(!layerSort||e.pointerId!==layerSort.pointer)return;
 const sort=layerSort,panel=$('leftContent');layerSort=null;cancelAnimationFrame(sort.raf);
 panel.classList.remove('sorting-active');panel.querySelectorAll('.sorting-source,.drop-before,.drop-after').forEach(row=>row.classList.remove('sorting-source','drop-before','drop-after'));
 if(panel.hasPointerCapture(e.pointerId))panel.releasePointerCapture(e.pointerId);
 if(commit){if(!sort.moved||!orderLayer(sort.id,sort.action,sort.targetId))selectLayerForArrange(sort.id)}
}
$('leftContent').addEventListener('pointerup',e=>finishLayerSort(e,true));
$('leftContent').addEventListener('pointercancel',e=>finishLayerSort(e,false));
$('leftContent').addEventListener('lostpointercapture',e=>finishLayerSort(e,false));
const templatePreviewCache=new Map();
function templateCards(){
 const list=filterTemplates(templateSearch,templateCategory,templateFavorites);
 return '<div class="gallery-meta"><span>'+list.length+' design'+(list.length===1?'':'s')+'</span><span>Tap to apply</span></div>'+(list.length?'<div class="template-grid gallery-grid">'+list.map(t=>'<article class="gallery-card '+(S.background===t.id?'active':'')+'"><button class="template gallery-template" data-template="'+esc(t.id)+'" aria-label="Use '+esc(t.name)+'"><canvas class="template-preview '+(S.mode==='tag'?'label-preview':'')+'" data-template-preview="'+esc(t.id)+'" aria-hidden="true"></canvas><strong>'+esc(t.name)+'</strong><small>'+esc(t.category)+'</small></button><button class="favorite-template '+(templateFavorites.includes(t.id)?'saved':'')+'" data-favorite-template="'+esc(t.id)+'" aria-pressed="'+templateFavorites.includes(t.id)+'" aria-label="'+(templateFavorites.includes(t.id)?'Remove from favorites: ':'Save favorite: ')+esc(t.name)+'">'+(templateFavorites.includes(t.id)?'♥':'♡')+'</button></article>').join('')+'</div>':'<div class="gallery-empty">No matching templates. Try another search or category.</div>');
}
function paintTemplatePreviews(){
 document.querySelectorAll('[data-template-preview]').forEach(canvas=>{
  const id=canvas.dataset.templatePreview,key=S.mode+':'+id;let cached=templatePreviewCache.get(key);
  if(!cached){const state=defaultState();state.mode=S.mode;state.subject='English';state.profile={school:'SCHOOL NAME',student:'STUDENT NAME',studentId:'STUDENT ID',class:'4A'};if(S.mode==='tag')Object.assign(state,{w:70,h:30,spine:0,fold:0,bleed:1});makeTemplate(id,state.mode,state);initializeArtworkBindings(state);
   const g=geometry(state),region=g.regions[state.mode==='tag'?'tag':'front'];cached=document.createElement('canvas');const sc=(state.mode==='tag'?240:260)/region[2];const c=canvasScale(cached,region[2],region[3],sc);c.translate(-region[0],-region[1]);drawDesign(c,g,state);templatePreviewCache.set(key,cached);
  }
  canvas.width=cached.width;canvas.height=cached.height;canvas.getContext('2d').drawImage(cached,0,0);
 });
}
function renderTemplateResults(){const results=$('templateResults');if(results){results.innerHTML=templateCards();paintTemplatePreviews()}}
function templateGallery(){
 return '<div class="gallery-header"><h3>Find your style</h3><input id="templateSearch" type="search" placeholder="Search designs, e.g. aviation" aria-label="Search templates" value="'+esc(templateSearch)+'"><div class="template-filters" role="group" aria-label="Template categories">'+['All','Favorites','Adventure','Nature','Academic','Minimal','Playful'].map(c=>'<button class="'+(templateCategory===c?'active':'')+'" data-template-category="'+c+'" aria-pressed="'+(templateCategory===c)+'">'+(c==='Favorites'?'♥ Favorites':c)+'</button>').join('')+'</div></div><div id="templateResults"></div><p class="hint">Templates replace your layout. Your size and linked student details are retained; Undo restores your previous design.</p>';
}
function colorReplacePanel(){
 const colors=designColors(S.layers);
 return colors.length?'<div class="section design-color-panel"><h3>Design colors</h3><p class="hint">Replace matching colors across unlocked text and shapes.</p><div class="design-palette">'+colors.map(c=>'<button class="palette-dot" data-palette-source="'+c+'" style="background:'+c+'" title="Select '+c+'" aria-label="Select '+c+'"></button>').join('')+'</div><div class="row"><div class="field"><label for="replaceFrom">From</label><select id="replaceFrom">'+colors.map(c=>option(c,c,colors[0])).join('')+'</select></div><div class="field"><label for="replaceTo">To</label><input id="replaceTo" type="color" value="#7655cf"></div></div><button class="block-button" id="replaceDesignColor">Replace matching colors <span>↻</span></button></div>':'';
}
function imageFrameTiles(){return '<div class="section"><h3>Upload into a frame</h3><div class="frame-tiles">'+frameShapes.slice(1).map(([id,name])=>'<button data-frame-upload="'+id+'" class="frame-tile"><span class="frame-sample '+id+'"></span><strong>'+esc(name)+'</strong></button>').join('')+'</div></div>'}
function renderLeft(){
 const title=TOOL_TITLES[tab]||TOOL_TITLES.text;
 $('drawerTitle').textContent=title[0];$('panelSubtitle').textContent=title[1];$('modeSwitch').hidden=tab!=='setup';
 document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab&&!inspectorOpen);b.setAttribute('aria-pressed',String(b.dataset.tab===tab&&!inspectorOpen))});
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===S.mode));let html='';
 if(tab==='setup'){
 const book=S.mode==='cover',p=paperPlan(S);
 const measurements='<div class="row">'+mmField('Width','w',S.w,10,1000)+mmField('Height','h',S.h,10,1000)+'</div>'+
 (book?'<div class="row">'+mmField('Spine','spine',S.spine,0,100)+mmField('Fold flap','fold',S.fold,0,100)+'</div>'+selectField('Binding','binding',option('left','Left-bound · English',S.binding||'left')+option('right','Right-bound · Dhivehi / Arabic',S.binding||'left')):field('Number of labels','tagCount',S.tagCount,'number','min="1" max="200"'));
 const printControls=selectField('Paper size','paper',['Auto',...Object.keys(papers)].map(k=>option(k,k==='Auto'?'Auto recommend':k,S.paper)).join(''))+selectField('Orientation','orientation',option('auto','Auto best fit',S.orientation||'auto')+option('landscape','Landscape (wide)',S.orientation||'auto')+option('portrait','Portrait (tall)',S.orientation||'auto'))+'<div class="row">'+mmField('Bleed','bleed',S.bleed,0,20)+mmField('Printer margin','margin',S.margin,0,40)+'</div>'+(book?'':mmField('Label spacing','gap',S.gap,0,30));
 html=unitsControl()+'<div class="paper-result '+(!p.fit?'warn-result':'')+'"><div class="paper-icon '+(p.orientation==='Landscape'?'wide':'tall')+'"></div><div><strong>'+esc(p.name)+' · '+esc(p.orientation)+'</strong><small>'+dimensionsLabel(p.pw,p.ph)+' · '+(p.fit?'Fits your design':'Paper too small')+'</small></div></div><div class="panel-title"><h3>'+ (book?'Standard book sizes':'Label sizes')+'</h3></div>'+sizeCards()+'<p class="hint">'+(book?'Standard sizes use your current spine ('+lengthLabel(S.spine)+') and fold ('+lengthLabel(S.fold)+'). Measure your closed book if it differs.':'Choose a standard label or enter your own dimensions.')+'</p>'+card('measurements','Custom measurements',measurements,false,dimensionsLabel(S.w,S.h))+card('print-settings','Print settings',printControls,false,p.name+' · '+p.orientation)+'<button class="block-button" id="viewPrintDetails">Print instructions <span>›</span></button>';
 }
 if(tab==='text')html='<button class="action-card" id="addText"><span class="action-icon">T</span><span><strong>Add text</strong><small>Place a new text box on your cover</small></span><span class="action-arrow">＋</span></button>'+subjectControl()+'<div class="panel-title"><h3>Cover text</h3><button class="small-btn" id="addFont">＋ Font</button></div>'+textFields();
 if(tab==='templates')html=templateGallery()+colorReplacePanel()+'<div class="section"><h3>Shapes</h3><div class="add-grid">'+[['addRect','▭','Rectangle'],['addCircle','◯','Ellipse'],['addTorn','≋','Torn paper']].map(([id,icon,name])=>'<button id="'+id+'" class="add-tile"><span>'+icon+'</span><strong>'+name+'</strong></button>').join('')+'</div></div>'+backgroundControls();
 if(tab==='elements'){const images=S.layers.filter(l=>l.type==='image');html='<button class="action-card" id="addImage"><span class="action-icon">＋</span><span><strong>Upload an image</strong><small>Add a photo, logo or illustration</small></span><span class="action-arrow">›</span></button><button class="action-card neutral" id="uploadBackground"><span class="action-icon">▧</span><span><strong>Full-wrap background</strong><small>One continuous image behind everything</small></span><span class="action-arrow">›</span></button>'+imageFrameTiles()+'<div class="section"><h3>Images in this design</h3>'+ (images.length?'<div class="media-grid">'+images.map(l=>'<button class="media-card '+(l.id===selected?'active':'')+'" data-layer="'+esc(l.id)+'"><img src="'+esc(l.src)+'" alt=""><strong>'+esc(l.name||'Image')+'</strong><small>'+esc(l.region)+(isLocked(l)?' · Locked':'')+'</small></button>').join('')+'</div>':'<p class="hint">Add your first image. You can move it and resize it using the corner handles.</p>')+'</div>'+backgroundControls();}
 if(tab==='layers')html=renderLayerPanel();
 $('leftContent').innerHTML=html;if(tab==='templates')renderTemplateResults();
}
function lf(label,key,value,type='number',attrs=''){return '<div class="field"><label for="l-'+key+'">'+label+'</label><input id="l-'+key+'" data-l="'+key+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></div>'}
function layerMMField(label,key,mm,min,max,step=.1){return '<div class="field"><label for="l-'+key+'">'+label+' ('+displayUnit+')</label><input id="l-'+key+'" data-l="'+key+'" data-mm="1" type="number" inputmode="decimal" min="'+toDisplay(min,displayUnit)+'" max="'+toDisplay(max,displayUnit)+'" step="'+toDisplay(step,displayUnit)+'" value="'+toDisplay(mm,displayUnit)+'"></div>'}
function ls(label,key,vals,current){return '<div class="field"><label for="l-'+key+'">'+label+'</label><select id="l-'+key+'" data-l="'+key+'">'+vals.map(x=>option(Array.isArray(x)?x[0]:x,Array.isArray(x)?x[1]:x,current)).join('')+'</select></div>'}
function nice(n){return Number(n.toFixed(2))}
function printDetails(g,p){let sheets=p.fit?(S.mode==='tag'?Math.ceil(S.tagCount/p.count):1):0;let appliedW=p.fit?(p.pw-p.cols*g.totalW-(p.cols-1)*p.gap)/2:0,appliedH=p.fit?(p.ph-p.rows*g.totalH-(p.rows-1)*p.gap)/2:0;
return '<div class="print-spec"><div class="paper-orientation"><div class="paper-icon '+(p.orientation==='Landscape'?'wide':'tall')+'"></div><div><b>'+esc(p.name)+' · '+esc(p.orientation||'Custom')+'</b><small>'+lengthLabel(p.pw)+' wide × '+lengthLabel(p.ph)+' high</small></div></div><dl><dt>Print scale</dt><dd>100% / Actual size</dd><dt>Print sides</dt><dd>Single-sided</dd><dt>Sheets</dt><dd>'+(p.fit?sheets:'Does not fit')+'</dd><dt>Artwork incl. bleed</dt><dd>'+dimensionsLabel(g.totalW,g.totalH)+'</dd><dt>Trim dimensions</dt><dd>'+dimensionsLabel(g.cutW,g.cutH)+'</dd>'+(S.mode==='cover'?'<dt>Book closed</dt><dd>'+dimensionsLabel(g.w,g.h)+'</dd><dt>Spine thickness</dt><dd>'+lengthLabel(g.sp)+'</dd><dt>Fold each edge</dt><dd>'+lengthLabel(g.f)+'</dd>':'<dt>Labels per sheet</dt><dd>'+p.count+'</dd>')+'<dt>Trim bleed</dt><dd>'+lengthLabel(g.b)+' per edge</dd>'+(p.fit?'<dt>Paper clearance (left/right)</dt><dd>'+lengthLabel(appliedW)+' each</dd><dt>Paper clearance (top/bottom)</dt><dd>'+lengthLabel(appliedH)+' each</dd>':'')+'</dl><p class="hint">Select the paper size and orientation shown above in your printer dialog. Disable Fit to page and double-sided printing. Measure the printed trim dimensions before cutting.</p></div>'}
function effectRange(key,label,value,min,max,step,unit){
 const id='effect-'+key;
 return '<div class="effect-range"><div class="effect-label"><label for="'+id+'">'+label+'</label><output for="'+id+'">'+nice(value)+unit+'</output></div><input id="'+id+'" type="range" data-live-effect="'+key+'" data-unit="'+esc(unit)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></div>';
}
function textEffectsPanel(l){
 const e=textEffectSettings(l),textureName=TEXTURES.find(t=>t[0]===e.textureType)[1],summary=[e.shadowEnabled?'Shadow':'',e.textureType!=='none'?textureName:''].filter(Boolean).join(' · ')||'None';
 const shadow='<label class="effect-toggle"><span><strong>Drop shadow</strong><small>Add depth behind the letters</small></span><input id="effect-shadowEnabled" type="checkbox" data-effect="shadowEnabled" '+(e.shadowEnabled?'checked':'')+'></label>'+
 (e.shadowEnabled?'<div class="effect-controls"><div class="field effect-color"><label for="effect-shadowColor">Shadow color</label><input id="effect-shadowColor" type="color" data-live-effect="shadowColor" value="'+esc(e.shadowColor)+'"></div>'+
 effectRange('shadowOpacity','Opacity',e.shadowOpacity,0,100,1,'%')+
 effectRange('shadowBlur','Blur',e.shadowBlur,0,6,.1,' mm')+
 effectRange('shadowX','Horizontal offset',e.shadowX,-6,6,.1,' mm')+
 effectRange('shadowY','Vertical offset',e.shadowY,-6,6,.1,' mm')+'</div>':'');
 const texture='<div class="effect-texture"><label for="effect-textureType">Texture finish</label><select id="effect-textureType" data-effect="textureType">'+TEXTURES.map(([key,name])=>option(key,name,e.textureType)).join('')+'</select>'+
 (e.textureType!=='none'?'<div class="effect-controls">'+effectRange('textureAmount','Intensity',e.textureAmount,0,100,1,'%')+effectRange('textureScale','Texture size',e.textureScale,30,250,5,'%')+'</div>':'')+'</div>';
 return card('text-effects','Text effects',shadow+texture+(e.shadowEnabled||e.textureType!=='none'?'<button class="small-btn effect-reset" id="resetTextEffects">Reset effects</button>':''),true,summary);
}
function imageCropPanel(l){
 const e=imageSettings(l);
 return card('image-crop','Crop & frame','<p class="hint crop-hint">Choose Fill frame, then zoom and reposition the photo inside its shape.</p>'+ls('Frame shape','imageFrame',frameShapes,e.frame)+ls('Image fit','fit',[['contain','Fit entire image'],['cover','Fill frame']],e.fit)+
 '<div class="effect-controls">'+effectRange('cropZoom','Zoom',e.zoom,100,400,1,'%').replace('data-live-effect','data-live-image')+effectRange('cropX','Horizontal crop',e.x,0,100,1,'%').replace('data-live-effect','data-live-image')+effectRange('cropY','Vertical crop',e.y,0,100,1,'%').replace('data-live-effect','data-live-image')+'</div>'+
 '<div class="row flip-controls"><button class="small-btn" data-image-flip="flipX" aria-pressed="'+e.flipX+'">↔ Flip horizontal</button><button class="small-btn" data-image-flip="flipY" aria-pressed="'+e.flipY+'">↕ Flip vertical</button></div><button class="block-button" id="resetImageCrop">Reset frame and crop <span>↻</span></button>',true,e.frame==='rectangle'?'Adjust image':frameShapes.find(t=>t[0]===e.frame)[1]);
}
function alignmentPanel(l){
 return card('alignment','Align to '+(S.mode==='tag'?'label':l.region==='wrap'?'full wrap':'panel'),'<div class="align-tools" role="group" aria-label="Align element">'+[['left','⇤','Left'],['hcenter','↔','Center'],['right','⇥','Right'],['top','⇡','Top'],['vcenter','↕','Middle'],['bottom','⇣','Bottom']].map(([id,icon,label])=>'<button class="small-btn" data-position-align="'+id+'"><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join('')+'</div><label class="aspect-check"><input data-snap-enabled type="checkbox" '+(snapEnabled?'checked':'')+'> Snap to edges, centers and other elements</label>',true);
}
function renderInspector(){
 const l=S.layers.find(x=>x.id===selected),g=geometry(S),p=paperPlan(S,g);$('clearSelection').hidden=!l;$('inspectorTitle').textContent=l?(l.type==='text'?'Edit text':l.type==='image'?'Edit image':'Edit shape'):'Print details';let html='';
 if(!l)html=printDetails(g,p)+'<h3>'+ (S.mode==='cover'?'How to wrap':'How to print labels')+'</h3><p class="hint">Print at Actual size / 100%. The reference shows the cuts and folds; print artwork has no lines through the cover or spine.</p><button class="block-button" id="viewGuide">View cut & fold reference <span>›</span></button>';
 else if(isLocked(l))html='<div class="locked-card"><strong>🔒 Element locked</strong><p class="hint">Unlock to move, resize or edit this element.</p><button class="primary wide-button" id="inspectorLock">Unlock element</button></div>';
 else{
 const box=boxFor(l,g),regionHeight=(g.regions[l.region]||g.regions.wrap)[3]||1,placement=ls('Place on','region',S.mode==='tag'?['tag','wrap']:[['front','Front'],['back','Back'],['spine','Spine'],['wrap','Full wrap']],l.region);
 if(l.type==='text'){
 const size=nice(l.size*regionHeight);
 html='<div class="text-style-presets" role="group" aria-label="Quick text styles"><button class="small-btn" data-text-style="heading"><b>Aa</b> Heading</button><button class="small-btn" data-text-style="body"><b>Aa</b> Body</button><button class="small-btn" data-text-style="label"><b>Aa</b> Label</button></div><div class="field"><label for="l-text">Text content</label><textarea class="inspector-text" id="l-text" data-l="text" dir="auto" rows="3">'+esc(l.text)+'</textarea></div>'+ls('Font','font',['Arial','Georgia','Verdana','Times New Roman','Courier New','Tahoma','Noto Sans Thaana','Noto Sans Arabic','Faruma',...S.fonts.map(f=>f.family)],l.font)+
 '<div class="field"><label for="textSizeRange">Text size (mm)</label><div class="font-size-control"><input type="range" id="textSizeRange" data-live-l="textSize" min=".5" max="'+Math.max(45,Math.ceil(size))+'" step=".5" value="'+size+'"><input id="l-textSize" aria-label="Font size in millimetres" data-l="textSize" type="number" min=".5" max="200" step=".5" value="'+size+'"></div></div>'+
 '<div class="row">'+ls('Weight','weight',[['300','Light'],['400','Regular'],['600','Semibold'],['700','Bold']],l.weight)+lf('Color','color',l.color,'color')+'</div><div class="swatch-row">'+['#ffffff','#171721','#202d45','#6c50c7','#b63237','#117c80','#ddb04a'].map((c,i)=>'<button data-layer-color="'+c+'" title="Text color '+c+'" aria-label="Text color '+c+'" class="'+(l.color===c?'active':'')+'" style="background:'+c+'"></button>').join('')+'</div>'+
 '<div class="align-row" role="group" aria-label="Text alignment">'+['left','center','right'].map(a=>'<button data-align="'+a+'" class="'+(l.align===a?'active':'')+'" aria-pressed="'+(l.align===a)+'">'+a[0].toUpperCase()+a.slice(1)+'</button>').join('')+'</div><div class="row text-format-options"><label class="aspect-check"><input data-l="italic" type="checkbox" '+(l.italic?'checked':'')+'> Italic</label><label class="aspect-check"><input data-l="underline" type="checkbox" '+(l.underline?'checked':'')+'> Underline</label></div>'+textEffectsPanel(l)+placement+
 card('typography','Advanced text',ls('Text direction','direction',[['auto','Auto'],['ltr','Left to right'],['rtl','Right to left']],l.direction)+'<div class="row">'+lf('Letter spacing (%)','tracking',Math.round((l.tracking||0)*100),'number','min="0" max="100" step="1"')+lf('Line spacing (%)','lineSpacing',Math.round((l.lineSpacing||1.18)*100),'number','min="80" max="250" step="5"')+'</div><button id="inspectorFont" class="block-button">Upload custom font <span>＋</span></button>',false)+'<button class="block-button" id="toggleSubjectField">'+(subjectFields(S).includes(l)?'Unlink subject field':'Use as subject field')+' <span>↗</span></button>';
 }
 if(l.type==='image')html='<div class="property-hero"><img src="'+esc(l.src)+'" alt=""><div><strong>'+esc(l.name||'Image')+'</strong><small>'+dimensionsLabel(box[2],box[3])+'</small></div></div><button class="action-card" id="replaceImage"><span class="action-icon">↻</span><span><strong>Replace image</strong><small>Keep its position and size</small></span></button><button class="block-button" id="removeBg">Remove background <span>✧</span></button><div class="field"><label for="tolerance">Removal strength</label><input id="tolerance" type="range" min="15" max="140" value="60"></div><p class="hint">Best for solid or uniform backgrounds.</p><div class="row">'+layerMMField('Width','widthMm',box[2],.5,3000)+layerMMField('Height','heightMm',box[3],.5,3000)+'</div><label class="aspect-check"><input id="imageRatio" data-l="aspect" type="checkbox" '+(l.aspect!==false?'checked':'')+'> Keep image proportions</label>' +placement+imageCropPanel(l)+'<button class="block-button" id="useAsBackground">Use as full-wrap background <span>›</span></button>';
 if(l.type==='shape')html=ls('Shape','shape',[['rectangle','Rectangle'],['round','Rounded'],['circle','Ellipse'],['torn','Torn paper']],l.shape)+lf('Fill','color',l.color,'color')+placement+(l.shape==='torn'?lf('Torn edge (%)','roughness',Math.round((l.roughness??.72)*100),'number','min="0" max="100" step="5"'):'');
 html+=card('position-'+l.type,'Position & size',(l.type==='image'?'':'<div class="row">'+layerMMField('Width','widthMm',box[2],.5,3000)+layerMMField('Height','heightMm',box[3],.5,3000)+'</div>')+'<div class="row">'+lf('X (%)','x',nice(l.x*100),'number','step=".5"')+lf('Y (%)','y',nice(l.y*100),'number','step=".5"')+'</div><div class="row">'+lf('Rotation °','rotation',l.rotation||0,'number','step="1"')+lf('Opacity %','opacity',Math.round((l.opacity??1)*100),'number','min="0" max="100"')+'</div>',l.type==='shape');
 html+=alignmentPanel(l)+'<div class="arrange-card"><h3>Layer order</h3>'+arrangeButtons(l)+'</div><div class="row" style="margin-top:8px"><button class="small-btn" id="inspectorLock">Lock</button><button class="small-btn" id="duplicate">Duplicate</button><button class="small-btn danger" id="deleteLayer">Delete</button></div>';
 }
 $('inspector').innerHTML=html;
 $('printSummary').innerHTML='<div class="label">Recommended paper</div><div class="paper">'+esc(p.name)+' <span class="pill '+(!p.fit?'warn':'')+'">'+(p.fit?'Fits':'Too small')+'</span></div><p class="muted">'+dimensionsLabel(p.pw,p.ph)+' · '+p.orientation+'</p><button class="primary" id="quickExport">Export print PDF</button>';
}
function refresh(){initializeArtworkBindings(S); $('projectName').value=S.name;document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.disabled=S.mode==='tag'&&b.dataset.view==='three'});renderLeft();renderInspector();render();updateUndo();persist()}
function switchView(v){view=v;closeDrawer();inspectorOpen=false;zoom=1;$('zoomLabel').textContent='Fit';refresh()}
function changeState(k,v){if(k==='subject'){if(v){setSubject(v);if(S.mode==='cover'&&focusSurface!=='wrap')focusSurface='front'}return}if(k==='binding'){changeBinding(S,v);return}if(k==='preset'){delete S.catalogBook;S.preset=v;if(sizes[v]){[S.w,S.h]=sizes[v]}else if(v.includes('×'))[S.w,S.h]=v.split('×').map(Number);return}if(k==='color'){S.color=v;S.background='blank';return}if(k==='bgZoom'||k==='bgX'||k==='bgY'){S[k]=num(v,k==='bgZoom'?100:0,k==='bgZoom'?400:100);return}if(['w','h','spine','fold','bleed','margin','tagCount','gap'].includes(k)){const bounds={w:[10,1000],h:[10,1000],spine:[0,100],fold:[0,100],bleed:[0,20],margin:[0,40],tagCount:[1,200],gap:[0,30]};S[k]=num(v,...bounds[k]);if(k==='tagCount')S[k]=Math.floor(S[k]);if(k==='w'||k==='h')S.preset='Custom'}else S[k]=v}
function updateTextLayer(l,value){l.text=value;const role=PROFILE_FIELDS.find(f=>f[0]===l.role);if(role){S.profile=S.profile||{};S.profile[l.role]=l.role==='class'?value.replace(/^CLASS:\s*/i,''):value}}
document.addEventListener('input',e=>{
 const el=e.target;if(el.id==='templateSearch'){templateSearch=el.value;renderTemplateResults();return}if(el.id==='customSubjects'){updateBatchCount();return}
 const l=el.dataset.quickText?S.layers.find(x=>x.id===el.dataset.quickText):S.layers.find(x=>x.id===selected);
 if(el.dataset.liveImage){
  if(editable(l)&&l.type==='image'){if(!el.dataset.editing){checkpoint();el.dataset.editing='1'}l[el.dataset.liveImage]=Number(el.value);const out=el.parentElement.querySelector('output');if(out)out.textContent=nice(Number(el.value))+(el.dataset.unit||'');render();persist()}
  return;
 }
 if(el.dataset.liveEffect){
  if(editable(l)&&l.type==='text'){
   if(!el.dataset.editing){checkpoint();el.dataset.editing='1'}
   setTextEffect(l,el.dataset.liveEffect,el.value);
   const out=el.parentElement.querySelector('output');if(out)out.textContent=nice(Number(el.value))+(el.dataset.unit||'');
   render();persist();
  }
  return;
 }
 if((el.dataset.quickText||el.dataset.l==='text')&&editable(l)){
 if(!el.dataset.editing){checkpoint();el.dataset.editing='1'}updateTextLayer(l,el.value);render();persist();
 }else if(el.dataset.liveL==='textSize'&&editable(l)){
 if(!el.dataset.editing){checkpoint();el.dataset.editing='1'}l.size=num(el.value,.5,200)/((geometry(S).regions[l.region]||geometry(S).regions.wrap)[3]||1);if($('l-textSize'))$('l-textSize').value=el.value;render();persist();
 }
});
document.addEventListener('change',e=>{
 const el=e.target;if(el.name==='batchSubject'){updateBatchCount();return}
 if(el.dataset.liveEffect||el.dataset.liveImage){delete el.dataset.editing;return}
 if(el.dataset.effect){const l=S.layers.find(x=>x.id===selected);if(editable(l)&&l.type==='text')mutate(()=>setTextEffect(l,el.dataset.effect,el.type==='checkbox'?el.checked:el.value));return}
 if(el.dataset.editing){delete el.dataset.editing;const l=el.dataset.quickText?S.layers.find(x=>x.id===el.dataset.quickText):S.layers.find(x=>x.id===selected);if(editable(l)&&l.role==='subject'&&l.text.trim()){applySubject(S,l.text.trim());if($('l-font'))$('l-font').value=l.font;if($('l-direction'))$('l-direction').value=l.direction}render();persist();return}
 if(el.dataset.quickText||el.dataset.liveL)return;
 if(el.hasAttribute('data-snap-enabled')){snapEnabled=el.checked;savePreference('snap',snapEnabled);return}if(el.dataset.s)mutate(()=>changeState(el.dataset.s,el.dataset.mm?toMM(el.value,displayUnit):el.value));if(el.dataset.l){let l=S.layers.find(x=>x.id===selected);if(!editable(l))return;mutate(()=>{let k=el.dataset.l,v=el.dataset.mm?toMM(el.value,displayUnit):el.value;if(k==='aspect'||k==='italic'||k==='underline')l[k]=el.checked;else if(k==='imageFrame'){l.imageFrame=v;if(v!=='rectangle')l.fit='cover'}else if(k==='widthMm'||k==='heightMm'){const r=geometry(S).regions[l.region]||geometry(S).regions.wrap;if(r[2]>0&&r[3]>0){const key=k==='widthMm'?'w':'h',oldSize=l[key],newSize=num(v,.5,3000)/(key==='w'?r[2]:r[3]);l[key]=newSize;if(l.type==='image'&&l.aspect!==false&&oldSize>0){const other=key==='w'?'h':'w';l[other]*=newSize/oldSize}}}else if(['x','y','w','h','opacity'].includes(k))l[k]=num(v,k==='w'||k==='h'?1:k==='opacity'?0:-200,k==='opacity'?100:200)/100;else if(k==='tracking'||k==='roughness'||k==='lineSpacing')l[k]=num(v,k==='lineSpacing'?80:0,k==='lineSpacing'?250:100)/100;else if(k==='rotation')l[k]=num(v,-3600,3600);else if(k==='textSize')l.size=num(v,.5,200)/((geometry(S).regions[l.region]||geometry(S).regions.wrap)[3]||1);else l[k]=v;if(k==='region'){delete l.artworkBinding;showLayer(l);zoom=1}})}});
function addElement(type){const region=regionForNew();mutate(()=>{const l=type==='text'?textLayer('Your text',region,.12,.34,.76,.20,.07,['watercolor','blank','editorial'].includes(S.background)?'#183b4e':'#ffffff'):rectLayer(region,.2,.38,.6,.22,'#ffffff',{shape:type});S.layers.push(l);selected=l.id;showLayer(l)});openInspector(type==='text')}
function modal(title,body){if(exportBusy)return;$('modalTitle').textContent=title;$('modalBody').innerHTML=body;if(!$('modal').open)$('modal').showModal()}
function download(blob,name){let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
const filename=()=>S.name.replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-|-$/g,'')||'covercraft';
function getProjects(){try{return JSON.parse(localStorage.getItem('covercraft-projects')||'[]')}catch{return[]}}
function saveProject(){let projects=getProjects(),idx=projects.findIndex(p=>p.name===S.name);if(idx>=0)projects[idx]=clone(S);else projects.push(clone(S));try{localStorage.setItem('covercraft-projects',JSON.stringify(projects));toast('Project saved')}catch{toast('Storage full. Download project instead.')}projectsDialog()}
function projectsDialog(){modal('Projects','<button class="primary" id="saveProject">Save current project</button> <button class="secondary" id="importProject">Import</button><button class="block-button" style="margin-top:12px" id="saveJson">Download project file <span>↓</span></button><h3>Saved projects</h3>'+getProjects().map((p,i)=>'<div class="project-row"><div><strong>'+esc(p.name)+'</strong><p class="hint">'+esc(p.mode)+' · '+dimensionsLabel(p.w,p.h)+'</p></div><button class="secondary" data-open-project="'+i+'">Open</button><button class="danger" aria-label="Delete saved project" data-remove-project="'+i+'">×</button></div>').join('')+'<p class="hint">CoverCraft v4.0.0 · Your projects are stored on this device.</p>')}
let exportBusy=false;
function currentMarkMode(){return document.querySelector('input[name=printMarkMode]:checked')?.value==='clean'?'clean':'minimal'}
function printMarkOptions(mode='minimal'){return '<section class="print-mark-options"><h3>Print marks</h3><label class="radio-option"><input type="radio" name="printMarkMode" value="minimal" '+(mode==='minimal'?'checked':'')+'><span><strong>Subtle edge marks</strong><small>Short light-gray trim and fold ticks in waste paper only. Never across the cover or spine.</small></span></label><label class="radio-option"><input type="radio" name="printMarkMode" value="clean" '+(mode==='clean'?'checked':'')+'><span><strong>No marks</strong><small>Artwork only. Use the reference or measurements to cut and fold.</small></span></label></section>';}
function exportStatus(){return '<p id="exportProgress" class="export-progress" role="status" aria-live="polite" hidden></p>'}
function exportDialog(){
 const g=geometry(S),p=paperPlan(S,g),disabled=p.fit?'':'disabled';
 modal('Export your design','<div class="export-paper"><div class="paper-icon '+(p.orientation==='Landscape'?'wide':'tall')+'"></div><div><strong>'+p.name+' · '+p.orientation+'</strong><small>'+dimensionsLabel(p.pw,p.ph)+' · '+(p.fit?'Print at Actual size / 100%':'Paper too small — change size in Setup')+'</small></div></div>'+printMarkOptions()+
 '<div class="export-option batch-option"><div><h3>Subject set</h3><p class="hint">One design, all 10 subjects. Fonts and front/back binding switch automatically.</p></div><button id="batchExport" class="primary" '+disabled+'>Choose ↓</button></div>'+
 '<div class="export-option"><div><h3>Print-ready PDF</h3><p class="hint">'+p.name+' · '+p.orientation+' · '+dimensionsLabel(p.pw,p.ph)+' · Up to 300 DPI artwork</p></div><button id="pdfDownload" class="secondary" '+disabled+'>PDF ↓</button></div>'+
 '<div class="export-option"><div><h3>Cut &amp; fold reference PDF</h3><p class="hint">Full colored guides and fold labels. For reference only, not the finished cover.</p></div><button id="guideDownload" class="secondary" '+disabled+'>Guide ↓</button></div>'+
 '<div class="export-option"><div><h3>High-resolution image</h3><p class="hint">Clean artwork without any marks · '+dimensionsLabel(g.totalW,g.totalH)+'</p></div><button id="pngDownload" class="secondary">PNG ↓</button></div>'+
 '<div class="export-option"><div><h3>Editable project</h3><p class="hint">Includes images, fonts and measurements</p></div><button id="saveJson" class="secondary">JSON ↓</button></div>'+exportStatus());
}
function batchTitles(){return selectedSubjects([...document.querySelectorAll('[name=batchSubject]:checked')].map(el=>el.value).concat(($('customSubjects')?.value||'').split('\n')))}
function updateBatchCount(){
 if(!$('batchSubjectCount'))return;
 const titles=batchTitles(),g=geometry(S),p=paperPlan(S,g),count=pageCount(S,p,titles.length),hasField=!!subjectLayer();
 $('batchSubjectCount').textContent=titles.length+' subject'+(titles.length===1?'':'s')+' · '+count+' printed sheet'+(count===1?'':'s')+' · '+p.name+' '+p.orientation;
 $('batchDownload').disabled=exportBusy||!hasField||!p.fit||!titles.length;
 const faruma=$('farumaNotice');
 if(faruma){faruma.hidden=!titles.some(rtlSubject);faruma.textContent=farumaStatus==='ready'?'Faruma is ready.':farumaStatus==='loading'?'Checking Faruma…':'Faruma unavailable on this device. The embedded Noto fonts will be used unless you upload Faruma.'}
}
function subjectBatchDialog(mode=currentMarkMode()){
 const hasField=!!subjectLayer(),p=paperPlan(S);
 modal('Export subject set','<button class="small-btn back-link" id="batchBack">‹ Export options</button><p class="hint">Each selected subject gets its own print sheet. '+(S.mode==='cover'?'English-script titles use the right-hand front panel; Dhivehi and Arabic use the left.':'Each subject repeats across the label sheets.')+' The master design remains unchanged.</p>'+
 (!hasField?'<div class="locked-card"><strong>No linked subject field</strong><p class="hint">Select existing text and choose Use as subject field, or create a new one.</p><button id="batchLinkField" class="block-button">Add subject field</button></div>':'')+
 '<div class="batch-heading"><h3>Choose subjects</h3><button class="small-btn" id="batchSelectAll">All</button><button class="small-btn" id="batchClear">None</button></div><div class="batch-subjects">'+SUBJECTS.map(t=>'<label class="batch-subject"><input name="batchSubject" type="checkbox" checked value="'+esc(t)+'"><span dir="auto">'+esc(t)+'</span><small>'+ (rtlSubject(t)?'Faruma · RTL':'Times New Roman · LTR')+'</small></label>').join('')+'</div>'+
 '<div class="field"><label for="customSubjects">Additional subjects (one per line)</label><textarea id="customSubjects" rows="2" placeholder="Optional"></textarea></div>'+
 (S.mode==='cover'?'<p class="hint">For right-bound subjects, all images and background artwork are mirrored horizontally. Editable text moves to the opposite panel without mirroring.</p>':'')+
 '<div class="font-notice"><p class="hint" id="farumaNotice" role="status"></p><button id="uploadFaruma" class="small-btn">Upload Faruma font</button></div>'+printMarkOptions(mode)+
 '<p class="batch-count" id="batchSubjectCount"></p>'+(!p.fit?'<p class="hint danger">Choose a larger paper size before exporting.</p>':'')+
 '<button class="primary batch-download" id="batchDownload" disabled>Download subject PDF ↓</button>'+exportStatus());updateBatchCount();prepareFaruma();
}
function exportCanvas(g,p,mode='clean',sheet=true,limit=Infinity,state=S){
 const c=document.createElement('canvas'),w=sheet?p.pw:g.totalW,h=sheet?p.ph:g.totalH,scale=Math.min(300/25.4,10000/Math.max(w,h),Math.sqrt(45e6/(w*h)));
 const ctx=canvasScale(c,w,h,scale);
 if(sheet)drawSheet(ctx,g,p,mode,limit,state);else drawDesign(ctx,g,state);
 return c;
}
function pdfBytes(canvases,p){const enc=new TextEncoder(),pieces=[],offsets=[0];let count=0;const put=x=>{let v=typeof x==='string'?enc.encode(x):x;pieces.push(v);count+=v.length};const object=(i,data)=>{offsets[i]=count;put(i+' 0 obj\n');for(let q of data)put(q);put('\nendobj\n')};let w=p.pw*72/25.4,h=p.ph*72/25.4;
 put('%PDF-1.4\n');object(1,['<< /Type /Catalog /Pages 2 0 R >>']);object(2,['<< /Type /Pages /Count '+canvases.length+' /Kids ['+canvases.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
 canvases.forEach((c,i)=>{let n=3+i*3,raw=c.bytes,stream='q '+w.toFixed(5)+' 0 0 '+h.toFixed(5)+' 0 0 cm /Im0 Do Q\n';object(n,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w.toFixed(5)+' '+h.toFixed(5)+'] /Resources << /XObject << /Im0 '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>']);object(n+1,['<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+raw.length+' >>\nstream\n',raw,'\nendstream']);object(n+2,['<< /Length '+enc.encode(stream).length+' >>\nstream\n',stream,'endstream'])});
 const xref=count;put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)put(String(offsets[i]).padStart(10,'0')+' 00000 n \n');put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');return new Blob(pieces,{type:'application/pdf'})}
async function ensureExportImages(state){
 const sources=new Set([state.bgImage,...state.layers.filter(l=>l.type==='image').map(l=>l.src)].filter(Boolean));
 await Promise.all([...sources].map(src=>{img(src);const i=imgCache.get(src);return i.decode?i.decode():new Promise((resolve,reject)=>{if(i.complete){i.naturalWidth?resolve():reject(new Error('Image unavailable'));return}i.addEventListener('load',resolve,{once:true});i.addEventListener('error',reject,{once:true})})}));
}
function jpegPage(canvas){return new Promise((resolve,reject)=>{canvas.toBlob(async blob=>{try{if(!blob)throw new Error('Canvas export failed');resolve({width:canvas.width,height:canvas.height,bytes:new Uint8Array(await blob.arrayBuffer())})}catch(e){reject(e)}},'image/jpeg',.94)})}
function setExportBusy(busy,message=''){
 exportBusy=busy;const progress=$('exportProgress');if(progress){progress.hidden=!message;progress.textContent=message}
 const modal=$('modal');modal.setAttribute('aria-busy',String(busy));
 for(const el of modal.querySelectorAll('button,input,textarea')){if(busy){el.dataset.previousDisabled=String(el.disabled);el.disabled=true}else if(el.dataset.previousDisabled!==undefined){el.disabled=el.dataset.previousDisabled==='true';delete el.dataset.previousDisabled}}
 if(!busy)updateBatchCount();
}
async function exportPDF(mode='minimal',titles=null){
 if(exportBusy)return;
 const source=clone(S),name=filename(),g=geometry(source),p=paperPlan(source,g);
 if(!p.fit){toast('Selected paper is too small.');return}
 if(titles&&(!titles.length||!subjectFields(source).length)){toast('Choose subjects and link a subject field first.');return}
 const variants=titles?titles.map(title=>subjectVariant(source,title)):[source],total=pageCount(source,p,variants.length),pages=[];
 setExportBusy(true,'Preparing fonts and images…');
 try{
  await loadFonts();await document.fonts.ready;
  if(variants.some(state=>rtlSubject(state.subject||'')))await prepareFaruma();
  await ensureExportImages(source);
  for(const state of variants){
   const vg=geometry(state),remaining=state.mode==='tag'?state.tagCount:1;
   for(let n=0;n<remaining;n+=p.count){
    const progress=$('exportProgress');if(progress)progress.textContent='Creating page '+(pages.length+1)+' of '+total+(titles?' · '+state.subject:'')+'…';
    await new Promise(resolve=>setTimeout(resolve,0));
    const canvas=exportCanvas(vg,p,mode,true,remaining-n,state);
    try{pages.push(await jpegPage(canvas))}finally{canvas.width=1;canvas.height=1}
   }
  }
  download(pdfBytes(pages,p),name+(titles?'-subject-set.pdf':mode==='reference'?'-cut-fold-reference.pdf':'-print.pdf'));
  setExportBusy(false,'Done · '+pages.length+' print sheet'+(pages.length===1?'':'s')+' exported.');
  toast(titles?'Subject set exported · '+titles.length+' subjects':mode==='reference'?'Reference PDF exported':'Print PDF exported');
 }catch(e){console.error(e);setExportBusy(false,'Export failed. Check the images or choose fewer subjects.');toast('Export failed. Try fewer subjects or smaller images.')}
}
async function removeBackground(){let l=S.layers.find(l=>l.id===selected),i=editable(l)&&img(l.src);if(!i){toast('Image is still loading');return}let tolerance=Number($('tolerance').value),c=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(i.naturalWidth,i.naturalHeight));c.width=Math.max(1,Math.round(i.naturalWidth*scale));c.height=Math.max(1,Math.round(i.naturalHeight*scale));let ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(i,0,0,c.width,c.height);let W=c.width,H=c.height,d=ctx.getImageData(0,0,W,H),a=d.data,seen=new Uint8Array(W*H),queue=new Int32Array(W*H),head=0,tail=0;let samples=[[0,0],[W-1,0],[0,H-1],[W-1,H-1],[Math.floor(W/2),0],[0,Math.floor(H/2)],[W-1,Math.floor(H/2)],[Math.floor(W/2),H-1]].map(([x,y])=>Array.from(a.slice((y*W+x)*4,(y*W+x)*4+3)));let qualifies=p=>{let k=p*4;return a[k+3]===0||samples.some(v=>Math.hypot(a[k]-v[0],a[k+1]-v[1],a[k+2]-v[2])<=tolerance)};let push=p=>{if(!seen[p]){seen[p]=1;if(qualifies(p))queue[tail++]=p}};for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}while(head<tail){let p=queue[head++],x=p%W,y=Math.floor(p/W);a[p*4+3]=0;if(x>0)push(p-1);if(x<W-1)push(p+1);if(y>0)push(p-W);if(y<H-1)push(p+W)}ctx.putImageData(d,0,0);if(!tail){toast('No matching background found');return}mutate(()=>l.src=c.toDataURL('image/png'));toast('Background removed · Undo to restore original')}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;let d=b.dataset,id=b.id,l=S.layers.find(l=>l.id===selected);
 if(d.closeDrawer){closeDrawer();return}
 if(d.dock){if(drawer===d.dock){closeDrawer();return}openTool(d.dock);return}
 if(d.focus){focusSurface=d.focus;zoom=1;$('zoomLabel').textContent='Fit';closeDrawer();if(l&&focusSurface!=='wrap'&&l.region!==focusSurface&&l.region!=='wrap'){selected=null;inspectorOpen=false}refresh();return}
 if(d.tab){openTool(d.tab);return}if(d.view){switchView(d.view);return}if(d.mode&&d.mode!==S.mode){mutate(()=>{modeDrafts[S.mode]=clone(S);if(modeDrafts[d.mode]){S=clone(modeDrafts[d.mode]);selected=null}else{S=Object.assign(defaultState(),{mode:d.mode,name:d.mode==='tag'?'My name tags':'My school book'});if(d.mode==='tag'){S.w=70;S.h=30;S.preset='70 × 30';S.bleed=1}makeTemplate('ocean')}view='design';tab='setup';inspectorOpen=false;focusSurface=mobileLayout()?'front':'wrap';zoom=1});return}
 if(d.unit){displayUnit=d.unit==='mm'?'mm':'cm';savePreference('units',displayUnit);refresh();return}
 if(d.templateCategory){templateCategory=d.templateCategory;document.querySelectorAll('[data-template-category]').forEach(b=>{b.classList.toggle('active',b.dataset.templateCategory===templateCategory);b.setAttribute('aria-pressed',String(b.dataset.templateCategory===templateCategory))});renderTemplateResults();return}
 if(d.favoriteTemplate){const id=d.favoriteTemplate;templateFavorites=templateFavorites.includes(id)?templateFavorites.filter(x=>x!==id):[...templateFavorites,id];savePreference('template-favorites',templateFavorites);renderTemplateResults();return}
 if(d.frameUpload){pendingImageFrame=d.frameUpload;$('imageFile').click();return}
 if(d.paletteSource){$('replaceFrom').value=d.paletteSource;return}
 if(d.positionAlign&&editable(l)){const g=geometry(S),plan=layerRenderPlan(S,l,g),region=plan.geometry.regions[l.region]||plan.geometry.regions.wrap;let action=d.positionAlign;if(plan.flip){if(action==='left')action='right';else if(action==='right')action='left'}const box=alignBox(boxFor(l,plan.geometry),region,action,l.rotation||0);mutate(()=>Object.assign(l,normalizedBox(box,region)));return}
 if(d.imageFlip&&editable(l)&&l.type==='image'){mutate(()=>l[d.imageFlip]=!l[d.imageFlip]);return}
 if(d.template){mutate(()=>{makeTemplate(d.template);inspectorOpen=false});closeDrawer();return}if(d.color){mutate(()=>changeState('color',d.color));return}if(d.toggleLock){toggleLock(S.layers.find(l=>l.id===d.toggleLock));return}if(d.order){orderLayer(selected,d.order);return}if(d.layerSelect||d.layerGrip){selectLayerForArrange(d.layerSelect||d.layerGrip);return}if(d.layer){selected=d.layer;const layer=S.layers.find(l=>l.id===selected);if(layer)showLayer(layer);refresh();openInspector(false);return}
 if(d.openProject!==undefined){let p=getProjects()[+d.openProject];if(valid(p)){mutate(()=>{S=p;selected=null;view='design';tab='text';inspectorOpen=false;closeDrawer()});loadFonts();$('modal').close();toast('Project opened')}return}
 if(d.removeProject!==undefined){let a=getProjects();a.splice(+d.removeProject,1);localStorage.setItem('covercraft-projects',JSON.stringify(a));projectsDialog();return}
 if(d.size){const values=sizeValues(d.size);if(values){mutate(()=>{delete S.catalogBook;Object.assign(S,{preset:d.size,w:values[0],h:values[1],paper:'Auto',orientation:'auto'});zoom=1;$('zoomLabel').textContent='Fit'});toast(d.size+' selected')}return}
 if(d.textStyle&&editable(l)&&l.type==='text'){const tag=S.mode==='tag';const styles={heading:{size:tag?.25:.09,weight:'700',tracking:0},body:{size:tag?.17:.045,weight:'400',tracking:0},label:{size:tag?.13:.027,weight:'600',tracking:.10}};if(styles[d.textStyle])mutate(()=>Object.assign(l,styles[d.textStyle]));return}
 if(d.align&&editable(l)&&l.type==='text'){mutate(()=>l.align=d.align);return}
 if(d.layerColor&&editable(l)){mutate(()=>l.color=d.layerColor);return}
 switch(id){
 case 'customSize':{disclosures.set('measurements',true);renderLeft();$('f-w')?.focus();$('f-w')?.select();break}
 case 'viewPrintDetails':case 'printDetailsButton':selected=null;openInspector(false);break;
 case 'closeInspector':inspectorOpen=false;closeDrawer();renderLeft();render();break;
 case 'quickLock':case 'inspectorLock':toggleLock(l);break;
 case 'lockArtwork':mutate(()=>{const fields=new Set(subjectFields(S));for(const item of S.layers)if(!fields.has(item))item.locked=true});toast('Artwork locked · subject remains editable');break;
 case 'unlockAll':mutate(()=>{for(const item of S.layers)item.locked=false});toast('All elements unlocked');break;
 case 'selectSubjectField':selectSubjectField();break;
 case 'toggleSubjectField':toggleSubjectField(l);break;


 case 'focusMode':focusMode=!focusMode;document.querySelector('.app').classList.toggle('focus-mode',focusMode);b.setAttribute('aria-pressed',String(focusMode));b.title=focusMode?'Restore panels':'Expand canvas';render();break;
 case 'editProperties':openInspector(l?.type==='text'&&!isLocked(l));break;
 case 'undo':undo();break;case 'redo':redo();break;
 case 'projectMenu':projectsDialog();break;case 'newProject':modal('New project','<p class="hint">Start fresh. Save your current project first if you want to keep it.</p><button class="block-button" id="projectLibrary">Open project library</button><button class="primary" id="confirmNew">Create blank design</button>');break;
 case 'confirmNew':mutate(()=>{let mode=S.mode;S=defaultState();if(mode==='tag')Object.assign(S,{mode:'tag',name:'My name tags',w:70,h:30,preset:'70 × 30',bleed:1});makeTemplate('blank');tab='setup';view='design';inspectorOpen=false;focusSurface=mobileLayout()?'front':'wrap';selected=null});$('modal').close();break;
 case 'projectLibrary':projectsDialog();break;case 'saveProject':saveProject();break;case 'importProject':$('projectFile').click();break;case 'saveJson':download(new Blob([JSON.stringify(S)],{type:'application/json'}),filename()+'.covercraft');break;
 case 'export':case 'quickExport':exportDialog();break;
 case 'batchSetup':case 'batchExport':subjectBatchDialog();break;case 'batchBack':exportDialog();break;
 case 'batchLinkField':$('modal').close();selectSubjectField();break;
 case 'batchSelectAll':case 'batchClear':document.querySelectorAll('[name=batchSubject]').forEach(el=>el.checked=id==='batchSelectAll');updateBatchCount();break;
 case 'batchDownload':exportPDF(currentMarkMode(),batchTitles());break;
 case 'uploadFaruma':$('farumaFile').click();break;case 'closeModal':$('modal').close();break;case 'pdfDownload':exportPDF(document.querySelector('input[name=printMarkMode]:checked')?.value==='clean'?'clean':'minimal');break;case 'guideDownload':exportPDF('reference');break;case 'pngDownload':exportCanvas(geometry(S),paperPlan(S),'clean',false).toBlob(blob=>blob&&download(blob,filename()+'.png'));break;
 case 'quickText':case 'addText':addElement('text');break;case 'addRect':addElement('rectangle');break;case 'addCircle':addElement('circle');break;case 'addTorn':addElement('torn');break;case 'quickBackground':case 'uploadBackground':$('backgroundFile').click();break;case 'clearBackground':mutate(()=>{S.bgImage=null;S.background='blank'});break;case 'useAsBackground':if(editable(l)&&l.type==='image'){mutate(()=>{setBackgroundImage(l.src);if(l.artworkBinding)S.bgBinding=l.artworkBinding;S.layers=S.layers.filter(x=>x.id!==l.id);selected=null;tab='elements';inspectorOpen=false});closeDrawer();toast('Image applied across the full wrap')}break;case 'replaceImage':$('replaceImageFile').click();break;case 'quickImage':case 'addImage':pendingImageFrame='rectangle';$('imageFile').click();break;case 'addFont':case 'inspectorFont':$('fontFile').click();break;
 case 'clearSelectionQuick':case 'clearSelection':selected=null;inspectorOpen=false;closeDrawer();refresh();break;case 'viewGuide':switchView('guide');break;
 case 'quickDuplicate':case 'duplicate':if(editable(l))mutate(()=>{let copy={...l,id:uid(),x:l.x+.04,y:l.y+.04};S.layers.push(copy);selected=copy.id});break;
 case 'quickDelete':case 'deleteLayer':if(editable(l))mutate(()=>{S.layers=S.layers.filter(x=>x.id!==l.id);selected=null;inspectorOpen=false;closeDrawer()});break;
 case 'replaceDesignColor':{const from=$('replaceFrom')?.value,to=$('replaceTo')?.value;if(from&&to&&from.toLowerCase()!==to.toLowerCase()){let count=0;mutate(()=>count=replaceColor(S.layers,from,to));toast(count+' matching element'+(count===1?'':'s')+' recolored')}break}
 case 'resetImageCrop':if(editable(l)&&l.type==='image')mutate(()=>resetCrop(l));break;
 case 'resetTextEffects':if(editable(l)&&l.type==='text')mutate(()=>resetTextEffects(l));break;
 case 'quickArrange':openTool('layers');break;case 'layerEditSelected':if(l)openInspector(false);break;
 case 'removeBg':removeBackground();break;
 case 'zoomIn':zoom=Math.min(3,zoom+.25);$('zoomLabel').textContent=Math.round(zoom*100)+'%';render();break;
 case 'zoomOut':zoom=Math.max(.5,zoom-.25);$('zoomLabel').textContent=Math.round(zoom*100)+'%';render();break;
 case 'zoomLabel':zoom=1;b.textContent='Fit';render();break;
 case 'frontView':setRotation(0);break;case 'backView':setRotation(180);break;
 }
});
$('modal').addEventListener('cancel',e=>{if(exportBusy)e.preventDefault()});
$('projectName').addEventListener('change',e=>{checkpoint();S.name=e.target.value||'Untitled project';persist()});
$('showGuides').addEventListener('change',e=>{guides=e.target.checked;render()});
async function uploadImageData(f,maxDim=2400){
 if(f.size>25e6)throw new Error('Choose an image smaller than 25 MB');
 let data=await fileRead(f),i=new Image();await new Promise((res,rej)=>{i.onload=res;i.onerror=rej;i.src=data});
 const ratio=Math.min(1,maxDim/Math.max(i.naturalWidth,i.naturalHeight));
 if(ratio<1||f.size>2e6){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*ratio));c.height=Math.max(1,Math.round(i.naturalHeight*ratio));c.getContext('2d').drawImage(i,0,0,c.width,c.height);data=c.toDataURL(f.type==='image/jpeg'?'image/jpeg':'image/png',.92)}
 return {data,w:i.naturalWidth,h:i.naturalHeight}
}
$('imageFile').addEventListener('change',async e=>{
 const f=e.target.files[0],frame=pendingImageFrame;pendingImageFrame='rectangle';e.target.value='';if(!f)return;
 try{const im=await uploadImageData(f);let region=regionForNew();if(region==='spine'&&!S.spine)region='front';
 const r=geometry(S).regions[region],box=frame==='rectangle'?initialImageBox(r,im.w,im.h):initialImageBox(r,1,frame==='arch'?1.25:1,.7);
 mutate(()=>{const l={id:uid(),type:'image',name:f.name,src:im.data,region,...normalizedBox(box,r),rotation:0,opacity:1,fit:frame==='rectangle'?'contain':'cover',aspect:frame==='rectangle',imageFrame:frame};S.layers.push(l);selected=l.id;showLayer(l);tab='elements'});
 openInspector(false);toast('Image added · Drag corner handles to resize');
 }catch(err){toast(err.message==='Choose an image smaller than 25 MB'?err.message:'Could not load image. Try PNG or JPEG.')}
});
$('replaceImageFile').addEventListener('change',async e=>{
 const f=e.target.files[0],id=selected;e.target.value='';if(!f)return;
 try{const im=await uploadImageData(f),l=S.layers.find(x=>x.id===id);if(!editable(l)||l.type!=='image')return;mutate(()=>{l.src=im.data;l.name=f.name});toast('Image replaced · Position and frame retained')}
 catch(err){toast(err.message==='Choose an image smaller than 25 MB'?err.message:'Could not load image. Try PNG or JPEG.')}
});
function setBackgroundImage(data){S.bgImage=data;S.background='custom';S.bgBinding=S.binding||'left';S.bgZoom=100;S.bgX=S.bgY=50;}
$('backgroundFile').addEventListener('change',async e=>{let file=e.target.files[0];e.target.value='';if(!file)return;if(file.size>25e6){toast('Choose an image smaller than 25 MB');return}try{let data=await fileRead(file),i=new Image();await new Promise((resolve,reject)=>{i.onload=resolve;i.onerror=reject;i.src=data});let scale=Math.min(1,3000/Math.max(i.naturalWidth,i.naturalHeight));if(scale<1||file.size>2e6){let c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*scale));c.height=Math.max(1,Math.round(i.naturalHeight*scale));c.getContext('2d').drawImage(i,0,0,c.width,c.height);data=c.toDataURL('image/jpeg',.92)}mutate(()=>{setBackgroundImage(data);selected=null;view='design';tab='elements';inspectorOpen=false});closeDrawer();toast('Full-wrap background applied')}catch{toast('Could not read image. Try JPEG or PNG.')}});
$('fontFile').addEventListener('change' ,async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>8e6){toast('Font is too large (8 MB limit)');return}try{let data=await fileRead(f),family=/^(?:a[_ -]?)?faruma(?:[ _-].*)?\./i.test(f.name)?'Faruma (uploaded)':f.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9 _-]/g,'')+' '+uid();let font=new FontFace(family,'url('+data+')');await font.load();document.fonts.add(font);mutate(()=>{S.fonts.push({family,data});let l=S.layers.find(x=>x.id===selected);if(editable(l)&&l.type==='text')l.font=family});toast('Custom font added')}catch{toast('Could not load font. Try TTF, OTF or WOFF.')}});
$('farumaFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>8e6){toast('Font is too large');return}try{const data=await fileRead(f),family='Faruma (uploaded)',font=new FontFace(family,'url('+data+')');await font.load();for(const old of document.fonts)if(old.family.replace(/["']/g,'')===family)document.fonts.delete(old);document.fonts.add(font);mutate(()=>{S.fonts=S.fonts.filter(x=>x.family!==family);S.fonts.push({family,data})});await prepareFaruma();toast('Faruma font added to this project')}catch{toast('Could not load font. Choose Faruma TTF or OTF.')}});
$('projectFile').addEventListener('change',async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;try{let p=JSON.parse(await f.text());if(!valid(p))throw Error();mutate(()=>{S=p;selected=null;view='design';tab='text';inspectorOpen=false;closeDrawer()});loadFonts();$('modal').close();toast('Project imported')}catch{toast('Invalid CoverCraft project file')}});
function pointer(e){return pointerToDesign(e.clientX,e.clientY,$('art').getBoundingClientRect(),canvasCrop)}
function hit(l,g,x,y){const plan=layerRenderPlan(S,l,g);x=sourceX(plan,g,x);g=plan.geometry;let [a,b,w,h]=boxFor(l,g),th=-(l.rotation||0)*Math.PI/180,dx=x-(a+w/2),dy=y-(b+h/2),rx=dx*Math.cos(th)-dy*Math.sin(th),ry=dx*Math.sin(th)+dy*Math.cos(th);return Math.abs(rx)<=w/2&&Math.abs(ry)<=h/2}
function selectedHandle(g,x,y,touch){let l=S.layers.find(l=>l.id===selected);if(!editable(l))return null;const plan=layerRenderPlan(S,l,g);return hitHandle(boxFor(l,plan.geometry),l.rotation||0,sourceX(plan,g,x),y,(touch?22:13)/Math.max(canvasCssScale,.05))}
$('art').addEventListener('pointerdown',e=>{
 if(view!=='design'||drag||e.button>0)return;e.preventDefault();
 let [x,y]=pointer(e),g=geometry(S),handle=selectedHandle(g,x,y,e.pointerType==='touch');
 let l=handle?S.layers.find(l=>l.id===selected):[...S.layers].reverse().find(l=>editable(l)&&hit(l,g,x,y));
 if(!l){selected=null;if(!mobileLayout())inspectorOpen=false;$('art').setPointerCapture(e.pointerId);drag={mode:'pan',pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,left:$('workspace').scrollLeft,top:$('workspace').scrollTop};renderInspector();renderLeft();render();return}
 selected=l.id;$('art').setPointerCapture(e.pointerId);const plan=layerRenderPlan(S,l,g),native=plan.geometry;
 drag={mode:handle?'resize':'move',handle,l,x:sourceX(plan,g,x),y,plan,g,box:boxFor(l,native),old:clone(S),moved:false,pointerId:e.pointerId,region:[...(native.regions[l.region]||native.regions.wrap)]};if(!mobileLayout()&&tab!=='layers')inspectorOpen=true;renderLeft();renderInspector();render();
});
$('art').addEventListener('pointermove',e=>{
 if(!drag){if(view==='design'&&e.pointerType==='mouse'){let [x,y]=pointer(e),g=geometry(S),h=selectedHandle(g,x,y,false);$('art').style.cursor=h?(h.name==='n'||h.name==='s'?'ns-resize':h.name==='e'||h.name==='w'?'ew-resize':h.name==='nw'||h.name==='se'?'nwse-resize':'nesw-resize'):[...S.layers].reverse().some(l=>editable(l)&&hit(l,g,x,y))?'move':'default'}return}
 if(drag.pointerId!==e.pointerId)return;e.preventDefault();
 if(drag.mode==='pan'){$('workspace').scrollLeft=drag.left-(e.clientX-drag.clientX);$('workspace').scrollTop=drag.top-(e.clientY-drag.clientY);return}
 const [x,y]=pointer(e),dx=sourceX(drag.plan,drag.g,x)-drag.x,dy=y-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)*canvasCssScale<2)return;
 let box=drag.mode==='resize'?resizeBox(drag.box,drag.l.rotation||0,drag.handle,dx,dy,drag.l.type==='image'?drag.l.aspect!==false:!!e.shiftKey,.8,3000,3000):[drag.box[0]+dx,drag.box[1]+dy,drag.box[2],drag.box[3]];
 if(drag.mode==='move'&&snapEnabled&&!e.altKey){
  const peers=S.layers.filter(other=>other.id!==drag.l.id).map(other=>{const p=layerRenderPlan(S,other,drag.g),b=rotatedBounds(boxFor(other,p.geometry),other.rotation||0);const visualX=p.flip?drag.g.totalW-b[0]-b[2]:b[0]+(p.offset||0);const source=sourceX(drag.plan,drag.g,drag.plan.flip?visualX+b[2]:visualX);return [source,b[1],b[2],b[3]]});
  const snap=snapBox(box,drag.region,peers,Math.min(5,6/Math.max(canvasCssScale,.1)),drag.l.rotation||0);box=snap.box;drag.snap=snap;
 }else drag.snap=null;
 Object.assign(drag.l,normalizedBox(box,drag.region));drag.moved=true;render();
});
let lastTap={id:null,time:0};
function endDrag(e){if(!drag||e.pointerId!==drag.pointerId)return;const tapped=drag.mode==='move'&&!drag.moved&&e.type==='pointerup'&&e.pointerType==='touch'?drag.l:null;if(drag.moved){initializeArtworkBindings(S);undoStack.push(drag.old);if(undoStack.length>50)undoStack.shift();redoStack=[];updateUndo();persist();renderInspector();renderLeft()}const wasSnapping=!!drag.snap;drag=null;if(wasSnapping)render();if(tapped?.type==='text'&&editable(tapped)){const now=Date.now();if(lastTap.id===tapped.id&&now-lastTap.time<360){lastTap={id:null,time:0};openInspector(true)}else lastTap={id:tapped.id,time:now}}}
$('art').addEventListener('pointerup',endDrag);$('art').addEventListener('pointercancel',endDrag);$('art').addEventListener('lostpointercapture',endDrag);
$('art').addEventListener('dblclick',()=>{let l=S.layers.find(l=>l.id===selected);if(editable(l)&&l.type==='text')openInspector(true)});
$('workspace').addEventListener('dragover',e=>e.preventDefault());$('workspace').addEventListener('drop',e=>{e.preventDefault();let f=e.dataTransfer.files[0];if(f&&f.type.startsWith('image/')){pendingImageFrame='rectangle';let dt=new DataTransfer();dt.items.add(f);$('imageFile').files=dt.files;$('imageFile').dispatchEvent(new Event('change'))}});
function setRotation(a){$('rotateView').value=a;$('book').style.transform='rotateX(8deg) rotateY('+a+'deg)'}$('rotateView').addEventListener('input',e=>setRotation(e.target.value));let spin=null;document.querySelector('.scene').addEventListener('pointerdown',e=>{spin={x:e.clientX,start:Number($('rotateView').value)};e.currentTarget.setPointerCapture(e.pointerId)});document.querySelector('.scene').addEventListener('pointermove',e=>{if(spin){let a=spin.start+(e.clientX-spin.x)*.9;a=((a+180)%360+360)%360-180;setRotation(a)}});document.querySelector('.scene').addEventListener('pointerup',()=>spin=null);document.querySelector('.scene').addEventListener('pointercancel',()=>spin=null);
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}else if(e.key==='Delete'&&editable(S.layers.find(l=>l.id===selected))){mutate(()=>{S.layers=S.layers.filter(l=>l.id!==selected);selected=null})}else if(e.key==='Escape'){closeDrawer();inspectorOpen=false;selected=null;refresh()}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&selected){e.preventDefault();let l=S.layers.find(l=>l.id===selected);if(editable(l))mutate(()=>{let dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,dy=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;l.x+=dx*(layerRenderPlan(S,l,geometry(S)).flip?-1:1)*(e.shiftKey?.05:.01);l.y+=dy*(e.shiftKey?.05:.01)})}});
new ResizeObserver(()=>render()).observe($('workspace'));
refresh();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
