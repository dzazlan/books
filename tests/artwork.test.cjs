const assert=require('node:assert/strict'),{skyPixels,paperPixels,tornEdges,coverRect}=require('../dist/artwork.js');
assert.deepEqual(coverRect(300,200,100,100),[0,-50,300,300]);
assert.deepEqual(coverRect(300,200,100,100,2,1,0),[-300,0,600,600]);
const sky=skyPixels(64,40);assert.equal(sky.length,64*40*4);assert.deepEqual(sky,skyPixels(64,40));assert.ok(new Set(sky).size>70);assert.ok(sky.every((v,i)=>i%4!==3||v===255));
const paper=paperPixels(24,12);assert.equal(paper.length,24*12*4);assert.deepEqual(paper,paperPixels(24,12));
const edges=tornEdges();assert.equal(edges.length,2);assert.equal(edges[0][0][0],0);assert.equal(edges[1].at(-1)[0],1);assert.ok(edges.flat().every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1));assert.deepEqual(tornEdges(),edges);
console.log('Artwork and background layout tests passed.');
