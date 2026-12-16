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

function falls(lock,rand){
  // Three staggered lengths, combed over the hood. A slow S bend keeps
  // the whole fall coherent; the thinner ends split into individual curls.
  for(let layer=0;layer<3;layer++){
    const count=[14,16,12][layer];
    for(let j=0;j<count;j++){
      const a=(j/(count-1)-.5)*2.79+(rand()-.5)*.051,s=sin(a),c=cos(a);
      const wave=sin(5*a+.6*layer),f=rand(),lift=layer*.007;
      const length=[.24,.2,.155][layer]+.069*c+.018*wave+.024*f;
      const width=(.019+.0058*c)*(.87+.2*rand());
      const P=(r,y,z,dx)=>[s*r+dx,y,z];
      const points=[.346,.603,.919,1.221,1.495].map((p,i)=>{
        const q=dome(PI-a+.092*sin(p*2.1+a),p,-.009+(.006+.54*lift)*smoothstep(i,0,3));
        return q.toArray();
      });
      const bend=.008*wave+.012*s;
      points.push(P(.113+lift*.59,.032,.059+.078*c+lift,bend*.13),
        P(.117+lift*.67,-.012,.092+.058*c+lift,bend*.23),
        P(.126+lift*.8,-.069,.123+.039*c+lift,-.002*wave),
        P(.13+lift,-length*.545,.135+.034*c+lift,-.007*wave-.001*s),
        P(.123+lift,-length*.733,.142+.024*c+lift,-.004*wave+.011*s),
        P(.115+lift,-length*.885,.143+.022*c+lift+.009*wave,bend+.011*s),
        P(.112+lift,-length,.127+.031*c+lift+.018*wave,.019*wave-.012*s+.014*cos(8*a+layer)));
      lock(points,[.0001,.008,.017,width,width,width,width,width*.97,width*.91,width*.79,width*.49,.00008],
        (t,q)=>q.y>.056?radial(t,q):V(s*(1-t*.61),.08,.53+c*.57),
        layer===0?1+j%2:2+(j+layer)%3,layer?'back':'inner',.295);
      if(layer===2&&j%2===0){
        const split=points.map(([x,y,z],i)=>[x+.01*cos(i*.46+a),y-.022*smoothstep(i,8,11),z+.005]);
        lock(split,[.00006,.00034,.001,.002,.002,.0024,.0023,.0026,.0022,.0017,.001,.00006],
          (t,q)=>q.y>.055?radial(t,q):V(s*.49,.05,.62+c*.46),j%2?3:4,'fly',.16);
      }
    }
  }
  for(const d of [-1,1]){
    for(let j=0;j<6;j++){
      const t=j/5,u=d*(.084+.019*t);
      lock([[u*.95,.109,-.074],[u,.077,-.062],[u,.042,-.051],[u,.002,-.044],
        [u*1.046,-.017,-.046],[u*1.083,-.034,-.033],[u*1.085,-.047-.019*t,-.025]],
        [.007,.016,.02,.02,.018,.012,.0002],[.62*d,.09,-1],j%2?1:2,'wisp');
    }
    for(let j=0;j<8;j++){
      const t=j/7,x=d*(.116+.007*cos(t*1.4)),f=rand(),length=.208+t*.035+.03*f;
      const bank=[.59,.91,1.22,1.51].map(a=>dome(d*(1.18+t*.65),a,.002).toArray());
      lock([...bank,[x,.036,-.026+t*.079],[x*1.084,-.006,.019+.084*t],
        [x*1.118,-.049,.077+.061*t],[x*1.174,-.1,.114+.038*t],
        [x*1.185,-.155,.124+.027*t],[x*(1.103+f*.076),-length*.87,.134+.034*t],
        [x*(.92+.195*rand()),-length,.139+.023*t]],
        [.0002,.014,.019,.021,.021,.021,.023,.021,.016,.01,.00015],
        (t,q)=>q.y>.067?radial(t,q):V(d,.05,.18+t*.42),j%3+2,'back',.38);
    }
    // A wide outer bend and a slimmer inner lock share the same root
    // region. Each has a different point of release from the shoulder.
    const offsets=[
      [96,94,89,86,78,66,112,12,2],
      [104,105,111,121,115,89,126,17,3],
      [119,117,122,128,125,111,112,14,2],
      [110,112,114,124,117,101,124,9,4],
      [124,127,136,141,137,121,101,1.4,4],
      [91,90,83,81,78,68,97,1.95,4],
      [114,114,115,118,103,83,135,2,3]
    ];
    for(const [j,[root,temple,cheek,shoulder,turn,tip,length,w,tone]] of offsets.entries()){
      const f=.001*d,depth=(j===2||j===4?.016:0),len=(length+4*sin(j*3+d))*1e-3;
      const bank=[.71,.99,1.275].map(a=>dome(d*(.879+root*.0024),a,.0017).toArray());
      const width=w/1000;
      lock([...bank,[f*root,.072,-.064+depth],[f*temple,.028,-.062+depth],
        [f*cheek,-.009,-.064+depth],[f*lerp(cheek,shoulder,.57),-len*.36,-.069+depth*.64],
        [f*shoulder,-len*.63,-.076+depth*.6],[f*turn,-len*.848,-.083+depth*.5],
        [f*lerp(turn,tip,.53),-len*.956,-.089+depth*.46],[f*tip,-len,-.092+depth*.31]],
        [.0001,width*.56,width*.87,width,width*.93,width*.9,width*.858,width*.81,width*.62,width*.28,.00005],
        (t,q)=>q.y>.108?radial(t,q):V(.5*d,.1,-1),tone,'front',.322);
    }
    for(let j=0;j<5;j++){
      const f=j/4,x=d*(.085+.012*f),tip=.008+rand()*.058;
      lock([[d*.055,.18,-.076],[x*.92,.127,-.091],[x,.082,-.091+.014*f],[x,.038,-.081+.01*f],
        [x*.968,-.002,-.076-.008*f],[x*.93,-tip*.74,-.074-.007*f],[x*1.036,-tip,-.071-.009*f]],
        [.0001,.008,.012,.011,.008,.004,.00007],[d*.64,.09,-1],2+j%3,'wisp');
    }
    for(let j=0;j<7;j++){
      const x=d*(.122+.007*rand()),f=rand(),w=.0016+.0037*rand();
      lock([[x,.109,-.012],[x*1.042,.041,.008],[x*1.126,-.026,.024+.049*f],[x*1.132,-.078,.057+.063*f],
        [x*1.245,-.13,.071+.051*f],[x*1.351,-.212,.107+.063*f],[x*1.26,-.238-.057*f,.143+.032*f]],
        [.0002,w*.86,w,w,w*.82,w*.62,.00011],[d,.1,.5],3+j%3,'fly');
    }
  }
}

