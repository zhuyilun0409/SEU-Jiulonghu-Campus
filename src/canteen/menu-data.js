// The counter is a fictional shift in the game's existing Taobei dining hall.
export const ingredients=[
 {name:'番茄',short:'茄',color:'#e3482b',bg:'#fce3d7'},
 {name:'鸡蛋',short:'蛋',color:'#f2ac23',bg:'#fff0bc'},
 {name:'青菜',short:'菜',color:'#3c9853',bg:'#e0f2cd'},
 {name:'肉片',short:'肉',color:'#a44a2c',bg:'#f1d1bb'},
 {name:'豆腐',short:'腐',color:'#dfb777',bg:'#fff2d6'},
 {name:'鱼片',short:'鱼',color:'#408991',bg:'#d8efee'}
];
export const tools=[
 {id:'warm',name:'保温罩',detail:'出锅时间多 0.9 秒',tag:'新手'},
 {id:'soup',name:'例汤',detail:'每位同学愿意多等 6 秒',tag:'稳妥'},
 {id:'hot',name:'铁铲',detail:'颠锅增分，熟得更快',tag:'冲榜'}
];
const recipe=(name,food,heat,difficulty=0,style='炒')=>({
 name,food,heat,difficulty,style,fish:food.includes(5)
});
export const recipes=[
 recipe('番茄炒蛋',[0,1],302),
 recipe('青菜豆腐',[2,4],312),
 recipe('小炒肉片',[2,3],328),
 recipe('肉片滑蛋',[3,1],318),
 recipe('家常豆腐',[3,4],328),
 recipe('番茄豆腐',[0,4],315),
 recipe('茄汁鱼片',[5,0],344,1),
 recipe('鸡蛋炒三鲜',[1,2,3],312,1),
 recipe('红烩豆腐',[0,4,3],327,1,'焖'),
 recipe('春色小炒',[2,1,4],285,1),
 recipe('鱼片豆腐煲',[4,5,2],340,2,'焖'),
 recipe('校庆烩鱼',[5,0,2],336,2,'焖')
];
export const clockSeconds=105;
export const course=['开窗','午高峰','下课铃'];
export const tiers=['见习帮厨','窗口能手','桃北主厨','金牌掌勺'];
const bounded=(v,max=9999999)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
export function restoreKitchen(value){
 const s=value||{},done={};
 for(let j=0;j<recipes.length;j++)if(bounded(s.dishes?.[j]))done[j]=bounded(s.dishes[j]);
 return {tool:tools[s.tool]&&Number.isInteger(s.tool)?s.tool:0,shifts:bounded(s.shifts),best:bounded(s.best),served:bounded(s.served),
  bestServed:bounded(s.bestServed),bestChain:bounded(s.bestChain),perfect:bounded(s.perfect),dishes:done};
}
export function recordShift(out,g){
 if(!g.over||g.study||g.team)return false;
 const high=g.score>out.best;
 out.shifts++;out.served+=g.served;out.perfect+=g.perfect;out.best=Math.max(out.best,g.score);
 out.bestChain=Math.max(out.bestChain,g.bestChain);out.bestServed=Math.max(out.bestServed,g.served);
 for(const [id,n] of Object.entries(g.menu))out.dishes[id]=(out.dishes[id]||0)+n;
 return high;
}
export const hasFeast=state=>!!state.angling?.total;
export const rankOf=g=>g.score>=(g.team?4250:3000)?3:g.score>=(g.team?2900:1800)?2:g.score>=720?1:0;
