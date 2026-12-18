import {transact,basketCost} from './handset/model.js';
import {studio,plant,print} from './term-art.js';
import {daylightRoom,plaque,southWindows} from './campus-rooms.js';
import {title,sans} from './lettering.js';

const mint=0x136858,metal=0x394c51,cream=0xf4efe0,orange=0xda6827;
const sections=[
  ['文具纸品','纸张与文具',['方格本','黑色中性笔','便签纸']],
  ['烘焙早餐','面包与麦片',['全麦吐司','燕麦片','牛角包']],
  ['休闲零食','零食与点心',['海盐饼干','话梅糖','小麻花']],
  ['日用百货','生活日用',['抽纸','洗衣液','牙刷']],
  ['冷藏饮品','冷藏鲜饮',['乌龙茶','鲜牛奶','酸奶']]
];
const goods=sections.flatMap(s=>s[2]);
export const restoreBasket=raw=>Array.isArray(raw)?raw.filter(item=>goods.includes(item)).slice(0,8):[];
export const shopLabels={store:'进入橘园超市',exitStore:'走出超市',checkout:'收银台 · 结账',
  ...Object.fromEntries(sections.map(([name],i)=>['shelf'+i,'选购 · '+name]))};
const positions=[-7.64,-2.83,2.83,7.64];
export function shopAction(x,z){
  if(z>7.23&&Math.abs(x)<2.94)return 'exitStore';
  if(x>4.7&&x<9.58&&z>3.31&&z<7.9)return 'checkout';
  if(z< -5.97&&Math.abs(x)<10)return 'shelf4';
  const i=positions.findIndex(v=>Math.abs(v-x)<1.97);
  return i>=0&&z> -5.96&&z<4.08?'shelf'+i:'';
}
export function shopUse(action,{state,sounds,save,notify},{say,close}){
  const term=state.term,basket=term.basket;
  const where='橘园超市　 /　 购物篮 '+basket.length+' 件';
  function receipt(){
    const options=[];
    if(basket.length){
      options.push(['确认结账',()=>{
        const total=basketCost(basket);close();
        if(!transact(state,'橘园超市 · '+basket.join('、'),-total)){notify('余额不足 · 购物篮已保留，打开手机校园卡充值');return}
        term.receipt=basket.splice(0);save();sounds.success();notify('已打包 · '+term.receipt.length+' 件　−¥'+total);
      }]);
      options.push(['放回最后一件',()=>{basket.pop();save();receipt()}]);
    }
    options.push(['继续逛逛',close]);
    say('收银台',basket.length?basket.join('、')+'\n合计 ¥'+basketCost(basket)+'　校园卡余额 ¥'+state.handset.balance.toFixed(2):term.receipt.length?'上次的小票：'+term.receipt.join('、'):'购物篮还是空的。',options,'橘园超市　 /　 购物篮 '+basket.length+' 件');
  }
  if(action==='checkout')return receipt();
  const [,name,items]=sections[+action.slice(-1)];
  const options=basket.length<8?items.map(item=>[item,()=>{basket.push(item);sounds.confirm();save();close();notify('放入购物篮 · '+item)}]):[];
  const prices=items.map(item=>item+' ¥'+basketCost([item])).join('　');
  options.push(['离开货架',close]);say(name,prices+'\n'+(basket.length===8?'购物篮装满了。':(basket.length?basket.join('、')+'\n共计 ¥'+basketCost(basket):'今天想带点什么？')),options,where);
}

const productColors=[0xf29738,0xb84135,0x528cad,0x48774a,0xf6df9e,0x674d7e,0xede0d6];
function shelf(k,x,i){
  const {box,solid,pipe,group,rand}=k,z=-1.2;
  solid(x,1,z,1.24,2,8.34);
  box(metal,x,.13,z,1.19,.236,8.29,'metal');box(cream,x,1,z,.107,1.76,8.2);
  for(let n=0;n<6;n++)box(metal,x,.996,z-4.07+n*1.628,.166,1.992,.065,'metal');
  for(let row=0;row<5;row++){
    const y=.29+row*.366;box(cream,x,y,z,1.226,.049,8.18,'metal');
    for(const d of [-1,1]){
      box(mint,x+.607*d,y,z,.044,.067,8.2);
      for(let j=0;j<32;j++){
        if(rand()<.038)continue;
        const v=z-3.95+j*.255,h=.182+.097*rand(),u=x+d*(.417+.041*rand());
        const col=productColors[(row*2+i*3+Math.floor(j/4))%7];
        const bottle=i===3&&row<3;
        k.part(bottle?'stem':'box','paint',col,u,y+h*.5+.028,v,bottle?.208:.283,h,.213,0,false);
        box(j%4?cream:orange,u+.144*d,y+.047+h*.51,v,.013,h*.319,.154,'paint',false,0,false);
        if(bottle)k.part('stem','paint',mint,u,y+h+.051,v,.085,.056,.085,0,false);
        if(j%4===1)box(0xffda87,x+d*.636,y,v,.007,.062,.19,'paint',false,0,false);
      }
    }
  }
  for(const d of [-1,1]){
    const v=z+d*4.13;
    box(mint,x,1.061,v,1.251,1.99,.131);
    print(group,x,1.091,v+d*.073,1.186,1.863,d>0?0:Math.PI,(g,h)=>{
      g.fillStyle=i%2?'#db622b':'#166659';g.fillRect(0,0,1000,h);g.fillStyle='#fff9e4';
      title(g,'0'+(i+1),500,419,717,563,4,sans,750);g.fillRect(118,788,761,8);
      title(g,sections[i][0],500,1031,847,192,3,sans,600);
      title(g,['STATIONERY','BAKERY','SNACKS','DAILY'][i],500,1266,780,87,7,sans,500);
    },256);
  }
  for(const d of [-1,1])pipe(metal,[x+d,4.44,z],[x+d,3.33,z],.013);
  plaque(k,sections[i][0],'0'+(i+1),x,3.053,z,3.047,.768,i%2?orange:mint);
}

