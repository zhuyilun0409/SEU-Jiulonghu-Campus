import markup from './desk.html';
import style from './desk.css';
import {labels,layouts,options,seat,controls} from './mapping.js';

const saveKey='jiulonghu-letters.pads.1';
const $=id=>document.getElementById(id);
export function installPads(){
 const node=document.createElement('style');
 node.textContent=style;document.head.append(node);
 $('keyOverview').insertAdjacentHTML('afterend',
   '<button class="action" id="padSettings" aria-haspopup="dialog"><i data-lucide="gamepad-2"></i>手柄与同屏操控<small id="padCount"></small></button>');
 document.body.insertAdjacentHTML('beforeend',markup);
}
const xy=[
 [310,122],[342,94],[278,94],[310,66],
 [98,35,70],[302,35,70],[98,11,52],[302,11,52],
 [173,69,43],[227,69,43],[153,124],[249,124],
 [90,67],[90,121],[63,94],[117,94]
];
const write=(el,v)=>{if(el.textContent!==v)el.textContent=v};
export function padDesk(reset){
 let saved=null;
 try{saved=JSON.parse(localStorage.getItem(saveKey))}catch{}
 const config=options(saved);
 const dialog=$('padDesk'),test=$('padTester'),guide=$('padMap'),toggle=$('padEnabled');
 const drop=[['padGain','gain'],['padZone','zone'],['padMode','home'],['padSwap','swap'],['padInvert','invert']];
 const boolean=['swap','invert'];
 const rows=[0,1].map(i=>{
   const b=document.createElement('button');$('padSeats').append(b);
   b.onclick=()=>{selected=i;refresh()};return b;
 });
 test.querySelector('#padSticks').innerHTML=[153,249].map(x=>`<circle cx="${x}" cy="124" r="23" fill="#112a3d" stroke="#8eb7c0"/>`).join('');
 $('padKeys').innerHTML=xy.map(([x,y,w],i)=>`<g transform="translate(${x} ${y})" data-key="${i}">${w?
   `<rect x="${-w/2}" y="-10" width="${w}" height="20" rx="7"/>`:
   `<circle r="${i>=12?12:14}"/>`}<text y="4">${labels[i]}</text></g>`).join('');
 const dots=[...test.querySelectorAll('[data-key]')];
 let selected=0,devices=[],issue='',last=-1;
 function store(){
   try{localStorage.setItem(saveKey,JSON.stringify(config))}catch{}
   reset();refresh();
 }
 function refresh(){
   toggle.setAttribute('aria-pressed',String(config.enabled));
   write(toggle,config.enabled?'手柄已开':'手柄已关');
   for(const [id,k] of drop)$(id).value=String(+config[k]);
   const n=devices.length;
   selected=Math.min(selected,Math.max(0,n-1));
   write($('padCount'),n&&config.enabled?'已连 '+n+' 只':'');
   rows.forEach((b,i)=>{
     b.disabled=i>=n;b.setAttribute('aria-pressed',String(i===selected&&i<n));
     b.textContent='手柄 '+(i+1)+(i>=n?'　待连接':'　同屏 '+(seat(i,n,true,config)+1)+'P');
   });
   write($('padState'),issue||(n?'单人模式使用第一只手柄。同屏可搭配键盘。':'先在系统里连接手柄，再回来按一个键。支持标准布局，最多两只。'));
   last=-1;paint();
 }
 function attach(pads,message){
   devices=pads;issue=message;refresh();
 }
 function paint(){
   if(!dialog.open)return;
   const device=devices[selected];
   const data=device?controls(device,config,0,false):{bits:0,x:0,y:0,u:0,v:0};
   const {bits,x,y,u,v}=data;
   if(bits!==last){
     last=bits;
     const held=labels.filter((_,i)=>bits&(1<<i));
     write($('padSeen'),device?(held.join('　')||'拨动摇杆或按下按键'):'等待手柄');
     dots.forEach((el,i)=>el.classList.toggle('pdHit',!!(bits&(1<<i))));
   }
   for(const i of [10,11]){
     const a=xy[i][0]+Math.round(10*(i===10?x:u)),b=124+Math.round(10*(i===10?y:v));
     const pose=`translate(${a} ${b})`;
     if(dots[i].getAttribute('transform')!==pose)dots[i].setAttribute('transform',pose);
   }
 }
 function legend(){
   $('padLegend').innerHTML=layouts[guide.value].help.map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('');
 }
 function open(){
   if(dialog.open)return;
   refresh();legend();reset();
   dialog.showModal();dialog.scrollTop=0;
 }
 guide.innerHTML=Object.entries(layouts).map(([k,m])=>`<option value="${k}">${m.title}</option>`).join('');
 guide.onchange=legend;
 toggle.onclick=()=>{config.enabled=!config.enabled;store()};
 for(const [id,k] of drop)$(id).onchange=()=>{
   const v=Number($(id).value);
   config[k]=boolean.includes(k)?!!v:v;store();
 };
 $('padSettings').onclick=open;$('padClose').onclick=()=>dialog.close();
 dialog.addEventListener('close',reset);
 dialog.onkeydown=e=>e.stopPropagation();
 return {config,dialog,attach,open,paint(pads){devices=pads;paint()}};
}
