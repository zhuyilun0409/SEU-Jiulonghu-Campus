import * as T from 'three';
import {paint,mesh,batch} from '../range/geometry.js';
import {random,ink} from './quill.js';
const {sin,cos,PI}=Math,tau=2*PI;
function carving(c,w){
 const rng=random(218);
 c.translate(w/2,w/2);c.scale(w/2200,w/2200);
 c.lineJoin='round';
 function arc(r,tone,width,from=0,to=tau){
   c.beginPath();c.arc(0,0,r,from,to);c.lineWidth=width;c.strokeStyle=tone;c.stroke();
 }
 function draw(d,tone,n=1,fill=false){
   const shape=new Path2D(d);
   if(fill){c.fillStyle=tone;c.fill(shape)}
   else{c.strokeStyle=tone;c.lineWidth=n;c.stroke(shape)}
 }
 function repeat(n,fn){
   c.save();
   for(let i=0;i<n;i++){fn(i);c.rotate(tau/n)}
   c.restore();
 }
 const gold='#e2b96f',jade='#6fb6ad',blue='#5596ac',line='#173856';
 const base=c.createRadialGradient(-123,-391,20,0,0,1120);
 base.addColorStop(0,'#32647b');base.addColorStop(.58,'#214961');base.addColorStop(.89,'#163551');base.addColorStop(1,'#06162e');
 c.fillStyle=base;c.fillRect(-1100,-1100,2200,2200);
 for(let j=0;j<7600;j++){
   const x=(rng()-.5)*2210,y=(rng()-.5)*2210;
   c.fillStyle=j%2?'#2003000d':'#66c9cc10';c.fillRect(x,y,2+rng()*11,1+rng()*2);
 }
 // Staggered stone voussoirs, with hairline highlights on the moon side.
 for(let j=0;j<7;j++){
   const r=224+108*j,n=12+4*j;
   c.rotate(tau/n*.58);
   repeat(n,()=>{
     const a=tau/n,b=r+107;
     c.beginPath();c.arc(0,0,r,0,a);c.arc(0,0,b,a,0,true);c.closePath();
     c.fillStyle=rng()>.6?'rgba(210,252,248,.041)':'rgba(2,27,56,'+(.015+rng()*.15)+')';c.fill();
     c.strokeStyle='#091a2e6e';c.lineWidth=2;c.stroke();
     arc(r+2.4,'#78bfcb4a',2,.002,a-.012);
     draw('M'+r+' 2L'+b+' 2','#82d2da42',2);
   });
 }
 // Compass, folding fan and curled wave motifs, kept low contrast in
 // the movement area. No external texture or lettering is needed.
 arc(238,line,12);arc(233,blue,2);arc(243,'#86babe',3);
 arc(514,'#5b909c',2);arc(524,'#5b909c',2);arc(754,'#498199',3);
 repeat(16,(i)=>{
   c.save();c.globalAlpha=.35;
   draw('M0 -246 Q155 -474 0 -753 Q-155 -474 0 -246Z',jade,4);
   draw('M0 -257 C-55 -375 88 -485 0 -730 C-88 -485 55 -375 0 -257Z',blue,3);
   draw('M0 -747 l16 28 -16 34 -16 -34Z',i%2?jade:gold,1,true);
   draw('M0 -884 l-28 36 28 57 28 -57 Z M0 -878V-802',blue,3);
   c.restore();
   for(const y of [-503,-253])draw('M0 '+y+'l-8 10 8 13 8 -13Z','#94c6c6',1,true);
 });
 arc(896,'#0c283e',8);arc(894,blue,3);arc(909,'#bead7a',3);arc(964,'#b0b690',4);
 repeat(40,i=>{
   draw('M-65 -955 H30 V-928 H10 V-943 H-19 V-921 H65',i%5?'#67929a':gold,4);
   draw('M0 -969 l6 6 -6 7 -6 -7 Z',gold,2,true);
 });
 repeat(8,()=>{
   c.save();c.globalAlpha=.84;
   draw('M-95 -963 L-32 -914 L0 -849 L32 -914 L95 -963 L0 -917Z','#06182e',2,true);
   draw('M-95 -963 L-32 -914 L0 -849 L32 -914 L95 -963 L0 -917Z',gold,3);
   draw('M0 -871 l14 -39 -14 -23 -14 23Z',jade,2,true);
   c.restore();
 });
 arc(1006,'#13263b',60);arc(1017,'#a4794d',4);
 repeat(128,i=>{
   draw('M0 -1029 V'+(i%4?-1016:-986),i%4?blue:gold,3);
 });
 arc(1046,'#030e22',17);arc(1042,gold,4);arc(1054,'#91dad7',5);
 arc(1081,'#826045',33);arc(1087,gold,4);
 repeat(64,i=>{
   draw('M-12 -1072 L0 -1064 L12 -1072',i%2?'#473943':'#cc9f5d',4);
 });
 c.beginPath();c.arc(0,0,222,0,tau);c.fillStyle='#143346';c.fill();
 repeat(12,i=>{
   draw('M0 -53 Q-42 -102 0 -181 Q42 -102 0 -53Z',i%2?gold:jade,4);
   draw('M0 -77 L-11 -111 L0 -148 L11 -111 Z','#906c47',0,true);
 });
 arc(198,gold,7);arc(211,'#ba8f60',3);arc(53,gold,4);
}
export function base(root,lite){
 const floor=paint(lite?1024:1536,lite?1024:1536,carving);
 const disk=mesh(root,new T.CircleGeometry(11,132),new T.MeshBasicMaterial({map:floor}),0,0,0);disk.rotation.x=-PI/2;
 const deck=batch();
 deck.add(new T.CylinderGeometry(11,10.7,1.2,96,1,true),0x293450,[0,-.61,0]);
 for(const [y,r,tone] of [[-.11,11.01,0xfbce77],[-.55,10.93,0x477e8c],[-.78,10.83,0xb99552]])
   deck.add(new T.CylinderGeometry(r,r,.09,96,1,true),tone,[0,y,0]);
 for(let i=0;i<16;i++){
   let a=(i+.5)*tau/16;
   const x=11.42*sin(a),z=11.42*cos(a);
   deck.rod(0x18334c,[x,-1.43,z],[x,.15,z],.59,.46,8);
   deck.rod(0xd19f4a,[x,.11,z],[x,.19,z],.56,.52,8);
   deck.rod(0x24324a,[x,.2,z],[x,.82,z],.29,.22,8);
   deck.rod(0xb48247,[x,.65,z],[x,.78,z],.33,.34,8);
   deck.rod(0xffc463,[x,.8,z],[x,.92,z],.47,.43,8);
 }
 deck.finish(root);
}


