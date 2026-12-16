import * as T from 'three';

// Read the four actual eaves. In particular, the Juyuan blocks do not have a
// common azimuth. The axis of one block can differ from its neighbour by 3°.
export function residence(plan,name,p,ids,materials,color,surface,index){
  const annex=+name.match(/^桃园公寓 · 0([2-5])$/)?.[1];
  if(annex){
    const q=new T.Vector3().fromArray(p),r=new T.Vector3().fromArray(p,3),t=new T.Vector3().fromArray(p,6);
    const mid=q.clone().lerp(t,.5),a=Math.atan2(q.z-r.z,r.x-q.x);
    plan.push({name,annex,x:mid.x,z:mid.z,a,width:q.distanceTo(r)/2,depth:r.distanceTo(t)/2});
    return index;
  }
  const match=name.match(/^(桃|梅|橘)园(\d+)([ABCD]|舍)$/);
  const link=+name.match(/^配套用房 · (\d+)$/)?.[1];
  const passage=link>=8&&link<=37;
  if(!match&&!passage)return index;
  const vertices=[];
  for(let i=0;i<ids.length;i++){
    const label=materials[ids[i]][0];
    if(passage?label==='Cream'&&p[i*3+1]>8:surface[i]===17&&Math.abs(p[i*3+1]-20.15)<.02)
      vertices.push(new T.Vector3().fromArray(p,i*3));
  }
  if(vertices.length!==4)return index;
  const center=vertices.reduce((v,t)=>v.add(t),new T.Vector3()).multiplyScalar(.25);
  const axis=vertices[1].clone().sub(vertices[0]).normalize();
  if(axis.x<0)axis.negate();
  if(axis.x<.9)return index;
  const a=Math.atan2(-axis.z,axis.x),c=Math.cos(a),s=Math.sin(a);
  const {x,z}=center,localU=i=>(p[i*3]-x)*c-(p[i*3+2]-z)*s;
  const width=Math.max(...Array.from({length:8},(_,i)=>Math.abs(localU(i))));
  const depth=Math.max(...Array.from({length:8},(_,i)=>Math.abs((p[i*3]-x)*s+(p[i*3+2]-z)*c)));
  const district=match?.[1],single=match?.[3]==='舍';
  const wall=district==='梅'?[213,201,176]:district==='橘'?[214,208,190]:[219,221,214];
  for(let i=0;i<ids.length;i++){
    const label=materials[ids[i]][0];
    // Blank off the generic strips across the end walls. Narrow landing
    // windows and their reveals are modelled separately at floor level.
    if((!passage&&surface[i]===4&&Math.abs(localU(i))>width-.76)||
       /浅米白|梅园砂色|橘园浅暖灰/.test(label)||(passage&&/^(Beige|Ivory|Cream)$/.test(label))){
      surface[i]=18;color.set(wall,i*3);
    }else if(passage&&label==='Blue')surface[i]=4;
    else if(surface[i]===17)color.set(single?[28,69,75]:[33,78,87],i*3);
    else if(!passage&&/冷灰石材|水泥灰线脚/.test(label))color.set([189,194,188],i*3);
  }
  const letter=match?.[3];
  // A/D, not A/C, form the northern row in the Meiyuan survey.
  const court=passage||single?0:(district==='梅'?/[AD]/:/[AC]/).test(letter)?1:-1;
  plan.push({x,z,a,width,depth,passage,name,single,district,letter,number:+match?.[2],court});
  if(!court)return index;
  // Remove the old mirrored balcony, portico and projecting fins from the
  // street side. Keep the glass strips for the window shader and reflections.
  const omit=new Uint8Array(ids.length);
  for(let i=8;i<ids.length;i++){
    const v=-court*((p[i*3]-x)*s+(p[i*3+2]-z)*c);
    const id=ids[i],y=p[i*3+1];
    if(v<depth-.34||y>19.31)continue;
    if(id===71){if(v>depth+.11)omit[i]=1;continue}
    if([61,65,66,67,68,82,84].includes(id))omit[i]=1;
  }
  let n=0;
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    if(omit[a]&&omit[b]&&omit[c])continue;
    index[n++]=a;index[n++]=b;index[n++]=c;
  }
  return index.subarray(0,n);
}

