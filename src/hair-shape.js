import * as T from 'three';
import {softFringe} from './forelock.js';
import {V,part} from './student-geometry.js';

const {sin,cos,sqrt,exp,PI}=Math,{lerp,smoothstep}=T.MathUtils;
const tau=2*PI,center=.081,vertical=.138,wide=.117,deep=.13,cz=.009;
const bell=x=>exp(-x*x);

// All layers use the same asymmetric head surface. The seam runs front to
// back and has two lifted banks, rather than a single pole for every root.
function scalp(n,extra=0){
  const seam=-.144+.073*n.z+.024*sin(n.z*4.2);
  const roll=.0046*bell((Math.abs(n.x-seam)-.216)/.319)-.0021*bell((n.x-seam)/.052);
  const lift=roll*smoothstep(n.y,.17,.92)*(1-smoothstep(n.z,.43,.93));
  return V((wide+extra)*n.x,center+(vertical+extra)*n.y+lift,cz+(deep+extra)*n.z);
}
const radial=(_,q)=>V(q.x/wide,(q.y-center)/vertical,(q.z-cz)/deep).normalize();
function hairline(a){return 1.012+1.235*smoothstep(1-cos(a),.115,1.023)}
function dome(a,t,extra=0){return scalp(V(sin(a)*sin(t),cos(t),-cos(a)*sin(t)),extra)}
function parting(t){
  const z=sin(t),x=-.144+.092*z+.024*sin(z*4.2)+.015*sin(19*z)+.007*sin(47*z);
  return V(x,sqrt(1-x*x-z*z),z);
}
function undercoat(surface){
  const M=84,N=26;
  surface(N,M,(i,j)=>{
    const a=tau*j/M,t=hairline(a)*i/N,p=dome(a,t,-.0022);
    return [p,radial(0,p),j/M,i/N,2];
  });
}

// Ribbons comb outward from the part. Interpolating between adjacent guides
// on the scalp keeps the crown round even in a close top-down view.
function roots(surface,rand){
  for(const d of [-1,1]){
    const count=d<0?16:19;
    function guide(f,t,relief){
      const start=parting(lerp(-1.009,.971,f));
      start.x+=d*(.0008+.004*sin(19*f));
      const a=PI*f+.105*sin(f*PI*2)+.102*sin(PI*t)*sin(PI*f);
      const theta=(hairline(a)-.016)*(.893+.092*sin(PI*f));
      const end=V(d*sin(a)*sin(theta),cos(theta),-cos(a)*sin(theta));
      const length=Math.acos(T.MathUtils.clamp(start.dot(end),-.999,.999));
      const q=start.multiplyScalar(sin((1-t)*length)).addScaledVector(end,sin(length*t)).normalize();
      return scalp(q,relief);
    }
    for(let j=0;j<count;j++){
      const f=(j+.5)/count,phase=rand()*4,span=.0019+.0016*rand(),tip=.86+.14*rand();
      surface(24,8,(i,k)=>{
        const t=i/24,u=k/4-1,swing=.018*sin(t*PI)*cos(f*7+d);
        const width=(.64+.156*sin(PI*t))*(1-.94*smoothstep(t,.74,1));
        const across=T.MathUtils.clamp(f+u*width/count+swing,.002,.998);
        const relief=.001+span*(1-u*u)*smoothstep(t,0,.26)-.011*smoothstep(t,.77,1);
        const p=guide(across,t*tip,relief),n=radial(t,p);
        n.x+=.17*u*cos(f*PI)*d;n.z+=.17*u*sin(f*PI);
        return [p,n.normalize(),u,t,2+(j%3),phase];
      });
    }
  }
}


