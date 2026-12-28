import {diningGlass} from './taobei-arcade.js';
import {taobei} from './taobei-plan.js';
import {northFront} from './taobei-front.js';
import * as T from 'three';
import {libraryDetails} from './library-facade.js';
import {phone,lightMode} from './web-bridge.js';
import R from '@dimforge/rapier3d-compat';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import photos from '../assets/campus-photos.json';
import {academics} from './academics.js';

// Per-site geometry is authored in facade coordinates (metres). Merge by finish
// once, keeping the groups independently cullable and editable in Blender.
const cream=0xe4dfd1,iron=0x25333c,zinc=0x8a979b,gold=0xc69a61;
const up=new T.Vector3(0,1,0),tau=Math.PI*2;

export async function photoSites(scene,world,light,seats,renderer){
  const loader=new T.TextureLoader(),maps={},normals={};
  await Promise.all(Object.entries(photos).map(async ([name,source])=>{
    const tex=await (phone?phone.texture(loader,source.image,source.mean?.map(x=>Math.round(255*x))):loader.loadAsync(source.image));
    tex.name='九龙湖实拍 · '+name;tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;maps[name]=tex;
    if(!['grass','lawn','plaza'].includes(name)){
      const detail=await (phone?phone.texture(loader,source.detail,[128,128,255]):loader.loadAsync(source.detail));
      detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.anisotropy=4;
      normals[name]=detail;
    }
  }));
  light.campusLawn={value:maps.lawn};light.peachLawn={value:maps.grass};
  light.libraryPaving={value:maps.plaza};
  const root=new T.Group();root.name='九龙湖 · 实景建筑细化';scene.add(root);
  const materials=new Map(),lights=[],groups=[];
  function finish(key){
    if(materials.has(key))return materials.get(key);
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.76});
    m.name=key;
    if(maps[key]){
      m.map=maps[key];m.normalMap=normals[key];
      m.normalScale.setScalar(['brick','pavers','slab'].includes(key)?.78:.44);
      const mean=photos[key].mean;
      // Keep real tonal detail without multiplying the original exposure twice.
      m.color.setRGB(...mean.map(v=>Math.min(22,Math.pow(v,-2.12))));
    }
    if(key==='taobeiWindow')diningGlass(m,light);
    if(key==='taobeiGlass')Object.assign(m,{transparent:true,opacity:.34,depthWrite:false,roughness:.19,metalness:.26});
    if(key==='metal'){m.metalness=.35;m.roughness=.38}
    if(key==='cloth'){m.side=T.DoubleSide;m.map=maps.fabric;m.normalMap=normals.fabric;m.color.setRGB(8.8,8.7,6.1)}
    if(key==='lamp'){m.emissive.set(0xffc77e);lights.push(m)}
    materials.set(key,m);return m;
  }
  const queue=[];
  const site=(...args)=>queue.push(args);
  function assemble(name,x,z,angle,build){
    const group=new T.Group();group.position.set(x,0,z);group.rotation.y=angle;group.name=name;root.add(group);
    const parts=new Map(),q=group.quaternion;
    const absolute=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(q).add(group.position);
    function collide(x,y,z,w,h,d){
      const p=absolute(x,y,z);
      world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(p.x,p.y,p.z).setRotation(q));
    }
    function add(geo,color,key='paint',fine=false){
      if(lightMode&&fine)return;
      if(geo.index){const original=geo;geo=geo.toNonIndexed();original.dispose()}
      if(!geo.attributes.normal)geo.computeVertexNormals();
      const n=geo.attributes.position.count,t=new T.Color(color),colors=new Float32Array(n*3);
      for(let i=0;i<colors.length;i+=3)t.toArray(colors,i);
      geo.setAttribute('color',new T.BufferAttribute(colors,3));
      const id=key+(fine?':close':'');
      if(!parts.has(id))parts.set(id,[]);
      parts.get(id).push(geo);
    }
    function box(color,x,y,z,w,h,d,key='paint',fine=false,radius=0){
      if(lightMode&&fine)return;
      const g=radius&&!lightMode?new RoundedBoxGeometry(w,h,d,2,radius):new T.BoxGeometry(w,h,d);
      if(maps[key]){
        const scale={ivory:[2.36,8.64],plaza:[2.6,2.7],slab:[4.14,3.15],brick:[2.9,2.25],pavers:[1.94,2.48],limestone:[5.1,3.46],clay:[2.48,3.82]}[key];
        const {position,normal,uv}=g.attributes;
        for(let i=0;i<position.count;i++){
          const u=Math.abs(normal.getX(i))>.6?z+position.getZ(i):x+position.getX(i);
          const v=Math.abs(normal.getY(i))>.6?-z-position.getZ(i):y+position.getY(i);
          uv.setXY(i,u/scale[0],v/scale[1]);
        }
      }
      add(g.translate(x,y,z),color,key,fine);
    }
    function tube(color,from,to,r,segments=10,key='metal',fine=false){
      if(lightMode&&fine)return;
      if(lightMode)segments=Math.min(segments,6);
      const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a);
      const geom=new T.CylinderGeometry(r,r,dir.length(),segments);
      geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
      add(geom.translate(...a.lerp(b,.5).toArray()),color,key,fine);
    }
    build({box,tube,add,collide,absolute,seats,angle,group,world,light});
    for(const [id,list] of parts){
      const [key,close]=id.split(':');
      const geo=mergeGeometries(list);geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,finish(key));mesh.name=name+' · '+id;
      if(name.includes('图书馆')&&key==='ivory'){
        const marble=mesh.material=mesh.material.clone();
        marble.onBeforeCompile=s=>{
          s.uniforms.day=light.day;
          s.vertexShader='varying vec3 stonePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstonePos=position;');
          s.fragmentShader='varying vec3 stonePos;uniform float day;\n'+s.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            float u=abs(abs(abs(stonePos.x)-60.4)-2.575);
            float h=max(0.,stonePos.y-1.74),d=abs(29.48-stonePos.y);
            float upLight=exp(-pow(u/(.53+h*.096),2.)-h*.115);
            float trim=exp(-d*.32)*(.46+.54*exp(-u*u*.37));
            totalEmissiveRadiance+=(1.-day)*diffuseColor.rgb*vec3(.98,.616,.289)*(.076+.73*upLight+.444*trim);
          `);
        };
      }
      mesh.castShadow=mesh.receiveShadow=key!=='lamp'&&key!=='taobeiGlass';group.add(mesh);
      groups.push({mesh,close,center:absolute(...geo.boundingSphere.center.toArray()),radius:geo.boundingSphere.radius});
      list.forEach(g=>g.dispose());
    }
  }
  site('教学楼一 · 庭院',345.25,70.97,.0627,arcade);
  site('桃园北食堂 · 赤陶廊架',...taobei,dining);
  site('李文正图书馆 · 双塔',0,0,.063,library);
  site('机械楼 · 前庭',-322.2,249.6,.069,mechanics);
  site('梅园食堂 · 桂影露台',663.82,429.81,.063,ctx=>{
    for(const side of [-1,1]){
      ctx.box(0xbe9477,side*11.34,.081,5.26,15.4,.164,6.02,'brick');
      ctx.collide(side*11.34,.081,5.26,15.4,.164,6.02);
      for(const [i,u] of [6.21,11.26,16.31].entries())parasol(ctx,side*u,5.38,.163,i===1?0x375e50:0x984329);
    }
  });
  site('社科楼 · 湖畔阅读区',-327.5,-283.58,.063,ctx=>{
    for(const u of [-21,-13,13,21])parasol(ctx,u,7.48,.313,u<0?0x2b5955:0x7d3c2f);
  });
  academics(site);
  let last=performance.now();
  for(const [i,args] of queue.entries()){
    if(phone&&(i===0||performance.now()-last>22)){
      await phone.stage('布置'+args[0].split(' · ')[0],.874+.009*i/queue.length);
      last=performance.now();
    }
    assemble(...args);
  }
  // A facade can reveal several 512px colour and normal maps on one frame.
  // Spread the first uploads over the approach. Leave teleportation, mobile,
  // movement away from the site and the initial scene on the normal path.
  const previous=new T.Vector3();
  let tracked=false;
  return (pos,quality)=>{
    const moved=previous.distanceToSquared(pos);
    const approaching=tracked&&!phone&&renderer&&moved>.0001&&moved<64;
    let lead=36,texture=null;
    for(const mat of lights)mat.emissiveIntensity=.14+(1-light.day.value)*2.25;
    for(const {mesh,center,radius,close} of groups){
      const distance=center.distanceTo(pos)-radius;
      const gap=distance-(close?[40,82,125]:[130,270,450])[quality];
      mesh.visible=gap<0;
      if(approaching&&gap>=0&&gap<lead&&center.distanceToSquared(previous)>(distance+radius)**2){
        const {map,normalMap}=mesh.material;
        const next=map&&!renderer.properties.has(map)?map:
          normalMap&&!renderer.properties.has(normalMap)?normalMap:null;
        if(next){texture=next;lead=gap}
      }
      mesh.castShadow=mesh.visible&&distance<91&&!['lamp','taobeiGlass'].includes(mesh.material.name);
    }
    previous.copy(pos);tracked=true;
    if(texture)renderer.initTexture(texture);
  };
}

function parasol({box,tube,add,collide,absolute,seats,angle},x,z,y,color){
  const h=y+2.48;
  // Each triangular fabric panel bows between its ribs. The valance is
  // scalloped along the eight edges and stitched with a contrasting hem.
  const vertex=[],uv=[];
  for(let j=0;j<8;j++){
    const corner=i=>new T.Vector3(Math.cos(i*tau/8+.3927)*1.93,0,Math.sin(i*tau/8+.3927)*1.93);
    const edge=t=>corner(j).lerp(corner(j+1),t);
    const point=(r,t,skirt=false)=>{
      const p=edge(t).multiplyScalar(r);
      const height=h+.55*(1-r)-.14*Math.sin(r*Math.PI)-.09*Math.sin(t*Math.PI)*r;
      return [x+p.x,height-(skirt?.128+.048*Math.sin(t*Math.PI):0),z+p.z];
    };
    function tri(...vs){for(const [r,t,b] of vs){vertex.push(...point(r,t,b));uv.push(t,r+(b?.05:0))}}
    for(let i=0;i<10;i++){
      const a=i/10,b=(i+1)/10;
      for(let k=0;k<7;k++){
        const r=.095+k*.905/7,s=.095+(k+1)*.905/7;
        tri([r,a],[r,b],[s,a]);tri([s,a],[r,b],[s,b]);
      }
      tri([1,a],[1,b],[1,a,true]);tri([1,a,true],[1,b],[1,b,true]);
      tube(0xd8b699,point(1,a,true),point(1,b,true),.007,5,'metal',true);
    }
    for(let k=0;k<5;k++)tube(0x572b34,point(k/5,0),point((k+1)/5,0),.013,6,'metal',true);
    tube(iron,[x,h-.5,z],point(.56,0),.014,6,'metal',true);
  }
  const cloth=new T.BufferGeometry();cloth.setAttribute('position',new T.Float32BufferAttribute(vertex,3));
  cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));add(cloth,color,'cloth');
  add(new T.CylinderGeometry(.07,.49,.156,8).translate(x,h+.526,z),color,'cloth');
  tube(gold,[x,h+.58,z],[x,h+.71,z],.046,12);
  tube(iron,[x,y,z],[x,h+.55,z],.033,14);
  for(const side of [-1,1]){
    box(0x47797e,x,y+.447,z+side*.716,1.96,.066,.32,'metal',false,.022);
    for(const offset of [-.52,.52])seats.push({point:absolute(x+offset,y,z+side*.742),yaw:angle+(side<0?Math.PI:0)});
    for(const end of [-1,1]){
      box(iron,x+end*.72,y+.225,z+side*.716,.061,.44,.066,'metal');
      box(iron,x+end*.72,y+.081,z+side*.38,.062,.064,.78,'metal');
      box(iron,x+end*.72,y+.374,z+side*.266,.066,.742,.063,'metal');
    }
  }
  box(0x97bab6,x,y+.78,z,2.03,.074,.83,'metal',false,.036);
  // A small reading spot at the end of each shared table.
  const end=x<0?-.75:.75;
  box(0x274e58,x+end,y+.837,z,.28,.036,.217,'paint',true,.008);
  box(0xeee3cb,x+end,y+.86,z,.26,.023,.209,'paint',true,.004);
  box(0x9a4538,x+end,y+.876,z,.277,.011,.219,'paint',true);
  tube(0xf6e5c4,[x-end,y+.82,z],[x-end,y+.975,z],.05,18,'paint',true);
  tube(iron,[x-end,y+.975,z],[x-end,y+.994,z],.057,18,'paint',true);
  box(iron,x,y+.71,z,1.92,.072,.72,'metal');
  collide(x,y+.394,z,2.03,.794,1.74);collide(x,y+1.68,z,.075,1.95,.075);
}

function arcade(ctx){
  const {box,tube,collide}=ctx;
  for(const sign of [-1,1]){
    const center=sign*17.02;
    for(let i=0;i<=6;i++){
      const x=sign*(4.14+i*4.29);
      box(0xf3ecdf,x,9.94,2.66,.46,19.68,.51,'limestone');
      box(0x9d988c,x,.31,2.66,.52,.43,.57);
      collide(x,9.94,2.66,.46,19.68,.51);
    }
    for(let level=1;level<=5;level++){
      const y=level*3.92;
      box(0xe3d9c7,center,y,.98,26.26,.36,3.62,'limestone');
      box(0xf5efe2,center,y,2.87,26.26,.54,.31,'limestone');
      box(0x55493e,center,y-.213,2.658,26.2,.056,.075,'metal');
      collide(center,y,1.54,26.26,.36,2.97);
      for(let i=0;i<6;i++){
        const x=sign*(6.285+i*4.29);
        box(0xffecce,x,y-.19,1.41,.52,.055,.24,'lamp');
        if(level===5)continue;
        for(let k=0;k<6;k++)box(iron,x,y+.37+k*.179,2.708,3.87,k===5?.052:.019,.048,'metal',k<5);
        for(let k=-1;k<=1;k++)box(iron,x+k*1.22,y+.747,2.704,.049,1.02,.052,'metal');
      }
    }
    box(0xf3ecde,center,19.96,1.47,26.73,.28,3.76,'limestone');
    box(zinc,center,20.13,3.34,26.74,.095,.107,'metal');
    box(0x896d5d,sign*13.4,.062,7.94,18.3,.097,5.7,'brick');
    for(const off of [-2.85,2.85])box(0xb4ab9c,sign*13.4,.076,7.94+off,18.53,.13,.17);
    const seats=sign<0?[6.8,11.43,16.06]:[7.45,13.44,19.43];
    seats.forEach((u,i)=>parasol(ctx,sign*u,7.98,.114,i===1?0x623243:0x872942));
    if(sign<0){
      for(const d of [-1,1]){
        box(iron,-19.48,.15,8.42+d*1.01,2.16,.106,.12,'metal');
        box(iron,-19.48+d*1.01,.15,8.42,.12,.106,1.93,'metal');
      }
    }
  }
}

function dining(ctx){
  const {box,tube,collide,add}=ctx;
  northFront(ctx,!phone);
  const red=0xc25738;
  box(0xd4c9b6,-4,.147,9.5,42,.036,18,'slab');
  box(0x977e67,-4,.152,17.1,42,.041,1.6,'pavers');
  for(const x of [-24.05,-16.52,11.52,14.95]){
    // The shop-side columns sit against the glass, clear of the lower run.
    const v=x>0?.48:2.2;
    tube(red,[x,.16,v],[x,10.26,v],.31,32,'clay');
    tube(iron,[x,.15,v],[x,.4,v],.36,28);
    collide(x,5.2,v,.58,10.12,.58);
  }
  box(cream,-4.55,10.47,2.18,40.05,.57,.47,'limestone');
  box(0xb3b8b9,-4.55,10.8,2.22,40.14,.083,.64,'metal');
  for(let j=0;j<=16;j++){
    const x=-24.14+j*2.451;
    box(0xebebe3,x,10.41,-1.21,.355,.49,6.42,'limestone');
    box(0x766354,x,10.15,1.71,.305,.048,.59,'metal',true);
    if(j%2===0)box(0xffe7bb,x,10.09,1.65,.243,.066,.35,'lamp');
  }
  // A terracotta end screen, with the rows of metal panel clips inset.
  box(red,-27.81,5.33,-2.03,6.45,10.32,2.47,'clay');
  collide(-27.81,5.33,-2.03,6.45,10.32,2.47);
  for(let i=-2;i<=2;i++)box(0x823c2f,-27.81+i*1.288,5.34,-.781,.019,10.23,.028,'metal',true);
  for(let i=1;i<8;i++)box(0x873d2c,-27.81,.18+i*1.284,-.781,6.44,.018,.027,'metal',true);
  if(phone)for(const x of [3.8,11.2]){
    for(let i=0;i<9;i++){
      const cx=x+i*.6;
      for(const dz of [-.4,.4])tube(iron,[cx,.17,11+dz],[cx,.79,11+dz],.026,8);
      tube(zinc,[cx,.79,10.6],[cx,.79,11.4],.032,10);
    }
    collide(x+2.4,.45,11,4.85,.64,.85);
    for(const i of [0,2,5,7]){
      const cx=x+i*.6+.12;
      for(const z of [10.79,11.87]){
        const tire=new T.TorusGeometry(.322,.024,6,32).rotateY(Math.PI/2);
        add(tire.translate(cx,.5,z),0x252c32,'paint');
        for(let k=0;k<7;k++){
          const a=k*Math.PI/7,y=.313*Math.cos(a),d=.313*Math.sin(a);
          tube(zinc,[cx,.5-y,z-d],[cx,.5+y,z+d],.005,4,'metal',true);
        }
      }
      const frame=[0x427e89,0xe3ab2f,0x992f2a,0x526889][i%4];
      const profile=[[.5,10.79],[1,10.98],[.43,11.36],[.91,11.48],[.5,11.87],[.43,11.36],[.91,11.48],[1,10.98],[1.13,10.96]];
      for(let j=1;j<profile.length;j++)tube(frame,[cx,...profile[j-1]],[cx,...profile[j]],.025,7,'paint');
      tube(iron,[cx-.24,1.14,10.96],[cx+.24,1.14,10.96],.02);
      box(0x4b342f,cx,.958,11.49,.195,.073,.27,'paint',false,.026);
    }
  }
}

function library({box,tube}){
  libraryDetails(box);
  for(const side of [-1,1]){
    const x=side*60.4;
    box(0xd5d5cd,x,29.74,41.9,13.54,.304,16.85,'ivory');
    box(0x595347,x,29.92,41.9,13.69,.088,16.97,'metal');
    box(0xe0e1d8,x,30.07,41.9,13.8,.209,17.1,'ivory');
    for(let j=-5;j<=5;j++){
      box(0x7a776c,x+j*1.07,29.52,49.43,.128,.172,1.66,'metal');
      tube(0xaaa494,[x+j*1.07,28.88,48.72],[x+j*1.07,29.53,50.016],.072,8);
      if(j%2===0)box(0xffecb5,x+j*1.07,29.41,49.86,.165,.046,.19,'lamp');
    }
    for(const edge of [-1,1]){
      const u=x+edge*2.575;
      box(0xe0dfd9,u,15.07,48.782,4.135,28.71,.09,'ivory');
      for(let i=1;i<9;i++)box(0x9c9b94,u,.72+i*3.19,48.841,4.14,.024,.043,'metal');
      box(0x5a615f,x+edge*.437,15.42,48.52,.106,28.08,.31,'metal');
    }
    box(0x283a43,x,15.03,48.427,.81,28.7,.21,'metal');
    for(let i=0;i<23;i++)box(zinc,x,1.1+i*1.25,48.559,.79,.057,.115,'metal');
  }
  for(let j=-34;j<=34;j++){
    box(0xb3ab92,j*1.54,24.87,49.11,.107,.143,2.735,'metal');
    if(j%3===0)box(0xffecc2,j*1.54,24.777,49.97,.185,.05,.286,'lamp');
  }
}

function mechanics({box,tube,collide,add}){
  box(0xba9e7d,0,.065,6.34,32,.058,2.55,'pavers');
  for(const side of [-1,1]){
    for(const u of [6.15,10.93,15.74]){
      const x=side*u,z=6.28;
      for(const d of [-1,1]){
        for(let i=-3;i<=3;i++){
          box(0x8d4833,x+i*.156,.452,z+d*.501,.144,.704,.056);
          box(0x794131,x+d*.51,.452,z+i*.15,.064,.704,.135);
        }
        box(0x6f3728,x,.785,z+d*.551,1.208,.089,.108);
        box(0x6f3728,x+d*.551,.785,z,.108,.089,1.208);
      }
      box(0x372c22,x,.681,z,.99,.084,.99);
      tube(0x624228,[x,.63,z],[x,1.55,z],.048,9,'paint');
      for(let i=0;i<24;i++){
        const y=i/12-1,r=Math.sqrt(1-y*y)*.427;
        const crown=new T.IcosahedronGeometry(.255+.048*Math.sin(i*2.7),1);
        crown.translate(x+r*Math.cos(i*2.4),1.505+y*.44,z+r*Math.sin(i*2.4));
        add(crown,[0x3a5826,0x336335,0x465c22,0x597335][i%4]);
      }
      for(let i=0;i<432;i++){
        const y=i/216-1,r=Math.sqrt(1-y*y)*(.645+.044*Math.sin(i*3.612));
        const leaf=new T.IcosahedronGeometry(1,0).scale(.043,.106,.031);
        leaf.rotateZ(i*1.24).rotateY(i*2.4);
        leaf.translate(x+r*Math.cos(i*2.4),1.505+y*.689,z+r*Math.sin(i*2.4));
        add(leaf,[0x42662a,0x34714b,0x53742d,0x789340][i%4],'paint',true);
      }
      collide(x,.59,z,1.12,1.14,1.12);
    }
  }
}
