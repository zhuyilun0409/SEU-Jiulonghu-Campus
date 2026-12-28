import {stands,height} from './light.js';
import * as T from 'three';
import {panelTexture,pieces} from '../party/art.js';

export const palettes=[
  {name:'落日橙',base:'#ff7635',edge:'#ac361e',trim:'#fff1c2',ink:'#882e18'},
  {name:'湖水青',base:'#12cdb4',edge:'#006873',trim:'#edffd7',ink:'#034353'},
  {name:'紫藤花',base:'#9b84ff',edge:'#53399a',trim:'#fff3d8',ink:'#362572'}
];

function stamp(g,w,h,c){
  g.translate(w/2,h/2);g.scale(w/256,h/256);
  g.fillStyle=c.base;g.fillRect(-128,-128,256,256);
  const ring=(r,n,col)=>{g.strokeStyle=col;g.lineWidth=n;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()};
  ring(113,16,c.trim);ring(99,4,c.ink);ring(69,2,c.trim);
  g.fillStyle=c.trim;
  for(let i=0;i<12;i++){
    g.rotate(Math.PI/6);
    g.beginPath();g.moveTo(0,76);g.lineTo(10,86);g.lineTo(2,92);g.lineTo(-11,84);g.closePath();g.fill();
  }
  g.beginPath();g.moveTo(-56,-30);g.quadraticCurveTo(-27,-36,1,-8);g.quadraticCurveTo(29,-42,58,-36);
  g.quadraticCurveTo(18,-13,0,14);g.quadraticCurveTo(-18,-12,-56,-30);g.fill();
  g.strokeStyle=c.ink;g.lineWidth=6;g.lineCap='round';
  for(let i=0;i<2;i++){
    g.beginPath();g.moveTo(-44+i*10,18+i*15);g.bezierCurveTo(-5,4+i*15,-9,39+i*15,44-i*10,15+i*15);g.stroke();
  }
}
export function flyingDisc(parent,skin=0,lite=false){
  const p=palettes[skin]||palettes[0];
  const item=new T.Group();
  const body=new T.Mesh(new T.LatheGeometry([[.001,.014],[.078,.014],[.126,.012],[.138,.009],
    [.143,.002],[.141,-.009],[.136,-.016],[.131,-.012],[.129,.002],[.001,.007]].map(([x,y])=>new T.Vector2(x,y)),lite?24:48),
    new T.MeshStandardMaterial({color:p.base,side:T.DoubleSide,roughness:.33,metalness:.04,emissive:p.edge,emissiveIntensity:.22}));
  item.add(body);
  if(!lite){
    const top=new T.Mesh(new T.CircleGeometry(.132,48).rotateX(-Math.PI/2),
      new T.MeshStandardMaterial({map:panelTexture(256,256,(ctx,w,h)=>stamp(ctx,w,h,p)),
        roughness:.37,emissive:p.base,emissiveIntensity:.12}));
    top.position.y=.0148;item.add(top);
    const rim=new T.Mesh(new T.TorusGeometry(.141,.0027,5,48).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color:p.trim}));
    item.add(rim);
  }
  item.name='草坪飞盘 · '+p.name;parent.add(item);return item;
}
export function disposeTree(root){
  const resources=new Set();
  root.removeFromParent();
  root.traverse(item=>{
    if(item.geometry)resources.add(item.geometry);
    if(item.material){
      for(const m of Array.isArray(item.material)?item.material:[item.material]){
        if(m.map)resources.add(m.map);resources.add(m);
      }
    }
    if(item.isInstancedMesh)item.dispose();
  });
  resources.forEach(item=>item.dispose());
}