const mm=path=>path.map(x=>x*.001);
const signed=(x,f)=>Math.sign(x)*Math.pow(Math.abs(x),f);
function falls(lock,rand){
  function ribbon(points,width,normal,tone,kind,volume=.245){
    lock(points.map(mm),mm(width),normal,tone,kind,volume);
  }
  // A shallow U shaped hem. Each plane follows its own guide around the hood
  // and turns out at a different height. Fine divisions come off mid-length.
  for(let layer=0;layer<3;layer++){
    const count=[13,13,10][layer];
    for(let j=0;j<count;j++){
      const g=2*j/(count-1)-1;
      const a=g*1.351+.041*sin(j*2.41+layer),s=sin(a),c=cos(a);
      const f=rand(),p=rand(),lift=8.2*layer;
      const wave=sin(a*3.73+layer*.99+.34),curl=sin(a*7.1-.43*layer);
      const length=[191,159,137][layer]+[70,64,53][layer]*c+18*wave+27*f;
      const w=(15.6+4.9*c)*(1.04+.14*p)*(layer===2?.829:1);
      const path=[.38,.694,1.017,1.31].map((angle,i)=>{
        const u=dome(PI-a+.109*sin(angle*2.2+a)-.071,angle,-.011+(.009+.00041*lift)*smoothstep(i,0,3));
        return u.multiplyScalar(1000).toArray();
      });
      const out=13*wave,leg=length-76;
      const xEdge=signed(s,.926);
      path.push(
        [s*(114+lift*.58)+3*wave,63,22+112*c+lift*.61],
        [s*(118+lift*.66)+2*wave,14,48+92*c+lift*.86],
        [s*(122+lift*.73)-6*wave,-36,83+69*c+lift],
        [xEdge*(122+lift*.81)-out,-76,118+43*c+lift+3.8*curl],
        [xEdge*(121+lift*.97)-out+5*curl,-76-.28*leg,135+32*c+lift+4*curl],
        [xEdge*(118+lift)+4*wave+9*curl,-76-.53*leg,139+30*c+lift+6*curl],
        [xEdge*(116+lift)+14*wave+12*curl,-76-.75*leg,136+26*c+lift+12*curl],
        [xEdge*(106+lift)+19*wave+5*curl,-76-.89*leg,129+26*c+lift+11*curl],
        [xEdge*(102+lift)+13*wave-16*curl+21*(p-.5),-length,116+28*c+lift+24*curl]
      );
      const normal=(t,q)=>radial(t,q).lerp(V(s*(.55-.13*t),.03,.58+c*.56),1-smoothstep(q.y,.035,.112)).normalize();
      const widths=[.06,8,14,w*.98,w,w,w*.993,w*.96,w*.9,w*.77,w*.52,w*.255,.035];
      const tone=layer===0?1+j%2:2+(j+layer)%3;
      ribbon(path,widths,normal,tone,layer?'back':'inner',.234);
      if((layer&&j%3===0)||layer===2&&j%2===1){
        const sign=(j%3===0?1:-1),b=rand();
        const split=path.map(([x,y,z],i)=>{
          const v=i/12;
          return [x+sign*(w*.36+4.1*sin(i*.63+a)+7.1*v**3),y-(.31+b)*21*v**4,z+4.2+4*sin(PI*v)];
        });
        ribbon(split,[.03,.91,1.65,2,1.9,2.13,2.4,2.25,2.16,2,1.44,.85,.024],normal,j%2?3:4,'fly',.22);
      }
    }
  }
  for(const d of [-1,1]){
    // Carry a small group of highlights from the part over the crown.
    // The broad, shallow lock has a fine edge which releases a little later.
    for(let j=0;j<5;j++){
      const a=d*(.13+.294*j)+.056*Math.cos(j+d),s=sin(a),c=cos(a);
      const run=12*sin(2.81*j+d),len=121+23*sin(j*3.74+d)+19*c;
      const path=[.22,.475,.743,1.017,1.286,1.475].map((t,i)=>{
        const angle=PI-a-.087*sin(1.55*t+a);
        const q=dome(angle,t,[-.007,.001,.004,.006,.008,.009][i]).multiplyScalar(1000);
        q.x-=13*(1-i/5)**2;
        return q.toArray();
      });
      path.push([s*128+run*.28,48,49+103*c],
        [s*129+run*.12,13,72+89*c],[s*132-run*.46,-31,105+68*c],
        [s*137-run,-68,129+55*c],[s*137-run*.6,-68-(len-68)*.61,152+37*c+run*.42],
        [s*125+run,-len,158+29*c+.59*run]);
      const n=(t,q)=>radial(t,q).lerp(V(s*.47,.047,.58+c*.46),1-smoothstep(q.y,.026,.114)).normalize();
      const w=6.7+1.8*cos(j*1.3+d);
      ribbon(path,[.02,1.5,.52*w,.83*w,w,w,.9*w,.77*w,.63*w,.5*w,.34*w,.05],n,j%2?3:4,'back',.24);
      if(j%2===0){
        const edge=path.map(([x,y,z],i)=>[x+c*d*(3+.34*i),y-15*(i/11)**4,z+1.3-3*s*d]);
        ribbon(edge,[.05,.57,.99,1.13,1.25,1.36,1.26,1.17,.88,.66,.53,.02],n,4,'fly',.18);
      }
    }
    // Layers close behind the ear. The part held by the flower is tucked
    // further back than the loose side, including when the head turns.
    const pin=d>0,dx=pin?7:-2;
    const side=(t,q)=>radial(t,q).lerp(V(.91*d,.038,.25),1-smoothstep(q.y,.018,.117)).normalize();
    for(let j=0;j<8;j++){
      const f=j/7,a=d*(1.197+.643*f),r=rand();
      const path=[.44,.72,.996,1.279].map((theta,i)=>dome(a-.12*d*(1-i/3),theta,-.005+.008*i/3).multiplyScalar(1000).toArray());
      const x=119+4.3*sin(f*PI)+r*3;
      const L=176+41*f+29*r,sign=(j%2?.9:-.73);
      path.push([d*x,68,-42+68*f+dx],[d*(x-1),22,-26+71*f+dx],
        [d*(x+4),-14,5+72*f+dx],[d*(x+11),-45,48+59*f+dx],
        [d*(x+22),-79,85+45*f],[d*(x+23+4*sign),-109,111+29*f],
        [d*(x+15+10*sign),-109-(L-109)*.39,123+25*f+11*sign],
        [d*(x+4+7*sign),-109-(L-109)*.75,130+26*f+9*sign],
        [d*(x-11+16*sign),-L,118+31*f+11*sign]);
      ribbon(path,[.07,8,14,16,17,17,16,16.6,15,14,11,5.9,.03],side,2+j%3,'back',.27);
    }
    for(let j=0;j<4;j++){
      const x=83+j*5.6;
      ribbon([[d*x*.9,123,-79],[d*x,79,-60],[d*x,44,-54],[d*(x+1),12,-45],[d*(x-1),-17,-42],
        [d*(x+6),-41,-32],[d*(x+12),-67-j*5.3,-14]],
        [1,12,15.2,15.2,12,6,.07],[d*.63,.06,-1],j%2?1:2,'wisp');
    }
    // Guide tuples specify cheek, shoulder and the two direction changes
    // of the tip, followed by length, depth offset, width and value.
    const tufts=pin?[
      [92,91,87,76,64,76,-6,5.1,3],[104,102,108,103,89,117,1,13,2],
      [111,116,129,117,90,133,6,11,3],[118,124,137,128,104,111,17,7.5,3],
      [108,111,112,98,82,109,-8,4,4],[95,94,89,79,70,105,-3,1.1,4],
      [122,132,142,140,122,129,9,1.46,4],[101,108,119,110,92,138,-4,1.9,3]
    ]:[
      [91,85,81,75,66,86,-4,6.6,2],[100,97,98,91,78,124,-4,11,3],
      [111,115,122,113,85,136,2,13,3],[119,126,138,133,121,125,14,9,2],
      [114,119,133,121,109,116,-4,6,4],[98,90,86,87,76,117,-9,1.86,4],
      [126,130,141,147,139,107,17,1.17,4],[116,117,123,116,94,152,-5,1.48,3]
    ];
    for(const [j,[root,cheek,shoulder,turn,tip,L,z,w,tone]] of tufts.entries()){
      const a=d*(.913+.0026*root);
      const bank=[.634,.957,1.205].map((theta,i)=>dome(a,theta,-.005+.0038*i).multiplyScalar(1000).toArray());
      const pts=[...bank,[root*d,82,-64+z],[d*(root*.49+cheek*.51),46,-65+z],
        [cheek*d,5,-66+z],[d*lerp(cheek,shoulder,.56),-L*.276,-71+z],
        [d*shoulder,-L*.558,-86+z*.81],[d*turn,-L*.803,-108+z*.76],
        [d*lerp(turn,tip,.49),-L*.934,-108+z*.61],[d*tip,-L,-101+z*.52]];
      const dir=(t,q)=>radial(t,q).lerp(V(d*(.48+.22*sin(t*4.6)),.06,-.94),1-smoothstep(q.y,.072,.114)).normalize();
      ribbon(pts,[.05,.45*w,.84*w,w,w,.93*w,.85*w,.79*w,.54*w,.28*w,.036],dir,tone,'front',.29);
    }
    for(let j=0;j<4;j++){
      const f=j/3,x=87+10*f,tip=29+13*f+rand()*18;
      ribbon([[d*55,171,-79],[d*x*.91,126,-90],[d*x,81,-87+14*f],[d*x,46,-82+8*f],
        [d*x*.97,12,-76-5*f],[d*x*.89,-tip*.59,-77-6*f],[d*x*.78,-tip,-73-9*f]],
        [.07,7,9.4,8.3,6.1,3.4,.07],[d*.64,.07,-1],2+j%3,'wisp',.24);
    }
    // Fine lifted silhouettes, staggered along two very different arcs.
    for(let j=0;j<5;j++){
      const f=j/4,w=.98+1.63*rand(),r=rand();
      ribbon([[d*83,163,-52],[d*108,125,-59+27*f],[d*124,72,-48+31*f],
        [d*130,27,-38+42*f],[d*(135+8*r),-32,8+52*f],
        [d*(149+8*r),-86,48+62*f],[d*(154+11*f),-141,92+41*f],
        [d*(145+11*f),-189,105+47*f],[d*(119+16*f),-215-28*r,131+47*f]],
        [.05,.62*w,.93*w,w,w,w*.89,w*.61,w*.34,.037],side,2+j%3,'fly',.19);
    }
  }
}