const milk=0xe5e7df,trim=0xc4c9c3,dark=0x38505a,metal=0x808d8b;
function capGeometry(){
  const vs=[];
  for(let i=0;i<4;i++){
    const p=j=>[j===0||j===3?-.5:.5,0,j<2?.5:-.5];
    vs.push(...p(i),...p((i+1)%4),0,1,0);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));
  geo.computeVertexNormals();return geo;
}

export function residences(ctx,plan){
  const {frame,type,put,solidBox,scene}=ctx,box=new T.BoxGeometry();
  const mat=()=>new T.MeshStandardMaterial({roughness:.73});
  type('宿舍山墙',box,mat(),512,0,true,'stucco');
  type('楼梯间',box,new T.MeshStandardMaterial({roughness:.19,metalness:.16}),375,0,true,'landing');
  type('宿舍窗套',box,mat(),123);
  type('宿舍檐顶',capGeometry(),mat(),520,0,true,'hip');
  type('宿舍檐顶瓦',box,mat(),395,0,true,'hip');
  type('空调百叶',new T.PlaneGeometry(),compressor(),83,0,false);
  const blocks=plan.filter(p=>!p.passage&&!p.annex);
  const stats=scene.userData.residences={blocks:blocks.length,links:0,bridges:0,streetWalls:0,gates:[]};
  function detail(f){
    return (u,y,v,w,h,d,tint=milk,key='宿舍山墙')=>put(key,f.point(u,y,v),f.yaw,w,h,d,tint);
  }
  // Later Taoyuan blocks have longer wings and projecting stair cores.
  for(const b of plan.filter(b=>b.annex)){
    const f=frame(b.x,b.z,b.a),piece=detail(f),w=b.width,d=b.depth;
    for(const s of [-1,1]){
      const u=s*(w-3.1),z=(b.annex%2?1:-1)*1.4;
      piece(u,20.48,z,7.39,2.34,9.42,0xe0e1d5);
      piece(u,21.78,z,8.52,.29,10.25,milk);
      piece(u,21.96,z,8.7,1.59,10.42,0x415f72,'宿舍檐顶');
      piece(s*(w+.31),10.76,z,1.16,21.47,9.42,0xe1e2d9);
      solidBox(f,s*(w+.31),10.76,z,1.16,21.47,9.42);
      piece(s*(w+.393),1.56,0,1.15,3.14,2*d+.1,0x565653);
      piece(s*(w+.92),11.98,z-2.91,.154,17.3,1.36,0x263740,'楼梯间');
      for(let l=1;l<=6;l++)piece(s*(w+1.012),l*3.22+.56,z-2.91,.112,.12,1.46,trim);
      for(const side of [-1,1]){
        piece(side*(w*.5+2.52),3.164,s*(d+.365),w-5.03,.367,.872,0x626061);
        piece(side*(w*.5+2.52),.418,s*(d+.112),w-5.03,.828,.252,0x565856);
      }
      const n=Math.round((2*w-3)/4.07),step=(2*w-3)/n;
      for(let j=0;j<=n;j++){
        const k=(j-n*.5)*step;
        if(Math.abs(k)>4.4)piece(k,1.6,s*(d+.236),.548,3.06,.607,0x585b5c);
        if(s===1){
          piece(k,11.34,d+.537,.21,16.19,1.28,0xdadfd8);
          if(j<n)for(let l=1;l<6;l++){
            piece(k+step/2,3.22*l+.796,d+1.102,step-.25,1.021,.139,0xe1e1dc);
            piece(k+step/2,3.22*l+1.356,d+1.106,step-.257,.073,.202,trim,'宿舍窗套');
          }
        }else piece(k,11.31,-d-.235,.35,16.1,.531,0xdedfd9);
      }
    }
  }
  function wing(b){
    const {width:w,depth:d,x,z,a,number,district,letter,single,name}=b;
    const f=frame(x,z,a),piece=detail(f),college=name==='桃园8B'||name==='桃园8D';
    const base=college?3.48:0,hi=19.32,half=(hi-base)*.5;
    const plaster=district==='梅'?0xe1d9c8:district==='橘'?0xe6e3d6:0xe8eae3;
    const inset=b.court||-1;
    b.offset=single?0:inset*2.14;
    if(!single){streetWall(b,piece,plaster,base,put,f);stats.streetWalls++}
    for(const s of [-1,1]){
      // Hipped stair tower, set towards the courtyard. Leave the two existing
      // ground floor college entrances and their passage clear.
      const offset=b.offset,span=single?8.5:8.12;
      const edge=w+(single?.86:1.54),end=edge*s;
      piece((w+.25)*s,base+half,0,.59,2*half,d*2+.04,plaster);
      piece(end-s*.87,base+half,offset,1.74,2*half,span,plaster);
      if(!college)solidBox(f,end-s*.79,hi/2,offset,1.58,hi,span);
      const roofU=s*(w-2.39),peak=single?0x487d84:district==='橘'?0x3f7783:district==='桃'?0x6193a4:0x447582;
      piece(roofU,19.98,offset,8.06,1.35,span+.17,plaster);
      piece(roofU,20.78,offset,8.87,.28,span+1.09,milk);
      piece(roofU,20.964,offset,9.17,.13,span+1.36,dark);
      piece(roofU,21.02,offset,9.24,1.52,span+1.46,peak,'宿舍檐顶');
      piece(roofU,20.53,offset,8.49,.13,span+.75,trim);
      if(!college){
        piece(end-.91*s,1.58,offset,1.91,3.16,span+.05,0x696969);
        piece(s*(w+.29),1.58,0,.69,3.16,2*d+.1,0x696969);
      }
      const other=-inset*(d-1.65);
      for(let floor=college?1:0;floor<6;floor++){
        const y=3.22*floor;
        const sill=floor===5?1.03:.73,h=floor===5?1.25:2.03;
        const plane=end+s*.026,mid=y+sill+.5*h;
        piece(plane,mid,offset,.12,h+.21,1.63,0x8a9998);
        piece(plane+s*.071,mid,offset,.08,h,1.39,0x263c49,'楼梯间');
        piece(plane+s*.121,mid,offset,.068,h,.057,metal,'宿舍窗套');
        piece(plane+s*.13,mid+.21*h,offset,.07,.061,1.45,metal,'宿舍窗套');
        piece(plane+s*.16,y+sill-.083,offset,.49,.105,1.89,trim);
        piece(end-.68*s,y+3.12,offset,1.64,.097,span+.14,trim);
        piece((w+.27)*s,y+3.11,0,.76,.092,2*d+.08,trim);
        if(floor>0&&floor<5){
          piece(end+.366*s,y+1.35,offset,.051,.063,1.69,dark,'宿舍窗套');
          for(let i=-3;i<=3;i++)piece(end+.366*s,y+1.02,offset+i*.255,.025,.599,.027,dark,'宿舍窗套');
        }
        for(const offset of floor===5?[1.76]:[1.34,2.21]){
          piece(s*(w+.576),y+offset,other,.102,floor===5?1.29:.47,.97,0x26383e,'楼梯间');
          piece(s*(w+.643),y+offset-(floor===5?.684:.27),other,.242,.071,1.14,trim,'宿舍窗套');
        }
      }
      // Opaque balcony fronts, with short breaks in the parapets at each bay.
      // Keep the fine steel guardrails and screens built by architecture.js.
      if(!single&&s!==b.court)continue;
      const front=s*(d+.946),n=Math.round((2*w-2)/3.68),step=(2*w-2)/n;
      if(single){
        const reveal=0xe6e9df;
        for(let j=0;j<=n;j++){
          const x=step*(j-n/2);
          piece(x,10.93,front-s*.413,j%2?.19:.331,16.98,1.11,reveal);
          if(j===n)continue;
          for(let l=1;l<=5;l++){
            const y=l*3.22;
            piece(x+step*.5,y+.544,front,step-.107,.965,.184,l===5?reveal:0xc6cbca);
            piece(x+step*.5,y+1.066,front,step,.097,.205,milk);
            piece(x+step*.5,y+2.872,front,step,.687,.181,reveal);
            piece(x+step*.5,y+1.817,front,.093,1.61,.117,dark,'宿舍窗套');
          }
        }
        continue;
      }
      for(let floor=1;floor<6;floor++){
        const y=3.22*floor;
        piece(0,y+.71,front,2*w-2,.82,.174,plaster);
        piece(0,y+1.146,front-s*.013,2*w-2,.072,.211,trim,'宿舍窗套');
        for(let j=0;j<n;j++){
          const u=step*(j+.5-n*.5);
          if(j%2===0)piece(u-step*.5,y+1.76,front-.42*s,.19,2.98,1.09,plaster);
          if((j+number+floor)%4===0)piece(u,y+1.27,front,step-.15,.19,.1,plaster,'宿舍窗套');
        }
      }
      if(district==='橘'){
        for(const j of [1,4,n-5,n-2]){
          const u=(j+.5-n/2)*step;
          for(let l=1;l<6;l++){
            if((j+l+number)%7===0)continue;
            const y=l*3.22+.319;
            piece(u,y,front-.23*s,1.03,.596,.48,0xc8c9c2,'宿舍窗套');
            put('空调百叶',f.point(u,y,front+s*.022),a+(s<0?Math.PI:0),.953,.558,1,0xffffff);
          }
        }
      }
      for(const side of [-1,1]){
        piece(side*(w-.88),base+half,s*(d+.49),.16,2*half,.16,metal,'宿舍窗套');
        for(let floor=college?1:0;floor<6;floor++)
          piece(side*(w-.88),.65+floor*3.22,s*(d+.49),.22,.095,.25,trim,'宿舍窗套');
      }
    }
  }
  for(const b of blocks)wing(b);
  courtGates(ctx,blocks,stats);
  plates(ctx,blocks,stats.gates);

  // Existing two-storey side buildings in Taoyuan and Meiyuan get actual
  // glazing in residence(). Orange courts lack a link in the base mesh.
  for(const {x,z,a,width:w,depth:d,passage} of plan){
    if(!passage)continue;
    stats.links++;
    const p=detail(frame(x,z,a));
    p(0,8.42,0,w*2+.68,.22,d*2+.65,trim);
    p(0,8.57,0,w*2+.26,.11,d*2+.31,metal);
    for(const s of [-1,1]){
      p((w+.3)*s,3.96,0,.71,.36,2*d,milk);
      for(const y of [1,4.92])p((w+.25)*s,y,0,.59,.18,2*d-.5,trim);
    }
  }
  function bridge(a,b,along,w,h){
    const delta=b.clone().sub(a),span=delta.length()+.19;
    const mid=a.clone().lerp(b,.5),angle=Math.atan2(-delta.z,delta.x),p=detail(frame(mid.x,mid.z,angle));
    const floor=h-3.33;
    p(0,floor,0,span,.32,w,trim);
    p(0,floor+.5,0,span,.8,w-.15,milk);
    p(0,h-.35,0,span,.55,w+.15,milk);
    p(0,h,0,span+.08,.155,w+.44,along?0x547d85:0x7a878b);
    p(0,floor+1.91,0,span,2.07,w-.41,0x324b55,'楼梯间');
    for(const s of [-1,1]){
      p(0,floor+2.25,s*(w*.5-.14),span,.061,.19,metal);
      const n=Math.ceil(span/1.29);
      for(let i=0;i<=n;i++)
        p(span*(i/n-.5),floor+1.89,s*(w*.5-.12),i%3?.067:.24,2.12,.264,i%3?metal:milk);
      if(!along)p(s*span*.39,floor-.137,0,.28,.077,w*.89,0xffdeb0,'灯');
    }
    stats.bridges++;
  }
  for(const b of blocks){
    if(b.single)continue;
    const f=frame(b.x,b.z,b.a);
    if(b.district==='橘'&&/[AC]/.test(b.letter)){
      const other=blocks.find(o=>o.name===b.name.slice(0,-1)+(b.letter==='A'?'B':'D'));
      const edge=b.letter==='A'?-1:1;
      if(other)bridge(f.point(edge*(b.width-4),0,b.depth),frame(other.x,other.z,other.a).point(edge*(other.width-4),0,-other.depth),false,6.43,7.25);
    }
    // The centre bridge alternates sides. Never span the built college gates.
    if(b.district==='桃'&&b.number>6||b.letter!=='A')continue;
    const other=neighbour(b,blocks);
    if(other)bridge(f.point(b.width,0,0),frame(other.x,other.z,other.a).point(-other.width,0,0),true,4.92,7.56);
  }
}

