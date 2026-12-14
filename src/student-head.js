import * as T from 'three';
import {part,pivot,loft,V,TAU} from './student-geometry.js';

const skin=0xffc698;
function portrait(blink){
 const c=document.createElement('canvas');c.width=c.height=1024;
 const a=c.getContext('2d');a.scale(2,2);
 const path=(d,c)=>{a.fillStyle=c;a.fill(new Path2D(d))};
 const line=(d,c,w)=>{a.lineCap='round';a.lineWidth=w;a.strokeStyle=c;a.stroke(new Path2D(d))};
 const oval=(x,y,w,h,c)=>{a.beginPath();a.ellipse(x,y,w,h,0,0,TAU);a.fillStyle=c;a.fill()};
 const base=a.createRadialGradient(251,300,52,255,271,253);
 base.addColorStop(0,'#ffe4c4');base.addColorStop(.64,'#ffdab8');base.addColorStop(1,'#d88064');
 a.fillStyle=base;a.fillRect(0,0,512,512);
 for(const side of [-1,1]){
   a.save();a.translate(256,0);a.scale(side,1);
   const rose=a.createRadialGradient(108,292,1,108,292,57);
   rose.addColorStop(0,'#fa89673c');rose.addColorStop(1,'#f38c7200');
   oval(108,292,57,40,rose);
   path('M32 204 Q71 192 109 179 Q120 177 147 185 L117 185 Q89 199 41 212 Z','#302733');
   line('M42 224 Q92 201 132 219','#c17763',2.4);
   if(blink){
     line('M40 255 Q82 270 136 245','#352936',5.5);
   }else{
     const edge='M37 252 Q61 222 129 227 Q116 273 78 274 Q57 270 37 252';
     path(edge,'#fffdfa');a.save();a.clip(new Path2D(edge));
     const iris=a.createLinearGradient(0,222,0,273);
     iris.addColorStop(.05,'#261c30');iris.addColorStop(.53,'#7f4327');iris.addColorStop(1,'#ffb538');
     oval(80,245,26,30,'#291d2c');oval(80,245,23.4,27.4,iris);
     oval(80,242,10,18,'#211929');
     path('M60 254 Q72 274 98 255 Q83 280 60 254','#ffca61');
     path('M35 252 Q69 242 136 240 L140 219 L45 219Z','#47334742');
     oval(80-11*side,236,6,5,'#fff');oval(80+13*side,254,2.9,2.9,'#fff2bf');
     a.restore();
     path('M33 255 Q57 215 123 220 L141 215 L134 224 L142 224 L124 234 Q91 219 52 244 Z','#241b2a');
     line('M111 263 Q101 270 86 273','#70473a',2);
     line('M120 244 L131 232','#412c33',3.5);
   }
   for(let i=0;i<3;i++)line('M'+(98+i*11)+' 287 l-5 7','#da9277',1.35);
   a.restore();
 }
 path('M255 272 Q257 296 267 303 L254 310 L245 306Z','#db886a88');
 line('M251 308 L256 310','#9b5c53',2);
 line('M219 344 Q250 352 291 342','#8c514a',2.6);
 line('M239 347 Q261 349 275 345','#693b3f',1.5);
 line('M250 358 Q258 360 268 356','#ffeddb',3.6);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({map});
}

let face;
function makeFace(){
 const g=loft([
 [-.127,.009,.009,-.075],[-.121,.026,.032,-.058],[-.104,.055,.06,-.04],
 [-.076,.086,.079,-.024],[-.04,.104,.1,-.012],[.006,.111,.112,-.003],
 [.055,.112,.112,.003],[.095,.094,.1,.006],[.131,.061,.065,.008],[.143,.015,.015,.013]
 ],64,.87,4);
 const p=g.attributes.position,uv=[];
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(z<-.052){
     const nose=Math.exp(-Math.pow(x/.011,2)-Math.pow((y+.048)/.021,2));
     p.setZ(i,z-.013*nose);
   }
   uv.push(z<-.04?.5-x/.27:.02,.5+(y+.012)/.32);
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();
 return {g,open:portrait(false),closed:portrait(true)};
}

