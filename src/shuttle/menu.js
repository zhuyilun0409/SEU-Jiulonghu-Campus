import {modes,ranks,relayTarget} from './model.js';
import {pairNote} from '../together.js';

const presets=[
 ['05','抢五','领先 2 分，7 分封顶'],
 ['11','十一分','领先 2 分，15 分封顶'],
 ['18','默契接力','共用三次机会，接回 18 拍']
];
function feather(){
 return `<svg viewBox="0 0 360 154" fill="none">
 <path d="M420 151C152 161 153 46-58 20" stroke="#7fe8bb" stroke-width="41" opacity=".18"/>
 <path d="M420 151C152 161 153 46-58 20" stroke="#fffbe5" stroke-width="2"/>
 <g transform="translate(212 106) rotate(46)">
 <path d="M-17 0h34c0 22-34 22-34 0" fill="#ffc778"/>
 <path d="M-19-7h38v7h-38z" fill="#17385e"/>
 <g fill="#f5f9e4" stroke="#18556a" stroke-width="1.1">
 ${[-2,-1,0,1,2].map(j=>`<path transform="rotate(${j*11}) translate(${j*5} -8)" d="M-2 0L-10-72l10-15 10 15L2 0Z"/>`).join('')}</g>
 <path d="M-28-28h56m-50 11h44" stroke="#f4bb66" stroke-width="3"/></g>
 <g stroke-linecap="round" stroke="#fffbd5" stroke-width="1.9">
 <path d="M150 121l45-34m-77 36l69-52m-48 2l39-30m80 86h18m-9-9v18m-153-88h12m-6-6v12"/></g></svg>`;
}
const localText='1P 用 Q W E 击球、A 变线、空格扑救。2P 用 U I O、J 和回车。';
const soloText='Q 高远、W 吊球、E 扣杀。A 切换直线或斜线，空格扑救。';
export function help(local){
 const phone=matchMedia('(pointer:coarse)').matches;
 return (phone?(local?'建议横屏，每人操作一侧。':'')+'点出拍键，点「斜线」可调动对手。来不及就点扑救。':local?localText:soloText)+
   ' 自动追球，来球时按一次就能预备回球。金区出拍更准，低球扣杀会转平抽。';
}
export function menus(ctx,book,launch){
 const {$,network,state}=ctx;
 $('bfPoster').innerHTML=feather();
 $('bfModes').innerHTML=presets.map(([n,m,d],i)=>`<button data-bf-mode="${i}"><b>${m}</b><small>${d}</small><i>${n}</i></button>`).join('');
 $('bfRank').insertAdjacentHTML('beforeend',ranks.map((name,i)=>`<button data-bf-rank="${i}">${name}</button>`).join(''));
 let mode=0,rank=0,local=false,status;
 const text=(id,v)=>$(id).textContent=v;
 function setup(info=status,pair=local){
   local=pair;status=info;
   $('bfSetup').hidden=false;$('bfResults').hidden=true;$('bfChange').hidden=true;
   const wait=info?.room?.state==='wait',join=wait&&info.side<0;
   const lock=info?.seated||info?.pending;
   if(wait)mode=info.room.options.mode;
   const title=network?'局域网球友':local?'同屏双人':mode===2?'人机搭档':'挑战人机';
   text('bfTitle','三号馆飞羽');text('bfDesc',title+'　·　05 号场');
   $('bfType').hidden=!!network;$('bfRank').hidden=!!network||local||mode===2;
   for(const [id,v] of [['bfPair',+local],['bfMode',mode],['bfRank',rank]]){
     for(const b of $('bfSetup').querySelectorAll('button')){
       if(!(id in b.dataset))continue;
       b.setAttribute('aria-pressed',String(+b.dataset[id]===v));
       b.disabled=!!(lock||wait);
     }
   }
   text('bfHelp',help(local));
   const note=network?info?.error||(info?.pending?'正在联系房间…':wait?(join?'收到 '+info.name+' 的邀请，赛制由对方选择。':'邀请已发出，等待另一位同学。'):'会向同一房间内的同学发送邀请。'):
     local?mode===2?'双人接力　·　最高 '+book.duobest+' / '+relayTarget+' 拍':pairNote(state,'shuttle'):
     book.played?'人机 '+book.won+' 胜　·　最长 '+book.best+' 拍　·　接力完成 '+book.relay+' 次':'发球时高远发后场，吊球发网前。每球得分，胜方发下一球。';
   text('bfNote',note);
   text('bfGo',network?join?'接受邀请':lock?'等待球友':'邀请球友':mode===2?'开始接力':'上场比赛');
   $('bfGo').disabled=!!lock;
 }
 $('bfSetup').onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   const data=b.dataset;
   if('bfMode' in data)mode=+data.bfMode;
   if('bfRank' in data)rank=+data.bfRank;
   if('bfPair' in data)local=!!+data.bfPair;
   setup();
 };
 return {setup,submit:()=>launch({mode,rank:mode===2?1:rank},local)};
}


export const alias=(i,local,network,side)=>local?i?'2P':'1P':i===side?'我方':network?'球友':'人机';
export function recap(ctx,g,status,side){
 const {$,network}=ctx,duo=g.localPair,done=g.over;
 const name=i=>alias(i,duo,network,side);
 $('bfSetup').hidden=true;$('bfResults').hidden=false;
 $('bfTitle').textContent=!done?'比赛暂停':g.relay?(g.winner===2?'接力完成':'下次接稳点'):(name(g.winner)+'获胜');
 $('bfDesc').textContent=modes[g.mode]+'　·　'+(g.relay?g.total+' / '+g.target:g.score.join('　∶　'));
 $('bfChange').hidden=!!network||!done;
 $('bfAnalysis').innerHTML=`<div>最长多拍 <b>${g.longest}</b></div><div>连续精准 <b>${g.link}</b></div><div>完成回合 <b>${g.points}</b></div>`;
 const rows=[['',''],['击球','hits'],['精准','perfect'],['扣杀','smash'],['救球','saves'],['发球得分','aces']];
 $('bfReport').innerHTML=rows.map(([title,key])=>`<div>${[0,1].map(i=>`<strong>${key?g.seats[i].stats[key]:name(i)}</strong>`).join('')}<i>${title}</i></div>`).join('');
 $('bfNote').textContent=status?.error||(status?.yes?'等另一位同学同意':!done?help(duo):g.relay?'高远球能为搭档争取时间。落点离得远时，尽早点扑救。':
   '用网前吊球吸引对方上网，再用斜线高远调动后场。');
 $('bfGo').textContent=done?network?'原班再战':'再来一局':'继续';
 $('bfGo').disabled=!!status?.yes;
}