function lake(root,lite){
 const time={value:0};
 // A moonlit caustic in world space. No second camera, texture reads
 // or render target; the cutout under the disc skips the hidden centre.
 const m=mesh(root,new T.RingGeometry(9.82,125,96),new T.ShaderMaterial({
   uniforms:{t:time},
   vertexShader:`varying vec2 v;
    void main(){
      vec4 a=modelMatrix*vec4(position,1.);
      v=a.xz;
      gl_Position=projectionMatrix*viewMatrix*a;
    }`,
   fragmentShader:`uniform float t;varying vec2 v;
    void main(){
      float a=length(v),r=length(vec2(v.x+7.,v.y+9.));
      vec2 q=v;
      float w=sin(4.*q.x+3.*q.y+t)+1.8*sin(7.*q.y+q.x*.87-t*.73);
      float f=sin(q.x+q.y*18.+w+t*.95)+.74*sin(2.7*q.x+13.*q.y-t*1.2);
      float foam=smoothstep(1.39,1.65,f);
      vec3 dark=vec3(.004,.022,.084),moon=vec3(.014,.19,.34);
      vec3 water=mix(dark,moon,.12+.26*sin(1.1+q.y*.48+q.x*.3+w*.105)+.64*exp(-r*.15));
      water+=vec3(.1,.25,.39)*foam*(.59+.41*sin(q.x*1.1))+vec3(.007,.011,.024)*f;
      water+=vec3(.13,.49,.66)*(1.-smoothstep(0.,4.6,abs(a-11.4)))*(foam*.47+.31+.13*sin(9.*a-t*1.6+w*.7));
      float whisk=abs(sin(atan(q.y,q.x)*8.+.2*f));
      float mask=1.-smoothstep(.02,.65,whisk);
      water+=vec3(1.,.54,.15)*mask*(.1+foam)*exp(-abs(a-12.3)*1.54);
      water*=.94-.65*smoothstep(13.,21.,a);
      water*=.32+.68*smoothstep(10.1,11.8,a);
      gl_FragColor=vec4(max(water,vec3(.002)),1.);
      #include <colorspace_fragment>
    }`
 }),0,-1.01,0);
 m.rotation.x=-PI/2;
 return t=>{time.value=t};
}
function banks(root,lite){
 const b=ink(root,0,lite?26500:66000,true),r=random(790),n=lite?10:16;
 const leaf=[0xb85c22,0xc88420,0xe7941f,0xde8e3e,0x9d4f24,0xfcbc44,0xa2441c,0x692921,0x46303a,0xb66b27];
 const flame=[0xbd4430,0xbe4920,0xd7502e,0xcf564e,0xaa3325,0xf77045,0x983022,0x6d222d,0x451f36,0x851c27];
 const stone=[0x242843,0x363453,0x31395a,0x363857,0x17425b,0x30496b];
 const foliage=[0x285163,0x163a53,0x27535d,0x37696d,0x386270,0x123451,0x1f3841,0x11364a,0x1e394b,0x22465d];
 function mound(x,y,z,width,h,pal,count){
   const mid=[x,y+h*.97,z],low=[x,y-h*.7,z],list=[];
   for(let j=0;j<count;j++){
     const a=tau*j/count,k=width*(.68+r()*.47);
     list.push([x+k*cos(a),y+r()*.55*h,z+k*sin(a)]);
   }
   for(let j=0;j<count;j++){
     const v=list[j],w=list[(j+1)%count];
     b.tri(v,w,mid,pal[Math.floor(r()*(pal.length*.73))]);b.tri(v,w,low,pal[pal.length-1-Math.floor(r()*3)]);
   }
 }
 for(let i=0;i<n;i++){
   const a=i*tau/n+(r()-.5)*.12;
   if(Math.abs(cos(a))<.25)continue;
   const dist=15.8+r()*2.9,x=dist*cos(a),z=dist*sin(a);
   const size=r()*.69+.87;
   mound(x,-.6,z,1.45*size,size,stone,7);
   for(let k=0;k<5;k++)mound(x+r()*3.75-1.875,-.83,z+(r()-.5)*3,1+r(),r()*1.4,stone,6);
   const m=[leaf,foliage,flame,leaf,foliage][i%5];
   const trunk=(a,d,w)=>{
     const x=[a[0]-w,a[1],a[2]],y=[a[0]+w,a[1],a[2]],z=[a[0],a[1],a[2]+w];
     const u=[d[0]-w*.51,d[1],d[2]],v=[d[0]+w*.51,d[1],d[2]],h=[d[0],d[1],d[2]+w*.61];
     b.facet(x,y,v,u,0x2e1723);b.facet(x,z,h,u,0x553539);b.facet(z,y,v,h,0x362838);
   };
   trunk([x,.16,z],[x-.22,2.17,z],.265);
   for(let j=0;j<(lite?10:19);j++){
     const a=j*2.4,d=(.27+r()*.84)*size*1.55,u=x+cos(a)*d,v=z+sin(a)*d,h=size*1.42+1.76-d*.79+r()*.68;
     const width=.5+size*(.24+.34*r());
     trunk([x-.12,1.55,z],[u,h,v],.097);
     mound(u,h,v,width,.58,m,7);
     for(let k=0;k<(lite?7:25);k++){
       const a=k*2.4,l=width*Math.sqrt(r())*1.18;
       const x=u+cos(a)*l,z=v+sin(a)*l*.83,y=h+.62+r()*.28-l*.31;
       const n=r()*.16+.092;
       b.tri([x,y,z-n],[x-n,y-.078,z+n],[x+n*.92,y+.08,z],m[Math.floor(r()*7)]);
       if(!lite)b.tri([x,y-.14,z-.13],[x-.09,y,z+n],[x+.04,y+.12,z],m[Math.floor(r()*7)]);
     }
   }
   for(let k=0;k<6;k++)mound(x+r()*3.5-1.75,.12,z+r()*4-2,.58+r()*.68,.42+r()*.72,foliage,6);
 }
 // Water lilies gather in small sheltered coves outside the promenade.
 for(let i=0;i<42;i++){
   const a=r()*tau,d=13.6+r()*4.1;
   for(let j=0;j<6;j++){
     const x=cos(a)*d+(r()-.5)*1.8,z=sin(a)*d+(r()-.5)*1.8;
     b.spot(x,-.92+r()*.06,z,.19+r()*.27,foliage[j],1,.32,1,0,7);
     if(!j)mound(x,-.78,z,.18,.25,[0xffbdaa,0xffe2ba,0xff807f,0xae4b6b,0xab4280],6);
   }
 }
 b.flush();
}
export function scenery(root,lite){
 base(root,lite);
 banks(root,lite);
 const water=lake(root,lite),r=random(868),motifs=[];
 for(let j=0;j<16;j++){
   const a=(j+.5)*tau/16;
   motifs.push({x:11.42*sin(a),z:11.42*cos(a),a:j});
 }
 const sparks=Array.from({length:lite?52:118},()=>({a:r()*tau,r:11.4+r()*8,h:r()*4,v:.05+r()*.19}));
 return (g,t,light,solid)=>{
   water(t);
   for(let i=0;i<motifs.length;i++){
     const {x,z}=motifs[i],y=1.18+.09*sin(t*3.8+i*4);
     const tint=i%4===0?0x87fbff:0xffb13b;
     solid.spot(x,.91,z,.28,tint,1,.28,1,0,8);
     light.spot(x,1,z,1.65,tint,.45);
     light.spot(x,y,z,.63,tint,.99,.63,0,.1);
     light.spark(x,y+.17,z,.21,0xfff7be,.95);
     light.spot(x,y,z,.29,0xfffad0,1,.25,0,.31);
   }
   for(const m of sparks){
     const a=m.a+t*.013,x=m.r*cos(a),z=m.r*sin(a),y=(m.h+t*m.v)%4,aa=Math.min(1,y,4-y);
     light.spot(x,y,z,.094,0xffd285,aa,.096,0,.02,6);
     light.spot(x,y,z,.36,0xffae32,aa*.18,.39,0,.04,6);
   }
 };
}
