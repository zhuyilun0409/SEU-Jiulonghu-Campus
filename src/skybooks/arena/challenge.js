import {defaults} from './rules.js';
// Optional solo drills. They are instantiated only by the local session.
// Room options never select a loadout, a medal goal or a modifier.
export const lessons=[
 {title:'黑板值日',stage:0,mode:0,rule:0,level:0,gun:2,
   twist:'双方都用板擦散射炮。靠近再开火，距离越近击退越强。',
   goals:['击飞 2 次','至少留 2 颗星'],test:p=>[p.kos>=2,p.lives>=2]},
 {title:'乒乓选修',stage:1,mode:0,rule:0,level:0,gun:5,
   twist:'乒乓球会沿书梯反弹。站在低处，把球从桥下打回去。',
   goals:['收下 1 份空投','60 秒内获胜'],test:(p,t)=>[p.picked>=1,t<=60]},
 {title:'纸翼社团',stage:0,mode:2,rule:0,level:1,gun:4,wings:true,
   twist:'全员携带纸翼和纸飞机。长按跳跃滑翔，还能再跳一次。和队友一起守住蓝队。',
   goals:['亲手击飞 2 次','全队都在场'],test:(p,t,g)=>[p.kos>=2,p.lives>0&&g.seats[1].lives>0]},
 {title:'汽水派对',stage:2,mode:1,rule:0,level:1,gun:6,fizz:true,
   twist:'每两秒补一罐汽水。扔出后再按一次就能引爆，留意会合上的书。',
   goals:['投出 3 罐汽水','达成 2 连击'],test:p=>[p.tossed>=3,p.spree>=2]},
 {title:'夜间测绘',stage:2,mode:0,rule:2,level:2,gun:3,skates:true,
   twist:'直尺光束能一击把人打出界。穿上轮滑鞋，看到蓄光线就冲刺。',
   goals:['25 秒内获胜','一颗星也没丢'],test:(p,t)=>[t<=25,!p.losses]},
 {title:'毕业联赛',stage:1,mode:1,rule:1,level:2,
   twist:'四人换枪赛。最后要用粉笔收尾，率先完成六次击飞。',
   goals:['60 秒内获胜','达成 3 连击'],test:(p,t)=>[t<=60,p.spree>=3]}
];
export function challenge(index){
 const row=lessons[index];
 if(!Number.isInteger(index)||!row)return null;
 const {stage,rule,mode,level}=row;
 return {...defaults(),stage,rule,mode,level,lives:3};
}
export function grade(g){
 const row=lessons[g.lesson];
 if(!row||!g.over||g.winner!==0||g.practice||g.people!==1)return null;
 const achieved=row.test(g.seats[0],Math.max(0,g.t-77)/60,g);
 return {achieved,stars:1+achieved.filter(Boolean).length};
}
export function progress(marks){
 const k=marks.findIndex(v=>!v);
 if(k>=0)return k;
 return Math.max(0,marks.findIndex(v=>v<3));
}