// The outward elevation on the 2006 blocks has five paired window groups,
// separated by four recessed service stacks. Glass stays in the base mesh.
function streetWall(b,piece,plaster,base,put,f){
  const s=-b.court,span=2*b.width-2.12,step=span/14;
  const wall=(u,y,z,w,h,d,t=plaster,key='宿舍山墙')=>piece(u,y,s*(b.depth+z),w,h,d,t,key);
  const trimWall=(...args)=>wall(...args,'宿舍窗套');
  const ash=0x635f5b,frame=0x35434a;
  if(!base){
    wall(0,.41,.106,2*b.width,.82,.24,ash);
    wall(0,2.89,.16,2*b.width,.89,.33,ash);
    wall(0,3.32,.32,2*b.width+.12,.19,.51,0x776f66);
  }
  wall(0,16.14,.15,span+.61,.31,.29,trim);
  wall(0,19.22,.23,2*b.width+.52,.28,.81,milk);
  for(let j=0;j<14;j++){
    const u=(j-6.5)*step,service=j%3===2;
    if(!base)wall(u-step*.5,1.62,.18,1.17,2.01,.42,ash);
    const depth=service?.119:.325;
    if(!service){
      for(const side of [-1,1]){
        wall(u+side*step*.442,9.75,.185,step*.127,12.85,.404);
        wall(u+side*step*.445,17.82,.136,step*.119,2.95,.29);
      }
      wall(u,9.79,.206,.289,12.84,.442);
      wall(u,17.72,.145,.107,2.65,.324,frame);
    }else{
      wall(u,10.96,.13,.078,16.55,.16,frame,'宿舍窗套');
    }
    for(let l=base?1:0;l<6;l++){
      const y=l*3.22,top=l===5,vent=service&&l>0;
      if(l>0){
        const stop=vent?1.53:.846;
        wall(u,y+(stop-.762)/2,depth*.48,step+.02,stop+.768,depth,vent?0xcec9bb:plaster);
        if(vent){
          wall(u,y+.22,.41,step-.07,.139,.985,trim);
          for(const k of [-1,1]){
            const dx=u+k*.65;
            wall(dx,y+.613,.46,.94,.61,.404,0xcacbc3,'宿舍窗套');
            put('空调百叶',f.point(dx,y+.613,s*(b.depth+.67)),f.yaw+(s<0?Math.PI:0),.916,.57,1,0xffffff);
          }
        }
      }
      if(!vent){
        trimWall(u,y+2.054,.084,step,.068,.102,frame);
        trimWall(u,y+.79,.195,step,.105,.432,l?trim:ash);
        if(l&&!top)for(const side of [-1,1])trimWall(u+side*step*.248,y+1.45,.078,.048,1.25,.096,frame);
      }
    }
    wall(u,18.95,.11,step+.01,.789,.23);
  }
  for(const side of [-1,1]){
    wall(side*(b.width-.53),10.98,.199,1.28,16.67,.415);
    wall(side*(b.width-.99),11.32,.408,.114,16.08,.136,trim);
  }
}

