import * as T from 'three';
import {trees} from './foliage.js';
import {pitch} from './field.js';
import {pieces,panelTexture,label} from '../party/art.js';

const {PI,cos,sin,abs}=Math;
const {x:X,z:Z,goal:G,bar:H,post:P}=pitch;
const snow=0xfff8da,ink=0x163758,iron=0x436177,coral=0xfa5f43,blue=0x2a7cce,gold=0xffbd48;
function fieldMap(lite){
 const size=lite?1024:2048;
 return panelTexture(size,size*.75,(c,w,h)=>{
   const W=37,D=27.75;
   c.save();c.translate(w/2,h/2);c.scale(w/W,h/D);
   const tint=c.createLinearGradient(-16,-10,14,12);
   tint.addColorStop(0,'#257260');tint.addColorStop(.52,'#419164');tint.addColorStop(1,'#5ba466');
   c.fillStyle=tint;c.fillRect(-W/2,-D/2,W,D);
   c.fillStyle='#164f4235';
   for(let i=-8;i<8;i+=2)c.fillRect(i*X/8,-D/2,X/8,D);
   for(const d of [-1,1]){
     c.save();c.scale(d,1);c.fillStyle='#3d593e23';c.fillRect(X-2.1,-3.5,2.1,7);
     c.fillStyle='#13375321';c.fillRect(X+.02,-12,6.1,24);c.restore();
     c.fillStyle='#0b33302c';c.fillRect(-16.15,d<0?-13.85:Z,32.3,4.38);
   }
   let state=37;
   const f=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   for(let j=0;j<(lite?850:1900);j++){
     const x=f()*W-W*.5,y=f()*D-D*.5;
     c.fillStyle=j%2?'#cebf6f11':'#16553812';
     c.fillRect(x,y,f()*.6+.044,f()*.16+.025);
   }
   const line=(x,z,y,a)=>{c.beginPath();c.moveTo(x,z);c.lineTo(y,a);c.stroke()};
   const arc=(x,z,r,start=0,end=2*PI,fill=false)=>{
     c.beginPath();c.arc(x,z,r,start,end);if(fill)c.fill();else c.stroke();
   };
   c.strokeStyle='#ffffe8';c.lineWidth=.107;c.lineJoin='round';c.lineCap='round';c.fillStyle='#ffffeb';
   c.strokeRect(-X,-Z,X*2,2*Z);arc(0,0,2.85);arc(0,0,.14,0,PI*2,true);line(0,-Z,0,Z);
   for(const d of [-1,1]){
     c.save();c.scale(d,1);
     line(X-5.35,-5.53,X,-5.53);line(X-5.35,5.53,X,5.53);line(X-5.35,-5.53,X-5.35,5.53);
     c.strokeRect(X-2.09,-3.52,2.09,7.04);arc(X-4,0,2.56,PI*.68,PI*1.32);
     arc(X-4,0,.139,0,2*PI,true);arc(X,Z,.77,PI,1.5*PI);arc(X,-Z,.77,PI*.5,PI);
     for(let i=-1;i<=1;i+=2)line(2.85,i*(Z+.054),2.85,i*(Z+.32));
     c.restore();
   }
   for(let k=0;k<2;k++){
     c.save();c.translate(0,k?-11.48:11.45);c.rotate(k?0:PI);
     c.fillStyle='#fffce4dd';c.font='800 .68px system-ui';c.textAlign='center';c.fillText('J I U L O N G H U     ·     C A M P U S    3 × 3',0,.18);
     c.restore();
   }
   c.restore();
   const data=c.getImageData(0,0,w,h),pixels=data.data;
   for(let i=0;i<pixels.length;i+=4){
     const value=((f()+f())-1)*23;
     pixels[i]+=value;pixels[i+1]+=value;pixels[i+2]+=value;
   }
   c.putImageData(data,0,0);
 });
}
function lights(scene,lite){
 const sun=new T.DirectionalLight(0xffecd0,2.03);sun.position.set(-15,20,-9);
 scene.add(sun,new T.HemisphereLight(0xf4f7ff,0xffe1b8,1.76));
 if(!lite){
   sun.castShadow=true;const s=sun.shadow;
   s.mapSize.set(1536,1536);s.bias=-.00026;s.normalBias=.018;
   Object.assign(s.camera,{left:-20,right:20,bottom:-18,top:18,near:1,far:56});s.camera.updateProjectionMatrix();
 }
 scene.fog=new T.FogExp2(0xfce8ca,.0167);
 scene.background=new T.Color(0x9fd3f4);
 const sky=new T.Mesh(new T.SphereGeometry(86,32,18),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);float k=smoothstep(-.02,.64,d.y);
      vec3 a=mix(vec3(1.,.83,.59),vec3(.11,.46,.9),k);
      float c=max(0.,dot(d,normalize(vec3(-.8,.36,-.53))));
      a+=vec3(1.,.81,.48)*(.62*pow(c,24.)+1.9*pow(c,380.));
      gl_FragColor=vec4(a,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 }));
 scene.add(sky);
 return ()=>sun.shadow.dispose();
}
function posts(scene,d){
 const m=pieces();
 for(const sign of [-1,1]){
   m.round(d*X,H/2,sign*G,P,P,H,snow,14);
   m.round(d*(X+1.35),H*.42,sign*G,.032,.032,H*.84,iron,8);
   m.round(d*X,.155,sign*G,P+.004,P+.004,.30,d>0?coral:blue);
   m.box(d*(X+.697),.045,sign*G,1.37,.07,.07,snow);
   m.add(new T.CylinderGeometry(.031,.031,1.41,8).rotateZ(-PI*.42*d).translate(d*(X+.675),H-.17,sign*G),iron);
 }
 m.add(new T.CylinderGeometry(P,P,2*G+.11,14).rotateX(PI/2).translate(d*X,H,0),snow);
 m.box(d*(X+1.35),H*.84,0,.061,.061,2*G+.06,iron);
 m.box(d*(X+1.35),.056,0,.07,.078,2*G+.07,iron);
 m.solid(scene,'活动球门');
 const pts=[];
 const join=(x,y,z,u,v,w)=>pts.push(d*(X+x),y,z,d*(X+u),v,w);
 for(let j=0;j<=16;j++){
   const y=j/16;
   join(1.35,y*H*.84,-G,1.35,y*H*.84,G);
   for(const z of [-G,G])join(0,y*H,z,1.35,y*H*.84,z);
 }
 for(let j=0;j<13;j++){
   const n=j/12,r=1.35*n,h=H*(1-.16*n);
   join(r,h,-G,r,h,G);for(const z of [-G,G])join(r,0,z,r,h,z);
 }
 for(let j=1;j<36;j++){
   const z=G*(j/18-1);
   join(0,H,z,1.35,H*.84,z);join(1.35,0,z,1.35,H*.84,z);
 }
 const g=new T.BufferGeometry();const pos=new T.Float32BufferAttribute(pts,3);g.setAttribute('position',pos);
 const net=new T.LineSegments(g,new T.LineBasicMaterial({color:0xfffdf1,transparent:true,opacity:.53,depthWrite:false}));
 scene.add(net);
 let last=0;
 return (time,z)=>{
   const amp=time<0||time>59?0:.48*sin(.34*Math.max(0,time-2))*Math.exp(-.067*time);
   if(!amp&&!last)return;last=amp;
   for(let k=0;k<pts.length;k+=3)pos.array[k]=pts[k]+d*amp*(Math.abs(pts[k])-X)*Math.max(0,1-Math.abs(pts[k+2]-z)/3);
   pos.needsUpdate=true;
 };
}