const shade=0x171927,deep=0x232436,navy=0x292c43,light=0x363b57;
function hair({ball,arrow}){
 ball(shade,0,.042,.029,.127,.122,.122);
 ball(deep,0,.085,-.009,.12,.081,.117);
 ball(shade,0,-.018,.08,.106,.103,.072);
 const normal=p=>p.clone().sub(V(0,.025,.018)).normalize();
 const palette=[deep,navy,0x262a40,deep,0x202134,navy];
 // The overlapping whorls are offset so the silhouette stays irregular in profile.
 for(let layer=0;layer<3;layer++){
   const n=[15,17,14][layer];
   for(let i=0;i<n;i++){
     const a=(i/(n-1)-.5)*[3.55,4.05,4.43][layer]+layer*.035;
     const r=[.12,.147,.151][layer],k=Math.cos(i*13.37+layer*5),q=Math.sin(i*18.7+layer);
     const p=(h,d,swivel)=>[Math.sin(a+swivel)*d,h,.014+Math.cos(a+swivel)*d];
     const height=[-.121,-.068,-.015][layer]+.038*(1-Math.cos(a))+.014*k;
     const points=[p([.03,.117,.15][layer],r*.54,-.32),p([-.007,.08,.125][layer],r*.87,-.21),
       p(height+.046,r*.94,.014*k),p(height,r*(.83+.13*q)+.012,.095+.036*q)];
     arrow(palette[(i+layer*3)%palette.length],points,[.01,.044,.028,.00025],normal,.46);
   }
 }
 for(let i=0;i<19;i++){
   const a=TAU*i/19,k=Math.sin(i*7.66),d=Math.cos(a);
   const pts=[[.019,.149,.018],[.084*Math.sin(a-.39),.163+.006*k,.016+.069*Math.cos(a-.39)],
     [.126*Math.sin(a-.14),.101+.019*k,.014+.126*Math.cos(a-.14)],
     [(.136+.016*k)*Math.sin(a),.055+.029*k+.012*d,.012+(.137+.009*k)*d]];
   arrow(palette[(i+1)%6],pts,[.006,.034,.029,.0003],normal,.34);
 }
 const front=[
  [[-.037,.14,-.063],[-.076,.119,-.105],[-.114,.066,-.086],[-.111,-.054,-.052]],
  [[.015,.145,-.062],[.09,.109,-.102],[.114,.049,-.078],[.113,-.043,-.048]],
  [[.023,.144,-.064],[.077,.103,-.12],[.096,.053,-.106],[.104,-.006,-.084]],
  [[-.016,.147,-.053],[-.064,.103,-.121],[-.084,.058,-.116],[-.077,.006,-.104]],
  [[.018,.153,-.06],[.046,.1,-.131],[.079,.059,-.125],[.09,.017,-.103]],
  [[.014,.16,-.046],[-.045,.12,-.128],[-.055,.082,-.143],[-.09,.023,-.114]],
  [[.03,.15,-.061],[.026,.109,-.144],[.049,.072,-.141],[.058,.033,-.124]],
  [[.022,.153,-.056],[-.022,.116,-.138],[-.035,.059,-.142],[-.046,.012,-.123]],
  [[.025,.161,-.058],[-.01,.124,-.14],[.002,.061,-.15],[-.017,-.012,-.12]],
  [[.041,.148,-.072],[.011,.112,-.153],[.017,.067,-.148],[.036,.023,-.128]],
 ];
 front.forEach((points,i)=>{
   if(i===8)points[3]=[-.018,.008,-.125];
   if(i===3)points[3]=[-.083,.019,-.101];
   arrow(palette[i%6],points,[.008,.029,.016,.00025],normal,.4,15);
   if(i%2||i===8){
     const [p,q]=points.slice(1,3);
     const mix=t=>p.map((v,j)=>v+(q[j]-v)*t-(j===2?.015:0));
     arrow(0x42465a,[mix(.13),mix(.29),mix(.46)],[.0001,.002,.0002],[0,0,-1],.15,5);
   }
 });
 arrow(navy,[[.03,.155,.01],[0,.198,.018],[-.037,.205,.024],[-.075,.17,.029]],[.012,.008,.0035,.0001],[0,0,-1],.51);
 for(const s of [-1,1]){
   arrow(deep,[[s*.07,.128,.0],[s*.126,.109,-.02],[s*.15,.073,-.041],[s*.164,.061,-.048]],[.012,.015,.006,.0001],normal,.32);
   arrow(navy,[[s*.108,.079,-.045],[s*.138,.029,-.04],[s*.154,.011,-.028]],[.016,.009,.0001],normal);
   arrow(deep,[[s*.094,.145,.003],[s*.126,.149,.023],[s*.158,.12,.026]],[.013,.008,.0001],normal);
 }
 arrow(deep,[[.02,.146,0],[.056,.179,.006],[.08,.172,0]],[.013,.007,.0001],[0,0,-1],.47);
 for(const d of [-1,1]){
   arrow(deep,[[d*.095,.078,-.066],[d*.113,.014,-.041],[d*.103,-.068,-.045]],[.031,.022,.0001],[d,0,-.22],.34);
 }
}
let paintedLocks;
function hairPaint(base){
 if(paintedLocks)return paintedLocks;
 paintedLocks=base.clone();
 paintedLocks.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 lock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lock=position;');
   s.fragmentShader='varying vec3 lock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float az=atan(lock.z-.013,lock.x);
    float y=lock.y+.011*sin(az*5.)+.003*sin(az*18.)+.002*sin(az*43.);
    float ribbon=1.-smoothstep(.001,.009,abs(y-.089));
    float lightEdge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    float brilliance=smoothstep(.18,.68,.52+.34*sin(az*19.)+.16*sin(az*57.));
    outgoingLight*=mix(.64,1.4,smoothstep(-.09,.15,lock.y));
    outgoingLight+=vec3(.037,.053,.085)*(ribbon*brilliance+.42*lightEdge+.18*smoothstep(.05,.165,y));
    #include <opaque_fragment>`);
 };
 return paintedLocks;
}
export function makeHead(body){
 const neck=pivot(body,0,.622,-.013),head=pivot(neck,0,.101,-.006),locks=pivot(head);
 face??=makeFace();
 const m=new T.Mesh(face.g,face.open);
 head.add(m);
 part(head,'ears',({ball,box})=>{
   for(const d of [-1,1]){
     ball(skin,d*.107,-.033,.004,.021,.034,.018,[.32,0,0]);
     ball(0xe09074,d*.12,-.031,.001,.011,.021,.011);
     ball(0xffe7b2,d*.118,-.053,-.008,.0055,.006,.004);
   }
 },true);
 const hairModel=part(locks,'hair',hair,true);
 hairModel.material=hairPaint(hairModel.material);
 return (time,move,ride,step,jump)=>{
   m.material=(time+2.06)%4.37<.118?face.closed:face.open;
   neck.rotation.x=ride?.41:.07*move-.059*jump+Math.sin(time*1.97)*.018;
   neck.rotation.y=Math.sin(time*.74)*.094*(1-move)-step*.03;
   neck.rotation.z=Math.sin(time*1.38)*.026*(1-move);
   locks.rotation.x=.026*Math.sin(time*12)*move+.036*jump;
 };
}
