(function(root){
 const sizes={A7:[74,105],B7:[88,125],A6:[105,148],A5:[148,210],"F5 (Campap)":[160,210],"150 × 210 notebook":[150,210],"165 × 210 exercise book":[165,210],"170 × 220 notebook":[170,220],"180 × 240 notebook":[180,240],"200 × 250 notebook":[200,250],"210 × 280 notebook":[210,280],"150 × 150 square":[150,150],"240 × 170 landscape":[240,170],B4:[250,353],B5:[176,250],A4:[210,297],B6:[125,176],Letter:[216,279],Legal:[216,356],A3:[297,420]};
 const papers={A5:[148,210],A4:[210,297],Letter:[216,279],Legal:[216,356],A3:[297,420],A2:[420,594],A1:[594,841],A0:[841,1189]};
 const num=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
 function geometry(s){const w=num(s.w,10,1000),h=num(s.h,10,1000),sp=num(s.spine,0,100),f=num(s.fold,0,100),b=num(s.bleed,0,20);
  if(s.mode==='tag'){return {w,h,sp:0,f:0,b,cutW:w,cutH:h,totalW:w+b*2,totalH:h+b*2,regions:{tag:[b,b,w,h],wrap:[0,0,w+2*b,h+2*b]}}}
  const cutW=2*w+sp+2*f,cutH=h+2*f;const left=[b+f,b+f,w,h],right=[b+f+w+sp,b+f,w,h],rtl=s.binding==="right";return{w,h,sp,f,b,cutW,cutH,totalW:cutW+2*b,totalH:cutH+2*b,regions:{wrap:[0,0,cutW+2*b,cutH+2*b],back:rtl?right:left,spine:[b+f+w,b+f,sp,h],front:rtl?left:right}}}
 function paperPlan(s,g=geometry(s)){
  const margin=num(s.margin,0,40),gap=num(s.gap,0,30),names=s.paper==='Auto'?Object.keys(papers):[s.paper];
  let best;
  for(const name of names){const p=papers[name];if(!p)continue;const orientations=[p,[p[1],p[0]]].filter(([pw,ph])=>s.orientation==='landscape'?pw>=ph:s.orientation==='portrait'?pw<=ph:true);const plans=orientations.map(([pw,ph])=>{const cols=s.mode==='tag'?Math.max(0,Math.floor((pw-2*margin+gap)/(g.totalW+gap))):+(g.totalW<=pw-2*margin);const rows=s.mode==='tag'?Math.max(0,Math.floor((ph-2*margin+gap)/(g.totalH+gap))):+(g.totalH<=ph-2*margin);return{name,pw,ph,orientation:pw>ph?'Landscape':'Portrait',cols,rows,count:cols*rows,fit:cols*rows>0,margin,gap}}).sort((a,b)=>b.count-a.count||((b.pw>=b.ph)===(g.totalW>=g.totalH)?1:0)-((a.pw>=a.ph)===(g.totalW>=g.totalH)?1:0));
  best=plans[0];if(best.fit)return best;}
  return best||{name:'Custom',pw:g.totalW+2*margin,ph:g.totalH+2*margin,cols:1,rows:1,count:1,fit:true,margin,gap};
 }
 const api={sizes,papers,geometry,paperPlan,num};if(typeof module!=='undefined')module.exports=api;else root.CoverGeometry=api;
})(typeof window!=='undefined'?window:globalThis);
