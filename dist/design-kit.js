(function(root){
'use strict';
const themes=[
 {id:'flight-journal',name:'Flight journal',category:'Adventure',tags:'aviation airplane plane travel route pilot',base:'#14344e',ink:'#ffffff',accent:'#8ed6dc',paper:'#f5f1e9',layout:'ticket'},
 {id:'atoll-escape',name:'Atoll escape',category:'Nature',tags:'Maldives tropical beach island sea palms',base:'#75c9c7',ink:'#183f49',accent:'#f3dba6',paper:'#f8f6ed',layout:'ticket'},
 {id:'pressed-leaves',name:'Pressed leaves',category:'Nature',tags:'botanical green floral natural leaf vintage',base:'#e9eee3',ink:'#304b39',accent:'#758d64',paper:'#fcfaf3',layout:'center'},
 {id:'midnight-stars',name:'Midnight stars',category:'Adventure',tags:'space planets astronomy moon science stars',base:'#171f42',ink:'#fff3d8',accent:'#c7b4f0',paper:'#ece5f7',layout:'open'},
 {id:'graph-notebook',name:'Graph notebook',category:'Academic',tags:'math engineering geometry grid science',base:'#eff5f3',ink:'#193c51',accent:'#4f989b',paper:'#ffffff',layout:'editorial'},
 {id:'retro-horizon',name:'Retro horizon',category:'Adventure',tags:'sunset orange retro vintage desert warm',base:'#eac397',ink:'#543323',accent:'#aa4b3b',paper:'#fff2df',layout:'ticket'},
 {id:'studio-blocks',name:'Studio blocks',category:'Minimal',tags:'modern geometric bauhaus editorial shapes clean',base:'#e6e5db',ink:'#202e42',accent:'#bc583a',paper:'#f8f4e7',layout:'editorial'},
 {id:'candy-clouds',name:'Candy clouds',category:'Playful',tags:'pastel lavender pink clouds soft cute',base:'#eadbf2',ink:'#4c3e6e',accent:'#a986bc',paper:'#fff9f6',layout:'center'},
 {id:'ink-ripple',name:'Ink ripple',category:'Nature',tags:'ocean Japanese blue waves water ink',base:'#183b57',ink:'#fff5df',accent:'#81c2d0',paper:'#faf0df',layout:'open'},
 {id:'varsity',name:'Varsity',category:'Academic',tags:'sports athletic basketball football school bold stripes',base:'#183c3f',ink:'#fff9e8',accent:'#eebc61',paper:'#f7eee0',layout:'ticket'},
 {id:'moonstone',name:'Moonstone',category:'Minimal',tags:'cream warm gold marble elegant luxury',base:'#f2ede7',ink:'#4b453c',accent:'#b59b6d',paper:'#fffdf7',layout:'center'},
 {id:'confetti',name:'Confetti studio',category:'Playful',tags:'colorful shapes modern party pop cheerful',base:'#f4eee6',ink:'#213849',accent:'#ed876c',paper:'#fffdf8',layout:'center'}
];
const legacy=[
 {id:'watercolor',name:'Watercolor sky',category:'Nature',tags:'cloud blue paper torn watercolor'},
 {id:'ocean',name:'Oceanic',category:'Nature',tags:'ocean sea waves blue'},
 {id:'editorial',name:'Editorial',category:'Minimal',tags:'classic clean typography'},
 {id:'bloom',name:'Soft gradient',category:'Playful',tags:'pastel lavender pink'},
 {id:'blank',name:'Blank canvas',category:'Minimal',tags:'plain white empty'}
];
const templates=[...themes,...legacy];
const themeFor=id=>themes.find(t=>t.id===id);
function filterTemplates(query='',category='All',favorites=[]){
 const words=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
 return templates.filter(t=>(category==='All'||(category==='Favorites'?favorites.includes(t.id):t.category===category))&&words.every(w=>(t.name+' '+t.category+' '+t.tags).toLowerCase().includes(w)));
}
function buildKitLayers(theme,state,{text,rect,profile,subjectStyle}){
 const tag=state.mode==='tag',region=tag?'tag':'front',subject=state.subject||'Mathematics',style=subjectStyle(subject);
 const ink=theme.ink,paper=theme.paper,dark=['flight-journal','midnight-stars','ink-ripple','varsity'].includes(theme.id),labelInk=dark?'#223447':ink;
 const title=(x,y,w,h,size,color=ink,align='center')=>text(subject,region,x,y,w,h,size,color,{font:style.font,direction:style.direction,align,role:'subject',weight:'700'});
 const field=(role,x,y,w,h,size,color=ink,align='center',extra={})=>text(profile(role),region,x,y,w,h,size,color,{role,align,weight:role==='student'?'700':'400',...extra});
 if(tag)return [
  rect(region,.035,.065,.93,.87,paper,{shape:'round',opacity:.94}),
  field('student',.08,.18,.84,.26,.21,labelInk),
  title(.07,.46,.86,.27,.19,labelInk),
  field('class',.10,.76,.8,.16,.11,labelInk)
 ];
 let layers=[];
 if(theme.layout==='center'){
  layers.push(rect(region,.075,.17,.85,.65,paper,{shape:'round',opacity:.95}),rect(region,.20,.28,.60,.006,theme.accent),field('school',.11,.207,.78,.055,.023,labelInk,'center',{tracking:.13}),title(.10,.31,.80,.20,.092,labelInk),rect(region,.30,.54,.40,.005,theme.accent),field('student',.115,.60,.77,.085,.045,labelInk),field('class',.12,.695,.76,.052,.028,labelInk),field('studentId',.12,.754,.76,.04,.023,labelInk));
 }else if(theme.layout==='editorial'){
  layers.push(rect(region,.075,.10,.85,.63,paper,{opacity:.94}),rect(region,.075,.10,.025,.63,theme.accent),field('school',.135,.14,.73,.07,.026,ink,'left',{tracking:.11}),title(.13,.24,.74,.23,.105,ink,'left'),rect(region,.14,.49,.26,.009,theme.accent),field('student',.14,.56,.72,.075,.047,ink,'left'),field('class',.14,.642,.72,.055,.03,ink,'left'),field('studentId',.14,.705,.72,.035,.022,ink,'left'));
 }else if(theme.layout==='open'){
  layers.push(field('school',.075,.085,.85,.055,.027,ink,'center',{tracking:.17}),title(.075,.20,.85,.20,.097,ink),rect(region,.36,.42,.28,.007,theme.accent),rect(region,.09,.69,.82,.23,paper,{shape:'round',opacity:.96}),field('student',.14,.714,.72,.075,.048,labelInk),field('class',.14,.798,.72,.055,.032,labelInk),field('studentId',.14,.865,.72,.042,.023,labelInk));
 }else{
  layers.push(field('school',.075,.065,.85,.065,.027,ink,'center',{tracking:.12}),title(.055,.15,.89,.21,.093,ink),rect(region,.085,.70,.83,.22,paper,{shape:'round',opacity:.97}),rect(region,.085,.70,.83,.018,theme.accent),field('student',.135,.73,.73,.076,.047,labelInk),field('class',.13,.814,.74,.048,.03,labelInk),field('studentId',.13,.87,.74,.041,.024,labelInk));
 }
 layers.push(text(theme.name.toUpperCase(),'back',.10,.87,.8,.06,.025,dark?ink:'#33494d',{align:'center',weight:'400',tracking:.15}));
 return layers;
}
const seeded=(seed=7)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function fill(ctx,color,fn){ctx.fillStyle=color;ctx.beginPath();fn();ctx.fill()}
function polygon(ctx,color,points){fill(ctx,color,()=>{points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()})}
function ellipse(ctx,color,x,y,rx,ry,a=0){fill(ctx,color,()=>ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),a,0,Math.PI*2))}
function line(ctx,color,width,points){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
function plane(ctx,x,y,s,angle,color){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);
 // Original top-down aircraft mark: fuselage, swept wings and tail.
 polygon(ctx,color,[[0,-1],[-.14,-.72],[-.17,-.18],[-.94,.31],[-.94,.46],[-.19,.26],[-.16,.68],[-.40,.89],[-.39,.99],[0,.90],[.39,.99],[.40,.89],[.16,.68],[.19,.26],[.94,.46],[.94,.31],[.17,-.18],[.14,-.72]]);
 ctx.restore();
}
function palm(ctx,x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.strokeStyle='#4b7054';ctx.lineWidth=.075;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.10,-.48,-.08,-1);ctx.stroke();for(let k=0;k<7;k++){ctx.save();ctx.translate(-.08,-1);ctx.rotate(k*Math.PI*2/7);fill(ctx,'#386b52',()=>{ctx.moveTo(0,0);ctx.quadraticCurveTo(.36,-.22,.72,.13);ctx.quadraticCurveTo(.34,.02,0,0)});ctx.restore()}ctx.restore()}
function paintKitBackground(ctx,g,state){
 const theme=themeFor(state.background);if(!theme)return false;
 const w=g.totalW,h=g.totalH,u=Math.min(g.w||w,h),rnd=seeded(123);
 ctx.save();ctx.fillStyle=state.color||theme.base;ctx.fillRect(0,0,w,h);
 const grad=(stops)=>{const v=ctx.createLinearGradient(0,0,w*.3,h);stops.forEach(([p,c])=>v.addColorStop(p,c));ctx.fillStyle=v;ctx.fillRect(0,0,w,h)};
 const stripes=(colors,angle=-.5)=>{ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle);for(let i=-8;i<12;i++){ctx.fillStyle=colors[(i+12)%colors.length];ctx.fillRect(-w*1.8,i*h*.12,w*3.6,h*.065)}ctx.restore()};
 switch(theme.id){
 case 'flight-journal':
  grad([[0,'#132c46'],[1,'#215679']]);ctx.strokeStyle='#aad9de22';ctx.lineWidth=.25;
  for(let x=0;x<w;x+=u*.12)line(ctx,'#bbdce41f',.25,[[x,0],[x,h]]);
  for(let y=0;y<h;y+=u*.12)line(ctx,'#bbdce41f',.25,[[0,y],[w,y]]);
  ctx.setLineDash([u*.035,u*.026]);ctx.strokeStyle='#9edee6a0';ctx.lineWidth=u*.007;ctx.beginPath();ctx.moveTo(-u*.2,h*.64);ctx.bezierCurveTo(w*.28,h*.18,w*.53,h*.96,w*1.04,h*.32);ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<5;i++){const x=w*(.10+i*.205),y=h*(.48+.16*Math.sin(i*1.5));ellipse(ctx,'#b9e8df',x,y,u*.012,u*.012);ellipse(ctx,'#183d58',x,y,u*.006,u*.006)}
  plane(ctx,w*.75,h*.48,u*.15,.9,'#e5f5eb');plane(ctx,w*.25,h*.58,u*.092,1.2,'#a7d7da');break;
 case 'atoll-escape':
  {const v=ctx.createLinearGradient(0,0,0,h);[[0,'#d4e9e7'],[.44,'#b9e3dd'],[.45,'#347f99'],[.72,'#72d1c9'],[1,'#2c9aab']].forEach(([p,c])=>v.addColorStop(p,c));ctx.fillStyle=v;ctx.fillRect(0,0,w,h)}
  for(let i=0;i<12;i++){const x=rnd()*w,y=h*(.035+rnd()*.19);ellipse(ctx,'#fffaf193',x,y,u*(.08+rnd()*.14),u*(.018+rnd()*.03));ellipse(ctx,'#f5fbf7a6',x-u*.05,y+u*.015,u*.10,u*.027)}
  for(let i=0;i<22;i++){const x=rnd()*w,y=h*(.50+rnd()*.50);ellipse(ctx,['#c7efdd55','#22718e33','#f6efc96b'][i%3],x,y,u*(.06+rnd()*.18),u*(.007+rnd()*.029),-.08)}
  for(let i=0;i<3;i++){const x=w*(.12+i*.36),y=h*(.64+(i%2)*.07);ellipse(ctx,'#caefdf',x,y,u*.26,u*.07,-.1);ellipse(ctx,'#f1e3b9',x,y,u*.205,u*.045,-.1);ellipse(ctx,'#8aa779',x,y-u*.016,u*.15,u*.028);for(let j=0;j<6;j++)palm(ctx,x-u*.12+j*u*.046,y-u*.035,u*(.04+rnd()*.045))}
  break;
 case 'pressed-leaves':
  for(let i=0;i<15;i++){const x=(i+.4)*w/15,y=i%2?h*.9:h*.12,dir=i%2?-1:1;ctx.save();ctx.translate(x,y);ctx.rotate(dir*.3+(rnd()-.5)*.6);line(ctx,'#607f6670',u*.004,[[0,0],[0,dir*h*.24]]);for(let j=1;j<=5;j++){let sy=dir*h*.042*j;ellipse(ctx,['#91ac85aa','#637d5f9c','#d0b78688'][j%3],-u*.032,sy,u*.055,u*.018,dir*.62);ellipse(ctx,'#9fac83a0',u*.034,sy+dir*u*.012,u*.051,u*.017,-dir*.66)}ctx.restore()}
  break;
 case 'midnight-stars':
  grad([[0,'#161c3e'],[1,'#3b3868']]);for(let i=0;i<130;i++){let x=rnd()*w,y=rnd()*h,r=u*(.0012+rnd()*.004);ellipse(ctx,i%9?'#f7e8d8aa':'#fff8d9',x,y,r,r)}
  for(const [x,y,r] of [[w*.22,h*.50,u*.14],[w*.77,h*.50,u*.12]]){ellipse(ctx,'#c7b4f0',x,y,r,r);ellipse(ctx,'#31345b',x+r*.38,y-r*.22,r*.95,r*.95);ctx.strokeStyle='#d7d7f177';ctx.lineWidth=u*.002;ctx.beginPath();ctx.ellipse(x,y,r*1.38,r*.55,-.35,0,Math.PI*2);ctx.stroke()}break;
 case 'graph-notebook':{
  const step=Math.max(2,u*.036);for(let x=0,i=0;x<w;x+=step,i++)line(ctx,i%5?'#62a29d38':'#4a918b75',i%5?.20:.35,[[x,0],[x,h]]);for(let y=0,i=0;y<h;y+=step,i++)line(ctx,i%5?'#62a29d38':'#4a918b75',i%5?.20:.35,[[0,y],[w,y]]);
  for(let i=0;i<4;i++){let x=w*(.12+i*.24),y=h*.87;ctx.strokeStyle='#337a80b0';ctx.lineWidth=u*.004;ctx.beginPath();ctx.arc(x,y,u*.085,0,Math.PI*2);ctx.stroke();line(ctx,'#357b8480',u*.003,[[x-u*.1,y],[x+u*.1,y],[x,y-u*.1],[x,y+u*.1]])}break}
 case 'retro-horizon':
  grad([[0,'#f7d2a6'],[1,'#d5976d']]);for(let i=0;i<2;i++){let x=w*(.25+i*.5),y=h*.50;ellipse(ctx,'#e88552',x,y,u*.20,u*.20);for(let k=0;k<4;k++){ctx.fillStyle=['#b65648','#e8ae7b','#8c5037','#e2bd91'][k];ctx.fillRect(x-u*.19,y+u*(.015+k*.045),u*.38,u*.022)}}polygon(ctx,'#8c5039',[[0,h*.73],[w*.30,h*.61],[w*.55,h*.78],[w,h*.62],[w,h],[0,h]]);break;
 case 'studio-blocks':
  for(let i=0;i<6;i++){const x=i*w/6,y=h*(i%2?.77:.01);ctx.fillStyle=['#294859','#bd6044','#d5a34a','#6b8e85'][i%4];ctx.fillRect(x,y,w/6+.1,h*.23);ellipse(ctx,'#f3e4caaa',x+w/12,y+h*.112,u*.064,u*.064)}break;
 case 'candy-clouds':
  grad([[0,'#f8e0df'],[1,'#c6bce8']]);for(let i=0;i<16;i++){const x=rnd()*w,y=i%2?h*.05+rnd()*h*.12:h*.84+rnd()*h*.12;ellipse(ctx,['#fff8efb5','#eec7dfa0','#fff5e9aa'][i%3],x,y,u*(.09+rnd()*.11),u*(.037+rnd()*.04))}break;
 case 'ink-ripple':
  grad([[0,'#244c68'],[1,'#12324a']]);for(let i=0;i<14;i++){ctx.strokeStyle=i%3===0?'#8dc7d1aa':'#edf2e345';ctx.lineWidth=u*(i%3===0?.009:.004);ctx.beginPath();ctx.moveTo(0,h*(.4+i*.045));ctx.bezierCurveTo(w*.22,h*(.19+i*.065),w*.66,h*(.9+i*.01),w,h*(.37+i*.048));ctx.stroke()}break;
 case 'varsity':
  grad([[0,'#244d4b'],[1,'#143139']]);stripes(['#b39355a0','#698b8280','#244d4b'], -.6);for(const x of [w*.25,w*.75]){ctx.strokeStyle='#f5e6ba';ctx.lineWidth=u*.007;ctx.beginPath();ctx.arc(x,h*.49,u*.14,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x,h*.49,u*.115,0,Math.PI*2);ctx.stroke()}break;
 case 'moonstone':
  for(let i=0;i<15;i++){const d=h*(i/16);ctx.strokeStyle=i%4?'#b2a7a236':'#c4a36c8a';ctx.lineWidth=u*(i%4?.004:.002);ctx.beginPath();ctx.moveTo(-u*.1,d);ctx.bezierCurveTo(w*.26,d+h*.16,w*.53,d-h*.17,w+u*.1,d+h*.10);ctx.stroke()}break;
 case 'confetti':
  for(let i=0;i<42;i++){const x=rnd()*w,y=rnd()*h,r=u*(.012+rnd()*.04),color=['#ed876c','#789fb2','#e0bd65','#7eae9e','#b49ac5'][i%5];ctx.save();ctx.translate(x,y);ctx.rotate(rnd()*Math.PI);if(i%3===0)ellipse(ctx,color,0,0,r,r*.65);else if(i%3===1)polygon(ctx,color,[[0,-r],[r,r],[-r,r]]);else{ctx.fillStyle=color;ctx.fillRect(-r,-r*.35,r*2,r*.7)}ctx.restore()}break;
 }
 ctx.restore();return true;
}
const api={templates,themes,themeFor,filterTemplates,buildKitLayers,paintKitBackground};
if(typeof module!=='undefined')module.exports=api;else root.CoverDesignKit=api;
})(typeof globalThis!=='undefined'?globalThis:this);
