import * as T from 'three';
import {batch,mesh} from '../range/geometry.js';
import {random} from './green.js';

const {sin,cos,PI}=Math;
const gardens={
 gate:[0x6eb646,0x9fcb43,0x278460,0x3c9c54,0xffb13f],
 autumn:[0xdf6b20,0xf99f23,0xffc243,0xeda738,0xc9482e],
 pavilion:[0x35a169,0x99c847,0xffb34a,0x2f8861,0x50934b],
 clock:[0xd34a34,0xdd7e37,0x60983b,0x3c943e,0x34815a],
 plum:[0xf87788,0xffadc1,0xff898b,0xfea194,0xe86785],
 moon:[0x527baa,0x3a7b86,0x1d6963,0x5a78b4,0xe08c55],
 gear:[0x3e8a4e,0xa1c23c,0x569d41,0x7dbd30,0xffbb37],
 library:[0x3b6962,0x4156a3,0x3b9a82,0x3d9783,0xfb8056],
 bridge:[0xc24224,0xde6d29,0x248374,0xe39b27,0xff9d30]
};
function water(scene,night){
 const uniforms={time:{value:0},night:{value:+night}};
 const lake=mesh(scene,new T.PlaneGeometry(160,160),new T.ShaderMaterial({
  uniforms,vertexShader:`varying vec2 loc;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      loc=p.xz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader:`
    varying vec2 loc;
    uniform float time,night;
    void main(){
      float t=time;
      float ring=sin(loc.x*3.1+loc.y*2.5+t*.8)*.5+sin(loc.y*6.5-t+sin(loc.x*1.87+t*.53))*.45;
      float line=sin(39.*loc.y+loc.x*2.1+t+3.7*ring);
      float gloss=smoothstep(.41,1.,ring)*smoothstep(.69,.98,line);
      float off=length(max(abs(loc)-vec2(4.91,7.4),0.0));
      vec3 c=mix(vec3(.029,.324,.418),vec3(.009,.034,.115),night);
      c+=vec3(.118,.269,.227)*(.49+.23*sin(loc.y*.51+loc.x*.63)+.15*ring+.09*line)*(1.-.75*night);
      c=mix(c*.49,c,smoothstep(.2,1.75,off));
      c+=vec3(.84,1.,.93)*gloss*(.65-.39*night);
      c+=vec3(.72,.92,.91)*smoothstep(.82,.89,sin(off*7.6+.52*ring))*(1.-smoothstep(.38,2.,off))*.35;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 }),0,-1.03,0);
 lake.rotation.x=-PI/2;
 return t=>uniforms.time.value=t;
}
function scenery(b,light,kind,night){
 const rand=random(379),colors=gardens[kind],globe=night?0xffe1a1:0xfff2d3;
 function island(x,z,w,d){
   const base=(color,y,h,k)=>b.add(new T.CylinderGeometry(.92,1,h,14).scale(w*k,1,d*k),color,[x,y,z]);
   base(0xa79064,-.926,.53,1.07);base(0x627c4c,-.72,.376,1);base(night?0x387169:0x85ae51,-.58,.206,.97);
   for(let j=0;j<11;j++){
     const a=j*2*PI/11,s=.12+.16*rand();
     b.add(new T.DodecahedronGeometry(s,0).scale(1,.8,1.2),j%3?0xbcad84:0x81908b,[x+w*cos(a),-.902,z+d*sin(a)]);
   }
 }
 function shrub(x,z,r,tree=false){
   const y=tree?1.27*r-.35:-.5,color=tree?colors[Math.floor(rand()*colors.length)]:rand()<.57?0x438854:0x87bc4c;
   if(tree){
     b.rod(0x674439,[x,-.51,z],[x,y+.36*r,z],.126*r,.062*r,7);
     for(let j=0;j<3;j++)b.rod(0x624136,[x,y-.59*r,z],[x+.46*r*cos(j*2.1),y,z+.46*r*sin(j*2.1)],.06,.039,6);
   }
   for(let n=0;n<(tree?6:3);n++){
     const q=r*(n===0?.77:(.38+rand()*.27)),dx=n?.516*r*cos(n*2.4):0,dz=n?.516*r*sin(n*2.4):0;
     b.add(new T.DodecahedronGeometry(q,0).scale(.87+rand()*.29,1+rand()*.6,.83),
      new T.Color(color).multiplyScalar(n===0?1.21:.85+rand()*.24),[x+dx,y+(n===0?.47:rand()*.28)*r,z+dz]);
   }
 }
 function lantern(x,z,l=1){
   b.rod(0x344654,[x,-.51,z],[x,l+.01,z],.059,.046,8);
   b.rod(0x525358,[x,-.51,z],[x,-.21,z],.121,.071,8);
   light.rod(globe,[x,l,z],[x,l+.3,z],.152,.177,6);
   b.rod(0x263f4c,[x,l+.3,z],[x,l+.52,z],.28,.04,6);
   b.ball(0xe2c67c,x,l+.49,z,.065);
 }
 function pagoda(x,z){
   b.rod(0xe9d4ad,[x,-.48,z],[x,-.21,z],1.48,1.41,8);
   for(let i=0;i<8;i++){
     const angle=i*PI/4,ox=x+cos(angle),oz=z+sin(angle);
     b.rod(0xab3725,[ox,-.25,oz],[ox,1.43,oz],.072);
     b.rod(0xe4bb70,[ox,.01,oz],[ox,.2,oz],.084);
     if(i%2)light.ball(0xffaa38,ox,1.126,oz,.106,.182,.106);
   }
   for(const [r,y,t] of [[1.76,1.35,2.06],[1.21,1.99,2.78]]){
     b.rod(0xd69a55,[x,y-.11,z],[x,y,z],r-.13,r,8);
     b.rod(0x2c4b57,[x,y,z],[x,t,z],r,.25,8);
     for(let i=0;i<8;i++){
       const a=i*PI/4,u=sin(a)*r,v=cos(a)*r;
       b.rod(0x567380,[x,t,z],[x+u,y+.016,z+v],.048);
       b.rod(0x345562,[x+u,y+.016,z+v],[x+u*1.14,y+.165,z+v*1.14],.083,.032);
     }
   }
   b.rod(0xfed180,[x,2.76,z],[x,3.26,z],.074,.021);b.ball(0xe7b755,x,2.84,z,.151);
 }
 function main(x,z,gate){
   const brick=gate?0xd8b78f:0xbb795a;
   for(const d of [-1,1]){
     const v=z+d*1.8;
     b.box(brick,x,.33,v,1.69,1.64,1.66,.037);
     b.box(0xffddb0,x,1.14,v,1.86,.1,1.83);
     b.box(0x473f45,x,1.23,v,1.7,.093,1.72);
     b.box(0xdcab80,x,-.3,v,1.92,.31,1.78);
     for(let i=-1;i<=1;i++){
       light.box(night?0xffd799:0x38576d,x+.854,.52,v+i*.42,.032,1.04,.29);
       b.box(0xe8c49e,x+.91,.48,v+.21+i*.42,.12,1.39,.075);
     }
   }
   if(!gate){
     b.box(0x568090,x,.49,z,1.54,1.91,2.21);
     for(let i=-2;i<=2;i++){
       light.box(night?0xffefa2:0x4f686d,x+.777,.77,z+.39*i,.03,1.13,.31);
       b.box(0xe5caae,x+.89,.66,z+.425*i, .14,1.94,.089);
     }
   }
   b.box(0xe8bf92,x,1.56,z,1.97,.34,3.3);
   b.box(0x66463e,x,1.75,z,1.98,.08,3.41);
   b.box(0x374759,x,1.85,z,1.84,.13,3.26);
   for(let k=0;k<3;k++)b.box(0xe0c397,x+1.24+k*.17,-.31-k*.061,z,.4,.088,2.51);
 }
 function clock(x,z){
   b.box(0xc87c51,x,.6,z,1.43,2.3,1.43,.066);
   b.box(0xf9d7a1,x,1.79,z,1.94,.174,1.94,.046);
   b.box(0xa05f47,x,2.29,z,1.69,1.02,1.69);
   for(let k=0;k<4;k++){
     const a=k*PI*.5;
     const p=(u,v,w)=>[x+cos(a)*u+sin(a)*v,2.31+w,z+sin(a)*u-cos(a)*v];
     light.rod(0xfff6c6,p(.82,0,0),p(.867,0,0),.362,.362,24);
     b.rod(0x4e4541,p(.878,0,0),p(.878,0,.27),.023);
     b.rod(0x4e4541,p(.878,0,0),p(.878,.183,-.082),.025);
     for(let i=0;i<3;i++){
       const u=p(.721,0,-1.1-i*.42);
       b.box(0x48657a,...u,.06,.28,.29,0,[0,-a,0]);
     }
   }
   b.box(0xf1d09e,x,2.86,z,1.88,.17,1.88);
   b.add(new T.CylinderGeometry(.18,1.44,1.06,4).rotateY(PI/4),0x345464,[x,3.47,z]);
   b.rod(0xffdb80,[x,3.9,z],[x,4.32,z],.069,.027);
 }

 function dock(x,z){
   const w=1.19,d=3.74;
   for(let i=0;i<18;i++){
     const u=z+d*(i/17-.5),v=i%2?0xc99059:0xbd824d;
     b.box(v,x,-.48,u,w,.139,.209);
     for(const l of [-.445,.445])b.box(0x604c48,x+l,-.4,u,.037,.017,.038);
   }
   for(let i=-1;i<=1;i++)for(const j of [-1,1]){
     const u=z+d*.5*i,v=x+.57*j;
     b.rod(0x804031,[v,-1.09,u],[v,.05,u],.089);
     b.rod(0xe2b377,[v,.041,u],[v,.108,u],.099);
     if(i!==1)b.rod(0xb77d43,[v,-.105,u],[v,-.105,u+d*.5],.034);
   }
 }
 island(-4,-9.61,4.4,1.66);
 if(kind==='clock'||kind==='gear')clock(-3.73,-9.68);
 else if(kind==='gate'||kind==='library')main(-3.65,-10.01,kind==='gate');
 else pagoda(-3.78,-9.7);
 for(const sign of [1,-1]){
   const k=sign>0?1:0;
   const z=sign>0?-9.33:9.45;
   island(3.52,z,2.55,1.27);
   island(-6.44,sign*3.97,1.63,3.36);
   island(6.68,sign*3.84,1.75,3.12);
   for(let i=0;i<3;i++){
     const d=i-1;
     shrub(3.4+1.16*d,z+.23*d,(i===2?.71:.84)+rand()*.19,true);
     shrub(-6.58+i*.08,sign*(4+1.53*d),.87+rand()*.43,true);
     shrub(6.66+rand()*.55,sign*(4.12+1.16*d),.49+rand()*.28,i===1);
     shrub(-5.73,sign*(3.21+1.19*d),.49+rand()*.19);
   }
   lantern(-5.71,sign*5.91);lantern(2.3,z+sign*.63);lantern(6.03,sign*2.48,.63);
   for(let i=0;i<17;i++){
     const x=sign*(5.47+rand()*3.47),v=(rand()-.5)*3.14,r=.074+rand()*.222;
     b.rod(i%2?0x87bc58:0x408c56,[x,-1.015,v],[x,-.998,v],r,r,8);
     if(i%7===2)light.ball(0xffb7b2,x,-.957,v,.075,.051,.075);
   }
 }
 island(-3.68,9.74,4,1.77);
 for(const x of [-6.05,-5,-2.21,-1.14])shrub(x,9.63,.7+rand()*.39,true);
 for(const x of [-6.28,-1.24]){
   shrub(x,-9.51,.87+rand()*.1,true);lantern(x,-8.76,.65);
 }
 lantern(-3.02,9.01);dock(-3.86,9.74);
 for(let i=0;i<9;i++)shrub(-6.34+rand()*4.77,-8.74,.211+rand()*.38);
}
export function park(scene,h,night){
 const sky=night?0xc7efff:0xfff7db,ground=night?0x727495:0xffdfaf;
 const hemi=new T.HemisphereLight(sky,ground,night?1.21:1.71);
 const key=new T.DirectionalLight(night?0x97c2ff:0xffedcf,night?1.67:1.91);
 const rim=new T.DirectionalLight(night?0xffad64:0xffcf8f,night?1.41:.6);
 key.position.set(-7,10,-6);rim.position.set(4,6,5);
 scene.add(key,hemi,rim);
 const animate=water(scene,night),b=batch(),l=batch();
 scenery(b,l,h.scene,night);
 b.finish(scene,.02,.85);
 const lamps=l.finish(scene);
 lamps.material.dispose();lamps.material=new T.MeshBasicMaterial({vertexColors:true});
 return animate;
}
