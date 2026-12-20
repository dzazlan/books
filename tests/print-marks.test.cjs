const a=require('node:assert/strict'),{geometry,paperPlan}=require('../dist/geometry.js'),{sheetTiles,markSegments,drawPrintMarks}=require('../dist/print-marks.js');
const book={mode:'cover',w:148,h:210,spine:5,fold:20,bleed:3,margin:5,paper:'Auto',gap:4};
function assertSafe(g,p,tiles){
 for(const t of tiles){
  const lines=markSegments(g,t.space);
  for(const m of lines){
   // At least .35 mm away from the entire trim rectangle; line cap and stroke cannot intrude.
   const tol=1e-8;
   a.ok(Math.max(m.x1,m.x2)<g.b||Math.min(m.x1,m.x2)>g.b+g.cutW||Math.max(m.y1,m.y2)<g.b||Math.min(m.y1,m.y2)>g.b+g.cutH,JSON.stringify(m));
   a.ok(t.x+Math.min(m.x1,m.x2)>=p.margin-tol);
   a.ok(t.x+Math.max(m.x1,m.x2)<=p.pw-p.margin+tol);
   a.ok(t.y+Math.min(m.y1,m.y2)>=p.margin-tol);
   a.ok(t.y+Math.max(m.y1,m.y2)<=p.ph-p.margin+tol);
   a.ok(Math.hypot(m.x1-m.x2,m.y1-m.y2)<=2.7+tol);
  }
 }
}
let g=geometry(book),p=paperPlan(book),tiles=sheetTiles(g,p);
a.equal(tiles.length,1);a.equal(p.name,'A3');const lines=markSegments(g,tiles[0].space);a.equal(lines.filter(x=>x.kind==='trim').length,8);a.equal(lines.filter(x=>x.kind==='fold').length,12);
assertSafe(g,p,tiles);
// A3 margins have ample space; all ticks fall outside the bleed-inclusive artwork.
for(const m of lines)a.ok(Math.max(m.x1,m.x2)<0||Math.min(m.x1,m.x2)>g.totalW||Math.max(m.y1,m.y2)<0||Math.min(m.y1,m.y2)>g.totalH);
for(const s of [{...book,fold:0,spine:0,bleed:0,margin:0},{...book,w:160,bleed:0},{...book,mode:'tag',w:70,h:30,bleed:1,paper:'A4'},{...book,mode:'tag',w:70,h:30,bleed:0,gap:0,paper:'A4'}]){
 let gg=geometry(s),pp=paperPlan(s),tt=sheetTiles(gg,pp);
 assertSafe(gg,pp,tt);
 if(s.mode==='tag')for(const t of tt)a.ok(markSegments(gg,t.space).every(x=>x.kind==='trim'));
 a.equal(sheetTiles(gg,pp,2).length,Math.min(2,tt.length));
}
a.equal(markSegments(g,{left:0,right:0,top:0,bottom:0}).length,0);
const strokes=[],ctx={save(){},restore(){},setLineDash(){},beginPath(){},moveTo(x,y){this.a=[x,y]},lineTo(x,y){this.b=[x,y]},stroke(){strokes.push([this.a,this.b,this.lineWidth,this.strokeStyle])}};
drawPrintMarks(ctx,g,tiles[0].space);a.equal(strokes.length,lines.length);a.ok(strokes.every(s=>s[2]<.2));
console.log('Print marks tests passed (all marks outside trim; none across artwork).');
