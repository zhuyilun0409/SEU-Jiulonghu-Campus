import * as T from 'three';
import {pieces,panelTexture,label} from '../party/art.js';
import {court,net} from './flight.js';
const {PI,abs}=Math;
const ivory=0xe2eee6,ink=0x173049,steel=0x426373,ochre=0xf1a854;
const W=16.8,H=8.85;
function matTexture(lite){
 const n=lite?1024:2048;
 return panelTexture(n,n/2,(ctx,w,h)=>{
   const unit=w/W;
   ctx.scale(unit,h/H);ctx.translate(W*.5,H*.5);
   const path=(x,z,r,b,c='#f5faed',a=.042)=>{
     ctx.strokeStyle=c;ctx.lineWidth=a;ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(r,b);ctx.stroke();
   };
   ctx.fillStyle='#326d78';ctx.fillRect(-9,-5,18,10);
   const gradient=ctx.createLinearGradient(-7,3,6,-3);
   gradient.addColorStop(0,'#138477');gradient.addColorStop(.55,'#259582');gradient.addColorStop(1,'#52a581');
   ctx.fillStyle=gradient;ctx.fillRect(-7.49,-3.85,14.98,7.70);
   ctx.fillStyle='#08475530';
   for(const i of [-1,1])ctx.fillRect(-6.7,i<0?-3.05:2.59,13.4,.46);
   for(const n of [-court.post,-court.side,court.side,court.post])path(-6.7,n,6.7,n);
   for(const d of [-1,1]){
     for(const x of [court.back,court.long,court.short])path(x*d,-3.07,x*d,3.07);
     path(d*court.short,0,d*court.back,0);
     path(d*7.49,-3.85,d*7.49,3.85,'#eae3b8',.021);
     path(-7.49,d*3.85,7.49,d*3.85,'#eae3b8',.021);
     ctx.save();ctx.translate(d*7.12,0);ctx.rotate(d*PI/2);
     ctx.fillStyle='#f5f0cd';ctx.textAlign='center';ctx.font='bold 0.22px system-ui,sans-serif';ctx.fillText('S E U    /    1 9 0 2',0,.07);ctx.restore();
   }
   ctx.globalAlpha=.12;
   for(let i=0;i<12;i++){
     const x=.035+i*.068,z=.78*Math.sqrt(1-(x/.86)**2);
     for(const j of [-1,1])path(j*x,z,j*x,-z,'#a4ffc3',.027);
   }
   ctx.globalAlpha=1;path(0,-3.05,0,3.05,'#041a2938',.085);
   // Soft top light and the tall clerestory cast unobtrusive bands across the PU.
   ctx.save();ctx.transform(1,0,-.54,1,0,0);
   for(let j=-3;j<=2;j++){
     const x=j*4.95;
     const sun=ctx.createLinearGradient(0,-5,0,3);
     sun.addColorStop(0,'#ffe6af70');sun.addColorStop(1,'#ffe9b200');
     ctx.fillStyle=sun;for(let i=0;i<4;i++)ctx.fillRect(x+i*.79,-4.65,.73,8);
   }
   ctx.restore();
   for(const i of [-1,1])for(const j of [-1,1]){
     const x=i*4.9,z=j*2.6;
     const light=ctx.createRadialGradient(x,z,0,x,z,2.35);
     light.addColorStop(0,'#b9fbff29');light.addColorStop(1,'#ecfff300');
     ctx.fillStyle=light;ctx.fillRect(x-2.35,z-2.35,4.7,4.7);
   }
   ctx.setTransform(1,0,0,1,0,0);let seed=6234;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   ctx.globalAlpha=.052;ctx.fillStyle='#e3ffe9';
   for(let n=0;n<24000;n++)ctx.fillRect(rand()*w,rand()*h,1.5,1.3);
 });
}
function beam(batch,a,b,r,c){
 const end=new T.Vector3(...b),mid=new T.Vector3(...a),diff=end.clone().sub(mid);
 const geo=new T.CylinderGeometry(r,r,diff.length(),6);
 geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize()));
 batch.add(geo.translate(...mid.lerp(end,.5).toArray()),c);
}


