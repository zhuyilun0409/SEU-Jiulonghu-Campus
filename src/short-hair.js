import * as T from 'three';
import {V} from './student-geometry.js';
import {partedFringe} from './forelock.js';
const {cos,sin,PI,sqrt,max,min,abs}=Math;
const {lerp,smoothstep,clamp}=T.MathUtils;
const radial=(_,p)=>V(p.x/.111,(p.y-.081)/.131,(p.z-.005)/.118).normalize();
function scalp(n,b=0){
  const roll=.0039*sin(PI*clamp(.5+2*(n.x+.07),0,1))*smoothstep(n.y,.55,.98);
  return V(n.x*(.111+b),.081+n.y*(.13+b)-roll,.005+n.z*(.118+b));
}
function section(a,t,h=0){
  return scalp(V(sin(a)*sin(t),cos(t),-cos(a)*sin(t)),h);
}
const end=a=>1.102+.47*smoothstep(1-cos(a),.02,.57)+.45*smoothstep(1-cos(a),1.1,1.75);

export function shortCut(head,surface,lock,rand){
  function strand(tone,widths,points,relief=.33,dir=radial){
    lock(points.map(p=>p.map(x=>x*.001)),widths.map(w=>w*.001),dir,tone,'fixed',relief);
  }
  surface(28,92,(i,j)=>{
    const a=j*2*PI/92,f=i/28,q=section(a,end(a)*f,-.0028);
    return [q,radial(f,q),0,f,1];
  });
  // Directional scalp: a lifted part that drifts to the centre of the nape.
  for(const d of [-1,1]){
    const n=18;
    for(let j=0;j<n;j++){
      const a0=(j+.5)/n,phase=rand()*PI*2,raise=.004+.004*rand();
      surface(25,8,(i,l)=>{
        const u=l/4-1,t=i/25;
        const f=clamp(a0+u*(.72+sin(t*PI)*.18)/n,.0001,.9999);
        const z=lerp(-.825,.777,f),x=-.18+.14*f+.015*sin(23*f);
        const from=V(x,sqrt(max(.012,1-x*x-z*z)),z);
        const a=PI*f+.166*sin(t*PI);
        const theta=end(a)-.055;
        const to=V(d*sin(a)*sin(theta),cos(theta),-cos(a)*sin(theta));
        const arc=Math.acos(clamp(from.dot(to),-.999,.999));
        const dir=from.multiplyScalar(sin((1-t)*arc)).addScaledVector(to,sin(t*arc)).normalize();
        const relief=.0016+raise*(1-.79*u*u)*sin(PI*t)**.5-.012*smoothstep(t,.76,1);
        const p=scalp(dir,relief),N=radial(t,p);N.x+=d*.19*u*cos(a);N.z+=.21*u*sin(a);
        return [p,N.normalize(),u,t,2+j%3,phase];
      });
    }
    // First layer sits against the neck. Second and third layers break
    // the spherical silhouette into crossing, turned tips with varied length.
    for(let i=0;i<16;i++){
      const a=d*(1.72+1.56*i/16),q=rand(),s=sin(a),b=-cos(a);
      const tip=lerp(44,-17,smoothstep(b,.05,.57))+q*13;
      const bank=[.89,1.31,1.6].map((t,j)=>section(a-d*(.23-.087*j),t,[-.01,-.001,.001][j]).toArray().map(x=>x*1000));
      strand(1+i%3,[.2,13,17,16,12,7,.06],[...bank,[s*104,52,b*113+4],
         [s*91,34,b*108+5],[s*79,tip+16,b*98+8],[s*68,tip,b*86+5]]);
    }
    backLayers(surface,d,rand);
    const ear=[[55*d,165,-51],[72*d,125,-64],[79*d,85,-53],[78*d,57,-41],
      [72*d,39,-33],[65*d,24,-23]];
    strand(2,[.2,11,12,9,5,.03],ear,.36);
    strand(3,[.1,4,5,3.9,2,.02],ear.map(([x,y,z],j)=>[x-d*(4+.97*j),y+6,z-9]));
    strand(2,[.1,1.5,1.9,1.4,.88,.03],ear.map(([x,y,z],j)=>[x-d*(9+.55*j),y+6,z-16]));
    // Two narrow strands soften the join at the upper helix. They end
    // before the jade drop and sit above the ear instead of crossing it.
    const nearEar=[[d*44,149,-78],[d*71,118,-84],[d*78,94,-77],[d*74,65,-68],[d*66,44,-63],[d*54,30,-54]];
    strand(2,[.1,8,9.4,7.25,3.6,.03],nearEar,.28,()=>V(d*.53,0,-1));
    strand(3,[.1,2,3.2,2.96,1.4,.04],nearEar.map(([x,y,z],i)=>[x-3*d,y+.6*i,z-6]),.29,()=>V(d*.42,0,-1));
    strand(2,[.1,10,14,10,5,.03],[[d*48,153,-64],[d*69,127,-75],[d*87,107,-67],
      [d*96,82,-53],[d*91,59,-40],[d*82,42,-31]],.31,()=>V(d*.73,0,-1));
    strand(2,[.1,7.7,11,7,3.4,.05],[[d*69,148,-51],[d*89,126,-65],[d*100,100,-44],
      [d*101,76,-33],[d*96,56,-26],[d*87,34,-17]],.25,()=>V(d*.65,0,-1));
    // Comb the upper strands diagonally across the temporal ridge. Each
    // tip extends along the incoming tangent. No reflected tips or loops.
    const swept=d===1?[
      [[-13,184,-43],[19,200,-48],[54,187,-41],[82,168,-39],[101,149,-30],[118,124,-19]],
      [[12,185,-49],[54,174,-66],[80,153,-64],[101,128,-56],[119,113,-49],[135,108,-32]],
      [[50,153,-61],[76,138,-74],[96,113,-78],[109,89,-67],[118,70,-60],[130,61,-44]]
    ]:[
      [[-31,173,-44],[-55,170,-69],[-78,157,-67],[-97,139,-60],[-113,122,-50],[-132,117,-41]],
      [[-45,165,-46],[-73,148,-50],[-93,127,-56],[-109,106,-54],[-120,93,-43],[-131,81,-33]],
      [[-55,155,-53],[-83,131,-58],[-98,108,-64],[-107,88,-60],[-113,68,-55],[-119,52,-47]]
    ];
    for(const [j,path] of swept.entries()){
      const normal=(_,p)=>V(d*.83,.27,-.91);
      strand(j===1?3:2,[.15,11,14,11,4.2,.06],path,.32,normal);
      const accent=path.map(([x,y,z],k)=>[x+d*2,y+(j%2?-1:1)*(.8+1.48*k),z-4.1]);
      strand(j%2?4:2,[.1,2.7,2.4,1.8,.71,.05],accent,.24,normal);
    }
    // A few continuous fibres lift away from the crown and settle back
    // under the next lock. Vary the slopes of the two temples.
    const arc=[[d*11,195,-43],[d*46,201,-29],[d*85,178,-23],[d*114,142,-25],
      [d*(124+2*d),109-7*d,-29],[d*(121+2*d),82-13*d,-30]];
    strand(3,[.1,.72,.79,.69,.51,.03],arc,.24,()=>V(d*.68,0,-1));
    strand(3,[.08,.44,.63,.57,.29,.03],arc.map(([x,y,z],j)=>[x+(2.6-j)*d,y+4-2*d-3.7*j,z-11]),.25,()=>V(d*.7,0,-1));
    strand(2,[.15,6.1,9.3,6.1,2.95,.03],[[d*71,136,-61],[d*89,105,-48],[d*98,81,-36],
      [d*98,61,-30],[d*92,47,-25],[d*82,37,-25]],.27,()=>V(d*.56,0,-1));
    // Descending, tapered layers above the ear replace a solid lateral band.
    for(let j=0;j<4;j++){
      const f=j/3,c=71-5*j;
      const temple=[[d*71,142,-36+27*f],[d*93,128,-47+33*f],[d*111,104,-46+36*f],
        [d*116,80,-47+41*f],[d*(116-4*f),c-7,-41+43*f],[d*(122-9*f),c-19,-35+45*f]];
      strand(j%2+2,[.2,9,13,11,5.4,.04],temple,.31,(_,p)=>V(d,.22,-.46));
    }
    // Graduated sideburns. End the longest piece at the ear lobe.
    strand(2,[.1,9,10,8,4.6,.06],[[d*48,148,-75],[d*81,124,-73],[d*88,93,-67],
      [d*83,66,-59],[d*82,46,-52],[d*74,29,-37]]);
    strand(3,[.1,4,6,6,3,.05],[[d*52,137,-79],[d*72,123,-74],[d*79,92,-69],
      [d*78,65,-64],[d*72,45,-60],[d*61,35,-59]]);
    // Settle downwards over the ears; a tangent reversal forms a loop.
    for(let i=0;i<2;i++){
      const a=d*(1.51+i*.19);
      const path=[.55,.91,1.18,1.39,1.511,1.685+.042*sin(i*4+d)].map((t,j)=>{
        const q=section(a-d*.155*sin(t*2.1),t,[-.014,.0001,.007,.012,.014,.007][j]);
        q.y+=.012*sin(5.12*i+1.52*d)*j/5;
        if(j===5)q.addScaledVector(V(d*cos(a)-.16*d,-1.2,sin(a)*d),.011);
        return q.toArray().map(x=>x*1000);
      });
      strand(i%3+2,[.1,7,14,11,5,.05],path);
    }
  }
  strand(3,[.1,3.6,4.25,2.7,.79,.02],[[-25,182,-66],[-16,207,-46],[17,217,-36],[45,211,-28],[71,197,-14],[86,191,2]]);
  strand(3,[.04,1.23,1.91,1.36,.48,.04],[[-28,185,-64],[-12,218,-28],[12,226,-13],[35,221,4],[50,210,15],[59,201,21]]);
  strand(3,[.04,1.08,1.4,.82,.07],[[-32,183,-63],[-43,201,-43],[-68,196,-10],[-82,187,12],[-91,174,17]]);
  partedFringe(surface,lock);
}