export function hairShape(head,surface,lock,rand){
  undercoat(surface);roots(surface,rand);softFringe(surface,lock);falls(lock,rand);
  for(const d of [-1,1]){
    const p=[[.061,.136,-.079],[.078,.094,-.083],[.079,.054,-.071],[.074,.032,-.065],[.067,.014,-.062],[.056,.003,-.060]];
    lock(p.map(([x,y,z])=>[d*x,y,z]),[.003,.011,.009,.006,.003,.00005],[d*.42,0,-1],3,'wisp',.26);
    lock(p.map(([x,y,z])=>[d*(x-.003),y-.005,z-.004]),[.0001,.003,.002,.001,.0006,.00005],[d*.42,0,-1],4,'wisp');
    lock([[d*.064,.186,-.041],[d*.106,.161,-.046],[d*.127,.099,-.033],[d*.122,.041,-.037],
      [d*.135,-.015,.002],[d*.143,-.086,.076],[d*.124,-.148,.138]],
      [.0002,.001,.0014,.001,.0006,.0004,.00003],radial,3,'fly');
  }
  for(const d of [-1,1])for(let j=0;j<12;j++){
    const row=parting(-.67+j*.125+.043*d),p=rand(),points=[];
    for(let i=0;i<6;i++){
      const t=i/5,n=row.clone();n.x+=d*(.51*t-.045);n.z+=t*(.26*p-.097);n.normalize();
      points.push(scalp(n,.001+.0037*sin(PI*t)).toArray());
    }
    lock(points,[.0001,.002,.0026,.0022,.0011,.00004],radial,2+j%4,'fixed',.24);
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
