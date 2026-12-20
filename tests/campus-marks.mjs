// Render actual in-game camera views and the same marks used in scene textures.
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {checkJizhong} from './jizhong-signs.mjs';
import {inscriptionShots} from '../src/inscription-shots.js';
const folder='tests/venues/signs';mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']});
try{
  const p=await browser.newPage({viewport:{width:1152,height:648},offline:true});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.goto(pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#qa');
  await p.waitForFunction(()=>window.qa,null,{timeout:80000});
  await checkJizhong(p);
  const views=[['seu',0],['lib',1],['jx',2],['jxDoor',3],['jz',4],['jtb',5]];
  for(const [key,i] of views){
    const [name,h,a,b,c,d,f]=inscriptionShots[i];
    const eye=a.map((x,n)=>(x+b[n])/2),target=c.map((x,n)=>(x+d[n])/2);
    await p.evaluate(row=>{if(qa.reel.active)qa.reel.toggle();qa.reel.toggle([row])},[name,h,eye,eye,target,target,f,0,h]);
    await p.waitForFunction(value=>document.getElementById('shotName').textContent===value,name,{timeout:5000});
    await p.waitForTimeout(650);
    await p.screenshot({path:folder+'/'+key+'.jpg',quality:95,style:'#reel{display:none!important}'});
    assert.equal(await p.evaluate(()=>qa.renderer.getContext().getError()),0);console.log(key,name);
  }
  assert.deepEqual(errors,[]);await p.close();
  const proofs=await browser.newPage({viewport:{width:1600,height:1716}});
  const bundle=await build({entryPoints:['src/calligraphy.js'],bundle:true,write:false,format:'iife',globalName:'Marks'});
  await proofs.addScriptTag({content:bundle.outputFiles[0].text});
  const stamps=await proofs.evaluate(async pics=>{
    document.body.style.margin='0';const c=document.createElement('canvas');c.width=1600;c.height=1716;document.body.append(c);
    const g=c.getContext('2d');g.fillStyle='#102e2e';g.fillRect(0,0,c.width,c.height);
    const samples=[];
    for(const [text,x,y,w,h] of [['东南大学',267,127,391,125],['SOUTHEAST UNIVERSITY',267,227,399,41],['止于至善',267,306,364,80],
      ['李文正图书馆',822,111,549,101],['吴健雄学院院徽',597,237,112,112],['吴健雄学院',855,239,349,101],
      ['修己安人',595,324,127,35],['学博明辨',750,324,127,35],['存大慎微',906,324,127,35],['积健为雄',1062,324,127,35],
      ['东南大学',1206,193,77,298],['健雄书院',1352,193,86,298],['止于至善',1501,193,84,298]]){
      g.fillStyle='#f7e2ae';if(!Marks.ink(g,text,x,y,w,h))throw Error('Missing '+text);
      const a=g.getImageData(x-w/2,y-h/2,w,h).data;samples.push(a.filter((v,i)=>i%4===0&&v>156).length);
    }
    for(let i=0;i<pics.length;i++){
      const image=new Image();image.src=pics[i];await image.decode();g.drawImage(image,(i%2)*804,365+Math.floor(i/2)*451,796,447);
    }
    return samples;
  },views.map(([key])=>'data:image/jpeg;base64,'+readFileSync(folder+'/'+key+'.jpg').toString('base64')));
  assert(stamps.every(n=>n>65));await proofs.screenshot({path:'output/原版题字实机.jpg',quality:95});
  await proofs.close();console.log('PASS · masks',stamps);
}finally{await browser.close()}
