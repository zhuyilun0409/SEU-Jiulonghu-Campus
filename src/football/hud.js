import {clamp,dir,pitch} from './field.js';
const $=id=>document.getElementById(id);
const slots=[
 {KeyW:4,KeyA:1,KeyS:8,KeyD:2,Space:16,ShiftLeft:16,KeyE:32,KeyQ:64,KeyF:128},
 {ArrowUp:4,ArrowLeft:1,ArrowDown:8,ArrowRight:2,KeyI:16,KeyK:32,KeyJ:64,KeyL:128}
];
const actual=(bits,d)=>(bits&240)|
 (bits&1?d>0?4:8:0)|(bits&2?d>0?8:4:0)|(bits&4?d>0?2:1:0)|(bits&8?d>0?1:2:0);
const palettes=['#7de8ff','#ff9f81','#ffdb66'];
const pretty=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const pad=i=>`<div class="fcPad fcP${i}" data-pad="${i}"><div class="fcStick"><i></i></div>
 <div class="fcKeys">${[16,64,128,32].map((k,n)=>`<button type="button" data-fck="${k}">${['冲刺','传球','变向','射门'][n]}</button>`).join('')}</div></div>`;
const bars=(i,local)=>`<div id="fcBar${i}" class="fcPanel fcP${i}">
 <div><b id="fcRole${i}"></b><em><i id="fcEnergy${i}"></i></em></div><small id="fcHelp${i}"></small></div>`;
