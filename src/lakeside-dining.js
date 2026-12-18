import * as T from 'three';
import {studio,plant,print,half} from './term-art.js';
import {daylightRoom,plaque,brass,teal,oak,walnut,glow} from './campus-rooms.js';
import {title,sans} from './lettering.js';
import {pi} from './academy-kit.js';

const stone=0xe9dfc8,bark=0x564135,ink=0x223932,chrome=0xa8b0b0;
export const hubinLabels={hubin:'进入湖滨餐厅',exitHubin:'离开湖滨餐厅',lakeMeal:'智慧自选 · 取餐',lakeFlavour:'风味窗口 · 取餐'};
export function hubinAction(x,z){
  if(z>10.32&&Math.abs(x)<3.17)return 'exitHubin';
  if(z>8.34&&x>3.68&&x<8.28)return 'returnTray';
  if(z< -6.15&&x> -13.87&&x<8.62)return x< -2.37?'lakeMeal':'lakeFlavour';
  return '';
}

function lakeshore(k){
  const {box,part,pipe,solid,group,rand}=k;
  solid(-17,2.76,0,.14,5.52,24);
  box(0xbcebf2,-17,2.61,0,.028,5.22,24,'glass');
  for(let n=-5;n<=5;n++)box(ink,-16.94,2.66,2.38*n,.129,5.32,.087,'metal');
  for(const h of [.22,3.99,5.11])box(ink,-16.93,h,0,.12,.104,24,'metal');
  box(oak,-16.73,.209,0,.5,.418,24,'wood');
  box(0xad946b,-20,-.19,0,6.14,.23,64,'outside');
  for(let n=-15;n<=15;n++)pipe(ink,[-23,-.1,n*2],[-23,.914,n*2],.033);
  for(const y of [.24,.58,.91])pipe(bark,[-23,y,-31],[-23,y,31],.039);
  const water=new T.Mesh(new T.PlaneGeometry(147,370),new T.ShaderMaterial({
    uniforms:{sun:k.day,t:{value:0},sky:{value:k.scene.background}},
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform vec3 sky;uniform float t,sun;
      void main(){float w=sin(p.x*7.4+sin(p.y*2.11+t*.41)+t*.76)*cos(3.53*p.x+p.y*.4-t*.48);
      float sparkle=pow(max(0.,w),5.)*exp(-abs(p.y-1.)*.094);
      float coast=1.-smoothstep(-24.,-14.,p.x+2.8*w+2.*sin(p.y*.48));
      vec3 col=mix(vec3(.009,.034,.056),vec3(.036,.175,.156),sun)+sky*(.44+.113*w-.265*coast)+sparkle*sky;
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  water.position.set(-96,-.86,0);water.rotation.x=-half;group.add(water);k.anim.push(t=>{water.material.uniforms.t.value=t});
  for(let n=-4;n<=4;n++){
    const v=n*28,h=7.7+Math.sin(n*4)*3;
    box(0xd9cdb8,-139,h*.5,v,12,h,26,'outside');
    for(let j=1;j<h;j+=2.47)box(0x466378,-132.9,j,v,.23,1.21,24,'outside');
    box(0x4a5252,-139,h,v,13,.59,27,'outside');
  }
  for(let j=-49;j<50;j++){
    const z=j*2.5,x=-113+Math.sin(z*.062)*7+rand()*5;
    part('globe','outside',0x60824b,x-28,-1.41,z,63,4,25,0,false);
    for(let n=0;n<12;n++)part('leaf','outside',[0x426c46,0x5c844d,0x7e973c,0xc88837][Math.abs(j)%4],x+rand()*4,1.5+rand()*4,z+rand()*3,4,3.8,4,rand(),false);
  }
  for(const z of [-12,-4,9,17]){
    pipe(bark,[-21.22,-.21,z],[-21.56,4.19,z],.156,'outside');
    for(let n=0;n<67;n++){
      const a=n*2.4,r=2.97*rand();
      part('leaf','outside',n%3?0x72923a:0x506f33,-21.48+Math.cos(a)*r,5.28-r*.45+rand(),z+Math.sin(a)*r,1.53,1.446,1.67,a,false);
    }
  }
}
function counters(k){
  const {box,part,pipe,cylinder,group}=k;
  for(let i=0;i<4;i++){
    const x=-10.72+5.38*i;
    box(0x204f46,x,.48,-8.79,5.33,.96,1.62,'paint',true);
    for(let l=0;l<29;l++)box(0x608879,x-2.54+l*.18,.446,-7.969,.049,.83,.048,'metal');
    box(stone,x,.998,-8.79,5.371,.11,1.85);
    box(ink,x,3.55,-8.9,5.36,1.847,1.74,'metal');
    plaque(k,['智慧自选','时令小炒','风味厨房','面点档'][i],['SELF SERVICE','SEASONAL','LOCAL FLAVOURS','NOODLES'][i],x,3.23,-8,5.239,.985,teal);
    box(glow,x,2.619,-8.3,5.23,.05,.345,'light');
    box(0xb9dfdb,x,1.532,-8.1,5.14,.96,.033,'glass');
    for(const d of [-1,1])pipe(chrome,[x+d*2.49,1,-8.1],[x+d*2.49,2.63,-8.1],.031);
    for(let j=0;j<8;j++){
      const u=x+(j-3.5)*.59;
      box(chrome,u,1.106,-8.54,.548,.137,.71,'metal');
      for(let l=0;l<17;l++)part('leaf','paint',[0x679443,0xa8442a,0xde8537,0xf4ce76,0x7b9a3f][(i+j)%5],u+(k.rand()-.5)*.405,1.182+k.rand()*.056,-8.55+(k.rand()-.5)*.58,.146,.073,.153,l,false);
    }
    box(ink,x+1.97,1.331,-8.14,.38,.43,.07);box(0x77dbc1,x+1.97,1.35,-8.098,.289,.247,.01,'light');
  }
  box(0x4a332e,12.96,.59,-8.08,6.49,1.18,1.73,'wood',true);
  box(stone,12.96,1.216,-8.08,6.61,.104,1.8);
  plaque(k,'咖啡甜点','COFFEE & BAKERY',12.96,3.414,-8.25,6.554,1.09,walnut);
  box(0xdfefe9,11.65,1.76,-7.94,3.46,1.03,1.235,'glass');
  for(let i=0;i<2;i++){
    box(chrome,11.64,1.302+i*.446,-7.91,3.478,.051,1.145,'metal');
    for(let j=0;j<7;j++){
      const x=10.3+j*.448,y=1.403+i*.446;
      cylinder(i?0xe5a365:0x744334,x,y,-7.7,.343,.162);cylinder(0xffe7c2,x,y+.093,-7.7,.338,.035);
      part('globe','paint',0xba3425,x,y+.145,-7.7,.079,.099,.079);
    }
  }
  box(chrome,14.88,1.64,-8.13,1.48,.75,.812,'metal');box(ironDark,14.88,1.59,-7.719,1.39,.46,.032);
  for(let n=0;n<5;n++)cylinder(stone,14.36+.255*n,2.116,-8.18,.177,.224);
  print(group,5.31,2.32,11.67,3.31,.78,pi,(g,h)=>{
    g.fillStyle='#155344';g.fillRect(0,0,1000,h);g.fillStyle='#ffedc5';title(g,'餐盘回收',500,h/2,839,137,13,sans,600);
  });
  box(ink,5.5,.52,11.29,3.79,1.04,1.02,'metal',true);
  for(let j=0;j<8;j++)box(chrome,5.6,1.071+.035*j,11.28,.68,.034,.45,'metal');
}
const ironDark=0x172726;
export function lakeside(world,seats,id){
  const view=daylightRoom(25),base=view.light;
  view.light=(sun,fill,scene,x,state,day)=>{base(sun,fill,scene,x,state,day);sun.position.set(x-25,9+day*5,5)};
  const k=studio(world,seats,id,view),{box,part,pipe,solid,cylinder,sit,pool}=k;
  box(0xe0d6c5,0,-.125,0,34,.25,24,'floor',true);box(0xede5d6,0,5.36,0,34,.28,24,'paint',false,0,false);
  for(const s of [-1,1])box(stone,0,2.6,s*12,34,5.2,.178,'paint',true);
  box(walnut,17,2.6,0,.22,5.2,24,'wood',true);
  for(let n=0;n<58;n++){
    const x=-16.6+n*.58;
    box(n%2?oak:0xc89c69,x,4.966,0,.121,.422,24,'wood');
    if(n%5===0)box(glow,x+.22,5.05,0,.097,.032,23.77,'light');
  }
  for(const d of [-1,1])box(ink,d*1.07,1.59,11.79,2.069,3.18,.141);
  plaque(k,'南门出口','EXIT',0,3.55,11.65,3.81,.77,teal,pi);
  lakeshore(k);counters(k);
  for(const x of [-9.88,9.56])for(const z of [-5.7,1.33,8.76]){
    cylinder(stone,x,2.615,z,.719,5.23);solid(x,2.615,z,.65,5.231,.65);
    for(const y of [.185,3.876,4.011])cylinder(brass,x,y,z,.747,.087,'metal');
  }
  function chair(x,z,angle,type,c){
    cylinder(walnut,x,.22,z,.303,.44,'wood');part('soft','paint',c,x,.447,z,.541,.121,.542,angle);
    part('soft','paint',c,x+.258*Math.sin(angle),.728,z+.258*Math.cos(angle),.553,.517,.105,angle);
    solid(x,.498,z,.54,.996,.54);sit(x,z,angle,angle,type);pool(x,z,.52,.53);
  }
  for(const z of [-5.2,-1.37,2.49,6.36,9.44]){
    const x=-15.36;
    box(oak,x,.71,z,1.04,.097,2.84,'wood',true);box(ink,x,.34,z,.318,.674,2.38);
    for(const d of [-1,1])chair(x+.956,z+.724*d,half,'lakeCoffee',0x387364);
    plant(k,x,z,.641,.76);pipe(ink,[x,5,z],[x,2.71,z],.016);cylinder(glow,x,2.61,z,.438,.234,'light');
  }
  for(const x of [-6.68,-2.615,3.14,6.63,13.11])for(const z of [-3.53,.277,4.15,7.81]){
    if(z>7&&x===6.63)continue;
    const cafe=x>10;
    box(cafe?walnut:oak,x,.711,z,2.665,.087,1.103,'wood',true);
    for(const d of [-1,1]){
      box(ink,x+d*.96,.358,z,.125,.712,.912,'metal');
      for(const u of [-.669,.669])chair(x+u,z+d*.948,d>0?0:pi,cafe?'lakeCoffee':'meal',cafe?0xaf633d:teal);
    }
    pipe(ironDark,[x,5,z],[x,2.87,z],.015);cylinder(brass,x,2.826,z,.562,.19,'metal');cylinder(glow,x,2.72,z,.455,.032,'light');
    pool(x,z,2.12,2.28,true);plant(k,x,z,.453,.757);
  }
  for(const z of [-3.62,1.28,7.41])plant(k,15.82,z,1.991);
  return k.finishRoom();
}