function neighbour(left,blocks){
  // Meiyuan 2/3 and 6/7 share courts, not the road between 1 and 5.
  const paired=left.district==='梅'&&[2,6].includes(left.number);
  const letter=paired?left.letter:left.district==='梅'?(left.court>0?'D':'C'):(left.court>0?'C':'D');
  return blocks.find(b=>b.district===left.district&&b.number===left.number+Number(paired)&&b.letter===letter);
}

export function gateSites(blocks){
  const sites=[];
  for(const left of blocks){
    if(left.letter!=='B'||left.district==='桃'&&left.number>=7)continue;
    const right=neighbour(left,blocks);
    if(!right)continue;
    const pt=(b,s)=>new T.Vector3(s*b.width,0,b.depth-1.25).applyAxisAngle(new T.Vector3(0,1,0),b.a).add(new T.Vector3(b.x,0,b.z));
    const l=pt(left,1),r=pt(right,-1),mid=l.clone().lerp(r,.5),width=l.distanceTo(r);
    if(width<7||width>19)continue;
    sites.push({left,right,mid,width,yaw:Math.atan2(l.z-r.z,r.x-l.x)});
  }
  return sites;
}

export function gateTrees(sites,p,ids,materials){
  if(ids.length%39)return;
  for(let i=0;i<ids.length;i+=39){
    if(materials[ids[i]][0]!=='Wood')continue;
    for(const {mid,yaw} of sites){
      const dx=p[i*3]-mid.x,dz=p[i*3+2]-mid.z;
      if(Math.abs(dx)>11||Math.abs(dz)>16)continue;
      const c=Math.cos(yaw),s=Math.sin(yaw),u=c*dx-s*dz,v=s*dx+c*dz;
      if(Math.abs(u)>6.4||v<2.8||v>14)continue;
      const shift=Math.sign(u||1)*9.4-u;
      for(let j=i;j<i+39;j++){p[j*3]+=shift*c;p[j*3+2]-=shift*s}
    }
  }
}

