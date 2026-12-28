import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {panelTexture} from '../party/art.js';
import {batch,enamel,garnish} from './ingredients.js';
const {sin,cos,PI,sqrt}=Math;
const dark=0x293c45,black=0x1d2b32,cream=0xfffaea,red=0xbc3c22,steel=0x9fafb3,light=0xf5e0bb,wood=0xa85323;
export const stoveColors=[0x16746c,0xc74828];
const plane=(o,w,d,y,m)=>{
 const a=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-PI/2),m);
 a.position.y=y;o.add(a);return a;
};
function shadow(o,x,y,z,w,d,strength=.34){
 const map=panelTexture(96,96,c=>{
   const a=c.createRadialGradient(48,48,24,48,48,48);
   a.addColorStop(0,'#1a0f07');a.addColorStop(.52,'#1a0f07b4');a.addColorStop(1,'#1a0f0700');
   c.fillStyle=a;c.fillRect(0,0,96,96);
 });
 const a=plane(o,w,d,y,new T.MeshBasicMaterial({map,transparent:true,opacity:strength,depthWrite:false}));
 a.position.set(x,y,z);return a;
}
export function worktop(scene){
 const canvas=panelTexture(1024,512,(g,w,h)=>{
   let seed=7811;
   const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   for(let i=0;i<8;i++){
     const y=i*64;
     g.fillStyle=['#d69659','#d69458','#dea465','#dca267','#cb8a4f','#d6985b'][Math.floor(rand()*6)];
     g.fillRect(0,y,w,64);
     g.strokeStyle='#73360651';g.lineWidth=1.3;
     g.beginPath();g.moveTo(0,y+.7);g.lineTo(w,y+.7);g.stroke();
     g.fillStyle='#ffe1a362';g.fillRect(0,y+2,w,1);
     for(let t=0;t<133;t++){
       const x=rand()*w,l=60+rand()*415,j=y+3+rand()*58;
       g.strokeStyle=rand()>.43?'#77351316':'#fff5c91c';g.lineWidth=.24+rand()*1.27;
       g.beginPath();g.moveTo(x,j);g.bezierCurveTo(x+l*.33,j+3,x+l*.71,j-3,x+l,j+4*rand()-2);g.stroke();
     }
     for(let j=0;j<2;j++){
       g.strokeStyle='#8b4b1a17';g.lineWidth=1.1;g.beginPath();g.ellipse(rand()*w,y+26+rand()*17,20+rand()*61,4+rand()*8,0,0,2*PI);g.stroke();
     }
   }
 });
 canvas.wrapS=canvas.wrapT=T.RepeatWrapping;canvas.repeat.set(3.4,6.8);
 plane(scene,38,38,-.011,new T.MeshLambertMaterial({map:canvas,color:0xffefdc}));
 const b=batch();
 // Tile splashback, wooden trim and brass ticket rail along the service edge.
 b.box(0,.016,-5.27,34,.04,7.6,0xb0c9b7);
 for(let i=0;i<28;i++){
   for(let j=-4;j<=4;j++){
     const x=(i-13.5)*.82,z=-3.364+j*.414;
     b.box(x,.044,z,.804,.04,.4,(i+3*j)%5===0?0xb9d3bc:0xd2e2cc);
   }
 }
 b.soft(0,.09,-1.51,28,.15,.137,.037,0x884c2c);
 b.soft(0,.166,-1.495,28,.022,.103,.009,0xfabd62);
 enamel(scene,b,'桃北 · 窗口木案');
}
function condiment(b,x,z,color,salt=false){
 b.round(x,.084,z,.346,.265,.154,0xefeede,30);
 b.ring(x,.169,z,.337,.023,cream);
 b.ring(x,.151,z,.331,.014,0x226361);
 b.round(x,.135,z,.308,.291,.046,color,27);
 if(salt)for(let i=0;i<35;i++){
   const a=i*2.39,k=.245*sqrt(i/35);b.bead(x+k*cos(a),.163+.042*(1-k*4),z+k*sin(a),.033,.032,.027,0xfff6cd);
 }else{
   for(let i=0;i<27;i++){
     const a=i*2.36,r=.249*sqrt(i/27);
     b.bead(x+cos(a)*r,.159,z+sin(a)*r,.026,.009,.04,i%3?0xdd421e:0xffae2f,a);
   }
 }
}
function bottle(b,x,z,base,label,h,cap){
 b.shell(x,.027,z,[[.001,0],[.158,0],[.178,.03],[.178,h*.69],[.091,h*.85],[.087,h],[.001,h]],base,21);
 b.round(x,h*.451,z,.18,.18,h*.329,label,24);b.round(x,h+.021,z,.094,.094,.125,cap,14);
 b.round(x,h+.151,z,.03,.071,.152,cap,12);b.ring(x,h+.029,z,.086,.012,light,PI*2,0,19);
}
function crock(b,x,z){
 b.round(x,.291,z,.261,.193,.541,cream,24);
 b.ring(x,.556,z,.25,.022,0x286563);
 b.ring(x,.49,z,.246,.016,0x286563);
 b.round(x,.557,z,.231,.23,.011,0x473621,24);
 for(let i=0;i<11;i++){
   const a=2.399*i;
   b.shape(new T.CylinderGeometry(.024,.014,.979+.19*cos(a),7),i%3?0xad5d31:0x653524,
     x+.142*cos(a),.886,z+.132*sin(a),.22*sin(a),0,-.196*cos(a));
 }
}
function produce(b,x,z){
 b.round(x,.081,z,.657,.53,.151,0xa75427,32);b.ring(x,.156,z,.64,.027,0xd28a46);
 for(let j=0;j<3;j++){
   const a=2.399*j,px=x+.306*cos(a),pz=z+.306*sin(a);
   b.bead(px,.284,pz,.245,.229,.249,0xe54923);
   for(let i=0;i<3;i++)b.bead(px,.498,pz,.094,.023,.026,0x52782c,PI*i/3);
   b.bead(px-.09,.482,pz+.049,.056,.011,.023,0xff9f65,-.571);
 }
 for(let i=0;i<8;i++){
   const a=i*.44;b.bead(x-.36+.041*i,.358,z-.39-.012*i,.22,.06,.093,i%2?0x418142:0x699f36,a*.4);
 }
}
export function dressing(scene){
 const a=new T.Group(),b=new T.Group();scene.add(a,b);
 for(const [i,o] of [a,b].entries()){
  const k=batch();
  k.soft(0,.046,0,1.16,.078,2.37,.035,0xf4d59a);
  k.soft(0,.091,0,1.067,.024,2.29,.012,0xb67543);
  if(!i){
    bottle(k,.21,-.708,0x493524,0xe8ca81,1.012,0xd93219);
    bottle(k,-.237,-.624,0xd07b18,0x8a2418,.857,0xe5aa4b);
    condiment(k,.02,.62,0xffe29e,true);condiment(k,-.049,-.039,0x8c3016);
    produce(k,-.213,1.97);
  }else{
    crock(k,.021,-.69);
    const toss=batch();condiment(toss,.041,.143,0x307835);
    for(let j=0;j<27;j++)garnishAt(toss,j);
    const pile=enamel(o,toss,'葱花碟');pile.position.y=.1;
    for(let j=0;j<4;j++){
      k.round(0,.184+j*.064,.816,.39,.241,.138,cream,25);
      k.ring(0,.237+j*.064,.816,.387,.011,0x367666);
    }
    k.ring(0,.447,.816,.344,.012,0x438585);
    const cloth=panelTexture(128,128,(c,w,h)=>{
      c.fillStyle='#f5eacc';c.fillRect(0,0,w,h);
      for(let i=0;i<4;i++){
       c.fillStyle='#a3311f65';c.fillRect(32*i,0,16,h);c.fillRect(0,32*i,w,16);
      }
    });
    const mat=new T.MeshLambertMaterial({map:cloth,side:T.DoubleSide});
    const towel=new T.Mesh(new RoundedBoxGeometry(1.01,.048,.817,1,.018),mat);
    towel.position.set(.005,.048,1.79);towel.rotation.y=.25;o.add(towel);
  }
  shadow(o,.065,.01,.071,1.78,3.33,.51);
  enamel(o,k,'备餐台 · '+i);
 }
 function garnishAt(b,i){
   const a=2.4*i,r=.235*sqrt(i/27);
   b.ring(.041+r*cos(a),.178+cos(a)*.012,.143+r*sin(a),.032,.012,i%2?0x89bb39:0x75a132,2*PI,0,9);
 }
 return [a,b];
}
export function stove(scene,index){
 const base=new T.Group(),pot=new T.Group(),plate=new T.Group();
 base.add(pot,plate);scene.add(base);
 const b=batch(),hue=stoveColors[index],side=index?1:-1;
 shadow(base,.074,.006,.067,3.35,3.17,.57);
 b.soft(0,.129,0,2.336,.244,2.195,.093,hue);
 b.soft(0,.224,0,2.355,.11,2.213,.047,steel);
 b.soft(0,.27,0,2.291,.068,2.148,.031,0xd5ded2);
 b.round(0,.308,0,.974,.977,.037,dark,50);
 b.ring(0,.338,0,.78,.033,0xa3947c);
 b.ring(0,.344,0,.619,.044,black);
 for(let i=0;i<4;i++){
   const x=(i%2?1:-1),z=(i>1?1:-1);
   b.round(1.008*x,.313,.927*z,.042,.04,.017,0x889aa0,9);
   b.box(1.008*x,.324,.927*z,.061,.006,.008,0x475963);
   b.soft(.629*x,.385,.629*z,.32,.156,.074,.028,dark,-x*z*.788);
 }
 b.soft(.29*side,.202,1.119,.71,.095,.125,.03,black);
 for(const q of [-1,0,1])b.box(.29*side+q*.057,.252,1.117,.03,.005,.051,0x97b7a6);
 enamel(base,b,'搪瓷炉 · '+index);
 const p=batch();
 // Wok profile with a hammered, dark centre and polished rolled lip.
 p.shell(0,0,0,[[.001,.028],[.543,.036],[.688,.089],[.795,.179],[.876,.284],[.935,.408],
    [.94,.435],[.915,.453],[.887,.366],[.834,.28],[.773,.199],[.671,.124],[.526,.072],[.241,.065],[.001,.064]],0x303a40,60);
 p.ring(0,.45,0,.932,.024,0xa6b2af,PI*2,0,60);
 p.ring(0,.342,0,.875,.018,hue,PI*2,0,55);
 p.ring(0,.255,0,.81,.004,0x414a50,PI*2,0,54);
 p.ring(0,.089,0,.57,.006,0x68523c,PI*1.63,.27,34);
 p.ring(0,.071,0,.491,.006,0xa17238,PI*.64,1.03,21);
 const handle=new T.Group();pot.add(handle);handle.rotation.y=side*1.106;
 p.soft(0,.422,-1.04,.453,.112,.133,.049,dark);
 for(const d of [-1,1])p.soft(d*.169,.392,-.925,.098,.125,.211,.03,steel);
 const w=enamel(pot,p,'熟铁炒锅',14);w.rotation.y=handle.rotation.y;
 const h=batch();
 h.soft(0,.381,1.011,.176,.132,.33,.052,steel);
 h.soft(0,.405,1.36,.209,.177,.56,.081,wood);
 h.soft(0,.406,1.622,.21,.179,.062,.023,0x6b381f);
 h.soft(0,.41,1.097,.21,.183,.06,.024,0xe9b355);
 h.bead(-.054,.481,1.345,.033,.014,.193,0xe69349);
 h.ring(0,.396,1.727,.076,.016,0xd2b679,PI*2,0,19);
 for(let sign of [-1,1])h.bead(sign*.087,.381,.865,.041,.042,.032,0xa8a38e);
 enamel(handle,h,'木柄与铜环');
 const sauce=new T.Mesh(new T.CircleGeometry(.581,36).rotateX(-PI/2),new T.MeshPhongMaterial({color:0xea7626,shininess:47,transparent:true,opacity:.6}));
 sauce.position.y=.085;pot.add(sauce);
 const flames=new T.Mesh(new T.TorusGeometry(.842,.058,7,43).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xff9b28,transparent:true,opacity:.8,depthWrite:false}));
 flames.position.y=.498;base.add(flames);
 const active=new T.Mesh(new T.TorusGeometry(1.028,.026,6,50).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffd76b}));
 active.position.y=.329;base.add(active);
 const tray=batch();tray.soft(0,0,0,1.95,.064,1.693,.032,0xad5334);
 tray.soft(0,.035,0,1.863,.052,1.624,.022,0x753c2c);
 tray.shell(0,.064,0,[[0,.015],[.628,.021],[.775,.131],[.783,.172],[.742,.174],[.623,.121],[0,.104]],cream,40);
 tray.ring(0,.23,0,.749,.012,0x297267);
 tray.bead(.086,.178,0,.587,.116,.552,0xfffcdf);
 for(let i=0;i<71;i++){
   const a=i*2.39;
   tray.bead(.07+.536*cos(a),.232+.024*sin(i*5.46),.506*sin(a),.043,.027,.027,i%3?0xfffce0:0xf8e8c7,a);
 }
 for(const j of [-1,1])tray.soft(.832+j*.048,.127,0,.049,.053,1.441,.021,0xffcb79,.008);
 enamel(plate,tray,'出餐盘');plate.visible=false;
 return {base,pot,plate,active,flames,sauce};
}
