import {deal,act,face,legal,zone,lawn} from './model.js';
import {roster,cards} from './cards.js';
export const drills=[
 {name:'第一棒',topic:'出牌与移动',club:0,hp:2,points:2,hand:[1],units:[],
  goal:'用环湖骑手一回合拿下 2 点人气。',tip:'先选骑手，放到自己社长旁的空位。骑手能立刻移上草坪，再向对方社长出击。'},
 {name:'取景盲区',topic:'远程与掩护',club:1,hp:3,points:0,hand:[],units:[[0,0,38],[7,0,41],[11,1,37,2]],
  goal:'掩护挡住了社长，先打开突破口。',tip:'后排摄影社员能隔排解决迎新志愿者。再由草坪上的滑板社长进攻。'},
 {name:'冲线之后',topic:'社长技能',club:0,hp:9,points:1,charge:4,hand:[],units:[[6,0,3]],
  goal:'场上只有 4 攻，用技能凑出 9 点。',tip:'先用排球主攻进攻。再把「最后一棒」交给她，她就能以 5 攻再次出手。'},
 {name:'双人安可',topic:'入场联动',club:3,hp:6,points:3,hand:[34],units:[[6,0,28],[7,0,36]],
  goal:'让两位搭档合力拿下 6 点人气。',tip:'对吉他手使用安可返场，他会给相邻的橘子学长加成。等加成生效后再分别进攻。'},
 {name:'隔山打牛',topic:'装备与波及',club:2,hp:4,points:7,hand:[25,53],units:[[7,0,20],[11,1,43]],
  goal:'越过 6 体力的门卫，让对方人气归零。',tip:'电弧跃迁打门卫，还能波及社长。装备长焦相机让己方社长远程出击，最后用快递车。'},
 {name:'末班接驳',topic:'调位与强化',club:0,hp:6,points:5,hand:[46,49,45],units:[[1,0,3],[5,1,23],[6,0,40],[7,1,43],[8,0,37],[9,1,23]],
  goal:'草坪已满，让排球主攻打出 6 点。',tip:'用九曲桥折返腾出草坪空位，接驳车送主攻到草坪。放飞风筝强化，再进攻。'}
];
export function problem(id){
 const d=drills[id],g=deal(roster(d.club),roster((d.club+1)%4),192+id,0);
 for(const s of [0,1])act(g,s,{type:'swap',mask:0});
 // Assemble the teaching position with real cards; remove placement
 // triggers because the exercise begins on the following turn.
 for(const [i,s,unit,hp] of d.units){
   const to=zone(s).find(j=>!g.board[j]);
   g.turn=s;g.p[s].hand=[unit];g.p[s].ap=10;
   if(!act(g,s,{type:'play',i:0,to}))throw Error('Bad puzzle setup');
   const u=g.board[to];
   if(i!==to){g.board[i]=u;g.board[to]=null}
   u.hp=hp||cards[unit].life;u.used=u.moved=id===5&&s===0&&lawn.includes(i);
   if(id===5&&i===7)u.shield=true;
 }
 g.turn=0;g.round=1;g.rev=0;g.logs=[];g.fx=[];
 for(const [s,p] of g.p.entries()){
   p.hand=s?[]:d.hand.slice();p.ap=p.max=s?0:d.points;p.played=0;p.charge=s?0:d.charge||0;
 }
 g.board[face(1)].hp=d.hp;
 return g;
}
// Puzzles are deliberately small: find a shortest finish for the position
// the student actually chose, including alternate placements and targets.
export function solution(g){
 if(g.phase==='done')return g.winner===0?[]:null;
 const seen=new Set(),queue=[[g,[]]];
 for(let i=0;i<queue.length&&i<900;i++){
   const [state,path]=queue[i];
   if(path.length>=6)continue;
   for(const m of legal(state,0)){
     if(m.type==='end')continue;
     const h=structuredClone(state);
     if(!act(h,0,m))continue;
     if(h.phase==='done'&&h.winner===0)return [...path,m];
     const key=JSON.stringify([h.board,h.p[0].hand,h.p[0].charge,h.p[0].ap]);
     if(!seen.has(key)){seen.add(key);queue.push([h,[...path,m]])}
   }
 }
 return null;
}
