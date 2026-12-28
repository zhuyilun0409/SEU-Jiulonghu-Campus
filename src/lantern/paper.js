import {nearest} from './rules.js';
const {sin,cos,sqrt,max,min,abs,PI}=Math;
const palettes=[
 [0xee584f,0xfeb572,0x9b274e,0x631d47,0xffe5c7],
 [0x9b72dc,0xd199ff,0x74369d,0x441b70,0xffc7f1],
 [0xe360ab,0xffc5ea,0x9a2870,0x801358,0xfffbec],
 [0xff752d,0xffd844,0xe13e35,0x932728,0xfff399],
 [0x9454d2,0xfa75bb,0x4a257f,0x200f4c,0xffed9f]
];
function pose(o,x,y,z,u,v,s){
 const k=s/max(.001,sqrt(u*u+v*v));
 // Local forward is -Z for both the campus avatars and the paper wings.
 return (a,b,c)=>[x-k*(a*v+c*u),y+s*b,z+k*(a*u-c*v)];
}
function ray(e,t,w,geo,light,c){
 const [ink,lip,mid,deep,gold]=c;
 const flap=sin(t*3.15),stern=w(0,0,1.21),nose=w(0,.035,-1.53),spine=w(0,.58,-.09),crown=w(0,.63,.51);
 for(const d of [-1,1]){
   const a=w(.86*d,0,-.69),b=w(1.43*d,.27,-.33),h=w(2*d,.05,.52);
   const point=w(3.43*d,.57+flap*.65,.01),tip=w(2.57*d,.45+flap*.29,1.26);
   const r=w(d*.84,.26,.73),p=w(d*.99,.42,.07);
   geo.tri(spine,nose,a,mid);geo.tri(spine,a,p,ink);geo.tri(spine,p,stern,deep);
   geo.tri(p,r,stern,ink);geo.tri(p,a,b,deep);geo.tri(p,b,h,mid);geo.tri(r,h,p,mid);
   geo.tri(b,point,h,ink);geo.tri(h,point,tip,mid);geo.tri(r,h,tip,deep);
   const f=w(d*2.24,.398+flap*.28,.045),f2=w(d*2.7,.474+flap*.441,.107);
   geo.tri(b,point,f,lip);geo.tri(point,tip,f2,lip);
   geo.tri(f,w(d*2.02,.23,.22),point,gold);
   const horn=w(d*1.16,.18,-1.61);
   geo.tri(nose,a,horn,ink);geo.tri(a,horn,b,mid);
   geo.tri(horn,a,w(d*1.28,.25,-.67),gold);
   geo.tri(w(d*.29,.46,-.74),w(d*.82,.31,-.73),w(d*.54,.54,-.37),gold);
   geo.tri(spine,crown,r,deep);
   for(let k=0;k<3;k++){
     const u=d*(1.03+.38*k),z=.51+.27*k,up=.27-.047*k;
     geo.tri(w(u,up,z),w(u+d*.29,up-.01,z+.04),w(u+d*.59,up-.01,z+.57),lip);
   }
 }
 let a=w(-.11,0,.84),b=w(.11,0,.84);
 for(let j=1;j<=15;j++){
   const f=.69*sin(t*3.1-j*.32)*j/15,r=.1*(1-j/16),y=.16*cos(t*2.4-j*.36),z=.84+.178*j;
   const u=w(f-r,y,z),v=w(f+r,y,z);
   geo.facet(a,b,v,u,j%4?ink:gold);a=u;b=v;
 }
 const glow=w(0,.77,-.045);
 light.spot(...glow,.93,lip,.74);
 light.spark(...glow,.43,0xffface);
 const x=glow[0],z=glow[2],y=glow[1];
 for(let j=0;j<5;j++){
   const a=PI*2*j/5+t*.91;
   light.spark(x+.41*cos(a),y+.09,z+.41*sin(a),.079,0xeceaff,.91);
 }
}
function bird(e,t,w,geo,c){
 const [ink,lip,mid,deep,gold]=c;
 const nose=w(0,.12,-.63),chin=w(0,-.16,-.16),keel=w(0,.32,0),tail=w(0,.03,.53);
 const flap=.34*sin(t*(e.kind===2?4.6:9.4)+e.id*2),rush=e.run>0;
 for(const d of [-1,1]){
   const a=w(d*.24,.04,-.19),b=w(d*.33,.06,.26);
   const tip=e.kind===1?w(d*.77,.28,-.18):w(d*(rush?.53:.94),rush?.18:.26+flap,rush?1.03:.15);
   geo.tri(keel,nose,a,lip);geo.tri(keel,a,b,ink);geo.tri(keel,b,tail,mid);
   geo.tri(a,tip,b,mid);geo.tri(chin,nose,a,deep);geo.tri(a,b,chin,deep);
   const m=w(d*.51,.16+flap*.4,.24);
   geo.tri(a,m,tip,lip);geo.tri(m,b,tip,deep);
   if(e.kind===1){
     geo.tri(keel,w(.24*d,.12,-.53),tip,lip);
     geo.tri(tip,b,w(d*.63,.24,.63),ink);
     geo.tri(tip,w(d*.63,.24,.63),w(d*.75,-.26,.22),mid);
   }else if(e.kind===2){
     geo.tri(w(0,.78,.22),tip,a,lip);geo.tri(keel,w(0,.78,.22),a,gold);
   }
   geo.tri(b,w(d*.62,.28+.42*flap,.86),tail,ink);
   geo.tri(w(.04*d,.243,-.39),w(.13*d,.272,-.19),w(.19*d,.197,-.28),deep);
 }
 geo.tri(w(0,.26,-.28),w(.09,.35,0),w(-.09,.35,0),gold);
}
export function paper(g,t,solid,ground,light){
 for(const e of g.foes){
   if(!e.hp)continue;
   const x=e.x/1000,z=e.z/1000,boss=e.kind===4;
   const p=nearest(e,g.seats,35000)||{x:0,z:0};
   const u=boss?e.ux-e.x:e.wind||e.run?e.ux:p.x-e.x,v=boss?e.uz-e.z:e.wind||e.run?e.uz:p.z-e.z;
   const s=min(1,.45+e.age/19)*(boss?1.04:e.kind===1?.96:.82);
   const y=(boss?1.18:e.kind===1?.36:.64)+.11*sin(t*4+e.id);
   const w=pose(e,x,y,z,u||.0001,v||1,s),palette=palettes[e.kind];
   const c=e.flash>4?[0xfffaf0,0xffffff,0xffc1af,0xfb8e91,0xfffcaf]:palette;
   const span=boss?2.87:e.kind===1?.86:.81;
   ground.spot(x,.016,z,span,0x080721,.66,span*.77);
   if(boss){
     ray(e,t,w,solid,light,c);
     ground.band(x,z,1.38,.061,0xff745b,.78,.023);
   }else{
     bird(e,t,w,solid,c);
     if(e.kind===2)light.band(x,z,.69,.04,0xf86dce,.69,y,.71,t*2.83,18);
   }
   if(e.stun)light.band(x,z,span*.86,.067,0x87fffb,.84,y+.51,.73,t*8,21);
   if(e.flash)light.spot(x,y+.18,z,span*.77,0xffbf85,e.flash/12);
 }
}
