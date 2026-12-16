import * as T from 'three';
import {V} from './student-geometry.js';
const {sin,cos,PI,sqrt}=Math,{lerp,smoothstep}=T.MathUtils;

// Coordinates in the same head space as the face. A swept midline and a
// separate roll over each temple give both cuts an asymmetric parting.
function crown(surface,lock,rand,teacher){
  const rx=teacher?113:109,ry=teacher?138:134,rz=teacher?121:119,y0=86;
  const radial=(_,q)=>V(q.x*1000/rx,(q.y*1000-y0)/ry,(q.z*1000-4)/rz).normalize();
  function ribbon(path,widths,tint,volume=.39,n=radial){
    lock(path.map(p=>p.map(x=>x*.001)),widths.map(x=>x*.001),n,tint,'fixed',volume);
  }
  const edge=a=>1.11+.57*smoothstep(1-cos(a),.02,.67)+.47*smoothstep(1-cos(a),1.03,1.56)
    +(.029*sin(a*15.3)+.019*cos(26*a))*Math.max(cos(a),0);
  function point(a,t,b=0){
    return [sin(a)*sin(t)*(rx+b),y0+cos(t)*(ry+b),4-cos(a)*sin(t)*(rz+b)];
  }
  surface(28,80,(i,j)=>{
    const a=j/80*PI*2,t=i/28*edge(a);
    const p=V(...point(a,t,-2)).multiplyScalar(.001);
    return [p,radial(0,p),0,i/28,1];
  });
  for(const d of [-1,1]){
    const count=17;
    for(let i=0;i<count;i++){
      const f=(i+.21)/count;
      const a=d*PI*f,az=a+.11*cos(a*2.1);
      const roll=rand()*4,wide=16+5*rand();
      const q=point(az,edge(az)-.06,1);
      const roots=lerp(teacher?-21:-26,-5,f);
      const z=(f-.5)*151;
      const h=86+(ry-7)*sqrt(Math.max(.01,1-(roots/rx)**2-(z/rz)**2));
      const path=[[roots,h,z]];
      for(let j=1;j<6;j++){
        const t=j/6,phi=lerp((f-.5)*1.24,0,t);
        const p=point(az+phi*.12,t*edge(az),roll);
        p[0]+=roots*(1-t)**1.73;
        p[2]+=z*(1-t)**1.83;
        // Project the initial guide onto the head, then elevate the centre.
        const n=V(p[0]/rx,(p[1]-y0)/ry,(p[2]-4)/rz).normalize();
        const lift=roll+3.3*sin(t*PI)-3*t;
        path.push([n.x*(rx+lift),y0+n.y*(ry+lift),4+n.z*(rz+lift)]);
      }
      path.push(q);
      ribbon(path,[1.2,wide*.37,wide*.83,wide,wide*.94,wide*.67,.08],2+i%3,.275);
    }
  }
  // The fans start just inside the hairline. Spread their ends across
  // the crown to cover the join between the part and the fringe.
  for(const d of [-1,1])for(let j=0;j<6;j++){
    const t=j/5,part=teacher?-16:-20;
    const mid=part+d*(27+t*9);
    const path=[[part-d*3,129+2*t,-99],[part+d*(6+t*3),145+19*t,-111+7*t],
       [mid,153+30*t,-116+21*t],[d*(49+6*t),135+49*t,-114+30*t],
       [d*(74+8*t),100+60*t,-101+35*t],[d*(94+10*t),78+59*t,-80+34*t],
       [d*(109+t*3),65+37*t,-45+74*t]];
    if(!teacher&&d===1&&j<2)continue;
    ribbon(path,[.09,7,12,14,16,10,.1],j%2+2,.31);
  }
  for(let j=0;j<17;j++){
    const x=(teacher?-16:-20)+(j-8)*1.36,d=j<8?-1:1;
    ribbon([[x,130.83+1.21*cos(9*j),-102+Math.abs(x)*.142],
      [x+d*2.8,134,-107+Math.abs(x)*.121],[x+d*7.1,142,-108+Math.abs(x)*.13],
      [x+d*15,151,-100+Math.abs(x)*.12]],[.03,.78,1.84,.08],1+j%3);
  }
  // The topmost two locks curve up from the front part before falling away.
  for(const d of [-1,1]){
    const shift=teacher?-15:-22;
    const fan=[[shift,139,-109],[shift+d*5,161,-116],[shift+d*22,179,-111],
      [d*58,173,-103],[d*81,141,-102],[d*99,105,-79],[d*108,67,-52]];
    if(d<0||teacher){
      ribbon(fan,[.1,8,14,19,17,9,.08],3,.4);
      detail(ribbon,fan,1.55,4,3*d,8,5);
      const ridge=[[shift,147,-107],[shift+d*13,181,-100],[shift+d*41,187,-84],
        [d*72,174,-82],[d*96,139,-71],[d*100,99,-64],[d*112,73,-32]];
      ribbon(ridge,[.1,11,20,22,20,11,.03],2,.37);
    }
  }
  return {ribbon,point,radial};
}

