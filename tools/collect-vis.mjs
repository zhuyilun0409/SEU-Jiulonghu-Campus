// Extract only existing vector paths from the VIS exports. No SVG is executed in the game.
import {chromium} from 'playwright-core';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const site='https://seuthesis-word.github.io/seu-vis.html';
const get=url=>execFileSync('curl',['-fsSL','--max-time','30',url],{encoding:'utf8',maxBuffer:2e6});
const names={seu:'东南大学标准字-横排',seuV:'东南大学标准字-竖排',en:'东南大学英文标准字-横排',motto:'校训横排',mottoV:'校训竖排',seal:'东南大学黑白校标'};
const browser=await chromium.launch({channel:'chrome'});
try{
  const p=await browser.newPage();
  const paths=await p.evaluate(html=>Array.from(new DOMParser().parseFromString(html,'text/html').images,i=>decodeURIComponent(i.getAttribute('src')||'')),get(site));
  const sheet={};
  for(const [name,stem] of Object.entries(names)){
    const link=paths.find(s=>s.startsWith('/assets/'+stem+'.')&&s.endsWith('.svg'));
    assert(link,stem);const url=new URL(link,site);assert.equal(url.origin,new URL(site).origin);
    const text=get(url.href);
    const mark=await p.evaluate(xml=>{
      const svg=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
      if(svg.localName!=='svg'||svg.querySelector('script,foreignObject,style,image,use,text,[href],[onload]'))throw Error('Expected static paths');
      const rows=[];
      for(const path of svg.querySelectorAll('path')){
        if(path.closest('defs,clipPath,mask')||path.style.fill==='none')continue;
        let transform=new DOMMatrix();
        for(let node=path;node!==svg;node=node.parentNode){
          const m=node.transform.baseVal.consolidate()?.matrix;
          if(m)transform.preMultiplySelf(m);
        }
        const {a,b,c,d,e,f}=transform;
        rows.push([path.getAttribute('d'),[a,b,c,d,e,f],path.style.fillRule||'nonzero']);
      }
      const {width,height}=svg.viewBox.baseVal;
      return {w:width,h:height,paths:rows};
    },text);
    assert(mark.paths.length>0&&mark.w>0&&mark.h>0);
    sheet[name]={...mark,source:link,sha256:createHash('sha256').update(text).digest('hex')};
    console.log(name,mark.paths.length,mark.w,mark.h);
  }
  const {seal,...wordmarks}=sheet;
  writeFileSync('assets/seal.json',JSON.stringify(seal)+'\n');
  writeFileSync('assets/vis.json',JSON.stringify(wordmarks)+'\n');
}finally{await browser.close()}