// Shared material and merged static shapes. No text decals are placed
// beside the campus sign. Ribbons and cones mark the play area instead.
export function pitch(root){
  const mesh=pieces(),blue=0x12798b,copper=0xec7143,white=0xffedcc;
  for(const x of [-5.6,5.6]){
    for(let n=0;n<6;n++){
      const z=.18-n*4;
      const c=(n===0||n===5)?copper:blue;
      mesh.box(x,.035,z,.31,.026,.31,c);
      mesh.round(x,.134,z,.044,.115,.193,c,12);
      mesh.round(x,.129,z,.075,.089,.046,white,12);
    }
    for(const z of [-.4,-17.6]){
      mesh.round(x,.72,z,.016,.028,1.4,0x735939,8);
      mesh.round(x,1.43,z,.04,.041,.055,white,9);
      mesh.round(x,.57,z,.031,.032,.55,x>0?copper:blue,8);
    }
  }
  const matX=-7.6,z=-2;
  mesh.box(matX,.039,z,2.65,.023,1.83,white);
  for(let i=0;i<12;i++)for(let j=0;j<8;j++){
    const tint=i%2===0&&j%2===0?0xe6c69c:i%2?j%2?0xbd4835:0xee9267:0xee9267;
    mesh.box(matX+(i-5.5)*.213,.054,z+(j-3.5)*.219,.212,.009,.218,tint);
  }
  for(const s of [-1,1])for(let i=0;i<13;i++)mesh.box(matX+s*1.34,.048,z+(i-6)*.134,.087,.014,.055,white);
  mesh.box(matX-.64,.111,z-.17,.86,.089,.68,0xf2d890);
  mesh.box(matX-.63,.164,z-.17,.83,.017,.64,0xf4f2d5);
  mesh.box(matX+.7,.21,z+.21,.61,.32,.44,0x975b38);
  for(let i=0;i<5;i++)mesh.box(matX+.7,.106+i*.059,z+.21,.632,.024,.463,0xd69a53);
  mesh.box(matX+.7,.383,z+.21,.664,.062,.48,0xe3bd74);
  mesh.add(new T.TorusGeometry(.204,.021,5,14,Math.PI).translate(matX+.7,.407,z+.21),0x9d6440);
  for(let i=0;i<2;i++){
    mesh.round(matX+.33+i*.26,.216,z-.26,.082,.086,.33,i?blue:0xe6b564,12);
    mesh.round(matX+.33+i*.26,.395,z-.26,.083,.083,.052,white,12);
  }
  for(let i=0;i<6;i++)mesh.round(matX+.07,.073+.026*i,z+.27,.16,.158,.029,[copper,blue,white][i%3],24);
  const lamps=pieces();
  for(const [x,z] of stands){
    const left=x<0,dx=left?.071:-.071;
    mesh.round(x,.115,z,.148,.21,.19,0x495252,10);
    mesh.round(x,1.3,z,.042,.051,2.46,0x36414a,9);
    mesh.round(x,3.731,z,.028,.035,2.73,0x465359,8);
    mesh.round(x,.63,z,.059,.059,.213,copper,9);
    mesh.box(x,height,z,.136,.329,.621,0x343c47);
    lamps.box(x+dx,height-.035,z,.031,.24,.556,white);
    mesh.round(x,height-.198,z,.068,.06,.133,0x677170,9);
  }
  const glow=new T.Mesh(lamps.geometry(),new T.MeshBasicMaterial({color:0xfff1cc}));
  root.add(glow);
  const props=mesh.solid(root,'草坪 · 分区旗与野餐垫');
  props.castShadow=false;
  const flags=[];
  for(const x of [-5.6,5.6])for(const z of [-.4,-17.6])flags.push([x,z]);
  const count=12,pos=new Float32Array(flags.length*(count+1)*6);
  const colors=new Float32Array(pos.length),geom=new T.BufferGeometry(),idx=[];
  for(let k=0;k<flags.length;k++)for(let i=0;i<=count;i++){
    const b=(k*(count+1)+i)*2;
    const color=new T.Color(i===3||i===4?white:k<2?blue:copper);
    color.toArray(colors,b*3);color.toArray(colors,b*3+3);
    if(i<count)idx.push(b,b+1,b+2,b+2,b+1,b+3);
  }
  geom.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
  geom.setAttribute('color',new T.BufferAttribute(colors,3));geom.setIndex(idx);
  const flutter=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  flutter.frustumCulled=false;flutter.name='侧风旗';root.add(flutter);
  return (t,w=1,hour=14)=>{
    glow.visible=hour>=17.85||hour<6.45;
    for(let k=0;k<flags.length;k++){
      const [x,z]=flags[k];
      for(let i=0;i<=count;i++){
        const u=i/count,p=t*5.4+k*1.6-7*u;
        const b=(k*(count+1)+i)*6;
        pos[b]=pos[b+3]=x+Math.tanh(w*1.4)*u*.73;
        pos[b+1]=1.39-.13*u+Math.sin(p)*u*.047;
        pos[b+4]=pos[b+1]-.33*(1-u);
        pos[b+2]=pos[b+5]=z+.099*u*Math.sin(p+.2)-.41*u/(1+Math.abs(w));
      }
    }
    geom.attributes.position.needsUpdate=true;
  };
}
