// Convert the offline driver to real browser input. This helper never
// changes scores, game ticks, RNG state or actors. The release contains no AI.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
let program;
export async function pilot(p,selection=true,touch=false){
 if(!program)program=(await build({stdin:{contents:"import {driver} from './lantern-driver.mjs';window.guardDriver=driver;",resolveDir:fileURLToPath(new URL('.',import.meta.url))},write:false,bundle:true,minify:true})).outputFiles[0].text;
 await p.addScriptTag({content:program});
 await p.evaluate(({selection,touch})=>{
   window.autoPick=selection;
   const decide=guardDriver(),table=['W','WD','D','DS','S','SA','A','AW'];
   const send=(code,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
   const panel=document.getElementById('llTouch');
   let prev='',recorded=-1;
   function walk(h){
     if(touch){
       const a=(h-1)*Math.PI/16;
       panel.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'mouse',button:0,buttons:1,clientX:89+(h?65*Math.sin(a):0),clientY:innerHeight-88-(h?65*Math.cos(a):0)}));
     }else{
       const next=h?table[Math.round((h-1)/4)%8]:'';
       for(const c of prev)if(!next.includes(c))send('Key'+c,false);
       for(const c of next)if(!prev.includes(c))send('Key'+c,true);
       prev=next;
     }
   }
   const f=qa.lantern;
   function next(){
     if(!f.game||f.game.over||window.stopGuard){walk(0);return}
     requestAnimationFrame(next);
     if(f.phase!=='play')return;
     const g=f.game;
     if(g.phase==='study'){
       walk(0);
       if(window.autoPick&&recorded!==g.wave){
         const opt=decide(g,f.side);
         if(opt){
           recorded=g.wave;
           setTimeout(()=>document.querySelector('[data-ll-card="'+opt[1]%3+'"]')?.click(),331);
         }
       }
       return;
     }
     if(!f.ready){walk(0);return}
     const keys=decide(g,f.side)?.[0];
     if(keys===undefined)return;
     walk(keys&63);
     if(keys&64){send('Space',true);send('Space',false)}
     if(keys&128){send('KeyE',true);send('KeyE',false)}
   }
   window.stopGuard=false;next();
 },{selection,touch});
}
