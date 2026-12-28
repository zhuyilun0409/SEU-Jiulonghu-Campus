import {award} from './field-day/model.js';
// One device, two sets of keys. Store the shared best and completed
// rounds in the host's slot, never in solo awards or network match data.
export const localGames={
 dispatch:{name:'双人值班',keys:'各管一辆车，接同一批同学。1P 用数字 1–8、空格，2P 用 Q W E R T Y U I、回车。双方确认后一起发车。'},
 football:{name:'双人足球',versus:true,keys:'1P 用 WASD 移动、空格冲刺、E 射门、Q 传球、F 变向。2P 用方向键移动、I 冲刺、K 射门、J 传球、L 变向。可以对抗，也能同队。'},
 shuttle:{name:'双人羽球',versus:true,keys:'1P 用 Q W E 击球、A 变线、空格扑救。2P 用 U I O 击球、J 变线、回车扑救。支持单挑和默契接力。'},
 'party:basket':{name:'双人街篮',versus:true,keys:'1P 用 WASD 移动，E 投篮，Q 假投，F 变招。2P 用方向键移动，K 投篮，J 假投，L 变招。防守时自动切换到盖帽、抢断和滑步。'},
 'party:duel':{name:'双人对决',versus:true,keys:'1P 用 Q W E，2P 用 U I O 放技能。A / D 和 J / L 闪身，S 和 K 掌击。三局两胜，能看双人回放。'},
 mailRide:{name:'双人骑行',keys:'1P 用 A / D 投递，W 开顺风。2P 用左右方向键投递，上键开顺风。可选合投或竞赛。'},
 canteenRush:{name:'双人掌勺',keys:'一人照看一口锅，左锅用 1–6 下料，空格颠锅。右锅用 Y U I H J K 下料，回车颠锅。'},
 lantern:{name:'双人守灯',keys:'1P 用 WASD、空格和 E。2P 用方向键、回车和 M。共同点灯，各自选课，靠近倒下的搭档就能救人。'},
 gala:{name:'双人派对',keys:'1P 用 WASD 移动、E 冲撞、空格做动作。2P 用方向键、J 冲撞、K 做动作。可再加两台电脑。'},
 ascent:{name:'双人枪战',keys:'单挑、混战或组队打电脑。1P 用 WASD 移动，E 射、Q 扔汽水、F 冲。2P 用方向键和 J、K、L。也能切回经典攀登。'}
};
const safe=n=>Number.isInteger(n)&&n>=0&&n<=1e7?n:0;
const exists=id=>Object.hasOwn(localGames,id);
export function restoreTogether(raw){
 const data={};
 for(const id of Object.keys(localGames)){
   const r=raw?.[id];
   data[id]={played:safe(r?.played),best:safe(r?.best),last:safe(r?.last)};
   if(localGames[id].versus){
     const wins=[safe(r?.wins?.[0]),safe(r?.wins?.[1])],prev=r?.prev;
     if(wins[0]+wins[1]>data[id].played)wins.fill(0);
     Object.assign(data[id],{wins,prev:(prev===0||prev===1)&&wins[prev]?prev:-1});
   }
 }
 return data;
}
export function pairRecord(state,id,round,score){
 if(!exists(id)||localGames[id].versus||!round?.over||round.sharedSaved||!round.localPair)return;
 const ledger=state.together[id],before=ledger.best;
 round.sharedSaved=true;
 ledger.played++;ledger.last=safe(score);ledger.best=Math.max(before,ledger.last);
 return ledger.last>before;
}
export function versusRecord(state,id,round,winner){
 if(!exists(id)||!localGames[id].versus||!round?.localPair||round.sharedSaved||
    !(winner===0||winner===1||winner===-1))return;
 const r=state.together[id];
 award(state.fieldDay,id,round,winner);
 round.sharedSaved=true;r.played++;
 if(winner>=0)r.wins[winner]++;
 r.last=winner<0?0:r.prev===winner?r.last+1:1;r.prev=winner;
 r.best=Math.max(r.best,r.last);
 return r;
}
export function pairNote(state,id,climb=false){
 if(id==='gala'){
   const a=state.gala;
   return a?.pairs?'同屏 '+a.pairs+' 场 · 1P '+a.duos[0]+' 胜，2P '+a.duos[1]+' 胜':'双人派对 · 首次出场';
 }
 if(id==='ascent'&&!climb){
   const a=state.ascent?.arena;
   return a?.local?'同屏枪战 '+a.local+' 场 · 组队获胜 '+a.coop+' 场':'同屏枪战 · 首次开战';
 }
 const r=state.together?.[id];
 if(!r?.played)return localGames[id]?.versus?'同屏单挑 · 首场对决':'同屏双人 · 首次搭档';
 if(localGames[id]?.versus)return '同屏 '+r.played+' 场 · 1P '+r.wins[0]+' 胜，2P '+r.wins[1]+' 胜';
 return '同屏 '+r.played+' 局 · 最高 '+r.best+' 分';
}
