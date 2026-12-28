import {layouts,mapFor} from './mapping.js';

const $=id=>document.getElementById(id);
const menu=['@ok','@back',null,null,'@prev','@next',null,null,null,'@start',null,null,'@up','@down','@left','@right'];
const gallery=['@launch','@back','@random','@star','@prev','@next','@meet',null,'@back','@back',null,null,'@up','@down','@left','@right'];
const panel=[null,'@back','@prefs',null,null,null,null,null,'@gallery','@back'];
const review=['Space','Escape','KeyS','KeyV','KeyA','KeyD',null,null,null,'KeyP',null,null,null,null,'ArrowLeft','ArrowRight'];
const study=[['Digit1','Digit2','Digit3'],['Digit7','Digit8','Digit9']].map(([a,b,c])=>[null,c,a,b,,,,,,'KeyP']);
const steps={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
const visible=b=>b&&!b.disabled&&!b.closest('[inert]')&&b.getClientRects().length>0;
const first=(target,query)=>[...target.querySelectorAll(query)].find(visible);
const focus=el=>{if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'})}};
const primary={
 dayMeet:'#dayAdvance',
 inkDesk:'#ikModal button,#ikVeil button,#ikSide button.ikGo,#ikSide button',
 fcDesk:'#fcGo',
 nkStudio:'#nkContent button',
 ctDesk:'#ctGo,#ctResume,#ctAgain',
 dbDesk:'#dbGo,#dbStart,#dbKnow',
 gaDesk:'#gaGo',birdDesk:'#bfGo',postDesk:'#pmGo',booksDesk:'#sbGo,#baGo',lanternDoor:'#llGo',
 kitchenDoor:'#ktReturn,#ktStart',puttDoor:'#pgContinue,#pgEnter',
 fishClub:'#afContinue,#afLaunch',lawnHub:'#lfContinue,#lfStart',
 duelSession:'#sdStart,#duelResume,#duelStart,#duelReplay'
};
function move(target,direction,def){
 const from=target.contains(document.activeElement)?document.activeElement:null;
 const items=[...target.querySelectorAll('button')].filter(visible);
 if(!from||!items.includes(from)){focus(def||items[0]);return}
 const center=el=>{
   const r=el.getBoundingClientRect();
   return [r.x+r.width/2,r.y+r.height/2];
 };
 const [x,y]=center(from);
 let best=null,cost=Infinity;
 const horizontal=direction==='left'||direction==='right';
 const sign=direction==='left'||direction==='up'?-1:1;
 for(const b of items){
   if(b===from)continue;
   const [u,v]=center(b);
   const a=sign*(horizontal?u-x:v-y),side=Math.abs(horizontal?v-y:u-x);
   if(a<5)continue;
   const rank=a+.71*side+side*side/(a+25);
   if(rank<cost){cost=rank;best=b}
 }
 focus(best);
}
function selectTab(root,n){
 const tabs=[...root.querySelectorAll('#gbTabs button')];
 const at=tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true'||b.classList.contains('active'));
 if(tabs.length)tabs[(Math.max(0,at)+n+tabs.length)%tabs.length].click();
}
function openMenu(dialog,kind='menu'){
 return {kind,node:dialog,token:dialog.id+'-'+(dialog.dataset.view||''),ui:true,
   keys:kind==='panel'?panel:kind==='gallery'?gallery:menu};
}
function playing(kind,game){
 return {kind,pair:!!game?.localPair,token:kind+(game?.localPair?':pair':'')};
}

export function places(ctx,desk){
 const {session,party,match,network,paused,blocked}=ctx;
 const book=$('activityBook'),pause=$('panel'),battle=$('duelSession');
 function where(){
   if(desk.dialog.open||document.hidden||$('boot'))return null;
   if(book?.open)return openMenu(book,'gallery');
   if($('dayMeet')?.open)return openMenu($('dayMeet'));
   if(ctx.sketch?.dialog.open)return {...openMenu(ctx.sketch.dialog),token:'ink-'+ctx.sketch.phase+'-'+$('ikModal').hidden};
   if(ctx.nook?.active){
     if(ctx.nook.overlay)return {...openMenu(ctx.nook.dialog),token:'nook-'+ctx.nook.overlay};
     return {kind:'nook',ui:true,token:'nook-'+!!ctx.nook.game.selected};
   }
   if(ctx.depot?.active){
     if(ctx.depot.phase==='work'&&$('dbGuide').hidden)return playing('dispatch',ctx.depot.game);
     return openMenu(ctx.depot.dialog);
   }
   if(match?.active){
     const view=battle.dataset.view;
     if(view==='play')return playing('duel',match.game);
     return ['setup','pairs','pause','result'].includes(view)?openMenu(battle):null;
   }
   if(party.active){
     const kind=party.game?.kind,view=party.dialog.dataset.view;
     if(view==='play')return layouts[kind]?playing(kind,party.game):null;
     if(['break','setup','summary','menu','choose','lobby'].includes(view))return openMenu(party.dialog);
     return null;
   }
   for(const [kind,activity] of session){
     if(!activity)continue;
     if(activity.dialog.open)return openMenu(activity.dialog);
     if(!activity.active)continue;
     if(kind==='books'&&activity.game?.brawl)return playing('bookfight',activity.game);
     if(kind==='shuttle'&&activity.phase==='review')return {...playing('review',activity.game),keys:review};
     if(kind==='light'&&activity.game.phase==='study')return playing('study',activity.game);
     return playing(kind,activity.game);
   }
   if(ctx.kite3d?.active)return $('kiteBreak')?.open?openMenu($('kiteBreak')):playing('kite');
   if(blocked())return null;
   if(pause.open)return openMenu(pause,'panel');
   if(paused())return null;
   return playing('campus');
 }
 function map(place,i){
   if(place.kind==='study')return study[i];
   return place.keys||mapFor(place.kind,place.pair,i);
 }
 function action(place,id){
   const {kind,node}=place;
   if(kind==='nook'){ctx.nook.pad(id);return}
   if(kind==='dispatch'&&id.startsWith('job')){ctx.depot.pad(Number(id[3]),id.slice(4));return}
   if(id==='prefs'){desk.open();return}
   if(id==='gallery'){if(!network)$('openGallery')?.click();return}
   if(!node?.open)return;
   if(kind==='panel'){
     if(id==='back')pause.querySelector('.top .close')?.click();
     return;
   }
   if(kind==='gallery'){
     if(id in steps){
       const b=node.querySelector('#gbList [aria-pressed=true]');
       if(!b)return;
       focus(b);
       b.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,cancelable:true,code:steps[id],key:steps[id]}));
     }else if(id==='prev'||id==='next')selectTab(node,id==='prev'?-1:1);
     else if(id==='launch'&&$('gbTournament'))$('gbTournament').click();
     else $(({back:'gbClose',launch:'gbLaunch',meet:'gbMeet',star:'gbStar',random:'gbRandom'})[id])?.click();
     return;
   }
   const cup=node===party.dialog;
   const query=cup?'#cupGo':primary[node.id];
   const def=query?first(node,query):null;
   if(id in steps||id==='prev'||id==='next'){
     move(node,id==='prev'?'left':id==='next'?'right':id,def);return;
   }
   if(id==='back'){
     if(node.id==='dbDesk'){$('dbClose').click();return}
     if(cup&&party.dialog.dataset.view==='break')$('cupGo')?.click();
     else if(node.id==='kiteBreak')send('KeyP',true);
     else {
       const event=new Event('cancel',{cancelable:true});
       if(node.dispatchEvent(event)&&node.open){
         const button=first(node,'[aria-label*="关闭"],[id$="Close"],[data-duel-close]');
         button?.click();
       }
     }
     return;
   }
   if(id==='start'||id==='ok'){
     const b=document.activeElement;
     if(node.id==='kiteBreak'){send('KeyP',true);return}
     const pick=id==='ok'&&node.contains(b)&&b?.tagName==='BUTTON'&&visible(b)?b:def;
     pick?.click();
   }
 }
 function send(code,down){
   if(!code)return;
   const key=code==='Space'?' ':code.startsWith('Key')?code.slice(3).toLowerCase():code;
   dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,bubbles:true,cancelable:true}));
 }
 return {where,map,action,send};
}
