import * as T from "three";
import {pattern,cloth,trim,ink,sides,tau,porcelain,gold,brass} from './forms.js';
const {abs,cos,sin,sign,pow,PI}=Math;
const rose=0xd64f68,blush=0xffa4ae,mint=0x4ce1d3,blue=0x1f537e;
const curve=(x,p)=>sign(x)*pow(abs(x),p);
const arc=(n,fn)=>Array.from({length:n},(_,j)=>fn(j*tau/n));

function star(k,[x,y,z],r,color=gold,points=5){
  const outline=arc(points*2,t=>{
    const a=t+PI/2,h=cos(t*points)>0?r:r*.485;
    return [x+h*cos(a),y+h*sin(a),z];
  });
  const at=t=>{
    const i=t*outline.length,a=outline[Math.floor(i)%outline.length],b=outline[Math.ceil(i)%outline.length];
    return a.map((c,j)=>c+(b[j]-c)*(i%1));
  };
  k.panel(color,outline.length,1,(t,u)=>at(t).map((a,j)=>u?a:[x,y,z-.34*r][j]));
  k.line(0xffe6a6,r*.053,outline,true);
  k.ball(porcelain,[x+r*.14,y+r*.17,z-.30*r],r*.125);
}
function heart(t){
  return [sin(t)**3,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2)/16];
}
function frames(k,f,id){
  const hearted=id==='heart',shade=id==='shades',goggles=id==='goggles',golden=id==='round';
  const color=hearted?rose:golden?0xd59a57:goggles?0x224e6d:ink;
  const cy=f?55:60,cx=f?38.2:37;
  const w=(f?1.032:1)*(golden?30.5:goggles?30.5:32),h=golden?26:hearted?30:goggles?21:shade?23:18;
  const thick=golden?1.36:hearted?2.45:goggles?4.8:shade?3.1:2.3;
  for(const d of sides){
    function point(t,r=1,offset=0){
      const p=golden||goggles?1:shade?.73:.57;
      const [u,v]=hearted?heart(t):[curve(cos(t),p),curve(sin(t),p)];
      const x=cx+u*w*r,y=cy+v*h*r+u*r*(golden?0:2.1);
      return [x*d,y,-116+.00305*x*x+.077*(cy-y)+offset];
    }
    const n=hearted?60:52;
    const outline=arc(n,point);
    k.line(color,thick,outline,true,8);
    if(shade||goggles){
      k.panel((x,y)=>goggles?(y>cy+4?0x66ced9:0x246482):(y>cy+8?0x222742:0x17233c),52,3,(u,v)=>point(u*tau,v,.2));
      k.line(goggles?mint:0x414662,1.4,arc(n,t=>point(t,.872,-1.8)),true);
      k.line(goggles?0xb9f5eb:0x8292ae,1.15,[point(1.06,.72,-2.2),point(1.46,.74,-2.2),point(1.89,.69,-2.2)]);
    }else{
      k.line(golden?0xffe8b5:hearted?0xffc1c7:0x637086,.79,arc(11,i=>point(1+i*.23,1,-thick*.83)));
    }
    const end=point(hearted?1.45:0);
    k.line(color,goggles?4.7:golden?1.38:2.4,[end,[d*76,cy+2,-91],[d*79,cy-1,-60],[d*79,cy-7,-28],[d*76,cy-14,-15]]);
    k.ball(goggles?mint:gold,[d*(cx+w-1),cy+3,end[2]-1],[2.3,2.3,1.95]);
    if(goggles)k.line(ink,5.3,[[d*77,cy,-69],[d*87,cy+1,3],[d*63,cy+3,70],[0,cy+6,91]]);
  }
  const bridge=cy+(hearted?2:golden?4:6);
  k.line(color,goggles?4.2:golden?1.5:2.4,[[-9,bridge,-115],[0,bridge+3,-118],[9,bridge,-115]]);
  if(shade)k.line(gold,1.6,[[-20,cy+17,-115],[0,cy+19,-117],[20,cy+17,-115]]);
}

function decorations(k,f,id){
  if(id==='star'||id==='flower'){
    const x=f?94:91,y=f?97:108,z=f?-88:-87;
    k.line(gold,1.66,[[x-15,y+7,z-10],[x,y,z],[x+15,y-16,z+26]]);
    if(id==='star'){
      star(k,[x-6,y+4,z-13],14);
      star(k,[x+12,y-13,z+2],8.3,0xa7eae1,4);
      star(k,[x+17,y-31,z+10],4.2,porcelain,4);
    }else{
      for(let i=0;i<6;i++){
        const a=tau*i/6;
        k.ball(i%2?0xffe1ce:porcelain,[x+8*cos(a),y+9*sin(a),z-4+4*cos(a)],[5,9,4],[0,-.44,a-PI/2]);
      }
      k.ball(gold,[x,y,z-8],5.4);
      k.ball(0xfff4b7,[x+1.3,y+1.5,z-13],1.65);
    }
    return;
  }
  for(const d of sides){
    const x=d*(f?81:76),y=25,z=f?-45:-31;
    k.line(gold,1.65,[[d*65,y+8,-22],[x,y,-33],[x,y,z]]);
    k.ball(gold,[x,y,z],[5.2,5.2,3]);k.ball(porcelain,[x,y,z-2],[3.7,3.7,2.5]);
    k.line(gold,.95,[[x,y,z],[x+d*4,y-19,z-5]]);
    k.ball(0x369a98,[x+d*4,y-24,z-5],[5,8,5]);
    k.ball(mint,[x+d*5,y-21,z-10],1.9);
    k.ball(gold,[x+d*4,y-32,z-6],1.8);
  }
}

