import * as T from 'three';
import {panelTexture,pieces,label} from './art.js';
import {rushPoint,rushLength,laneWidth,plazaBlend,fountainD} from './rush-route.js';


const {PI,sin,cos}=Math;
function asphalt(){
  const map=panelTexture(1024,1024,(ctx,w,h)=>{
    let seed=9876;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const img=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/w,v=y/h,t=PI*2;
      const grit=48*(rand()+rand()-1)+7*cos(u*t*23+sin(v*t))+
        4*sin(v*t*2+cos(u*8))+(u<.053||u>.947?-13:0);
      const i=(x+w*y)*4;
      img.data[i]=85+grit;img.data[i+1]=96+grit;img.data[i+2]=104+grit;img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    const dash=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x-w*.5,y,w,h)};
    for(const s of [-1,1]){
      dash(512+477*s,0,54,h,'#1736389c');dash(512+452*s,0,11,h,'#ffc963');
      dash(512+472*s,0,3,h,'#fff0c7bb');
      dash(512+145*s,0,9,299,'#fffde5cf');dash(512+145*s,512,9,299,'#fffde5cf');
      for(let i=0;i<6;i++)dash(512+s*491,i*171,20,83,'#83ded02c');
      for(let i=0;i<19;i++)dash(512+s*(207+rand()*121),rand()*h,1+rand()*4,rand()*158,'#24293219');
    }
    for(let i=0;i<900;i++)dash(rand()*w,rand()*h,rand()*5,rand()*5,'#26323c33');
  });
  map.wrapT=T.RepeatWrapping;
  return map;
}
function ribbon(parent){
  const verts=[],uv=[],indices=[],width=3.96;
  const count=Math.ceil((rushLength+14)/1.2);
  for(let i=0;i<=count;i++){
    const d=i/count*(rushLength+14)-12;
    for(const u of [-1,1]){
      const p=rushPoint(d,u*width/laneWidth);
      verts.push(p.x,.273,p.z);uv.push(.5+u*.5,d/8.3);
    }
    const j=i*2;
    if(i<count&&plazaBlend(d)<.86)indices.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const road=new T.Mesh(geo,new T.MeshStandardMaterial({roughness:.94,map:asphalt()}));
  road.receiveShadow=true;road.name='早八 · 桃园至纪忠楼';parent.add(road);
}
function crossings(parent){
  const {add,solid}=pieces();
  const box=(d,l,h,w,y,z,color)=>{
    const p=rushPoint(d,l/laneWidth);
    add(new T.BoxGeometry(w,y,z).rotateY(p.yaw).translate(p.x,p.y+h,p.z),color);
  };
  for(const d of [163,232,278,541,1053]){
    for(let i=-6;i<=6;i++)box(d,.506*i,.008,.303,.008,2.8,0xd7d7c8);
    box(d-3.1,0,.009,6.6,.008,.14,0xe9e0cd);
  }
  // Keep the library paving visible through the bend. Small brass inlays
  // along the fan of the fountain guide the eye back to the promenade.
  for(let d=fountainD-78;d<fountainD+78;d+=1.54)for(const s of [-1,1]){
    box(d,s*3.51,.012,.116,.014,1.12,0xefbd59);
    if(Math.abs(d-fountainD)>32)box(d,s*1.12,.013,.062,.012,.76,0xffecd2);
  }
  for(let d=5;d<rushLength-14;d+=9){
    for(const s of [-1,1]){
      const finish=d>1110;
      if(finish||d>221&&d<286){
        box(d,s*3.72,.227,.107,.613,.1,0x1a4243);
        box(d,s*3.72,.542,.122,.105,.117,0xffbf4f);
      }
    }
  }
  for(const d of [1,rushLength-1.8])for(let i=0;i<18;i++)for(let j=0;j<3;j++)
    box(d+.38*j,(i-8.5)*.38,.016,.38,.009,.38,(i+j)%2?0xfff5d9:0x195953);
  solid(parent,'过街线与终点线');
}
function routeFlags(parent){
  const {add,solid}=pieces();
  const locations=[[14,'桃园'],[234,'教学区'],[285,'教学区'],[516,'图书馆'],[630,'图书馆'],[857,'图书馆'],[973,'纪忠楼'],[1111,'纪忠楼']];
  const mats=new Map();
  for(const [d,name] of locations){
    for(const s of [-1,1]){
      const q=rushPoint(d,1.76*s),a=q.yaw-s*.23;
      add(new T.CylinderGeometry(.026,.038,3.78,8).translate(q.x,q.y+1.89,q.z),0x26505a);
      add(new T.BoxGeometry(.31,.104,.33).rotateY(a).translate(q.x,q.y+.046,q.z),0x123035);
      const id=name+':'+s;
      if(!mats.has(id))mats.set(id,panelTexture(212,714,(g,w,h)=>{
        g.fillStyle=s>0?'#146253':'#e98931';g.fillRect(0,0,w,h);
        g.fillStyle='#ffdb76';g.fillRect(0,0,w,15);
        g.textAlign='center';g.fillStyle='#fef8df';g.font='bold italic 48px system-ui';
        g.fillText('08',106,84);g.font='bold 86px system-ui';
        for(let i=0;i<name.length;i++)g.fillText(name[i],106,253+i*116);
        g.strokeStyle='#fff2be';g.lineWidth=17;
        for(const y of [600,654]){g.beginPath();g.moveTo(52,y);g.lineTo(106,y-29);g.lineTo(160,y);g.stroke()}
      }));
      label(parent,.683,2.3,mats.get(id),q.x+s*.346*cos(a),q.y+2.6,q.z-s*.346*sin(a),a);
    }
  }
  solid(parent,'早八 · 路旗');
}
export function rushRoad(parent){
  ribbon(parent);crossings(parent);routeFlags(parent);
}
