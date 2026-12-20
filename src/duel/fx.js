import * as T from 'three';
import {lightBrush} from './light.js';
import {vec,up,pi} from '../range/geometry.js';
import {getSchool,evadeTicks} from './powers.js';
import {facing} from './battle.js';

const {sin,cos,max,min}=Math;
const tau=2*pi,white=0xfffdf0;
const offset=(p,x,y,z)=>vec(x,y,z).add(p);
const polar=(p,a,r,h=0)=>offset(p,cos(a)*r,h,sin(a)*r);
const clamp=v=>max(0,min(1,v));
const hash=v=>{const n=sin(v*1019.327)*15793.7;return n-Math.floor(n)};

export function effects(scene,actors){
  const {begin,finish,dot,line,ring,crystal}=lightBrush(scene);
  const lights=actors.map(()=>{
    const l=new T.PointLight(0xffffff,0,3.9,1.8);scene.add(l);return l;
  });
  const starts=new WeakMap();
  const tracks=new WeakMap();
  function afterimage(g,f,actor,school){
    let history=tracks.get(f);
    if(!history){history=[];tracks.set(f,history)}
    const show=f.step||f.phase||f.motion&&g.tick-f.motion.at<8&&g.tick>=f.motion.at-6;
    if(g.stage!=='live'){history.length=0;return}
    if(show&&history[0]?.tick!==g.tick){
      const points=actor.palms.map(p=>p.clone());
      if(f.step||f.phase){
        points.push(actor.crown.clone(),actor.focus.clone(),vec(f.x,.36,f.z));
      }
      history.unshift({tick:g.tick,points});if(history.length>14)history.pop();
    }
    while(history.length&&g.tick-history.at(-1).tick>14)history.pop();
    for(let i=1;i<history.length;i++){
      const a=history[i-1],b=history[i],life=1-(g.tick-b.tick)/15;
      if(a.tick-b.tick>4)continue;
      for(let j=0;j<Math.min(a.points.length,b.points.length);j++){
        const p=a.points[j],q=b.points[j];
        if(p.distanceToSquared(q)<.00002)continue;
        const width=(j>1?.076:.045)*(f.phase?1.79:1);
        line(p,q,width*life,school.tone,.6*life,width*life*.89);
        line(p,q,.013*life,school.color,.73*life);
      }
    }
  }
  function bolt(a,b,r,c,alpha=1,waves=10,seed=0){
    let p=a;
    for(let i=1;i<=waves;i++){
      const u=i/waves,q=vec().lerpVectors(a,b,u),s=sin(pi*u)*r,j=seed+i*4;
      q.add(vec(hash(j)-.5,hash(j+1)-.5,hash(j+2)-.5).multiplyScalar(s));
      line(p,q,.031,c,alpha*.53);line(p,q,.009,white,alpha*.87);p=q;
    }
  }
  function orb(p,r,{tone,color},alpha=1){
    dot(p,3.16*r,tone,.32*alpha);dot(p,r*1.43,color,.65*alpha);dot(p,r*.62,white,1.09*alpha);
  }
  function orbit(p,r,c,t,a,n=10){
    for(let i=0;i<n;i++){
      const j=i*18.1,u=(i/n+t*.64)%1;
      const q=polar(p,j+t*(i%2?2:-2),r*(.57+u*.71),r*(u*1.84-.71));
      dot(q,.034+.024*hash(i),i%2?white:c,a*(1-u));
    }
  }
  function fire(p,t,n,r,c,amount){
    for(let j=0;j<n;j++){
      const alpha=(t*2.26+j*.14573)%1,angle=j*2.31+t;
      const q=polar(p,angle,r*(.12+hash(j)*.52),alpha*r*.88);
      const point=polar(q,angle+t,alpha*r*.51,r*(.58+hash(j+4)*1.45));
      const v=(1-alpha)*amount;
      line(q,point,r*.41,c.tone,v*.77,.002);
      line(q,point,r*.17,c.color,v*.91,.001);
      dot(point,.023,0xffd783,v);
    }
  }
  function ward(o,normal,shield,school,t){
    const alpha=.5+shield/52;
    const side=vec(-normal.z,0,normal.x);
    // Curved honeycomb of ice in front of the fighter. Keep the line
    // of sight through its centre clear even at close camera distances.
    for(let i=0;i<7;i++){
      const a=i*pi/3;
      const mid=offset(o,0,i?.51*sin(a):0,0).addScaledVector(side,i?.51*cos(a):0)
        .addScaledVector(normal,i?.511:.685);
      const axis=mid.clone().sub(o).normalize();
      ring(mid,.303,.016,school.color,.76*alpha,0,tau,normal,6);
      ring(mid,.301,.028,white,.47*alpha,t*2+a,1.6,normal,21);
      dot(mid,.43,school.tone,.17*alpha);
      if(i)crystal(mid.clone().addScaledVector(axis,.13),axis,.038,.094,school.color);
    }
    ring(o,.79,.024,school.tone,.65*alpha,t,pi*1.51);
  }
  function circle(p,r,c,t,alpha=1){
    ring(p,r,.02,c,alpha,0,tau,up,58);
    for(let i=0;i<5;i++){
      const a=t+i*tau/5;
      ring(p,r*.94,.043,c,alpha,a,.63);
      dot(polar(p,a,r*.94),.09,c,alpha);
    }
  }
  function fighter(g,f,t,preview){
    const n=f.n,actor=actors[n],school=getSchool(f.id),{tone,color}=school;
    const l=lights[n];l.intensity=0;
    if(!actor.root.visible||f.out)return;
    afterimage(g,f,actor,school);
    const foot=vec(f.x,.024,f.z),o=vec(f.x,1,f.z),p=actor.muzzle;
    const view=facing(f,g.fighters[1-n]),normal=vec(view.x,0,view.z);
    const active=preview||g.stage!=='live';
    const focus=f.action,charge=focus?clamp((g.tick-focus.start)/focus.move.wind):0;
    const large=focus?.slot>0;
    const gain=preview?.83:charge*(large?1.28:.72);
    const pulse=.92+.08*cos(t*7);
    const intensity=active?1:.39;
    const radius=active?.83:.53;
    circle(foot,radius,color,t*.43,intensity);
    if(active||f.boost){
      orbit(foot,1.15,color,t,.93,44);
      ring(foot,radius*1.11,.036,tone,.61,t,pi);
      for(let i=0;i<9;i++){
        const a=i*tau/9+t*.38,q=polar(foot,a,radius);
        line(q,polar(q,a,.05,.18+.07*cos(t*4+i)),.012,color,.64);
      }
    }
    for(const [i,hand] of actor.palms.entries()){
      const size=(f.boost?.129:preview?.084:.06)*pulse;
      dot(hand,size*2,tone,.47);dot(hand,size,color,.64);
      if(f.boost||preview)orbit(hand,size*1.7,color,t+i,.95);
      if(f.boost)fire(hand,t+i,9,.158,school,1);
    }
    if(gain>0){
      const q=preview?actor.palms[1].clone().add(vec(-.045,.16,.022)):p;
      const size=(focus?.move.kind==='nova'?.257:.148)*pulse*gain;
      orb(q,size,school);orbit(q,size*1.5,color,t,.93,20);
      if(large||preview){
        for(let i=0;i<2;i++){
          const axis=vec(cos(t*3+i),sin(t*3+i),i-.5).normalize();
          ring(q,size*(1.1+.3*i),.016,color,1,t+i*pi,pi*1.74,axis,28);
        }
        if(f.id==='volt'){
          for(let i=0;i<4;i++)bolt(q,polar(q,i*1.74+t,size*1.75,sin(i+t*4)*size),size,color,gain,6,Math.floor(t*18)+i);
        }else if(f.id==='ember'){
          fire(q,t,15,size,school,1);
        }else if(f.id==='frost'){
          for(let j=0;j<6;j++)crystal(polar(q,j*pi/3+t,size*1.63,sin(j+t)*size),up,size*.15,size*.42,color);
        }
      }
      l.position.copy(q);l.intensity=min(1.18,gain*.44);l.color.set(color);
    }
    if(f.lock){
      const bound=getSchool(f.boundBy);
      const strength=clamp(f.lock/14);
      for(let i=0;i<3;i++){
        const y=.29+.34*i+.088*sin(i+t*7);
        ring(offset(foot,0,y,0),.5,.038,bound.color,strength,t*4+i,5.62,vec(.16*sin(i*4),1,.17*cos(i*3)).normalize());
      }
      for(let i=0;i<7;i++){
        const a=i*tau/7;
        const q=polar(foot,a,.52);
        if(f.boundBy==='frost')crystal(offset(q,0,.23,0),vec(.27*cos(a),1,.27*sin(a)).normalize(),.145,.71*strength,bound.color);
        else if(f.boundBy==='volt')bolt(q,polar(q,a+pi,.13,1.58),.24,bound.color,strength*.83,10,Math.floor(t*19)+i);
        else if(f.boundBy==='ember')fire(q,t+i,6,.47,bound,strength);
        else if(f.boundBy==='tide')crystal(polar(o,a+t*3,.79,.49*sin(i+t*4)),up,.09,.12,bound.color);
        else if(f.boundBy==='flare')orb(polar(o,a+t,.45,.43*sin(i+t)),.075,bound,strength);
        else line(q,polar(q,a,.07,.7+.41*sin(t*9+i)),.062,bound.tone,strength,.002);
      }
    }
    if(f.shield)ward(o,normal,f.shield,school,t);
    if(f.phase){
      for(let j=0;j<3;j++){
        const p=offset(foot,0,.28+.42*j+.14*sin(t*6+j*3),0);
        ring(p,.57,.024,color,.7,t*6+j*2,2.65,vec(.15,.94,.26).normalize());
        orbit(p,.48,tone,t+j,.86);
      }
    }
    if(f.flash){
      const k=f.flash/12;l.position.copy(o);l.position.y=1.23;l.color.set(white);l.intensity=1.1*k;
    }
    if(f.slip){
      for(let i=0;i<12;i++){
        const u=i/12,q=polar(o,i*3.7,.41,.88*sin(i*3.8));
        const dir=f.dodgeSign*(n?1:-1);
        line(q,offset(q,dir*(.34+u),.08,.071),.023,color,(1-u)*f.slip/evadeTicks,.001);
      }
    }
  }
  function projectile(g,s,t){
    const kind=s.move.kind,school=getSchool(s.id),{color,tone}=school;
    if(!starts.has(s))starts.set(s,actors[s.from].muzzle.clone());
    const a=starts.get(s),b=vec(s.toX,1.07,s.toZ);
    const progress=clamp((g.tick-s.at)/(s.due-s.at));
    const axis=vec(s.dx,0,s.dz),side=vec(-s.dz,0,s.dx);
    const r=s.slot===0?.143:kind==='nova'?.389:.213;
    const path=(u,i=0)=>{
      const v=vec().lerpVectors(a,b,u),k=sin(pi*u);
      if(kind==='fall')v.y+=k*(1.04+Math.min(.89,.101*a.distanceTo(b)));
      if(kind==='bind'&&s.id==='veil')v.y=max(.09,v.y-k*2);
      if(kind==='sphere'||kind==='nova')v.y+=k*r*1.94;
      if(i)v.addScaledVector(side,k*i*.65).y+=sin(i*4)*k*.37;
      return v;
    };
    const p=path(progress),ground=vec(s.toX,.038,s.toZ);
    if(s.slot){
      const danger=s.from?0xff9772:color;
      ring(ground,s.move.range,.026,danger,.82);
      ring(ground,s.move.range*(1-progress),.042,danger,.92);
    }
    if(kind==='storm'){
      const cloud=offset(b,0,1.93,0),u=clamp((progress-.22)*1.4);
      for(let i=0;i<3;i++){
        const high=polar(cloud,t*4+i*tau/3,.51);
        const tip=vec().lerpVectors(high,b,u);
        bolt(offset(high,0,2,0),tip,.69,color,.91,17,Math.floor(t*29)+i*13);
        dot(high,.72,tone,.46);
      }
      ring(cloud,.86,.049,color,1,t*4,5.7);
      const flash=vec().lerpVectors(cloud,b,u);
      line(cloud,flash,.086,color,.76);
      orb(flash,.235,school);return;
    }
    if(kind==='quick'){
      ring(p,.172,.026,color,.88,0,tau,axis);
      ring(p,.221,.013,white,.83,t*5,4.9,axis);
    }
    if(kind==='line'){
      bolt(a,p,.37,color,1,17,Math.floor(t*28));
      line(a,p,.126,tone,.6);line(a,p,.032,white,.81);
      for(let j=0;j<3;j++){
        const core=path(progress*(.65+j*.175));
        ring(core,.14+.087*j,.023,color,.84,0,tau,axis);
      }
    }
    if(kind==='fall'){
      const tip=vec(s.dx,cos(progress*pi)*2.6,s.dz).normalize();
      crystal(p,tip,.36,.47,0x23736f);
      for(let j=0;j<7;j++)crystal(polar(p,j+t*8,.42,sin(j+t)*.37),tip,.08,.135,color);
      const tilt=vec(.37*sin(t*4),1,.41*cos(t*4)).normalize();
      ring(p,.64,.053,color,.83,t*2,5.8,tilt);
      ring(p,.52,.015,white,1,0,tau,tilt);
      dot(p,.88,tone,.32);
    }
    if(kind==='arc'||kind==='push'){
      const push=kind==='push';
      if(push){
        for(let j=0;j<3;j++){
          const pos=path(max(0,progress-.085*j));
          ring(pos,1.06-j*.245,.058,color,.88,0,tau,axis);
          ring(pos,1.096-j*.245,.018,white,1,0,tau,axis);
        }
      }else{
        for(let j=0;j<3;j++){
          let prev;
          for(let i=-19;i<=19;i++){
            const u=i/19,v=Math.sqrt(max(0,1-u*u));
            const q=p.clone().addScaledVector(side,u*.94-.47*v-j*.055).addScaledVector(axis,.45*v);
            q.y+=.86*(v-.38)-u*.62-j*.107;
            if(prev){line(prev,q,.191*v,tone,.73);line(prev,q,.039*v,color,.88)}
            prev=q;
          }
        }
      }
      return;
    }
    const strands=kind==='fan'||kind==='spread'?3:1;
    for(let i=0;i<strands;i++){
      const s=i===1?-1:i===2?1:0,q=path(progress,s);
      if(kind==='fan')crystal(q,axis,.124,.56,color);
      if(kind==='sphere')fire(q,t,20,.239,school,.92);
      if(kind==='nova'){
        for(let j=0;j<12;j++){
          const a=j*tau/12+t*3,b=q.clone().addScaledVector(side,cos(a)*.93);
          b.y+=sin(a)*.93;
          line(q,b,.083,j%2?color:white,.75,0);
        }
        ring(q,.61,.073,color,.82,t*5,tau,axis);
      }
      let tail=q;
      for(let j=1;j<=12;j++){
        const u=j/12,alpha=1-u,seg=path(max(0,progress-u*.43),s);
        if(j%2)dot(polar(seg,j*2+t*20,r*1.13*u,sin(j+t*3)*r),r*.28,color,alpha);
        line(tail,seg,r*(1.4-u),tone,.92*alpha);line(tail,seg,r*(.7-u*.6),color,.81*alpha);
        tail=seg;
      }
      if(kind!=='fall')orb(q,kind==='fan'?r*.48:r,school);
      if(strands===1&&r>.1&&kind!=='fall')ring(q,r*1.27,.027,color,1,t*12,5.3,axis);
    }
    const light=lights[s.from];
    light.position.copy(p);light.color.set(color);light.intensity=s.slot?1.24:.48;
  }
  function burst(e,age){
    const {tag,slot}=e,school=getSchool(e.id),{color,tone}=school;
    const big=slot===3,contact=tag==='impact',energy=slot>0||tag==='trait';
    const t=age/(energy?32:20);
    if(t>=1)return;
    const alpha=1-t,base=vec(e.x,.052,e.z),p=vec(e.x,1.06,e.z);
    if(tag==='step'||tag==='evade'){
      ring(base,.37+t*.6,.019,color,alpha*.77);
      for(let j=0;j<6;j++){
        const a=j*pi/3+e.t,q=polar(base,a,.41+t*.4,t*.3);
        line(q,polar(q,a,.13,.1),.016,color,alpha);
      }
      return;
    }
    if(tag!=='trait'&&!contact&&tag!=='repel')return;
    const size=tag==='trait'?.63:big?1.36:energy?1.03:.59;
    const radius=size*(1-alpha*alpha);
    ring(base,.32+radius*1.23,.053*alpha,color,alpha);
    if(e.interrupted){
      for(const d of [-1,1]){
        line(offset(p,-.64,-d*.63,0),offset(p,.64,d*.63,0),.038,0xffdc88,alpha);
      }
      ring(p,.84*radius,.055,0xffba55,alpha,0,tau,vec(0,0,1));
    }
    if(contact||tag==='trait'){
      orb(p,size*.51*alpha,school,.68*alpha);
      ring(p,.21+radius,.041*alpha,white,.69*alpha,0,tau,vec(e.dx||0,0,e.dz||1).normalize());
    }
    const sparks=big?38:energy?27:12;
    for(let i=0;i<sparks;i++){
      const a=i*2.4+e.t,b=hash(i+e.t+16),v=hash(i+e.t);
      const q=polar(p,a,radius*(.51+v*1.12),size*((b-.31)*4*t-1.87*t*t));
      const tail=polar(q,a,-.186*alpha*size,-.21*alpha*(b-.3-t));
      if(q.y<.04)continue;
      if(i%3===0)dot(q,.083*alpha+.055,tone,alpha);
      line(tail,q,.003,i%2?color:white,alpha,(.035*alpha+.005)*size);
      if(e.id==='frost'&&i%2===0)crystal(q,vec(cos(a),sin(a),.58).normalize(),.054*alpha,.157*alpha,color);
    }
  }
  return (g,t,preview,camera)=>{
    begin(camera);
    for(const f of g.fighters)fighter(g,f,t,preview);
    if(!preview){
      for(const s of g.bolts)projectile(g,s,t);
      for(const e of g.events)burst(e,g.clock-e.t);
    }
    finish();
  };
}