function headwear(k,f,id){
  const {line,ball,box,ring,panel}=k;
  if(id==='phones'){
    const span=f?118:104;
    const bow=(r,z)=>Array.from({length:29},(_,i)=>[r*cos(i*PI/28),51+(f?169:168)*sin(i*PI/28),z]);
    line(ink,11,bow(span,4));line(0x38576a,7.2,bow(span+4,1));
    line(gold,1.8,bow(span+6,-5));
    for(const d of sides){
      const side=(x,y=44,z=-6)=>[x*d,y,z-8];
      ball(ink,side(span-7),[23,48,43]);ball(0x3e5367,side(span+5),[24,45,40]);
      ball(ink,side(span+13),[18,40,36]);
      line(mint,1.66,arc(30,t=>side(span+27,44+24*cos(t),-6+21*sin(t))),true);
      for(let i=-2;i<=2;i++)box(0x9df2d7,side(span+32,44,-6+i*4),[1.9,22-6*abs(i),2.1]);
    }
  }else if(id==='ears'){
    line(ink,4.4,Array.from({length:25},(_,i)=>[107*cos(i*PI/24),76+139*sin(i*PI/24),-27]));
    for(const d of sides){
      const patch=(c,size,z)=>{
        panel(c,12,10,(u,v)=>{
          const x=(2*u-1)*(1-v*.94);
          return [d*(72+size*(37*x+20*v)),176+size*(75*v-12*x)-8+10*(1-size),z-12*(1-x*x)*(1-v)];
        },d<0);
      };
      patch(ink,1,-36);patch(0x38354d,.86,-41);patch(blush,.63,-46);
      line(ink,5.7,[[d*39,183,-34],[d*63,219,-31],[d*93,246,-36],[d*106,192,-30],[d*111,158,-32]]);
      ball(ink,[d*74,183,-25],[34,23,17],[0,0,-d*.25]);
      star(k,[d*99,167,-57],9,gold,4);
    }
  }else if(id==='bunny'){
    for(const d of sides){
      const tilt=-d*(d>0?.24:.42);
      ball(porcelain,[d*48,253,-2],[26,d>0?80:74,19],[.12,0,tilt]);
      ball(blush,[d*49,259,-14],[16,d>0?62:56,10],[.12,0,tilt]);
      ball(0xffefe1,[d*35,206,-22],[24,17,17]);
    }
    star(k,[62,206,-53],13);
  }else if(id==='halo'){
    line(0xf5a92b,5.4,arc(44,t=>[106*cos(t),263+11*sin(t),100*sin(t)]),true,9);
    line(0xfff4bb,2.55,arc(44,t=>[110*cos(t),264+11*sin(t),104*sin(t)]),true);
    star(k,[84,253,-74],14,gold,4);star(k,[-99,276,-36],10,porcelain,4);
  }else if(id==='grad'){
    ring(ink,[[146,103,113,0],[155,111,119,1],[201,109,115,1],[215,104,108,1]],{n:44});
    ring(0x324055,[[156,112,120,1],[166,113,121,1]],{n:44,steps:1});
    box(0x162135,[0,219,0],[265,11,265],[.035,.71,-.02]);
    box(0x2d3b58,[0,225,0],[263,3,263],[.035,.71,-.02]);
    ball(gold,[0,231,1],[12,6,12]);
    line(gold,3.1,[[0,232,0],[81,235,-41],[131,228,-69],[135,197,-70],[138,137,-78]]);
    ball(gold,[138,137,-78],7);
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      line(i%2?0xbd3928:0xe55a37,2.5,[[138,136,-78],[138+5*sin(a),117,-78+5*cos(a)],[142+8*sin(a),78,-79+8*cos(a)]]);
    }
  }else if(id==='beret'){
    const tilt=p=>{p[1]+=.155*p[0]};
    ring(0x442437,[[140,106,115,2],[148,115,121,1],[164,116,121,1]],{n:42,shape:tilt});
    ring(0x962f49,[[150,113,121,1],[174,128,136,0,5],[202,114,115,1,16],[224,72,70,4,25],[230,16,15,6,32]],{n:44,shape:tilt});
    ball(0x6d253c,[33,236,6],[9,8,9]);
    line(0xce7165,1.9,arc(35,t=>[117*cos(t),155+18*cos(t),125*sin(t)]),true);
    star(k,[70,184,-115],17);
  }
}
export function accessory(slot,id,f){
  const k=pattern();
  if(slot==='hat')headwear(k,f,id);
  if(slot==='glasses')frames(k,f,id);
  if(slot==='jewel')decorations(k,f,id);
  return k.finish();
}