function courtGates({frame,put,solidBox,planting},blocks,stats){
  for(const {left,right,mid,width,yaw} of gateSites(blocks)){
    const f=frame(mid.x,mid.z,yaw);
    const box=(u,y,v,w,h,d,color,key='宿舍山墙',a=f.yaw)=>put(key,f.point(u,y,v),a,w,h,d,color);
    const grey=0x625d58;
    const sideWidth=(width-3.8)/2;
    for(const s of [-1,1]){
      const x=s*(1.9+sideWidth/2);
      box(x,1.79,0,sideWidth,3.53,3.4,grey);
      solidBox(f,x,1.79,0,sideWidth,3.53,3.4);
      for(const t of [-1,1]){
        box(x,1.63,1.74*t,sideWidth-.58,2.67,.12,0x23383c,'楼梯间');
        for(const k of [-1,0,1])box(x+k*(sideWidth-.58)/4,1.63,t*1.81,.069,2.69,.12,dark);
        box(x,2.47,1.83*t,sideWidth-.5,.088,.11,dark);
        box(x,1.31,1.84*t,sideWidth-.59,.071,.075,0xbbd2ce);
        box(1.9*s,1.86,1.68*t,.46,3.62,.52,grey);
      }
      const rot=new T.Quaternion().setFromEuler(new T.Euler(s*.398,f.yaw,0,'YXZ'));
      box(0,4.565,1.31*s,width+.56,.19,2.92,0x326473,'宿舍檐顶瓦',rot);
      box(0,4,2.63*s,width+.59,.137,.24,milk);
      box(0,3.866,2.45*s,width+.54,.163,.37,trim);
      for(const y of [3.67,3.735])box(0,y,2.24*s,3.53,.035,.066,0xffdda5,'灯');
      for(const k of [-1,1])box(k*1.19,3.47,s*1.21,.41,.067,.41,0xffedde,'灯');
    }
    box(0,3.736,0,width+.37,.442,4.83,grey);
    solidBox(f,0,3.736,0,width,.442,4.83);
    box(0,5.173,0,width+.78,.192,.24,0x335862);
    box(0,3.683,2.64,4.64,.645,.091,0xa58250);
    for(const s of [-1,1]){
      box(s*1.874,1.77,1.988,.16,3.19,.15,0x323b40);
      box(s*1.874,1.46,2.102,.091,.92,.094,0xb79766);
      for(const h of [.29,2.95,3.26])box(s*1.874,h,2.058,.276,.092,.202,0xa98554);
      box(s*1.874,2.46,2.079,.114,.561,.088,0xffdea7,'灯');
    }
    box(0,.071,1.45,3.83,.159,11.18,0xb6b0a4,'铺装');
    solidBox(f,0,.071,1.45,3.83,.159,11.18);
    planting.shine(mid.x,mid.z,5.8);
    stats.gates.push([left.name,right.name,mid.x,mid.z,f.yaw]);
  }
}

