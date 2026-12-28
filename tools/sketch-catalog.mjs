// Run from the project root to rebuild the activity thumbnail and optional QA sheet.
import '../tests/chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const [dest='assets/activity/ink.jpg',proof]=process.argv.slice(2);
const script=await build({stdin:{contents:`
 import {drawCard} from './src/sketch/render.js';
 import {cards} from './src/sketch/cards.js';
 Object.assign(window,{drawCard,cards});`,resolveDir:process.cwd()},format:'iife',bundle:true,write:false});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true});
try{
 const p=await browser.newPage({offline:true});
 const errors=[];p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.addScriptTag({content:script.outputFiles[0].text});
 const {cover,all}=await p.evaluate(()=>{
   function canvas(w,h){return Object.assign(document.createElement('canvas'),{width:w,height:h})}
   const sheet=canvas(6*220,8*164),c=sheet.getContext('2d'),icon=canvas(900,600);
   c.fillStyle='#fffcf3';c.fillRect(0,0,sheet.width,sheet.height);c.font='15px sans-serif';c.textAlign='center';c.fillStyle='#19374d';
   for(const {id,name} of cards){
     const x=id%6*220,y=Math.floor(id/6)*164;drawCard(icon,id);
     c.drawImage(icon,x+5,y,210,140);c.fillText(name,x+110,y+156);
   }
   const pic=canvas(768,432),d=pic.getContext('2d');
   d.fillStyle='#0c666d';d.fillRect(0,0,768,432);
   for(let x=0;x<780;x+=30)for(let y=0;y<470;y+=30){d.fillStyle='#ffffff36';d.fillRect(x,y,3,3)}
   function note(id,x,y,s,k,color,tape){
     d.save();d.translate(x,y);d.scale(s,s);d.rotate(k);d.shadowColor='#0b233873';d.shadowBlur=20;d.shadowOffsetY=15;
     d.fillStyle=color;d.fillRect(-180,-130,360,260);d.shadowColor='transparent';drawCard(icon,id);d.drawImage(icon,-180,-120,360,240);
     d.fillStyle=tape;d.fillRect(-56,-144,112,36);d.restore();
   }
   note(1,116,33,.93,-.25,'#fcdeb0','#ff8872b8');note(15,649,89,.91,.24,'#fffae3','#91dcccb9');
   note(19,649,386,.9,-.21,'#ffdbca','#ffba57cb');note(5,356,223,1.29,-.12,'#fffcf3','#ffbd41cc');
   d.translate(640,180);d.rotate(.69);d.fillStyle='#ffb548';d.fillRect(-18,0,36,233);d.fillStyle='#e5533d';d.fillRect(-18,-21,36,29);
   d.fillStyle='#ffe1b2';d.beginPath();d.moveTo(-18,233);d.lineTo(18,233);d.lineTo(0,280);d.fill();d.fillStyle='#18384a';d.fillRect(-4,258,8,18);
   return {cover:pic.toDataURL('image/jpeg',.91),all:sheet.toDataURL('image/jpeg',.92)};
 });
 for(const [file,data] of [[dest,cover],[proof,all]])if(file)writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