// Fit once on the actual garment in bind space. A long necklace clears the
// tie and drawstrings. Sample both sides since the hood is asymmetric.
export function chain(skeleton,garment,id,kind){
  const k=pattern(skeleton),pearls=id==='pearls';
  const probe=new T.Mesh(garment,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray=new T.Raycaster();ray.ray.direction.set(0,0,1);
  const front=(x,y)=>{
    ray.ray.origin.set(x*.001,y*.001,-.45);
    const hit=ray.intersectObject(probe,false)[0];
    return hit?Math.min(-40,hit.point.z*1000):-96;
  };
  const minY=(kind==='suit'?1150:kind==='campus'?1206:1242)+(pearls?64:0);
  const head=kind==='campus'?1430:1444;
  const path=[];
  for(let i=-22;i<=22;i++){
    const t=i/22,q=abs(t);
    const x=(pearls?82:71)*sin(t*PI*.5);
    const y=minY+(head-minY)*pow(q,pearls?1.85:1.32);
    path.push([x,y,front(x,y)-(kind==='campus'?12:8)]);
  }
  // Smooth over buttons while keeping the necklace outside the cloth.
  for(let pass=0;pass<4;pass++){
    const copy=path.map(p=>p[2]);
    for(let i=1;i+1<path.length;i++)path[i][2]=Math.min(copy[i],(copy[i+1]+copy[i-1])*.5);
  }
  // Follow the shoulder over the collar into the nape. Ending the front
  // raycasts above the shirt left two loose ends visible in side view.
  const center=path[22];
  for(const d of sides){
    const [x,y,z]=path[d<0?0:path.length-1];
    const end=kind==='campus'?[[x,y+9,z+17],[x*.93,y+12,z+40],[x*.83,y+8,z+62]]:
      [[x*.94,y+8,Math.min(-52,z+15)],[61*d,1458,-39],[56*d,1460,-10],[48*d,1453,14],[42*d,1445,25]];
    if(d<0)path.unshift(...end.reverse());else path.push(...end);
  }
  const color=id==='heart'?0xf6ad8d:gold;
  k.line(pearls?porcelain:color,pearls?2.4:1.85,path);
  if(pearls){
    const loop=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    const count=Math.round(loop.getLength()/12);
    for(let i=0;i<=count;i++){
      const p=loop.getPointAt(i/count);
      k.ball(i%3?0xfff5df:0xf7e2cf,p.toArray(),6);
      k.ball(0xffffff,[p.x+1,p.y+2,p.z-4.3],1.8);
    }
  }else{
    for(let i=1;i<path.length-1;i+=3)k.ball(color,path[i],2.5);
    const y=minY-27,z=Math.min(center[2]-4,front(0,y)-12,front(0,y-24)-11);
    k.line(brass,2.1,[[0,minY,center[2]],[0,minY-15,z]]);
    k.ball(color,[0,minY-6,z],[5.2,6.9,4]);
    if(id==='star')star(k,[0,y,z],23.5);
    if(id==='heart'){
      const outline=t=>{const [x,v]=heart(t);return [20*x,y+20*v,z]};
      k.line(color,2.6,arc(36,outline),true);
      k.panel(0xd13248,36,2,(u,v)=>outline(u*tau).map((a,j)=>v*a+(1-v)*[0,y,z-8][j]));
      k.ball(blush,[9,y+6,z-5.1],[4,2.2,2],[0,0,.44]);
    }
    if(id==='moon'){
      k.line(color,5.2,Array.from({length:26},(_,i)=>[18*cos(PI*(.42+i*.053)),y+19*sin(PI*(.42+i*.053)),z]));
      star(k,[10,y+4,z-4],10,0xffdf8a,4);
    }
    if(id==='lake'){
      k.ring(gold,[[y-22,1,2,z],[y-14,14,7,z],[y-4,16,8,z],[y+8,11,5,z],[y+21,1,1,z]],{n:12});
      k.ring(0x20a3af,[[y-18,1,1,z-4],[y-13,11,5,z-7],[y-5,12,6,z-8],[y+13,1,2,z-5]],{n:8});
      k.ball(0xb9ffef,[5,y-2,z-13],[3.1,5,1],[0,0,-.45]);
    }
  }
  probe.material.dispose();
  return k.finish();
}