export function store(world,seats,id){
  const k=studio(world,seats,id,daylightRoom(16)),{box,part,cylinder,solid}=k;
  box(0xe1ded2,0,-.11,0,22,.22,18,'floor',true);box(cream,0,4.49,0,22,.164,18,'paint',false,0,false);
  box(mint,0,2.24,-9,22,4.48,.15,'paint',true);southWindows(k,22,9,4.42);
  for(const d of [-1,1]){
    box(cream,11*d,2.22,0,.162,4.44,18,'paint',true);
    box(mint,.987*d,1.429,8.85,1.965,2.86,.19);
    box(0x4b787d,.987*d,1.524,8.723,1.811,2.435,.036);
    box(orange,.987*d,1.2,8.695,1.873,.147,.018);
    for(let j=0;j<8;j++)box(mint,d*10.84,3.799,-7.91+j*2.083,.151,.731,2.081);
  }
  plaque(k,'出口','EXIT',0,3.31,8.733,3.83,.69,mint,Math.PI);
  for(let n=-5;n<=5;n++){
    box(metal,n*1.937,4.197,0,.051,.078,18,'metal');
    for(const z of [-5,0,5])box(cream,n*1.937,4.121,z,.107,.058,4.721,'light');
  }
  for(let i=-5;i<=5;i++){
    const x=i*1.803;
    box(metal,x,1.52,-8.271,1.8,3.04,1.33,'metal',true);
    box(0x455969,x,1.581,-7.59,1.742,2.51,.041);
    for(const d of [-1,1])box(cream,x+d*.811,1.565,-7.302,.024,2.28,.043,'light');
    for(let n=0;n<5;n++){
      const y=.468+n*.448;
      box(cream,x,y,-7.381,1.59,.045,.44,'metal');
      for(let m=0;m<8;m++){
        const u=x-.683+m*.194;
        part('stem','paint',productColors[(n+i+7+Math.floor(m/4))%7],u,y+.189,-7.374,.163,.3,.163,0,false);
        part('stem','paint',cream,u,y+.186,-7.374,.167,.114,.167,0,false);
        part('stem','paint',orange,u,y+.356,-7.374,.072,.051,.072,0,false);
      }
    }
    box(0x70bfcf,x,1.561,-7.169,1.62,2.247,.024,'glass');
    solid(x,1.47,-7.32,1.79,2.941,.42);
  }
  plaque(k,'冷藏鲜饮','CHILLED DRINKS',0,3.674,-8.08,6.9,1.081,mint);
  positions.forEach((x,i)=>shelf(k,x,i));
  box(mint,7.719,.548,6.56,5.3,1.096,1.041,'paint',true);box(cream,7.719,1.113,6.56,5.47,.07,1.146);
  plaque(k,'收银台','CHECKOUT',7.529,3.132,6.626,4.52,.89,orange,Math.PI);
  for(const x of [6.46,8.91]){
    box(metal,x,1.342,6.498,.078,.41,.089);box(metal,x,1.673,6.498,.773,.48,.073);
    box(0x92d2bd,x,1.679,6.453,.684,.389,.019,'light');cylinder(orange,x-.6,1.225,6.343,.138,.167);
  }
  k.person(7.711,7.582,0,0x32775c,0x392316,true);
  for(let i=0;i<8;i++){
    const y=.264+i*.089;
    box(mint,-4.521,y,6.945,.66,.323,.509);box(orange,-4.521,y+.162,6.945,.69,.038,.54);
  }
  solid(-4.521,.53,6.945,.68,1.06,.54);plant(k,-9.26,7.61,1.9);
  return k.finishRoom();
}