function bleachers(scene,lite){
 // Ochre seating, staggered stair aisles and white scalloped fabric echo the
 // existing Taoyuan stand. Everything outside the boards is a static batch.
 let seed=947;
 const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 const m=pieces(),benches=pieces(),canopy=pieces();
 for(const d of [-1,1]){
   for(let j=0;j<9;j++){
     m.box(0,.08,d*(14.25+j*.83),54,.02,.029,snow);
     m.box((j-4)*4.1,.076,d*17.47,.028,.014,7.39,snow);
   }
   for(let n=0;n<7;n++){
     const y=.47+n*.53,z=d*(22+n*1.08);
     m.box(0,y-.34,z,52.6,.69,1.1,n%2===0?0xc0ad99:0xab9e91);
     for(let i=-3;i<=3;i++){
       for(let j=0;j<11;j++){
         const x=i*7.45+(j-5)*.57;
         const tint=rand()<.17?0xef8f35:0xf8bd46;
         benches.box(x,y+.25,z,.515,.14,.49,tint);
         benches.box(x,y+.445,z+d*.223,.5,.415,.081,tint);
         if(rand()>(d<0?.235:.055)||lite&&rand()<.52)continue;
         const tone=[0x8a4c41,0xf7ead3,0x346c97,0xf8afa4,0x44615f,0x2b3652][Math.floor(rand()*6)];
         benches.round(x,y+.61,z-.07*d,.182,.188,.58,tone,6);
         benches.add(new T.IcosahedronGeometry(.153,0).translate(x,y+1.035+rand()*.05,z-.084*d),rand()>.39?0x392c35:0x755148);
       }
     }
   }
   for(let n=-4;n<=4;n++){
     const x=n*6;
     canopy.round(x,4.31,29*d,.14,.17,8.8,iron,9);
     canopy.add(new T.CylinderGeometry(.077,.09,10.62,8).rotateX(.454*PI*d).translate(x,8.62,25.3*d),snow);
     if(n!==4){
       const g=new T.PlaneGeometry(6.06,10.52,12,6).rotateX(-PI*.5);
       const v=g.attributes.position;
       for(let j=0;j<v.count;j++){
         const u=v.getX(j),z=v.getZ(j);
         v.setY(j,8.5+1.59*cos(u*.51)*(.79-.035*d*z)+.173*d*z);
       }
       g.computeVertexNormals();canopy.add(g.translate(x+3,0,25.21*d),0xf6f0d9);
     }
   }
   for(let i=-4;i<=4;i+=2){
     const x=i*6.4;
     m.round(x,6.55,19.9*d,.072,.13,13.1,iron);
     m.box(x,12.82,19.91*d,2.8,.91,.24,iron);
     for(let n=-2;n<=2;n++)m.box(x+n*.53,12.79,19.72*d,.43,.67,.157,snow);
   }
   for(let n=-3;n<=3;n++)for(let k=0;k<2;k++){
     const w=9+rand()*5,h=9+rand()*10;
     const x=d*(38+rand()*8),z=n*12;
     const cx=k===0?x:z,cz=k===0?z:x;
     m.box(cx,h/2,cz,k?12:w,h,k?w:12,rand()<.36?0xd99d84:0xedc395);
     m.box(cx,h,cz,k?12.35:w+.36,.43,k?w+.36:12.35,snow);
     for(let s=2;s<h-.8;s+=2.45){
       const a=cx-d*(k?0:w*.5),b=cz-d*(k?w*.5:0);
       m.box(a,s,b,k?11:.083,1.5,k?.083:11,0x375467);
       for(let j=-4;j<=4;j++){
         const mX=a+(k?j*1.22:-d*.063),mZ=b+(k?-d*.063:j*1.22);
         m.box(mX,s,mZ,.092,1.55,.092,0xc7ac90);
       }
       m.box(cx-d*(k?0:w*.502),s-.83,cz-d*(k?w*.502:0),k?11.4:.36,.19,k?.36:11.4,snow);
     }
   }

 }
 for(const o of [m.solid(scene,'跑道与看台'),benches.solid(scene,'观众席'),canopy.solid(scene,'挑篷')]){
   o.castShadow=o.receiveShadow=false;o.material.flatShading=true;
 }
 scene.children.at(-1).material.side=T.DoubleSide;
}
function fences(scene){
 const m=pieces(),texture=panelTexture(2048,128,(c,w,h)=>{
   c.fillStyle='#13435b';c.fillRect(0,0,w,h);
   c.fillStyle='#f2b553';c.beginPath();c.moveTo(0,0);c.lineTo(720,0);c.lineTo(640,h);c.lineTo(0,h);c.fill();
   c.font='900 65px system-ui';c.fillStyle='#173748';c.fillText('JIULONGHU   /   3 × 3',36,90);
   c.font='700 63px system-ui';c.fillStyle='#fff4d6';c.fillText('桃 园 田 径 场',791,89);
   c.fillStyle='#9edec8';c.font='800 53px system-ui';c.fillText('CAMPUS   LEAGUE',1424,88);
 });
 for(const d of [-1,1]){
   m.box(0,.401,d*(Z+.144),X*2+.36,.802,.16,d===1?0x237265:ink);
   m.box(0,.814,d*(Z+.144),X*2+.39,.052,.208,snow);
   for(let i=-1;i<=1;i++){
     const board=label(scene,10.36,.695,texture,10.41*i,.411,d*(Z+.057),d===1?PI:0);
     board.material.transparent=false;board.material.depthWrite=true;
   }
   for(const z of [-1,1]){
     const len=Z-G;
     m.box(d*(X+.154),.391,z*(G+len/2),.19,.78,len,d===1?coral:blue);
     m.box(d*(X+.154),.796,z*(G+len/2),.215,.064,len+.04,snow);
     for(let j=1;j<=6;j++)m.box(d*(X+.045),.398,z*(G+j),.062,.78,.056,0xf8e9d8);
     const x=d*(X+.105),y=z*(Z+.11);
     m.round(x,.86,y,.023,.026,1.72,snow,7);
     m.box(x+.25,1.58,y,.51,.32,.022,d===1?coral:blue);
   }
 }
 const body=m.solid(scene,'贴地回弹板');body.castShadow=false;
}
export function stadium(scene,lite){
 const dispose=lights(scene,lite);
 const turf=new T.Mesh(new T.PlaneGeometry(37,27.75).rotateX(-PI/2),new T.MeshStandardMaterial({map:fieldMap(lite),roughness:.97}));
 const track=new T.Mesh(new T.PlaneGeometry(100,98).rotateX(-PI/2),new T.MeshLambertMaterial({color:0xb35345}));
 turf.receiveShadow=true;track.position.y=-.014;scene.add(track,turf);
 bleachers(scene,lite);trees(scene,lite);fences(scene);
 const nets=[posts(scene,1),posts(scene,-1)];
 return {dispose,draw(g){for(let j=0;j<2;j++)nets[j](g.lastGoal?.team===j?g.t-g.lastGoal.t:-1,g.lastGoal?.z||0)}};
}