// One enamel plate per gable, both directions share a slot. The small
// numbers remain readable from the road even when the main entrance is hidden.
function plates(ctx,blocks,gates){
  const c=document.createElement('canvas');c.width=2048;c.height=1280;
  const g=c.getContext('2d'),xyz=[],uv=[],ix=[];
  for(const [i,b] of blocks.entries()){
    const x=i%8*256,y=Math.floor(i/8)*88;
    g.fillStyle='#234560';g.fillRect(x,y,256,88);
    g.strokeStyle='#dee8ec';g.lineWidth=2;g.strokeRect(x+6,y+6,244,76);
    g.fillStyle='#f4f7ef';g.font='600 35px "PingFang SC",sans-serif';
    g.fillText(b.district+'园',x+17,y+54);
    g.fillRect(x+102,y+13,2,62);
    g.font='600 57px "Helvetica Neue",sans-serif';
    g.textAlign='center';g.fillText(b.number+(b.single?'':b.letter),x+175,y+65,121);g.textAlign='left';
    const f=ctx.frame(b.x,b.z,b.a);
    for(const side of [-1,1]){
      const k=xyz.length/3,p=b.width+(b.single?.86:1.54);
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        xyz.push(...f.point(side*(p+.051),11.2+(v-.5)*.594,b.offset+side*(2.42-(u-.5)*1.74)).toArray());
        uv.push((x+2+252*u)/c.width,1-(y+86-84*v)/c.height);
      }
      ix.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  for(const [i,[a,b,x,z,yaw]] of gates.entries()){
    const X=i%6*340,Y=976+Math.floor(i/6)*96;
    const left=a.slice(2,-1),right=b.slice(2,-1),f=ctx.frame(x,z,yaw);
    g.fillStyle='#193e3e';g.fillRect(X,Y,340,96);
    g.fillStyle='#ffedc2';g.font='600 36px "PingFang SC",sans-serif';g.textAlign='center';
    g.fillText(a.slice(0,2)+'  '+left+(left===right?'':'、'+right)+' 舍',X+170,Y+52,310);
    const k=xyz.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      xyz.push(...f.point((u-.5)*4.51,3.683+(v-.5)*.585,2.693).toArray());
      uv.push((X+2+336*u)/c.width,1-(Y+62-48*v)/c.height);
    }
    ix.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
  geo.computeVertexNormals();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.39,emissiveMap:map,emissive:0x58616a}));
  mesh.name='三园 · 山墙楼号';mesh.receiveShadow=true;ctx.scene.add(mesh);
}

function compressor(){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=256;
  const c=canvas.getContext('2d');c.fillStyle='#d6d6c8';c.fillRect(0,0,384,256);
  c.strokeStyle='#90958d';c.lineWidth=4;c.strokeRect(5,5,374,246);
  c.fillStyle='#557285';c.fillRect(290,25,70,22);
  c.translate(136,128);c.beginPath();c.arc(0,0,108,0,Math.PI*2);c.fillStyle='#40484d';c.fill();
  for(let i=0;i<9;i++){
    c.rotate(Math.PI*2/9);c.beginPath();c.ellipse(30,54,17,47,-.32,0,Math.PI*2);
    c.fillStyle='#687377';c.fill();
  }
  c.strokeStyle='#c3c6bc';c.lineWidth=3;
  for(let r=12;r<110;r+=9){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
  for(let i=0;i<16;i++){
    c.rotate(Math.PI/8);c.beginPath();c.moveTo(0,11);c.lineTo(0,106);c.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  return new T.MeshStandardMaterial({map});
}
