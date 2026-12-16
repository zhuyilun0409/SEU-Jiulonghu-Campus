import * as T from 'three';

// Read the four actual eaves. In particular, the Juyuan blocks do not have a
// common azimuth. The axis of one block can differ from its neighbour by 3°.
export function residence(plan,name,p,ids,materials,color,surface){
  const match=name.match(/^(桃|梅|橘)园(\d+)([ABCD]|舍)$/);
  const link=+name.match(/^配套用房 · (\d+)$/)?.[1];
  const passage=link>=8&&link<=37;
  if(!match&&!passage)return;
  const vertices=[];
  for(let i=0;i<ids.length;i++){
    const label=materials[ids[i]][0];
    if(passage?label==='Cream'&&p[i*3+1]>8:surface[i]===17&&Math.abs(p[i*3+1]-20.15)<.02)
      vertices.push(new T.Vector3().fromArray(p,i*3));
  }
  if(vertices.length!==4)return;
  const center=vertices.reduce((v,t)=>v.add(t),new T.Vector3()).multiplyScalar(.25);
  const axis=vertices[1].clone().sub(vertices[0]).normalize();
  if(axis.x<0)axis.negate();
  if(axis.x<.9)return;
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
  plan.push({x,z,a,width,depth,passage,name,single,district,letter:match?.[3],number:+match?.[2]});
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
  type('空调百叶',new T.PlaneGeometry(),compressor(),83,0,false);
  const blocks=plan.filter(p=>!p.passage);
  const stats=scene.userData.residences={blocks:blocks.length,links:0,bridges:0};
  function detail(f){
    return (u,y,v,w,h,d,tint=milk,key='宿舍山墙')=>put(key,f.point(u,y,v),f.yaw,w,h,d,tint);
  }
  function wing(b){
    const {width:w,depth:d,x,z,a,number,district,letter,single,name}=b;
    const f=frame(x,z,a),piece=detail(f),college=name==='桃园8B'||name==='桃园8D';
    const base=college?3.48:0,hi=19.32,half=(hi-base)*.5;
    const plaster=district==='梅'?0xe1d9c8:district==='橘'?0xe6e3d6:0xe8eae3;
    const inset=letter==='A'||letter==='D'&&district==='梅'||letter==='C'&&district!=='梅'?1:-1;
    b.offset=single?0:inset*2.14;
    if(!college&&!single)for(const k of [-1,1]){
      const u=k*(w-.935),v=-inset*(d+.481);
      piece(u,9.714,v,.136,18.743,.136,0xafb3a9,'宿舍窗套');
      piece(u,18.977,v,.296,.321,.266,trim,'宿舍窗套');
      piece(u,.339,v-inset*.163,.143,.156,.482,metal,'宿舍窗套');
      for(let j=0;j<6;j++)piece(u,1.68+3.22*j,v,.165,.07,.213,metal,'宿舍窗套');
    }
    for(const s of [-1,1]){
      // Hipped stair tower, set towards the courtyard. Leave the two existing
      // ground floor college entrances and their passage clear.
      const offset=b.offset,span=single?8.5:8.12;
      const edge=w+(single?.86:1.54),end=edge*s;
      piece((w+.25)*s,base+half,0,.59,2*half,d*2+.04,plaster);
      piece(end-s*.87,base+half,offset,1.74,2*half,span,plaster);
      if(!college)solidBox(f,end-s*.79,hi/2,offset,1.58,hi,span);
      const roofU=s*(w-2.39),peak=single?0x487d84:district==='橘'?0x438590:0x55848a;
      piece(roofU,19.98,offset,8.06,1.35,span+.17,plaster);
      piece(roofU,20.78,offset,8.87,.28,span+1.09,milk);
      piece(roofU,20.964,offset,9.17,.13,span+1.36,dark);
      piece(roofU,21.02,offset,9.24,2.03,span+1.46,peak,'宿舍檐顶');
      if(!college){
        piece(end-.91*s,.43,offset,1.91,.86,span+.05,metal);
        piece(s*(w+.29),.424,0,.69,.85,2*d+.1,metal);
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
        piece(s*(w+.576),y+1.87,other,.102,.74,.97,0x344955,'楼梯间');
        piece(s*(w+.643),y+1.48,other,.242,.071,1.14,trim,'宿舍窗套');
      }
      // Opaque balcony fronts, with short breaks in the parapets at each bay.
      // Keep the fine steel guardrails and screens built by architecture.js.
      const front=s*(d+.946),n=Math.round((2*w-2)/3.68),step=(2*w-2)/n;
      for(let floor=1;floor<6;floor++){
        const y=3.22*floor;
        piece(0,y+.86,front,2*w-2,.31,.174,plaster);
        piece(0,y+.682,front-s*.013,2*w-2,.061,.169,metal,'宿舍窗套');
        for(let j=0;j<n;j++){
          const u=step*(j+.5-n*.5);
          if((j+number+floor)%4===0)continue;
          piece(u,y+1.222,front,step-.12,.43,.106,plaster,'宿舍窗套');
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
        piece(s*(w-.88),base+half,side*(d+.49),.16,2*half,.16,metal,'宿舍窗套');
        for(let floor=college?1:0;floor<6;floor++)
          piece(s*(w-.88),.65+floor*3.22,side*(d+.49),.22,.095,.25,trim,'宿舍窗套');
      }
    }
  }
  for(const b of blocks)wing(b);
  plates(ctx,blocks);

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
    if(b.district==='桃'&&b.number>6||b.letter!==(b.number%2?'A':'B'))continue;
    const other=blocks.find(o=>o!==b&&o.district===b.district&&o.x-b.x>56&&o.x-b.x<72&&Math.abs(o.z-b.z)<10);
    if(other)bridge(f.point(b.width,0,0),frame(other.x,other.z,other.a).point(-other.width,0,0),true,4.92,7.56);
  }
}

// One enamel plate per gable, both directions share a slot. The small
// numbers remain readable from the road even when the main entrance is hidden.
function plates(ctx,blocks){
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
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
        uv.push((x+2+252*u)/2048,1-(y+86-84*v)/1024);
      }
      ix.push(k,k+1,k+2,k,k+2,k+3);
    }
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