// Continuous growth direction from the crown. The shoulder of each lock
// overlaps the preceding row, and the end tapers above it instead of
// entering the scalp. The visible tips each have their own length.
function backLayers(surface,d,rand){
  for(let layer=0;layer<3;layer++){
    const count=[10,9,7][layer];
    for(let j=0;j<count;j++){
      const f=(j+.46+.18*(layer%2))/count;
      const seed=rand()*PI*2;
      const a0=1.535+1.644*f;
      const height=smoothstep(f,.004,.44);
      const angle=1.47+.279*height+(.222+.373*height)*(1-layer*.5)+.066*sin(seed+2*d)+.042*cos(15*f+2.4*layer);
      const side=sin(seed)*.16+.07*d;
      const begin=[.696,.316,.071][layer];
      const phase=seed+1.9*d;
      surface(23,8,(i,k)=>{
        const t=i/23,u=k/4-1;
        const width=.127+.63*smoothstep(t,0,.35);
        const lean=(layer===2?.116:-.055)*sin(PI*t)+.039*sin(5*t+phase);
        const w=width*(1-smoothstep(t,.632,1)*.998);
        const a=d*(a0+lean+u*1.89*w/count+side*smoothstep(t,.46,1));
        const theta=lerp(begin,angle,t);
        const h=smoothstep(theta,.28,.998),wave=.0016*sin(phase+PI*t);
        const relief=lerp(-.004,.004+.00294*layer+wave,h)+h*(.0042-.0032*u*u)*(1-smoothstep(t,.74,1))-.003*smoothstep(t,.68,1)*(1-height);
        const p=section(a,theta,relief);
        p.x-=.011*(1-t)**1.6;
        p.y-=.013*smoothstep(t,.81,1)*(.49+.51*height);
        const n=radial(t,p);
        n.x+=.34*u*d*cos(a);n.z+=.34*u*d*sin(a);
        return [p,n.normalize(),u,t,(layer===0?1:2)+(j+layer)%3,phase];
      });
    }
  }
}