function put(el,v){if(el.textContent!==v)el.textContent=v}
export function viewControls({send,pause,cycle}){
 const hud=$('fcHud'),board=$('fcScreen'),names=['边线','跟身','全场'];
 const pressed=new Set(),pointers=new Map(),held=[0,0],last=[0,0];
 const aim=$('fcTargets'),signals=[],cards=[],map=$('fcMap'),ctx=map.getContext('2d');
 let which=[],local,side,settings=[],ready=false,angle=0,announce=0,previous=-1;
 function clear(){
   pointers.clear();pressed.clear();last.fill(0);held.fill(0);
   for(const e of board.querySelectorAll('button'))e.classList.remove('held');
   for(const e of board.querySelectorAll('.fcStick i'))e.style.transform='';
   ready=false;
 }
 function hintReset(){delete $('fcHint').dataset.until;$('fcHint').hidden=true}
 function setup(g,index){
   clear();local=g.localPair;side=index;which=local?[0,1]:[side];
   hud.classList.toggle('fcShared',local);hud.classList.remove('fcViewing');
   $('fcPlayerInfo').innerHTML=which.map((_,j)=>bars(j,local)).join('');
   board.innerHTML=which.map((_,j)=>pad(j)).join('');
   aim.innerHTML=which.map((_,n)=>`<div class="fcArrow" id="fcFlag${n}"><strong></strong><em><i></i></em><span></span></div>`).join('');
   cards.length=signals.length=0;
   for(const [j,i] of which.entries()){
     const team=g.team?0:i,tint=palettes[g.team&&i?2:team];
     cards.push({team,tint,energy:$('fcEnergy'+j),role:$('fcRole'+j),help:$('fcHelp'+j),pad:board.querySelector('.fcP'+j)});
     for(const id of ['fcFlag','fcBar'])$(id+j).style.setProperty('--fcAccent',tint);
     const el=$('fcFlag'+j);
     signals.push({el,txt:el.querySelector('strong'),bar:el.querySelector('em'),fill:el.querySelector('i')});
     cards.at(-1).pad.style.setProperty('--fcAccent',tint);
   }
   settings=which.map((_,i)=>slots[i]);
   $('fcBlue').textContent=local&&!g.team?'湖蓝 1P':!local&&!side?'湖蓝 · 我':'湖蓝';
   $('fcRed').textContent=local&&!g.team?'2P 赤橙':!local&&side&&!g.team?'我 · 赤橙':'赤橙';
   $('fcCamera').hidden=local&&innerWidth<innerHeight*1.03;
   announce=0;previous=-1;hintReset();
 }
 function commit(){
   for(let j=0;j<which.length;j++){
     const i=which[j];let bits=0;
     for(const key of pressed)bits|=settings[j][key]||0;
     for(const pointer of pointers.values())if(pointer.j===j)bits|=pointer.bits;
     held[i]=bits;
     const result=angle===1||innerWidth<innerHeight*1.03?actual(bits,local?1:dir(cards[j].team)):bits;
     if(ready&&result!==last[i]){send(i,result);last[i]=result}
     for(const b of cards[j].pad.querySelectorAll('[data-fck]'))b.classList.toggle('held',!!(bits&+b.dataset.fck));
   }
 }
 function key(e,down){
   if(e.metaKey||e.ctrlKey||e.altKey)return false;
   if(e.code==='Escape'||e.code==='KeyP'){if(down&&!e.repeat)pause();return true}
   if(e.code==='KeyV'){if(down&&!e.repeat)cycle();return true}
   let code=e.code;if(!local&&code.startsWith('Arrow'))code={ArrowUp:'KeyW',ArrowLeft:'KeyA',ArrowRight:'KeyD',ArrowDown:'KeyS'}[code];
   if(!settings.some(s=>s[code]))return true;
   if(down)pressed.add(code);else pressed.delete(code);
   if(!e.repeat)commit();return true;
 }
 function move(e){
   const input=pointers.get(e.pointerId);if(!input?.stick)return;
   const r=input.stick.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,z=e.clientY-r.top-r.height*.5;
   const n=Math.hypot(x,z),f=Math.min(1,r.width*.363/Math.max(1,n));
   input.stick.firstChild.style.transform='translate('+x*f+'px,'+z*f+'px)';
   const threshold=Math.max(6,n*.392);
   input.bits=(Math.abs(x)>threshold?x<0?1:2:0)|(Math.abs(z)>threshold?z<0?4:8:0);
   commit();
 }
 board.onpointerdown=e=>{
   const target=e.target.closest('[data-fck],.fcStick');if(!target||e.button!==0)return;
   const stick=target.classList.contains('fcStick')?target:null;
   if(stick&&[...pointers.values()].some(p=>p.stick===stick))return;
   e.preventDefault();target.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{j:+target.closest('[data-pad]').dataset.pad,stick,bits:+target.dataset.fck||0});
   if(stick)move(e);else commit();
 };
 board.onpointermove=move;
 board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
   const p=pointers.get(e.pointerId);if(!p)return;
   if(p.stick)p.stick.firstChild.style.transform='';pointers.delete(e.pointerId);commit();
 };
 $('fcPause').onclick=pause;$('fcCamera').onclick=cycle;
 function radar(g,portrait){
   if(!map.offsetWidth)return;
   const x=map.width/2,z=map.height/2;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,x*2,z*2);
   ctx.translate(x,z);ctx.lineWidth=2;ctx.strokeStyle='#edf9eab8';
   ctx.strokeRect(6-x,6-z,2*x-12,2*z-12);
   ctx.beginPath();ctx.moveTo(0,6-z);ctx.lineTo(0,z-6);ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,30,0,Math.PI*2);ctx.stroke();
   for(const d of [-1,1])ctx.strokeRect(d*(x-6),-58,-d*54,116);
   for(const p of [...g.line,g.ball]){
     if(p.active===false)continue;
     const ball=p===g.ball;
     ctx.fillStyle=ball?'#ffe783':palettes[p.team];ctx.strokeStyle=ball?'#432c13':'#183343';ctx.lineWidth=2;
     ctx.beginPath();ctx.arc(p.x*(x-6)/pitch.x,p.z*(z-6)/pitch.z,ball?6:p.k?5.5:8.5,0,Math.PI*2);ctx.fill();ctx.stroke();
     if(!ball&&which.some(i=>g.control[i]===p.n)){ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke()}
   }
 }

 function update(g,world,opening,view,review=false){
   const b=g.ball,portrait=innerWidth<innerHeight*1.03;
   const clock=pretty(Math.ceil(Math.max(0,g.limit+(g.extra?45*60:0)-g.live)/60));
   put($('fcLeft'),String(g.score[0]));put($('fcRight'),String(g.score[1]));
   put($('fcClock'),review?'精彩回放':g.practice?'练 习':(g.extra?'加时 ':'')+clock);
   if(review)return;
   const fly=g.stage==='play'&&!opening;
   const change=angle!==view||ready!==fly;angle=view;
   if(!fly){if(ready)clear();ready=false}
   else{ready=true;if(change)commit()}
   put($('fcCamera'),portrait?view===1?'跟身':'纵向':names[view]);$('fcCamera').hidden=local&&portrait;
   const banner=$('fcBanner'),hint=$('fcHint');
   banner.hidden=fly;
   if(opening){
     const d=dir(cards[0].team);
     put(banner,opening>47?(portrait||angle===1?local&&!g.team?'1P ↑      ↓ 2P':'向前进攻 ↑':local&&!g.team?'1P →      ← 2P':d===1?'向右进攻 →':'← 向左进攻'):'准备开球');
   }else if(g.stage==='goal')put(banner,(g.lastGoal.team?'赤橙':'湖蓝')+'  ·  '+(g.lastGoal.own?'对手乌龙':g.lastGoal.kind==='chip'?'挑射破门':g.lastGoal.chain?'配合破门':'进球！'));
   else if(g.stage==='extra')put(banner,'加时 · 下一球制胜');
   if(g.t!==previous&&g.t%3===0||Math.abs(previous-g.t)>2||previous<0){previous=g.t;radar(g,portrait)}
   for(const e of g.events)if(e.id>announce){
     announce=e.id;
     const message={link:'传接成功 · 短时射门加力',post:'击中门框',save:'门将扑救',tackle:'抢断成功',block:'封堵',call:'队友要球',chip:'挑射'}[e.kind];
     if(message){hint.textContent=message;hint.dataset.until=String(e.t+58)}
   }
   hint.hidden=!fly||!(Number(hint.dataset.until)>g.t);
   for(let j=0;j<which.length;j++){
     const i=which[j],p=g.line[g.control[i]],own=p.n===b.owner,pal=g.line[b.owner]?.team===p.team;
     const card=cards[j],flag=signals[j];
     const [x,y,z]=world.screen(p.x,2.11,p.z);
     const visible=z<1&&x>12&&x<innerWidth-12&&y<innerHeight-25&&y>18;
     const x0=visible?x:clamp(z>1?innerWidth-x:x,30,innerWidth-30),y0=visible?y:clamp(z>1?innerHeight:y,65,innerHeight-74);
     flag.el.style.transform='translate3d('+Math.round(x0)+'px,'+Math.round(y0)+'px,0) translate(-50%,-100%)';
     const caption=local?(j+1)+'P':'我';
     put(flag.txt,!visible?caption+' · '+(x0<innerWidth*.3?'←':x0>innerWidth*.7?'→':y0<innerHeight/2?'↑':'↓'):p.dink?'挑射':p.charge>37?'过力':p.charge>=23?'松开':p.volley?'直接打':caption);
     flag.el.classList.toggle('fcAway',!visible);flag.bar.hidden=!p.charge;
     flag.fill.style.transform='scaleX('+Math.min(1,p.charge/53)+')';
     card.energy.style.transform='scaleX('+p.energy/100+')';
     const impact=own?'射门':pal||b.owner===-1?'接射':p.reach?'回防':'抢断';
     const support=own?p.charge?'挑射':'传球':g.team?'要球':'换人';
     const cut=p.cd?(p.cd/60).toFixed(1)+'s':'变向';
     put(card.role,caption+' · '+(own?'持球':pal?'接应':'防守'));
     put(card.help,(j?'方向键　I 冲刺　K ':'WASD　空格冲刺　E ')+impact+(j?'　J ':'　Q ')+support+(j?'　L ':'　F ')+cut);
     for(const [key,txt] of [[32,impact],[64,support],[128,cut]])put(card.pad.querySelector('[data-fck="'+key+'"]'),txt);
   }
 }
 return {clear,setup,update,key,commit};
}