export function hairShape(head,surface,lock,rand){
  undercoat(surface);roots(surface,rand);softFringe(surface,lock);falls(lock,rand);
  for(const d of [-1,1]){
    const p=[[.059,.131,-.079],[.076,.1,-.086],[.08,.068,-.079],[.076,.04,-.072],[.067,.021,-.065],[.054,.007,-.066]];
    lock(p.map(([x,y,z])=>[d*x,y,z]),[.001,.01,.008,.006,.003,.00005],[d*.42,0,-1],3,'wisp',.25);
    lock(p.map(([x,y,z])=>[d*(x-.005),y-.004,z-.005]),[.0001,.002,.0018,.0011,.00048,.00005],[d*.42,0,-1],4,'wisp');
    const fine=[[d*.012,.194,-.043],[d*.047,.198,-.042],[d*.083,.175,-.044],[d*.112,.13,-.043],
      [d*.124,.072,-.043],[d*.129,.02,-.053],[d*.134,-.021,-.057],[d*.128,-.06,-.052]];
    lock(fine,[.00005,.00053,.00095,.0011,.00087,.00095,.00064,.00002],radial,3,'wisp');
  }

  part(head,'pearl-hair-slide',({ball,tube})=>{
    const gold=0xdca558;
    tube(gold,.00155,[.078,.1,-.093],[.093,.091,-.077],[.103,.081,-.048]);
    tube(gold,.00125,[.082,.09,-.088],[.094,.079,-.073],[.104,.07,-.05]);
    for(let i=0;i<5;i++){
      const a=tau*i/5;
      ball(i%2?0xffe4c3:0xfff5df,.092+.0065*cos(a),.095+.0075*sin(a),-.081+.0047*cos(a),.0043,.0061,.0043,[0,0,a-PI/2]);
    }
    ball(gold,.092,.095,-.086,.003,.003,.003);
  });
}