// Pencil-like strokes are separate narrow locks, so that moving the camera
// reveals negative space between them and the primary fringe.
function detail(ribbon,path,width,shade,shift,fall=0,offset=2){
  const points=path.map(([x,y,z],i)=>{
    const u=i/(path.length-1);
    return [x+shift*(.7+.3*sin(PI*u)),y+fall*u,z-offset*sin(PI*u*.83)];
  });
  ribbon(points,points.map((p,i)=>width*(.02+sin(PI*i/(points.length-1))**.68)),shade,.3);
}

export {shortCut} from './short-hair.js';

export function mentorWaves(head,surface,lock,rand){
  const {ribbon,point,radial}=crown(surface,lock,rand,true);
  // Back curtain follows an S-curve, with successive layers offset both
  // along the part and in depth so no ends form a horizontal shelf.
  for(let layer=0;layer<2;layer++)for(let j=0;j<21;j++){
    const f=j/20,a=(f-.5)*3.44+layer*.047,d=sin(a),c=cos(a);
    const height=285+rand()*92+24*c,phase=rand()*5.3;
    const drift=17*sin(a*6.72+phase*.2);
    const r=layer*12;
    const path=[point(PI-a,.63),point(PI-a,.98,2+r*.41),point(PI-a,1.41,4+r*.62),
      [d*(112+r),47,42+(83+r)*c],[d*(108+r),2,48+(68+r)*c],
      [d*(121+r)+drift*.7,-67,47+(82+r)*c],[d*(152+r),-124,83+(58+r)*c],
      [d*(165+r)+drift,-183,108+(51+r)*c],[d*(155+r)+drift,-232,105+(75+r)*c],
      [d*(167+r),-height+37,114+(45+r)*c],[d*(177+r)+drift,-height,101+(39+r)*c]];
    const facing=(t,v)=>v.y>.055?radial(t,v):V(d*.67,.022,c+.4).normalize();
    ribbon(path,[1,17,24,25,26,24,30,28,19,8,.08],layer?2+j%3:1+j%2,.41,facing);
  }
  for(const d of [-1,1]){
    const show=d>0;
    for(let j=0;j<7;j++){
      const f=j/6,a=d*(.74+.52*f),q=rand();
      const x=show?112:105,dx=25*f,side=show?1:-1;
      const z=show?14:-34;
      const path=[point(a-.29,.47),point(a-.18*d,.78,2),point(a,1.12,5),
        [(show?93:88)*d,104,-77+f*32],[x*d,71,-43+f*39],
        [(x+4*f)*d,41,z+14+dx*.48],[(x-7+dx*.5)*d,2,z+19+dx*.57],
        [(x-4+dx)*d,-54,z+15+dx*.67],[(x+29+dx)*d,-112,38+dx],
        [(x+49+dx)*d,-174,135+dx],[(x+27+dx)*d,-237,127+dx],
        [(x+56+dx)*d,-316-q*52,74+dx]];
      ribbon(path,[1,14,19,23,21,20,22,24,25,23,18,.08],j%3+1,.37,
        (t,p)=>p.y>.06?radial(t,p):V(.74*side,.05,-.76));
    }
    // A loose wave resting on the blouse on one side, swept back on the other.
    for(let j=0;j<(show?3:6);j++){
      const f=j/5,dx=d*f*22,z=14*f;
      let path=show?[[54,169,-67],[82,128,-83],[100,85,-52],[111,53,11],
        [107,0,36],[116,-55,22],[155,-109,42],[168,-172,119],[178,-214,108],[184,-267-rand()*42,82]]:
        [[-62,168,-74],[-78,115,-90],[-87,72,-69],[-88,28,-56],
        [-102,-22,-51],[-91,-69,-65],[-101,-117,-112],[-111,-160,-166],
        [-124,-213,-188],[-163,-274,-172],[-143,-312,-153],[-103,-345-16*rand(),-169]];
      path=path.map(([x,y,z0],i)=>[x+dx*smoothstep(i,1,5),y,z0+z]);
      const widths=show?[.1,9,14,14,13,14,16,14,11,.1]:[.1,13,16,16,19,21,20,22,19,18,11,.05];
      ribbon(path,widths,2+j%3,.43,(t,p)=>p.y>.06?radial(t,p):V(d*.23,.013,-1));
      if(j===2)detail(ribbon,path,1.6,4,d*19,-16,7);
    }
  }
  const bangs=[
    [[[-18,155,-82],[4,173,-95],[36,157,-112],[65,116,-107],[89,82,-81],[109,56,-41],[114,38,13]],[.1,18,24,21,16,12,.2],2],
    [[[-18,178,-69],[17,191,-82],[51,167,-102],[73,122,-101],[100,89,-78],[110,61,-53],[110,44,-21]],[1,17,23,25,15,6,.05],4],
    [[[-18,130,-97],[-4,142,-113],[23,136,-127],[50,102,-125],[77,78,-111],[98,66,-75],[106,63,-39]],[.3,11,14,17,12,8,.06],3],
    [[[5,141,-110],[25,128,-131],[42,110,-130],[62,88,-117],[84,74,-101],[100,60,-72]],[.3,6,9,9,7,.03],2],
    [[[-22,153,-95],[-43,159,-103],[-58,129,-115],[-68,84,-94],[-79,50,-74],[-93,14,-62]],[.05,16,21,18,13,.06],2],
    [[[-25,173,-70],[-53,173,-99],[-79,135,-96],[-90,97,-78],[-94,41,-54],[-107,-8,-48],[-117,-23,-48]],[1,16,24,20,13,9,.07],3],
    [[[-24,139,-99],[-40,135,-116],[-56,96,-114],[-65,53,-94],[-65,16,-78],[-72,-13,-62]],[.1,8,9,6,3,.09],3],
    [[[48,111,-101],[69,84,-86],[74,61,-66],[69,37,-63],[62,18,-57],[63,8,-53]],[.06,4,6,4,1,.04],3]
  ];
  for(const [j,[path,width,tone]] of bangs.entries()){
    ribbon(path,width,tone,.32);
    detail(ribbon,path,j%2?1.21:1,4,j%2?7:-8,-9,9);
  }
  ribbon([[-13,155,-96],[-7,136,-121],[6,110,-131],[27,89,-127],[51,76,-116],[69,67,-98]],
    [.01,.98,1.27,1.16,.6,.06],2);
  ribbon([[-11,146,-113],[-3,121,-132],[5,107,-136],[21,94,-133],[41,88,-121],[70,70,-97]],
    [.03,.7,1.06,.96,.43,.01],3);
  for(const d of [-1,1]){
    const path=[[-21,182,-77],[-12,213,-23],[35*d,224,4],[91*d,178,-42],[114*d,101,-52],[132*d,42,-18],[137*d,-8,-2],[120*d,-62,-13]];
    detail(ribbon,path,.87,3,d*4,0,2);
  }
}
