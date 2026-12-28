import * as T from 'three';
import {lightBrush} from './light.js';
import {vec,up,pi} from '../range/geometry.js';
import {getSchool,evadeTicks} from './powers.js';
import {facing} from './battle.js';
import {trialLight} from './trials/aura.js';

const {sin,cos,max,min}=Math;
const tau=2*pi,white=0xfffdf0;
const offset=(p,x,y,z)=>vec(x,y,z).add(p);
const polar=(p,a,r,h=0)=>offset(p,cos(a)*r,h,sin(a)*r);
const clamp=v=>max(0,min(1,v));
const hash=v=>{const n=sin(v*1019.327)*15793.7;return n-Math.floor(n)};

export function effects(scene,actors){
  const brush=lightBrush(scene),{begin,finish,dot,line,ring,crystal}=brush;
  const sigil=trialLight(brush);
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
  // 专业异能的图形语言。这里使用线段、环和晶体组合出公式、比特流、
  // 向量、结构网和生长形态，运行时不依赖额外字体或贴图。
  function campusMotif(p,visual,school,t,scale=1,alpha=1){
    const {color,tone}=school;
    const s=Math.max(.18,scale);
    if(visual==='formula'){
      for(let i=-5;i<=5;i++){
        const x=i*.13*s,q=offset(p,x,-.28*s,.02*s),r=offset(p,x+.13*s,-.28*s,.02*s);
        line(q,r,.012,color,alpha*.84);
      }
      for(let i=0;i<3;i++){
        const y=(i-.8)*.22*s,a=offset(p,-.66*s,y,-.04*s),b=offset(p,.66*s,y,.04*s);
        let last=a;
        for(let j=1;j<=12;j++){
          const u=j/12,next=vec().lerpVectors(a,b,u);next.y+=sin(u*pi*(i+1))*s*.15;
          line(last,next,.018,tone,alpha*.72);last=next;
        }
      }
      ring(p,.59*s,.017,color,alpha*.72,t*.8,tau,up,32);
    }else if(visual==='binary'||visual==='data'){
      const count=visual==='binary'?9:7;
      for(let i=0;i<count;i++){
        const bit=hash(i+Math.floor(t*3)*17)>.5, x=(i-(count-1)/2)*.16*s;
        const q=offset(p,x,-.4*s+bit*.48*s,0);
        dot(q,.035*s,bit?color:tone,alpha*.9);
        line(offset(q,0,-.12*s,0),offset(q,0,.12*s,0),.012,bit?color:tone,alpha*.48);
        if(i)line(offset(q,-.08*s,0,0),q,.009,white,alpha*.42);
      }
      ring(p,.53*s,.018,color,alpha*.55,t*1.7,pi*1.4,vec(0,1,0),18);
    }else if(visual==='vector'){
      const axis=vec(cos(t*1.4),.08,sin(t*1.4)).normalize();
      line(offset(p,-axis.x*s,-axis.y*s,-axis.z*s),offset(p,axis.x*s,axis.y*s,axis.z*s),.028,color,alpha);
      const side=vec(-axis.z,0,axis.x);
      for(let i=-2;i<=2;i++){
        const q=offset(p,side.x*i*.18*s,.04*i*s,side.z*i*.18*s);
        line(q,offset(q,axis.x*.22*s,axis.y*.22*s,axis.z*.22*s),.012,tone,alpha*.7);
      }
      ring(p,.61*s,.02,color,alpha*.62,t,pi,axis,24);
    }else if(visual==='structure'){
      const w=.54*s,h=.72*s,d=.38*s;
      const corners=[[-w,-h,-d],[w,-h,-d],[w,h,-d],[-w,h,-d],[-w,-h,d],[w,-h,d],[w,h,d],[-w,h,d]]
        .map(([x,y,z])=>offset(p,x,y,z));
      [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(([a,b])=>line(corners[a],corners[b],.018,color,alpha*.8));
      ring(offset(p,0,-h,0),.61*s,.014,tone,alpha*.65,t,pi,up,28);
    }else if(visual==='biology'){
      for(let i=0;i<4;i++){
        const a=t*.8+i*tau/4,root=offset(p,0,-.45*s,0),tip=polar(p,a,.55*s,.56*s);
        line(root,tip,.025,color,alpha*.8);
        dot(tip,.075*s,tone,alpha*.85);
        line(offset(root,0,.18*s,0),polar(p,a+.55,.31*s,.16*s),.014,0xd6ffaf,alpha*.64);
      }
      ring(p,.48*s,.016,color,alpha*.55,t,tau,up,24);
    }else if(visual==='circuit'||visual==='lattice'){
      const n=visual==='circuit'?5:6;
      for(let i=0;i<n;i++){
        const a=i*tau/n+t*.35,r=.25*s*(i%2?1.55:1);
        const q=polar(p,a,r,.05*s*(i%2));
        line(p,q,.014,color,alpha*.72);dot(q,.045*s,tone,alpha*.95);
        if(i%2===0)line(q,polar(q,a+.75,.15*s,.12*s),.011,white,alpha*.56);
      }
      ring(p,.62*s,.019,color,alpha*.7,t*.55,tau,up,visual==='lattice'?6:30);
    }
  }
  // A launch and an impact get a short signature beat in addition to the
  // moving projectile. This is intentionally procedural so every school has
  // a strong silhouette without adding a texture pack or copied game art.
  function signatureBurst(p,visual,school,t,alpha=1,scale=1){
    const {color,tone}=school,s=Math.max(.22,scale),fade=clamp(alpha);
    if(visual==='formula'){
      for(let i=0;i<3;i++){
        const n=vec(cos(t*1.7+i*2.1),.3+sin(t+i)*.22,sin(t*1.7+i*2.1)).normalize();
        ring(p,(.32+i*.18*s)*(1+t*.2),.024*fade,i%2?tone:color,fade,t*(i%2?-.8:1.1)+i,pi*(1.35+i*.28),n,28);
      }
      let last=offset(p,-.76*s,0,0);
      for(let i=1;i<=18;i++){
        const u=i/18,q=offset(p,(u-.5)*1.52*s,.08*sin(u*tau*2+t)*s,(u-.5)*.16*s);
        line(last,q,.018*fade,tone,fade);last=q;
      }
    }else if(visual==='binary'){
      for(let i=0;i<8;i++){
        const on=(i+Math.floor(t*9))%3!==0,x=(i-3.5)*.16*s,y=(on?.25:-.1)*s;
        const a=offset(p,x,y-.16*s,0),b=offset(p,x,y+.16*s,0);
        line(a,b,.035*fade,on?color:tone,fade);
        if(on)dot(offset(p,x,y+.19*s,0),.045*s,white,fade*.8);
      }
      ring(p,.66*s,.022,color,fade,t*3,tau,vec(0,1,0),4);
      ring(p,.77*s,.012,white,fade*.7,-t*2,pi,vec(0,1,0),4);
    }else if(visual==='data'){
      let last=offset(p,-.8*s,-.22*s,-.1*s);
      for(let i=0;i<7;i++){
        const q=offset(p,(-.68+i*.22)*s,.24*sin(t*2+i)*s,(i-3)*.08*s);
        const w=.085*s,h=.12*s;
        line(offset(q,-w,-h,0),offset(q,w,-h,0),.018*fade,color,fade);
        line(offset(q,w,-h,0),offset(q,w,h,0),.018*fade,tone,fade);
        line(offset(q,w,h,0),offset(q,-w,h,0),.018*fade,color,fade);
        line(offset(q,-w,h,0),offset(q,-w,-h,0),.018*fade,tone,fade);
        line(last,q,.011*fade,white,fade*.6);dot(q,.043*s,tone,fade);last=q;
      }
      ring(p,.72*s,.016,color,fade*.65,t*2.2,tau,vec(0,1,0),32);
    }else if(visual==='circuit'){
      const nodes=[];
      for(let i=0;i<6;i++){
        const a=t*.45+i*tau/6,q=polar(p,a,.48*s,.08*sin(a*2+t)*s);nodes.push(q);
        line(p,q,.02*fade,color,fade*.72);dot(q,.062*s,tone,fade);
        if(i)bolt(nodes[i-1],q,.055*s,color,fade*.85,5,Math.floor(t*11)+i);
      }
      bolt(nodes.at(-1),nodes[0],.055*s,tone,fade*.8,6,Math.floor(t*13));
      ring(p,.58*s,.027,white,fade*.75,t*4,tau,vec(0,1,0),36);
      ring(p,.82*s,.012,color,fade*.68,-t*2.4,pi*1.45,vec(1,.18,0).normalize(),28);
    }else if(visual==='vector'){
      ring(p,.67*s,.021,color,fade*.75,t*1.7,pi*1.25,vec(.12,1,.2).normalize(),30);
      for(let i=0;i<6;i++){
        const a=t*.8+i*tau/6,dir=vec(cos(a),.12*sin(t+i),sin(a)).normalize();
        const q=offset(p,dir.x*.66*s,dir.y*.66*s,dir.z*.66*s);
        line(p,q,.026*fade,tone,fade);
        const side=vec(-dir.z,0,dir.x).normalize();
        line(q,offset(q,-dir.x*.16*s+side.x*.1*s,-dir.y*.16*s,-dir.z*.16*s+side.z*.1*s),.026*fade,color,fade);
        line(q,offset(q,-dir.x*.16*s-side.x*.1*s,-dir.y*.16*s,-dir.z*.16*s-side.z*.1*s),.026*fade,color,fade);
      }
    }else if(visual==='structure'){
      for(let layer=0;layer<2;layer++){
        const w=(.48+layer*.19)*s,h=(.38+layer*.16)*s,d=(.32+layer*.12)*s;
        const c=[[-w,-h,-d],[w,-h,-d],[w,h,-d],[-w,h,-d],[-w,-h,d],[w,-h,d],[w,h,d],[-w,h,d]]
          .map(([x,y,z])=>offset(p,x,y,z));
        [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(([a,b])=>line(c[a],c[b],.025*fade,layer?tone:color,fade*.8));
      }
      ring(offset(p,0,-.55*s,0),.76*s,.018,tone,fade,t,pi*1.2,up,32);
    }else if(visual==='biology'){
      for(let i=0;i<5;i++){
        let last=offset(p,0,-.42*s,0);
        for(let j=1;j<=10;j++){
          const u=j/10,a=t*.9+i*tau/5+u*2.2;
          const q=polar(p,a,.09*s+u*.48*s,u*.72*s);
          line(last,q,.027*fade,color,fade*(1-u*.35));last=q;
        }
        dot(last,.085*s,tone,fade);dot(polar(p,t+i, .2*s,.2*s),.045*s,white,fade*.75);
      }
      ring(p,.57*s,.018,color,fade*.72,-t,tau,up,32);
    }else if(visual==='lattice'){
      for(let i=0;i<6;i++){
        const a=t*.25+i*tau/6,q=polar(p,a,.5*s,.1*sin(t+i)*s);
        crystal(q,vec(cos(a),.35,sin(a)).normalize(),.09*s,.31*s,i%2?color:tone);
        line(p,q,.016*fade,white,fade*.7);
      }
      ring(p,.52*s,.026,color,fade,t*1.2,tau,up,6);
      ring(p,.78*s,.014,tone,fade*.7,-t*1.4,pi*1.67,vec(.2,1,.12).normalize(),6);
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
    const motif=focus?.move.visual||school.moves.find(m=>m.kind==='ward'&&f.shield||m.kind==='boost'&&f.boost||m.kind==='reflect'&&f.reflect||m.kind==='recharge'&&f.reset||m.kind==='jam'&&f.jam||m.kind==='anchor'&&f.anchor||m.kind==='pierce'&&f.pierce)?.visual;
    if(motif&&(focus||f.shield||f.boost||f.reflect||f.reset||f.jam||f.anchor||f.pierce))campusMotif(focus?actor.muzzle:offset(o,0,.1,0),motif,school,t,focus?.move.kind==='nova'?.75:.9,active?1:.72);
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
      const size=(focus?.move.kind==='nova'?.214:.124)*pulse*gain;
      orb(q,size,school,preview?.56:.78);orbit(q,size*1.5,color,t,.81,20);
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
      if(bound.moves[0].visual)campusMotif(o,bound.moves[0].visual,bound,t,.72,strength*.86);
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
    if(f.reflect){
      const strength=f.reflect/120;
      ring(o,.62,.032,school.color,.76*strength,t*3.2,pi*1.72,normal,32);
      ring(o,.71,.012,white,.55*strength,-t*2.1,tau,normal,32);
      for(let i=0;i<4;i++){
        const a=t*2+i*tau/4,q=polar(o,a,.66,.18*sin(a+t));
        line(q,polar(q,a,.18,.26),.017,school.tone,.8*strength);
      }
    }
    if(f.reset){
      const strength=f.reset/120;
      ring(o,.48,.024,school.color,.68*strength,t*5.2,tau,vec(0,1,0),28);
      ring(o,.82,.014,white,.42*strength,-t*3.4,pi*1.45,vec(1,.2,0).normalize(),24);
      dot(offset(o,0,.28,0),.17,school.tone,.4*strength);
    }
    if(f.jam){
      const strength=f.jam/105;
      for(let i=0;i<5;i++){
        const q=polar(offset(o,0,.12,0),t*1.8+i*tau/5,.54,.48*sin(t*4+i));
        line(offset(q,-.12,.18,0),offset(q,.12,-.18,0),.018,school.color,strength*.78);
        dot(q,.042,school.tone,strength);
      }
      ring(o,.68,.021,school.color,.62*strength,t*3.2,tau,vec(0,1,0),8);
    }
    if(f.anchor){
      const strength=f.anchor/105;
      for(const side of [-1,1]){
        const q=offset(foot,side*.44,0,0),top=offset(q,0,.58,0);
        line(q,top,.032,school.color,.8*strength);
        ring(q,.12,.019,school.tone,.8*strength,t*2,tau,up,6);
      }
      ring(foot,.62,.027,school.tone,.72*strength,t*2,tau,up,4);
    }
    if(f.pierce){
      const strength=f.pierce/120;
      for(let i=0;i<6;i++){
        const a=t*.7+i*tau/6,q=polar(o,a,.5,.38*sin(a+t));
        crystal(q,vec(cos(a),.35,sin(a)).normalize(),.06,.24*strength,school.color);
        line(o,q,.014,school.tone,.72*strength);
      }
    }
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
    if(s.echo){sigil.arrow(g,s,a,b,t);return}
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
    if(s.move.visual)campusMotif(p,s.move.visual,school,t,kind==='nova'?1.45:.9,.92);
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
    if(e.tag==='relic'){sigil.burst(e,age);return}
    const {tag,slot}=e,school=getSchool(e.id),{color,tone}=school;
    const big=slot===3,contact=tag==='impact',energy=slot>0||tag==='trait';
    const visual=school.moves[e.slot-1]?.visual;
    if(tag==='release'){
      const launch=clamp(age/14),p=vec(e.x,1.06,e.z);
      if(visual)signatureBurst(p,visual,school,age*.12,1-launch,slot===3?1.2:.85);
      ring(vec(e.x,.05,e.z),.18+launch*.9,.027,color,1-launch);
      return;
    }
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
    if(tag!=='trait'&&!contact&&tag!=='repel'&&tag!=='reflect'&&tag!=='shatter')return;
    const size=tag==='trait'?.63:big?1.36:energy?1.03:.59;
    const radius=size*(1-alpha*alpha);
    ring(base,.32+radius*1.23,.053*alpha,color,alpha);
    if(e.interrupted){
      for(const d of [-1,1]){
        line(offset(p,-.64,-d*.63,0),offset(p,.64,d*.63,0),.038,0xffdc88,alpha);
      }
      ring(p,.84*radius,.055,0xffba55,alpha,0,tau,vec(0,0,1));
    }
    if(tag==='reflect'){
      // The return is immediate in the battle model. A short residual
      // current traces the return path without delaying the HP update.
      const end=vec(e.toX,1.09,e.toZ);
      let prior=p;
      for(let i=1;i<=18;i++){
        const u=i/18,point=vec().lerpVectors(p,end,u);
        point.y+=.48*sin(pi*u);
        point.x+=.16*sin(u*pi*6)*sin(pi*u);
        const pulse=Math.max(0,1-Math.abs(t*2.4-u)*4);
        line(prior,point,.042+.054*pulse,tone,alpha*.72);
        line(prior,point,.014,color,alpha);
        if(i%3===0)dot(point,.13+.21*pulse,color,alpha);
        prior=point;
      }
      for(const d of [-1,1]){
        const a=d*(.45+t*.22);
        line(offset(p,-.7,d*.62,0),offset(p,.7,-d*.62,0),.045,white,alpha*.92);
        ring(p,.75+t*.22,.026,school.color,alpha*.8,a,tau,vec(0,1,0),28);
      }
    }
    if(tag==='shatter'){
      for(let i=0;i<9;i++){
        const a=i*tau/9+t,q=polar(p,a,.18+radius*.55,.18+radius*.35);
        crystal(q,vec(cos(a),.42,sin(a)).normalize(),.06*alpha,.27*alpha,0xffe08c);
        line(p,q,.026,0xffe08c,alpha);
      }
      ring(p,.92*radius+.2,.034,0xffe08c,alpha,t*2,tau,vec(0,1,0),6);
    }
    if(contact||tag==='trait'){
      if(visual)signatureBurst(p,visual,school,t,alpha,big?1.12:.82);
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
  return (g,t,preview,camera,reduced=false)=>{
    begin(camera,reduced);
    for(const f of g.fighters)fighter(g,f,t,preview);
    if(reduced)for(const light of lights)light.intensity*=.18;
    if(!preview){
      if(g.trial)for(const f of g.fighters)sigil.arsenal(f,g,t);
      for(const s of g.bolts)projectile(g,s,t);
      for(const e of g.events)burst(e,g.clock-e.t);
    }
    finish();
  };
}
