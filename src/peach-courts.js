import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {nursery} from './survey-gardens.js';

// Two bearings on the white drum (117 and 1812) give a height of roughly
// nine metres. Snap to the actual centre of the two walks, not the photos'
// absolute origin. The columns and soffit below the trees are interpretive.
import {drumCentre,drumYaw} from './autumn-plan.js';
const tau=2*Math.PI,ivory=0xe4e4de,metal=0xa0a39d,dark=0x38464a;
function drum(ctx,plants){
  const {scene,world,frame,type,planting,light}=ctx;
  const {at,detail}=plants;
  const [x0,z0]=drumCentre,f=frame(x0,z0,drumYaw);
  const group=new T.Group();
  group.name='桃园五六舍 · 圆顶连廊';group.position.set(x0,0,z0);group.rotation.y=drumYaw;scene.add(group);

  const pos=[],rgb=[],idx=[],uv=[];
  // Revolve the section. Individual reveals and drip edges have separate
  // normals so a step of a few centimetres still catches the sun.
  function strip(a,ha,b,hb,tone,n=128){
    const color=new T.Color(tone);
    for(let i=0;i<=n;i++){
      const t=i*tau/n,base=pos.length/3,s=Math.sin(t),c=Math.cos(t);
      pos.push(a*s,ha,a*c,b*s,hb,b*c);
      rgb.push(...color.toArray(),...color.toArray());uv.push(t,a,t,b);
      if(i)idx.push(base-2,base-1,base,base,base-1,base+1);
    }
  }
  const band=(r,lo,hi,tone)=>strip(r,hi,r,lo,tone);
  const top=(a,b,y,tone)=>strip(a,y,b,y,tone);
  const base=(a,b,y,tone)=>strip(b,y,a,y,tone);
  const steps=[
    [0,10.93,8.992,0x6b6460],[10.93,11.13,8.997,0x939490],
    [11.13,11.27,9.02,0x363b3a],[11.27,11.58,9.31,0xf1f0e9],
    [11.58,12.84,9.205,ivory],[12.84,13.35,9.335,0xeeede8],
    [13.35,13.429,9.199,metal]
  ];
  for(const [a,b,y,col] of steps)top(a,b,y,col);
  band(11.265,9.313,8.923,0xbcbcb3);band(11.576,9.31,9.2,0xb2b6b2);
  band(12.84,9.335,9.203,0xb9bdb8);
  band(13.349,9.195,9.336,0xf9f9f4);
  band(13.42,9.069,9.2,0xcaced0);
  band(13.358,8.75,9.08,ivory);
  band(13.306,8.65,8.754,dark);
  band(13.409,8.55,8.669,ivory);
  base(11.45,13.41,8.556,0xc0bfb4);
  band(11.549,7.17,8.57,0x334a55);
  band(11.706,7.97,8.08,metal);
  band(11.765,7.51,7.6,dark);
  band(11.823,7.02,7.26,0xc9cbc4);
  band(11.906,6.9,7.051,0xf6f4e8);
  base(10.752,11.91,6.91,0xcecdc2);
  band(10.781,6.62,6.962,ivory);
  base(9.14,10.78,6.631,0xc1c0af);
  band(9.141,7.049,6.625,dark);
  base(0,9.146,7.048,0xa77d56);
  for(let i=0;i<38;i++)base(.64+i*.223,.682+i*.223,7.019,0x614634);
  base(0,.724,6.951,dark);band(.724,6.946,7.05,metal);
  for(const r of [2.31,5.76,8.69])base(r,r+.087,6.966,0xe2d8b9);
  // The white joint crosses the dark membrane in the same orientation
  // as the flight strip. No texture from the source photo is embedded.
  for(let i=0;i<2;i++){
    const g=at(f,0,0,.388+i*Math.PI*.5);
    detail(g,0,9.024,0,22.35,.048,.141,0xe3e2d9,'庭院石缘');
    detail(g,0,9.045,0,22.35,.023,.066,ivory,'庭院石缘');
  }
  for(let i=-5;i<=5;i++){
    if(!i)continue;
    const r=i*1.897;
    detail(f,r,8.999,0,.039,.017,2*Math.sqrt(118-r*r),0x474744,'庭院石缘');
  }
  for(let i=0;i<3;i++){
    const g=at(f,7.43+i*.917,-6.818+i*.914,.826);
    detail(g,0,9.174,0,1.04,.376,.997,0xcecfc7,'宿舍山墙');
    detail(g,0,9.4,0,1.17,.136,1.16,0xe3e3df,'庭院石缘');
    detail(g,0,9.482,0,.803,.04,.81,0x7c8282);
    for(let j=-3;j<=3;j++)detail(g,0,9.527,j*.118,.788,.067,.037,0xbec3c6);
  }
  // A patterned brick circle is flush with the pre-existing crossed lanes.
  top(0,8.91,.188,0x946a5a);
  top(8.91,9.332,.19,0xd7cabc);top(9.33,9.718,.19,0x7e7063);
  for(const r of [2.84,3.31,7.02,8.28])top(r,r+.071,.197,0xcfb9a3);
  top(0,2.86,.199,0xcab8a5);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.paving=light.libraryPaving;s.uniforms.day=light.day;s.uniforms.wet=light.wet;
    const vary='varying vec3 court;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourt=position;');
    s.fragmentShader=vary+'uniform sampler2D paving;uniform float day,wet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float r=length(court.xz);
      vec2 p=court.xz;
      vec3 sand=texture2D(paving,p*.283).rgb;
      if(court.y<.31){
        vec2 q=p*vec2(1.92,3.84);q.x+=mod(floor(q.y),2.)*.5;
        vec2 line=.5-abs(fract(q)-.5);
        float seam=(1.-smoothstep(.006,.029+.39*length(fwidth(q)),min(line.x,line.y)))*(1.-smoothstep(.12,1.,length(fwidth(q))));
        diffuseColor.rgb*=.59*(.74+.41*sand)*(1.-.29*seam)*(1.-.11*wet);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.37,.23,.12)*(1.-day);
      }else if(court.y>8.9){
        diffuseColor.rgb*=.73+.52*sand;
      }else if(court.y>7.26&&court.y<8.55){
        float w=fract(atan(p.x,p.y)*11.45916);
        float il=1.-smoothstep(.42,.499,abs(w-.5));
        totalEmissiveRadiance+=mix(vec3(.33,.209,.084),vec3(.062,.097,.111),day)*il;
      }else if(court.y>6.955&&court.y<6.987){
        totalEmissiveRadiance+=vec3(1.,.692,.34)*(.16+2.37*(1.-day));
      }
    `);
  };
  const curved=new T.Mesh(g,mat);curved.name='白色压顶、环形高窗、木格吊顶与圆形铺地';
  curved.receiveShadow=true;curved.castShadow=true;group.add(curved);
  type('圆廊柱',new T.CylinderGeometry(.446,.5,1,16),new T.MeshStandardMaterial({roughness:.79}),489,0,true,'stucco');
  for(let i=0;i<72;i++){
    const a=tau*i/72;
    const post=at(f,11.601*Math.sin(a),11.601*Math.cos(a),a);
    detail(post,0,7.883,0,i%3?.076:.129,1.439,.159,i%3?metal:ivory,'宿舍山墙');
    if(i%3===0)detail(post,0,8.817,1.76,.046,.291,.032,metal);
    if(i%6===3){
      const x=8.776*Math.sin(a),z=8.776*Math.cos(a);
      const axis=at(f,x,z,a);
      for(const [y,h,d,col] of [[.369,.384,.94,dark],[.62,.151,.917,metal],[3.52,5.84,.697,ivory],[6.352,.41,.926,metal],[6.622,.373,1.12,ivory]])
        detail(axis,0,y,0,d,h,d,col,'圆廊柱');
      world.createCollider(R.ColliderDesc.cylinder(3.32,.376).setTranslation(...axis.point(0,3.496,0).toArray()));
      detail(axis,0,6.712,-3.971,.182,.376,8.573,0xd1bd9f);
      detail(axis,0,6.46,-1.342,.439,.126,.433,dark);
      detail(axis,0,6.39,-1.342,.346,.038,.344,0xffdaa8,'灯');
      if(i%12===3){
        const t=axis.point(0,0,-1.743);
        planting.shine(t.x,t.z,5.842);
      }
    }
  }
  for(const [r,y,h] of [[13.35,8.816,.381],[11.56,7.87,1.057],[9.71,.107,.081]])
    world.createCollider(R.ColliderDesc.cylinder(h,r).setTranslation(x0,y,z0));
  planting.shade(x0,z0,12.04);
  scene.userData.roundWalk={centre:drumCentre,radius:13.42,height:9.335};
}

export function peachCourts(ctx,dorms){
  const plants=nursery(ctx,18574);
  drum(ctx,plants);
  const {frame,solidBox,level,scene,planting}=ctx;
  const {at,detail,rand,bed,tree}=plants;
  const stats=scene.userData.peachGreen={courts:0,greens:0,avenue:0,trees:0};
  const blocks=dorms.filter(b=>b.district==='桃'&&b.letter&&b.number<=8);
  const find=(n,l)=>blocks.find(b=>b.number===n&&b.letter===l);
  const pair=(a,b)=>frame((a.x+b.x)/2,(a.z+b.z)/2,(a.a+b.a)/2);
  const stone=0xd3bdaa,brick=0x986853;
  const planter=(f,u,v,w,d)=>{
    detail(f,u,.076,v,w,.15,d,0x755a45,'铺装');
    for(const k of [-1,1]){
      detail(f,u+k*w*.49,.152,v,.122,.082,d+.046,stone,'花园路缘');
      detail(f,u,.152,v+k*d*.49,w,.085,.109,stone,'花园路缘');
    }
    solidBox(f,u,.075,v,w,.151,d);
  };
  function sapling(f,u,v,h,r,space=3.48){
    const p=f.point(u,0,v),y=level(p);
    if(!Number.isFinite(y)||y<-.16||y>.217)return false;
    if(ctx.seats.some(({point:q})=>(p.x-q.x)**2+(p.z-q.z)**2<2.89))return false;
    if(tree(f,u,v,h,r,space,y-.025)){stats.trees++;return true}
    return false;
  }
  // Paired green strips in images 1812, 1816 and 1822. Leave the transverse
  // walk, existing entrances and the cross-axis between each pair open.
  for(let n=1;n<6;n+=2)for(const side of [-1,1]){
    const near=find(n,side<0?'A':'C'),far=find(n+1,side<0?'B':'D');
    if(!near||!far)continue;
    const f=pair(near,far);
    for(const edge of [-1,1]){
      const w=n===5?42.16:49.4,u=n===5?side*4.77:0,v=edge*4.57;
      for(let i=0;i<3;i++){
        const x=u+(i-1)*(w/3);
        detail(f,x,.065,v,w/3-.265,.14,3.683,0x514636,'铺装');
        bed(f,x,v,w/3-.327,3.56,.372,(i+n+edge)%3?0x405f36:0x607639,.116);
        solidBox(f,x,.238,v,w/3-.338,.48,3.49);
        for(const side of [-1,1])
          detail(f,x,.129,v+side*1.83,w/3-.159,.163,.129,stone,'花园路缘');
      }
      for(let j=0;j<Math.floor(w/6.1);j++){
        const x=u+(j+.5-Math.floor(w/6.1)*.5)*6.28+.84*(rand()-.5);
        const y=v+(rand()-.5)*1.077;
        if(sapling(f,x,y,8.34+rand()*3.54,3.274+.89*rand(),3.7))stats.avenue++;
      }
    }
    for(const sign of [-1,1]){
      detail(f,0,.153,sign*1.87,54.33,.052,.135,0xba9b7c,'花园路缘');
      for(let j=-2;j<=2;j++)detail(f,j*10.71,.162,sign*1.88,.32,.061,.216,0x806e5a,'花园路缘');
    }
  }
  for(const a of blocks){
    if(a.letter!=='A'&&a.letter!=='C')continue;
    const b=find(a.number,a.letter==='A'?'B':'D');
    if(!b)continue;
    const f=pair(a,b),modern=a.number>=7;
    const first=a.number===1&&a.letter==='A';
    if(!modern){
      detail(f,0,.036,0,40.19,.154,12.93,0x714b45,'铺装');
      solidBox(f,0,.044,0,40.17,.137,12.91);
      detail(f,0,.099,.091,.192,.051,12.62,0xb39b87,'花园路缘');
    }
    // Clay paving is a thin facing on top of the walk, not a second step.
    for(const k of [-1,1]){
      detail(f,0,.099,5.896*k,39.81,.113,1.341,modern?0x905949:brick,'铺装');
      detail(f,0,.139,5.169*k,39.95,.08,.14,stone,'花园路缘');
      detail(f,k*17.93,.083,0,1.508,.161,10.43,0x997060,'铺装');
      solidBox(f,k*17.93,.083,0,1.505,.16,10.43);
    }
    if(modern){
      // Angular lawns in the separate residential courts. The academy
      // facade faces the OTHER side of block 8D, and is left untouched.
      for(const k of [-1,1]){
        const u=k*9.591;
        const x=f.point(u,0,1.622);
        if(level(x)>.215)continue;
        planter(f,u,1.93,12.747,4.61);
        bed(f,u,1.94,12.486,4.39,.157,0x729047,.152);
        for(const sign of [-1,1]){
          const turn=.399*sign;
          const h=at(f,u+sign*2.967,1.856,turn);
          detail(h,0,.311,0,6.663,.151,.37,0xe7cfbb,'花园路缘');
          detail(h,0,.355,.298,6.592,.144,.219,0x72333f,'花境');
        }
        stats.greens++;
      }
    }else{
      for(const k of [-1,1]){
        const u=9.078*k;
        for(const t of [-1,1]){
          const x=u+t*3.748,z=1.86+rand()*.673;
          if(first&&Math.abs(x)<8)continue;
          const h=rand()*2.875+(a.number===6?6.71:5.568);
          if(sapling(f,x,z,h,h*.377,3.074)){
            const p=f.point(x,0,z);
            planting.shade(p.x,p.z,3.83);
            if(level(p)<.198)planter(f,x,z,2.672,2.71);
          }
        }
      }
    }
    stats.courts++;
  }
}
