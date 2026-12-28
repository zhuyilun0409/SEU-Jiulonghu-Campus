// A toy-scale putting tour. In play space the near tee is at positive z.
// Geometry, HUD plates, collision, predictions and the club server all use
// this table. An obstacle line runs between the centres of its round caps.
export const width=4.5,length=7,radius=.188,cup=.39,rail=.128;
export const holes=[
 {name:'北门初见',par:2,scene:'gate',tee:[0,5.36],goal:[0,-4.88],leaf:[0,.15],
  tip:'正对旗杆，约七成力。轻一点，球才会留在洞里。',hint:68,
  sand:[[-3.68,-1.5,1.43,2.65],[3.48,1.82,1.48,2.5]],
  rails:[[-4.5,-3.76,-1.26,-7],[1.26,-7,4.5,-3.76]]},
 {name:'银杏回廊',par:3,scene:'autumn',tee:[-2.25,5.6],goal:[-2.25,-5.14],leaf:[3.18,0],
  tip:'试试借侧边的木栏反弹。金色银杏叶可以顺路收集。',hint:85,
  rails:[[-4.5,.1,1.23,.1],[-4.5,-4.99,-2.49,-7],[2.66,7,4.5,5.16]],
  sand:[[-3.9,1.64,1.65,1.04],[.43,-5.45,1.16,1.92]],
  posts:[[2.78,-3.78,.43]]},
 {name:'至善水榭',par:3,scene:'pavilion',tee:[2.58,5.57],goal:[1.93,-5.36],leaf:[-2.1,.16],
  tip:'沿窄桥过湖，落水回到上一杆的位置。留意木栏的折角。',hint:63,
  water:[[-4.5,-1.49,-3.82,1.49],[-.69,-1.49,4.5,1.49]],deck:[[-3.82,-1.49,-.69,1.49]],
  rails:[[-.6,-1.47,-.6,1.48],[-3.86,-1.47,-3.86,1.49],[-4.5,-3.4,-.9,-7],[-4.5,3.4,-.9,7]],
  sand:[[3.97,2.37,1.37,.68]]},
 {name:'纪忠钟摆',par:3,scene:'clock',tee:[-.6,5.63],goal:[.6,-5.17],leaf:[-.01,-1.94],
  tip:'等挡板滑开，或从两侧绕行。它会把来球拨向侧面。',hint:72,
  slides:[[0,0,1.56,2.35,226,0]],
  posts:[[-2.89,-3,.56],[2.89,3,.56],[2.89,-3,.56],[-2.89,3,.56]],
  rails:[[-4.5,-4.56,-2.06,-7],[4.5,-4.56,2.06,-7]]},
 {name:'梅园春跳',par:3,scene:'plum',tee:[-1.86,5.53],goal:[1.9,-5.47],leaf:[-.23,-.71],
  tip:'冲上金色起跳板越过湖面，出手用七到八成力。也可以走侧桥。',hint:73,
  water:[[-2.54,-2.12,4.5,.23]],deck:[[-4.5,-2.12,-2.54,.23]],
  pads:[[0,1.02,2.99,1.25]],sand:[[-3.44,-4.81,1.5,1.21],[3.13,4.47,1.94,1.91]],
  rails:[[-2.5,-2.1,-2.5,.21],[4.5,-4.71,2.21,-7]]},
 {name:'双月相映',par:3,scene:'moon',tee:[1.88,5.41],goal:[-1.88,-5.24],leaf:[1.62,-2.3],
  tip:'蓝紫光圈成对相连，方向保持不变。传送后还有一段滑行。',hint:65,
  portals:[[-1.95,1.68],[1.95,-1.68]],
  water:[[-4.5,-.66,4.5,.66]],rails:[[-4.5,.73,4.5,.73],[-4.5,-.73,4.5,-.73]],
  posts:[[-3.23,4.3,.59],[3.23,-4.3,.59]],
  sand:[[4.27,2.57,1.94,1.49],[-4.27,-2.57,1.94,1.49]]},
 {name:'工坊风轮',par:4,scene:'gear',tee:[-2.49,5.63],goal:[2.4,-5.41],leaf:[.25,0],
  tip:'风轮会带着球改变方向。留出空隙，也可以借它加速。',hint:78,
  fans:[[-1.65,1.97,1.92,398,.34],[1.65,-1.97,1.92,-402,1.3]],
  posts:[[2.33,2.53,.52],[-2.33,-2.53,.52]],sand:[[-4,4,1.1,.88],[4,-4,1.1,.88]],
  rails:[[2.29,7,4.5,4.79],[-4.5,-4.79,-2.29,-7]]},
 {name:'湖畔夜读',par:4,scene:'library',tee:[2.44,5.78],goal:[-2.44,-5.57],leaf:[-2.53,2.72],
  tip:'先到书架缺口，再借中间光圈换边。别把球停在沙地里。',hint:58,
  portals:[[-2.62,1.56],[2.59,-1.52]],
  rails:[[-.43,7,-.43,3.7],[.43,-7,.43,-3.7],[-4.5,.18,-.5,.18],[.5,-.18,4.5,-.18]],
  sand:[[-2.15,-1.64,1.89,1.34],[2.15,1.64,1.89,1.34]],
  posts:[[.43,-3.72,.37],[-.43,3.72,.37]],
  slides:[[0,0,.59,.55,235,27]]},
 {name:'九曲折桥',par:5,scene:'bridge',tee:[-1.91,5.9],goal:[1.94,-5.93],leaf:[-1.25,-1.22],
  tip:'沿着红色折线分段推。桥栏能反弹，越接近洞口越要收力。',hint:55,
  bends:[[-1.91,4.81],[-1.91,3.51],[1.16,1.4],[1.16,.29],[-1.27,-1.17],[-1.27,-2.28],[1.94,-3.86],[1.94,-4.81]],
  half:1.43}
];
for(const h of holes){
 if(h.bends){
   h.rails=[];
   for(let i=1;i<h.bends.length;i++){
     const [x,z]=h.bends[i-1],[u,v]=h.bends[i];
     for(const d of [-h.half,h.half])h.rails.push([x+d,z,u+d,v]);
   }
 }
}
export const outer=[[-width,length,width,length],[-width,-length,width,-length],[-width,-length,-width,length],[width,-length,width,length]];
export const routes=['入校 · 基础三洞','湖心 · 机关三洞','夜游 · 进阶三洞','九洞巡游'];
export function circuit(index){
 if(index===3)return holes.map((_,i)=>i);
 if(index>=4)return [index-4];
 return [index*3,index*3+1,index*3+2];
}
export function endpoints(h,tick,fn){
 const theta=tick*Math.PI*2;
 for(const [x,z,w,amp,period,phase] of h.slides||[]){
   const u=(theta+phase*2*Math.PI)/period;
   const offset=x+amp*Math.sin(u),speed=amp*Math.cos(u)*120*Math.PI/period;
   fn(offset-w,z,offset+w,z,.188,speed,0,0);
 }
 for(const [x,z,w,period,phase] of h.fans||[]){
   const a=theta/period+phase,dx=w*Math.cos(a),dz=w*Math.sin(a);
   fn(x-dx,z-dz,x+dx,z+dz,.166,0,0,120*Math.PI/period);
 }
}
export function floor(h,x,z){
 for(const [a,b,c,d] of h.water||[])if(x>=a&&x<=c&&z>=b&&z<=d)return 'lake';
 for(const [a,b,c,d] of h.deck||[])if(x>=a&&x<=c&&z>=b&&z<=d)return 'deck';
 if(h.bends){
   for(let j=1;j<h.bends.length;j++){
     const [a,b]=h.bends[j-1],[c,d]=h.bends[j];
     if(z<=b&&z>=d)return Math.abs(x-a-(z-b)*(c-a)/(d-b))<=h.half?'deck':'lake';
   }
 }
 for(const [u,v,w,d] of h.sand||[])if(((x-u)/w)**2+((z-v)/d)**2<1)return 'sand';
 return 'green';
}
