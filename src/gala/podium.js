import * as T from 'three';
import {batch,group} from '../range/geometry.js';
import {cylinder,hoop,navy,steel,cream,black,red,gold} from './workshop.js';
import {inks,breakTicks} from './rules.js';
const {max,min,cos,sin,PI}=Math;
const ease=(a,b,t)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)};

// A little test bench behind each bay. All of the fixed parts are batched.
// The four drivers are carried over from the arena, including their headgear.
function bay(scene,id){
 const rack=group(scene),b=batch(),c=inks[id];
 const coal=0x162639;
 b.box(coal,0,.05,-1.32,2.97,4.62,.27,.108);
 b.box(navy,0,.035,-1.156,2.81,4.4,.109,.044);
 b.box(black,0,.024,-1.087,2.62,4.24,.046,.021);
 for(let i=-3;i<=3;i++)b.box(navy,i*.349,.04,-1.05,.228,4.12,.07);
 for(const sign of [-1,1]){
   const x=sign*1.298;
   b.box(coal,x,.05,-.977,.25,4.33,.154,.06);
   b.box(steel,x,.084,-.879,.135,4.192,.061,.029);
   b.box(black,x,.01,-.826,.091,3.45,.057);
   for(let k=-2;k<=3;k++)b.box(c,x,k*.44,-.78,.081,.323,.054);
   for(const y of [-1.76,1.842])b.rod(cream,[x,y,-.781],[x,y,-.695],.062,.064,6);
   for(let k=0;k<3;k++)b.box(k?navy:c,sign*(.657+k*.185),1.77,-.906,.107,.247,.096,0,[0,0,-sign*.51]);
 }
 b.ring(0x253a50,0,.24,-.875,.972,.054);
 b.ring(c,0,.24,-.907,1.131,.023);
 b.box(black,0,2.13,-.93,2.612,.215,.23,.05);
 b.box(c,0,2.133,-.805,1.84,.055,.035);
 cylinder(b,black,0,-1.419,0,1.205,.46,36);
 cylinder(b,c,0,-1.401,0,1.225,.088,36);
 cylinder(b,steel,0,-1.157,0,1.174,.123,36);
 cylinder(b,navy,0,-1.088,0,1.068,.062,36);
 hoop(b,c,0,-1.044,0,.924,.032);
 b.finish(rack,.19,.547);
 const crane=group(rack),cable=batch(),head=batch();
 cable.box(steel,0,.28,-.48,.229,1.21,.208,.05);
 cable.box(black,0,.278,-.48,.087,1.26,.226);
 const rope=cable.finish(rack,.52,.49);
 head.box(black,0,0,-.12,1.64,.415,.488,.083);
 head.box(red,0,.037,.151,1.54,.26,.135,.035);
 head.box(gold,0,.023,.226,1.42,.185,.051,.02);
 for(let i=-2;i<3;i++)head.box(black,i*.278,.023,.259,.139,.19,.03,0,[0,0,-.54]);
 head.box(cream,0,-.134,.206,.28,.063,.066,.026);
 head.finish(crane,.22,.455);
 const pincers=[-1,1].map(sign=>{
   const arm=group(crane,sign*.6,-.062,0),hinge=batch();
   hinge.rod(steel,[0,0,0],[.226*sign,-.418,0],.089,.079,8);
   hinge.rod(gold,[.226*sign,-.417,0],[.203*sign,-.876,0],.107,.128,8);
   hinge.rod(black,[.203*sign,-.876,0],[-.009*sign,-1.026,0],.103,.078,8);
   for(const [x,y] of [[0,0],[.226,-.418],[.203,-.876]]){
     hinge.rod(black,[sign*x,y,-.102],[sign*x,y,.102],.142,.142,10);
     hinge.rod(cream,[sign*x,y,.1],[sign*x,y,.121],.078,.078,6);
   }
   hinge.finish(arm,.38,.422);return arm;
 });
 return {rack,crane,rope,pincers};
}
export function podium(drivers,lite){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-7,7,4,-4,.01,60);
 scene.background=new T.Color(0x081627);
 scene.add(new T.HemisphereLight(0xfff7de,0x7a98e0,2.227));
 const lamp=new T.DirectionalLight(0xffefc6,2.37);lamp.position.set(-5,6,7);scene.add(lamp);
 const rim=new T.DirectionalLight(0x83fff1,1.62);rim.position.set(4,4,-3);scene.add(rim);
 const deck=batch();
 deck.box(0x0c2030,0,0,-2,40,28,.166);
 for(let i=-14;i<=14;i++)deck.box(0x173450,i*.71,0,-1.88,.017,28,.02);
 for(let i=-11;i<=11;i++)deck.box(0x173450,0,i*.71,-1.867,30,.016,.04);
 if(!lite)for(let j=-10;j<10;j+=2)for(let k=-8;k<10;k+=2)deck.box(0x225063,j*.71,k*.71,-1.833,.084,.081,.05);
 deck.finish(scene,0,.96);
 camera.position.set(0,2.68,18);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const slots=drivers.map((_,i)=>bay(scene,i)),v=new T.Vector3();
 let w,h,unit;
 const point=(x,y,z)=>{
   v.set(x,y,z).project(camera);
   return [(v.x+1)*w*.5,(1-v.y)*h*.5];
 };
 function draw(g,renderer,ink,quiet){
   w=innerWidth;h=innerHeight;
   const cols=w<h*.86&&g.count>2?2:g.count,rows=Math.ceil(g.count/cols);
   const available=h<420?h*.765:h-min(213,h*.267);
   unit=min(w/(3.141*cols+.286),available/(rows*5.22+.114));
   camera.left=-(camera.right=w/(2*unit));camera.top=-(camera.bottom=-h/(2*unit));
   camera.updateProjectionMatrix();
   const r=g.history.at(-1),dur=g.index+1===g.rounds?114:breakTicks;
   const real=(dur-max(0,g.left))/60,t=quiet?1.57:real;
   const bottom=max(...r.ranks),first=bottom!==1;
   const labels=[];
   for(let i=0;i<slots.length;i++){
     const {rack,crane,rope,pincers}=slots[i],driver=drivers[i];
     if(driver.root.parent!==rack)rack.add(driver.root);
     const row=Math.floor(i/cols),n=min(g.count-row*cols,cols);
     rack.position.x=(i%cols-(n-1)*.5)*3.14;
     rack.position.y=((rows-1)*.5-row)*5.09;
     const win=first&&r.ranks[i]===1,lose=first&&r.ranks[i]===bottom;
     const grab=ease(.546,.804,t),up=ease(.793,1.338,t);
     const sway=sin((t-1.4)*5.673)*.128*up;
     const raised=lose?up*1.014:0;
     rope.visible=crane.visible=lose;
     if(lose){
       crane.position.set(sway,2.088-1.207*ease(.117,.601,t)+raised,0);
       crane.rotation.z=sway*.56;
       rope.scale.y=max(.1,(2.052-crane.position.y)/1.21);
       rope.position.y=(2.052+crane.position.y)*.5-.28*rope.scale.y;
       for(let j=0;j<2;j++)pincers[j].rotation.z=(j?1:-1)*(.531-.626*grab);
     }
     const fly=win&&!quiet?Math.abs(sin((t+.08)*6.13))*.451:0;
     driver.salute(t,win,lose,raised,sway,fly);
     const [x,y]=point(rack.position.x,rack.position.y-1.86,1.12);
     labels.push({x,y,i,win,lose,pts:r.pts[i],unit});
   }
   renderer.setRenderTarget(null);renderer.render(scene,camera);ink.award(g,labels,t,quiet);
 }
 return {scene,draw};
}