function web(){
 const map=panelTexture(768,96,(c,w,h)=>{
   c.fillStyle='#0c2433a0';
   for(let x=0;x<w;x+=6)c.fillRect(x,0,1.1,h);
   for(let y=0;y<h;y+=6)c.fillRect(0,y,w,1.1);
   c.fillStyle='#ffffff';c.fillRect(0,0,w,5);
   c.fillStyle='#c4cdd2';c.fillRect(0,h-2,w,2);
 });
 const g=new T.PlaneGeometry(6.1,.76,16,1);
 const a=g.attributes.position;
 for(let i=0;i<a.count;i++){
   const dx=a.getX(i);
   a.setY(i,a.getY(i)+net(dx)-.38);
 }
 g.rotateY(PI/2);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false}));
 mesh.material.forceSinglePass=true;mesh.renderOrder=1;return mesh;
}
function courts(scene,lite){
 const courtPlane=new T.PlaneGeometry(W+.006,H+.006).rotateX(-PI/2);
 const floor=new T.InstancedMesh(courtPlane,new T.MeshBasicMaterial({map:matTexture(lite)}),9);
 const positions=new T.Matrix4(),netting=web(),parts=pieces();
 let id=0;
 for(const i of [-1,0,1])for(const j of [-1,0,1]){
   const x=W*i,z=H*j;
   floor.setMatrixAt(id++,positions.makeTranslation(x,0,z));
   if(j===1&&!i)continue;
   const n=netting.clone();n.position.set(x,0,z);scene.add(n);
   for(const d of [-1,1]){
     const a=z+d*3.052;
     parts.box(x,.092,a+d*.22,.32,.184,.54,ink);
     parts.box(x,.193,a+d*.22,.29,.025,.51,ochre);
     parts.round(x,.782,a,.029,.04,1.564,ivory,8);
     parts.round(x,.462,a,.061,.061,.865,0x153956,10);
     parts.round(x,.868,a,.062,.062,.08,ochre,10);
     beam(parts,[x,.213,a+d*.38],[x,.78,a],.024,steel);
   }
 }
 scene.add(floor);
 parts.solid(scene,'羽网 · 三号馆');
}
function wallMap(){
 return panelTexture(2048,768,(c,w,h)=>{
   const glass=c.createLinearGradient(0,0,0,h*.61);
   glass.addColorStop(0,'#6691ad');glass.addColorStop(.39,'#c3e1ec');glass.addColorStop(.77,'#ffe3ad');glass.addColorStop(1,'#aec6bb');
   c.fillStyle=glass;c.fillRect(0,0,w,h);
   // A softened band of trees behind the high windows.
   let seed=23117;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let k=0;k<640;k++){
     c.fillStyle=['#6e888399','#748e7dcc','#c2be88b0','#87a79cc7','#f7da95ab'][k%5];
     const x=rand()*w,y=395+rand()*74+Math.cos(x*.015)*24;
     c.beginPath();c.arc(x,y,6+32*rand(),0,2*PI);c.fill();
   }
   c.fillStyle='#243c4c';c.fillRect(0,447,w,321);
   for(let x=0;x<w;x+=8){c.fillStyle=x%16?'#bb8759':'#d9a775';c.fillRect(x,460,6,129)}
   c.fillStyle='#244659';c.fillRect(0,592,w,176);
   for(let x=0;x<w;x+=128){
     c.fillStyle='#283c48';c.fillRect(x,601,2,167);
     c.fillStyle='#224058';c.fillRect(x,0,7,447);
     c.fillStyle='#ffffff80';c.fillRect(x+7,0,2,447);
   }
   for(const y of [47,198,351,440,584,757]){
     c.fillStyle='#172e40';c.fillRect(0,y,w,7);
     c.fillStyle='#ecf2dc';c.fillRect(0,y,w,2);
   }
 });
}
function emblem(scene,z){
 const banner=panelTexture(1536,240,(c,w,h)=>{
   c.fillStyle='#112c41';c.fillRect(0,0,w,h);c.strokeStyle='#e3b46c';c.lineWidth=4;
   c.strokeRect(10,10,w-20,h-20);
   c.fillStyle='#f6deb0';c.font='900 139px system-ui';c.fillText('03',58,165);
   c.fillRect(294,41,4,158);
   c.font='700 78px system-ui';c.fillStyle='#effcf4';c.fillText('九龙湖  ·  体育馆三号馆',370,117);
   c.fillStyle='#8bc6c7';c.font='650 35px system-ui';c.fillText('JIULONGHU     /     BADMINTON      +      SEU   1902',374,184);
   c.translate(1340,124);c.rotate(-.48);
   c.fillStyle='#f2c379';c.beginPath();c.arc(0,33,28,0,PI);c.fill();
   for(let x=-2;x<=2;x++){c.rotate(x*.21);c.fillStyle='#f0ebd9';c.fillRect(0,-78,10,99);c.rotate(-x*.21)}
 });
 label(scene,9.23,1.442,banner,0,4.09,z+.18);
 return banner;
}
function shell(scene,lite){
 const roof=pieces(),batch=pieces(),lamps=pieces(),glass=wallMap(),back=-H*1.5-.16;
 const pane=new T.PlaneGeometry(25.8,10.4);
 const mat=new T.MeshBasicMaterial({map:glass});
 function place(x,z,a){
   const wall=new T.Mesh(pane,mat);wall.position.set(x,5.14,z);wall.rotation.y=a;
   if(Math.abs(a)===PI*.5)wall.scale.x=1.052;
   scene.add(wall);
 }
 // A one-sided fourth wall closes the camera orbit. The normal game
 // camera is outside this wall and can still see through its back.
 for(const x of [-25.8,0,25.8]){place(x,back,0);place(x,-back,PI)}
 for(const d of [-1,1])place(d*25.4,0,-d*PI*.5);
 for(let n=-6;n<=6;n++){
   const x=n*4.14;
   batch.box(x,5.18,back+.12,.19,10.36,.28,steel);
   batch.box(x-.055,5.18,back+.275,.03,10.36,.06,ivory);
   batch.box(x,1.13,back+.23,.31,2.26,.28,ink);
   roof.box(x,7.98,0,.14,.16,27,ink);
   roof.box(x,9.33,0,.19,.19,27,ink);
   for(let k=-6;k<=7;k++){
     const z=k*1.86;
     if(!lite)beam(roof,[x,k%2?8.02:9.3,z-1.86],[x,k%2?9.3:8.02,z],.04,steel);
     if(k%2===0){
       roof.box(x,7.84,z,1.71,.13,.35,steel);
       lamps.box(x,7.75,z,1.62,.07,.32,0xfffae1);
     }
   }
 }
 roof.box(0,9.79,0,54,.25,29,0x557381);
 for(let i=-6;i<=6;i++)roof.box(0,9.47,i*2.2,52,.16,.11,steel);
 for(const d of [-1,1]){
   for(const center of [6.3,13.5,19.9]){
     const x=d*center;
     batch.box(x,1.44,back+.19,2.21,2.88,.16,ink);
     for(const k of [-1,1]){
       batch.box(x+k*.53,1.36,back+.31,1.01,2.69,.09,0x436774);
       batch.box(x+k*.53,1.84,back+.37,.7,.82,.05,0x96bbba);
       batch.box(x+k*.17,1.18,back+.43,.03,.41,.08,ivory);
     }
     lamps.box(x,2.99,back+.32,.53,.122,.07,0xa8f4b5);
   }
 }
 const bench=(c,z)=>{
   for(const i of [-1,1])batch.box(c+1.39*i,.2,z,.105,.4,.47,ink);
   for(let i=-1;i<2;i++)batch.box(c,.466,z+i*.185,3.6,.10,.161,0xc68d55);
   for(const d of [-1,1]){
     const x=c+.875*d;
     batch.box(x,.693,z,.68,.36,.294,d===1?0x214561:0xa54530);
     batch.box(x,.791,z,.69,.04,.3,ivory);
     batch.round(x+.56,.72,z,.055,.071,.43,ivory,9);
     batch.round(x+.56,.959,z,.046,.046,.061,0xc24421,9);
   }
 };
 for(const x of [-9,9])bench(x,-4.22);
 for(const x of [-4.82,4.82])bench(x,-4.22);
 for(const x of [-3.65,3.65])bench(x,back+.91);
 emblem(scene,back+.26);
 batch.solid(scene,'副馆 · 屋架与场边');
 const top=new T.Group();roof.solid(top,'三号馆 · 桁架与顶光');
 top.add(new T.Mesh(lamps.geometry(),new T.MeshBasicMaterial({vertexColors:true})));
 scene.add(top);return top;
}
export function hall(scene,lite){
 scene.background=new T.Color(0x849fb0);
 const light=new T.HemisphereLight(0xfff6de,0x9ccada,1.63);
 const key=new T.DirectionalLight(0xffe4bd,2.17);key.position.set(3,9,-4);
 const fill=new T.DirectionalLight(0xcceaff,1.32);fill.position.set(-3,4,5);
 scene.add(light,key,fill);
 courts(scene,lite);return shell(scene,lite);
}
