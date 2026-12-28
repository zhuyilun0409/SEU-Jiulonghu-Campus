import {ingredients,tools,recipes,tiers,rankOf,hasFeast} from './menu-data.js';
import {drawing,plateArt} from './art.js';

export const label=(node,text)=>{if(node.textContent!==String(text))node.textContent=text};
export const selected=(button,v)=>{
 if(button.getAttribute('aria-pressed')!==String(v))button.setAttribute('aria-pressed',String(v));
};
export function kitchenDesk(ctx,stats,launch,visit){
 const {$,state,network}=ctx;
 let index=0,built=false,current=stats.tool,local=false;
 const modes=[...$('ktTabs').children],choices=[];
 function mount(){
   if(built)return;
   built=true;
   $('ktDishArt').innerHTML=plateArt();
   modes.forEach((b,i)=>b.onclick=()=>{index=i;setup()});
   tools.forEach(({name,detail,tag},i)=>{
     const b=document.createElement('button');
     b.dataset.kitchenTool=i;
     b.innerHTML=`<span>${name}</span><i>${tag}</i><small>${detail}</small>`;
     b.onclick=()=>{if(!network&&!local)stats.tool=i;current=i;setup()};choices.push(b);$('ktTools').append(b);
   });
   $('ktStart').onclick=()=>launch({tool:current,study:index===1,feast:hasFeast(state)});
   $('ktHome').onclick=()=>{index=0;setup()};
   $('ktLake').onclick=visit;
 }
 function setup(status,twin=local){
   if(local!==twin)current=stats.tool;
   local=twin;
   mount();
   if(network||local)index=0;
   const book=index===2,study=index===1,fish=hasFeast(state);
   $('ktTabs').hidden=!!network||local;
   $('ktRecap').hidden=true;$('ktSetup').hidden=false;
   $('ktOptions').hidden=book;$('ktBook').hidden=!book;
   label($('ktTitle'),book?'拿手菜':network?'双人掌勺':'桃北午高峰');
   label($('ktTag'),network?'好友房 · 双人协作，共同得分':book?'本地挑战　/　已做过 '+Object.keys(stats.dishes).length+' 道菜':
     study?'不限时 · 不糊锅 · 练习不计入成绩':'热锅翻勺，准点开饭');
   modes.forEach((b,j)=>selected(b,index===j));
   if(book){
     $('ktDishes').innerHTML=recipes.map((d,i)=>`<div data-done="${!!stats.dishes[i]}" data-sea="${d.fish&&!fish}">
       <span>${d.food.map(drawing).join('')}</span><strong>${d.name}</strong><small>${d.fish&&!fish?'钓鱼后解锁':stats.dishes[i]?stats.dishes[i]+' 份':'未出过餐'}</small></div>`).join('');
     label($('ktLake'),fish?'去看游鱼志':'去湖边解锁鱼菜');
     return;
   }
   const {room,side,name,pending,error}=status||{};
   if(room)current=room.options.tool;
   const host=side===0,join=room?.state==='wait';
   choices.forEach((b,i)=>{selected(b,i===current);b.disabled=pending||!!room});
   label($('ktBest'),network?'两口锅　·　共用食材':stats.shifts?'个人最佳 '+stats.best+' 分　·　'+stats.bestServed+' 份':'第一份食材下锅后开始计时');
   label($('ktShiftTip'),network?(error|| (host?'已发出邀请，等好友在房间里点击「加入掌勺」。':room?join?name+' 邀你在桃北一起出餐，搭档的锅也能帮忙照看。':
    '已有两位同学在忙，稍后再来吧。':'各管一口锅，也能给对方下料和出餐。两人共享加餐机会，联机成绩单独结算。')):
    study?'随时切换两口锅。练习中火候停在绿区，同学都会耐心等你。':
     (fish?'校庆鱼菜已上菜单。':'在游鱼志收录任意一种鱼，可以解锁三道校庆鱼菜。')+' 连单攒满四格可加餐，短时间保温、延长等待。');
   $('ktStart').disabled=!!pending||!!host||!!room&&!join;
   label($('ktStart'),network?pending?'正在连接…':host?'等待好友':room?'接受邀请':'邀请好友掌勺':study?'开始练习':'开窗接单');
   if(local){
     label($('ktTitle'),'双人掌勺');label($('ktTag'),'同屏合作 · 一人一口锅，共用加餐');
     label($('ktBest'),'第一份食材下锅后计时 105 秒');
     label($('ktShiftTip'),'1P 左锅用数字键 1–6 下料、空格翻勺。2P 右锅用 Y U I H J K 下料、回车翻勺。也能直接点各自的食材和锅。攒满四格可按 F 加餐。');
     label($('ktStart'),'两人上岗');
   }
 }
 function recap(g,best,peer){
   const done=g.over;
   $('ktRecap').hidden=false;$('ktSetup').hidden=true;
   label($('ktTitle'),done?tiers[rankOf(g)]:g.study?'练习暂停':'窗口暂停');
   label($('ktTag'),done?peer?'好友房　/　双人协作':best?'刷新个人最佳':'收摊　/　挑战完成':
     g.study?'不用着急，慢慢试':(peer?'双方已暂停　·　':'')+'还剩 '+Math.ceil(g.remaining)+' 秒');
   $('ktNumbers').innerHTML=['总得分','出餐','完美火候','最长连单'].map((l,i)=>`<div><b>${[g.score,g.served,g.perfect,g.bestChain][i]}</b>${l}</div>`).join('');
   const top=Object.entries(g.menu).sort((a,b)=>b[1]-a[1])[0];
   label($('ktComment'),peer?'你出餐 '+g.hands[peer.side]+' 份，'+peer.name+' 出餐 '+g.hands[1-peer.side]+' 份':
     done&&top?'招牌菜 · '+recipes[top[0]].name+'　'+top[1]+' 份':'橙区颠锅，绿区出餐，金色中心拿满火候分');
   label($('ktStory'),done?'成功颠锅 '+g.flip+' 次，糊锅 '+g.burnt+' 次，超时 '+g.missed+' 单。'+(peer?'两人都同意后再来一场。':
      g.burnt?'试试保温罩，出锅时间会宽裕一些。':g.perfect<g.served/2?'火候条进金色中心时点锅，多拿 32 分。':'试试铁铲，颠锅会额外加速。'):
     '点锅切换，放好小票上的食材。也能用 A / D 选锅，数字键下料，空格颠锅或出餐。'+
      (peer?' 两人都确认后继续。':g.study?' 练习不计分，退出后可以重选。':' 暂停时不计时，重新选配会放弃当前成绩。'));
   $('ktAgain').hidden=!!peer;
   if(g.localPair){
     label($('ktComment'),'1P 左锅出餐 '+g.hands[0]+' 份　·　2P 右锅出餐 '+g.hands[1]+' 份');
     if(done)label($('ktTag'),best?'刷新同屏最佳':'同屏合作　/　收摊');
     else label($('ktStory'),'1P 用 1–6 和空格，2P 用 Y U I H J K 和回车。橙区颠锅，绿区出锅。');
   }
   $('ktReturn').disabled=!!peer?.yes;
   label($('ktReturn'),peer?.yes?'等待好友':done?peer?.requested?'接受再战':'再来一场':peer?.requested?'同意继续':'继续');
 }
 return {setup,recap};
}
