// Product titles and photo URLs from Chandelier Bookshop's Writing Books collection.
// Nominal sizes only where the merchant explicitly names the format; always confirm physical measurements.
(function(root){
 const source='https://chandelier.mv/collections/educational-books';
 const base='https://chandelier.mv';
 const rows=[
 ['campap-double-ruled-monitor-book','Campap Double Ruled Monitor Book','monitorbook.jpg?v=1614585757'],
 ['campap-single-line-monitor-books','Campap Single Line Monitor Books','monitorblue_5ff3f2d5-ed60-445c-8ca1-c7c09231d49d.jpg?v=1615005553'],
 ['campap-square-ruled-monitor-book','Campap Square Ruled Monitor Book','monitorblue_de2d400a-4333-499f-9119-8ae18f2a329f.jpg?v=1614846720'],
 ['campap-exercise-book','Campap Exercise Book No.80','08175excercisebook.jpg?v=1618037534'],
 ['write-on-by-campap-exercise-book','Write on by Campap Exercise Book','excercisebookhardcover.jpg?v=1618036805'],
 ['campap-big-square-ruled-book','Campap Big Square Ruled Exercise Book','bigsquare.jpg?v=1614836122'],
 ['campap-a5-hardcover-notebook','Campap A5 Hardcover Notebook','04647campaphardcovernotebookA5.jpg?v=1615977733','A5',148,210],
 ['campap-a4-hard-cover-notebook','Campap A4 Hard Cover Notebook','CampapA4HardCoverNotebook.jpg?v=1615093953','A4',210,297],
 ['campap-graph-pad','Campap Graph Pad','graphpad.jpg?v=1614837087'],
 ['campap-log-book-120-pages','Campap Log Book 120 Pages','graphpad_2ad0de78-a66c-4926-b952-a01a16ccfd47.jpg?v=1614846529'],
 ['campap-log-book','Campap Log Book','graphpad2_7223dcf5-ae33-4f73-aa24-7756f43336a6.jpg?v=1614837124'],
 ['campap-rialto-notebook','Campap Rialto Notebook','CampapRialtoNotebook.jpg?v=1615094490'],
 ['arto-by-campap-explorers-ruled-notebook',"Arto Explorer's Ruled Notebook",'explorersnotebook.jpg?v=1614668281'],
 ['campap-5-subject-notebook','Campap 5 Subject Notebook','Campap5SubjectNotebook.jpg?v=1615096506'],
 ['comix-fashionable-notebook','Comix Fashionable Notebook','comixfashionablenotebook.jpg?v=1615006174'],
 ['campap-spiral-notebook','Campap Spiral Notebook','spiral.jpg?v=1614846350']
 ];
 const books=rows.map(([id,name,photo,format,w,h])=>({id,name,url:base+'/products/'+id,image:base+'/cdn/shop/products/'+photo+'&width=533',format:format||null,w:w||null,h:h||null}));
 function measurements(w,h,spine){
  if([w,h,spine].some(v=>v===null||v===undefined||String(v).trim()===''))return null;
  const nums=[w,h,spine].map(Number);
  return nums.every(Number.isFinite)&&nums[0]>=10&&nums[0]<=1000&&nums[1]>=10&&nums[1]<=1000&&nums[2]>=0&&nums[2]<=100?{w:nums[0],h:nums[1],spine:nums[2]}:null;
 }
 const api={source,books,measurements};if(typeof module!=='undefined')module.exports=api;else root.CoverCatalog=api;
})(typeof window!=='undefined'?window:globalThis);
