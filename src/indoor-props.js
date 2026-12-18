import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const pi=Math.PI,V=(...p)=>new T.Vector3(...p);
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o;
}
function mesh(parent,geo,col,x,y,z){
  const m=new T.Mesh(geo,col.isMaterial?col:new T.MeshStandardMaterial({color:col}));
  parent.add(m);m.position.set(x,y,z);return m;
}
function box(p,c,x,y,z,w,h,d,r=.002){
  return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z);
}
function disk(p,c,y,rt,rb,h){
  return mesh(p,new T.CylinderGeometry(rt,rb,h,48),c,0,y,0);
}
function canvas(w,h,lit=false){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const Material=lit?T.MeshBasicMaterial:T.MeshStandardMaterial;
  return {ctx:el.getContext('2d'),mat:new Material({map,side:T.DoubleSide})};
}
function plane(p,c,x,y,z,w,d){
  const o=mesh(p,new T.PlaneGeometry(w,d),c,x,y,z);o.rotation.x=-pi/2;return o;
}
function contact(p,x,y,z,w,d){
  const {ctx,mat}=canvas(64,64,true),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#381d14aa');g.addColorStop(.64,'#31190755');g.addColorStop(1,'#31190700');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  mat.transparent=true;mat.depthWrite=false;
  plane(p,mat,x,y,z,w,d);
}
function page(index,notes){
  const {ctx:c,mat}=canvas(512,640);
  c.fillStyle='#fff8e6';c.fillRect(0,0,512,640);
  c.strokeStyle='#cad6d4';c.lineWidth=2;
  for(let y=122;y<620;y+=39){c.beginPath();c.moveTo(37,y);c.lineTo(477,y);c.stroke()}
  c.fillStyle='#c47145';c.font='bold 22px sans-serif';c.fillText('JX   /   0'+(index+1),39,45);
  c.fillStyle='#234448';c.font='bold 31px serif';
  if(!notes){
    const [question,formula,lines]=[
      ['练习  ·  等价无穷小','lim    (1 − cos x) / x²',['1 − cos x  =  2 sin²(x / 2)','令  u = x / 2','原式  =  ½ (sin u / u)²','极限为  1 / 2']],
      ['练习  ·  真空中的光波','λ = 600 nm，求频率 ν',['c  ≈  3 × 10⁸ m/s','λ  =  6 × 10⁻⁷ m','ν  =  c / λ','   ≈  5 × 10¹⁴ Hz']],
      ['练习  ·  求向量夹角','a = (1, 1)，b = (1, 0)',['a · b  =  1','|a| = √2， |b| = 1','cos θ  =  1 / √2','θ  =  π / 4']],
      ['练习  ·  过去完成时','By the time I arrived,',['the class had already','begun.','had + past participle','begin / began / begun']]
    ][index];
    c.fillText(question,38,98);
    c.font='italic 29px Georgia, serif';c.fillText(formula,50,173);
    if(!index){c.font='16px Georgia';c.fillText('x → 0',46,193)}
    c.fillStyle='#ba603f';c.font='bold 22px serif';c.fillText('思路',46,274);
    c.fillStyle='#306963';c.font='25px serif';
    c.fillText(['用半角公式，再换元。','先将波长换算成米。','由点积求夹角的余弦值。','先发生的事用过去完成时。'][index],46,340);
    c.fillStyle='#ba603f';c.font='bold 22px serif';c.fillText('解答',46,413);
    return {mat,c,lines};
  }
  if(index===3){
    c.fillText('英语 · Past perfect',38,98);c.font='italic 28px Georgia';
    for(const [i,line] of ['8 / 31     J1-211','had + past participle','1. Class started.','2. I arrived.','past                     now'].entries())c.fillText(line,46,166+i*72);
    c.strokeStyle='#307664';c.lineWidth=4;c.beginPath();c.moveTo(52,490);c.lineTo(447,490);c.stroke();
    for(const x of [130,235]){c.beginPath();c.arc(x,490,8,0,2*pi);c.fill()}
    return {mat,c};
  }
  c.fillText(['微积分 · 极限','电磁学 · 波动','线性代数 · 向量'][index],38,98);
  c.font='italic 28px Georgia, serif';
  c.fillText(['lim    sin x / x  =  1','c  =  λ ν','a · b  =  |a| |b| cos θ'][index],50,154);
  if(index===0){c.font='16px Georgia';c.fillText('x → 0',46,174)}
  c.lineWidth=4;c.strokeStyle='#328078';c.beginPath();
  for(let j=0;j<=372;j++){
    const x=(j-186)/36;
    c.lineTo(64+j,302-[(x?Math.sin(x)/x:1),Math.cos(x*2),x/5][index]*80);
  }
  c.stroke();c.strokeStyle='#364656';c.lineWidth=2;
  c.beginPath();c.moveTo(48,302);c.lineTo(463,302);c.moveTo(250,197);c.lineTo(250,401);c.stroke();
  {
    c.fillStyle='#375366';c.font='italic 26px Georgia, serif';
    c.fillText(['sin x  ≈  x − x³ / 6','E = h ν','|a + b| ≤ |a| + |b|'][index],55,461);
    c.fillStyle='#db8958';c.fillRect(44,473,284,4);
  }
  return {mat,c};
}
export function notebook(parent){
  const root=group(parent,0,.78,-.495),gold=0xdcb066;
  contact(root,0,.0003,0,.571,.39);
  box(root,0x23505a,0,.004,0,.425,.008,.283,.004);
  const pages=[0,1,2,3].map(i=>[page(i,true),page(i,false)]);
  for(const d of [-1,1])box(root,0xfff3d6,d*.102,.011,0,.202,.009,.267);
  for(let i=0;i<3;i++)box(root,[gold,0xcc6740,0x61998d][i],.207,.012,-.091+i*.049,.026,.002,.034);
  const left=plane(root,pages[0][0].mat,-.102,.016,0,.202,.266);
  const right=plane(root,pages[0][1].mat,.102,.016,0,.202,.266);
  const turn=group(root,0,.017,0),leaf=plane(turn,pages[0][1].mat,.101,0,0,.202,.266);
  const back=plane(turn,pages[0][0].mat,.101,-.0001,0,.202,.266);
  back.scale.x=-1;
  turn.visible=false;
  const nib=group(parent);
  disk(nib,gold,.009,.005,.0008,.018);
  disk(nib,0x113544,.078,.0058,.0058,.123);
  disk(nib,gold,.112,.0061,.0061,.004);disk(nib,gold,.141,.005,.005,.005);
  box(nib,gold,0,.118,.006,.003,.039,.002);
  nib.rotation.set(.44,0,-.47);
  const curl=new T.MeshStandardMaterial({color:0x9b825b,metalness:.4});
  for(let i=0;i<13;i++){
    mesh(root,new T.TorusGeometry(.008,.0014,5,15),curl,0,.015,-.115+i*.019);
  }
  let last=-1,stroke=-1;
  function write(index,progress,flip){
    const i=index%4,next=(i+1)%4;
    if(last!==index||progress===0&&stroke>0){
      last=index;stroke=-1;
      const {c}=pages[i][1];c.fillStyle='#fff8e6';c.fillRect(34,422,449,207);
      c.lineWidth=2;c.strokeStyle='#cad6d4';
      for(let y=434;y<620;y+=39){c.beginPath();c.moveTo(37,y);c.lineTo(477,y);c.stroke()}

    }
    const {c,mat,lines}=pages[i][1];
    const end=Math.floor(Math.min(.9999,progress)*600),line=Math.floor(end/150);
    c.font='italic 28px Georgia, "Kaiti SC", serif';c.fillStyle='#204262';
    if(end>stroke){
      // Reveal each line under the pen. Reserve the end of a row for
      // lifting the nib and returning the wrist to the next baseline.
      for(let j=Math.floor((stroke+1)/150);j<=line;j++){
        const width=c.measureText(lines[j]).width+15;
        const reveal=T.MathUtils.clamp((end-j*150)/131,0,1);
        c.save();c.beginPath();c.rect(46,438+39*j,width*reveal,36);c.clip();
        c.fillStyle='#fff8e6';c.fillRect(46,438+39*j,width,36);
        c.fillStyle='#204262';c.fillText(lines[j],50,465+j*39);c.restore();
      }
      mat.map.needsUpdate=true;stroke=end;
    }
    left.material=pages[i][0].mat;right.material=flip>0?pages[next][1].mat:mat;
    turn.visible=flip>0;turn.rotation.z=pi*flip;
    leaf.visible=flip<.5;back.visible=!leaf.visible;
    leaf.material=mat;back.material=pages[next][0].mat;
    const x=48+(c.measureText(lines[line]).width+9)*Math.min(end%150/131,1);
    const y=458+39*line-8*Math.sin(end*.91)-4*Math.sin(end*.61);
    const reset=line===3?0:T.MathUtils.smoothstep(end%150,131,149);
    return V(T.MathUtils.lerp(x,48,reset)*.202/512,.797+.02*Math.sin(pi*reset),
      -.628+T.MathUtils.lerp(y,458+39*(line+1),reset)*.266/640);
  }
  return {nib,write};
}

export function mealTray(parent){
  const tray=group(parent,0,.762,-.62);
  box(tray,0x879998,0,.015,0,.506,.03,.318,.014);
  const rice=group(tray),soup=group(tray),toppings=[],noodles=group(soup),dumplings=group(soup);
  for(const d of [-1,1])box(tray,0x603c2b,0,.039,.14+d*.005,.261,.006,.006);
  disk(soup,0xe9e7dd,.087,.147,.083,.113);disk(soup,0xa46431,.143,.135,.131,.008);
  for(let j=0;j<12;j++){
    const a=j*2.4,r=.098*Math.sqrt(j/12),x=Math.sin(a)*r,z=Math.cos(a)*r;
    const ring=mesh(noodles,new T.TorusGeometry(.033,.004,5,16),0xf7dd95,x,.15+.002*(j%4),z);ring.rotation.x=pi/2+j*.014;
    if(j%3===0)box(noodles,0x873b24,x,.157,z,.049,.02,.031,.006).rotation.y=a;
    if(j%2===0)mesh(dumplings,new T.SphereGeometry(.032,10,7),0xffe4b1,x,.153,z).scale.y=.64;
    box(soup,0x517734,x,.171,z,.009,.009,.014).rotation.y=a;
  }
  for(const d of [-1,1]){
    const plate=group(rice,d*.114,.028,0);
    disk(plate,0xf0eee4,.031,.114,.077,.064);
    for(let n=0;n<22;n++){
      const r=.079*Math.sqrt(n/22),c=d<0?0xfff6dc:[0x649747,0xca5224,0xe3a040,0xb76227][n%4];
      const bit=mesh(plate,new T.SphereGeometry(.029,7,5),c,r*Math.cos(n*2.4),.082-r*.22,r*Math.sin(n*2.4));
      bit.scale.y=.68;
      if(d>0)toppings.push(bit);
    }
  }
  const colours={'鸡排饭':[0xc77632,0xd39437,0xf2a645],'番茄炒蛋':[0xc74328,0xf8cb4a,0xeb6432],'时蔬饭':[0x56852f,0xe3d68a,0x91a937],'红烧肉饭':[0x7e2b19,0xa8421c,0x593121]};
  return meal=>{
    tray.visible=!!meal;soup.visible=meal==='牛肉面'||meal==='小馄饨';rice.visible=!soup.visible;
    noodles.visible=meal==='牛肉面';dumplings.visible=!noodles.visible;
    if(colours[meal])toppings.forEach((bit,j)=>bit.material.color.set(colours[meal][j%3]));
  };
}
export function ceramic(parent,standing,tea=false){
  const y=standing?1.072:.758;
  const home=V(.097,y+.014,-.485),saucer=group(parent,home.x,y,home.z);
  contact(saucer,0,.0007,0,.272,.264);
  const china=new T.MeshStandardMaterial({color:0xf9efdc,roughness:.26});
  const green=new T.MeshStandardMaterial({color:0x19645f,roughness:.25});
  const trim=new T.MeshStandardMaterial({color:0xe5ab56,roughness:.31,metalness:.35});
  disk(saucer,china,.008,.092,.066,.013);
  disk(saucer,trim,.012,.093,.092,.002);
  const cup=group(parent);
  const pts=[[0,0],[.031,0],[.039,.004],[.045,.019],[.052,.088],[.052,.099],[.049,.101],[.047,.099],[.044,.021],[0,.021]];
  mesh(cup,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),48),green,0,0,0);
  const handle=mesh(cup,new T.TorusGeometry(.032,.006,9,32),green,.055,.055,0);
  handle.scale.x=.87;
  for(const [y,r] of [[.097,.052],[.013,.0425]]){
    const band=mesh(cup,new T.TorusGeometry(r,.00155,6,48),trim,0,y,0);band.rotation.x=pi/2;
  }
  for(const sign of [-1,1]){
    const badge=mesh(cup,new T.TorusGeometry(.016,.0015,6,32),trim,0,.054,sign*.0486);
    badge.rotation.x=-sign*.094;
    for(let j=-1;j<=1;j++)box(cup,trim,j*.006,.053,sign*.049,.0027,.019-.006*Math.abs(j),.002);
  }
  const foam=group(cup,0,.092,0);
  disk(foam,tea?0xbb8e31:0x86431f,0,.046,.046,.002);
  if(!tea)for(let j=0;j<5;j++)for(const d of [-1,1]){
    const leaf=mesh(foam,new T.SphereGeometry(.01,12,8),china,d*(.01-j*.0016),.001,-.017+j*.009);
    leaf.scale.set(1.42-.19*j,.093,.361);leaf.rotation.y=-d*.48;
  }
  const wisps=[];
  for(let i=0;i<3;i++){
    const path=new T.CatmullRomCurve3(Array.from({length:9},(_,j)=>V(.007*Math.sin(j*.82+i),j*.015,.005*Math.cos(j*.88))));
    const w=mesh(foam,new T.TubeGeometry(path,24,.0018,4),new T.MeshBasicMaterial({transparent:true,depthWrite:false}),0,0,0);
    wisps.push(w);
  }
  return {home,cup,steam(t,tilt){
    foam.rotation.x=-tilt*.31;foam.position.y=.092-.024*tilt;
    wisps.forEach((w,i)=>{
      const a=(t*.68+i*.333)%1;
      w.position.set((i-1)*.017,.006+.066*a,.012*Math.cos(i*4));w.rotation.y=t*1.4+i;
      w.material.opacity=.235*Math.sin(a*pi)*(1-tilt);
    });
  }};
}

export function laptop(parent){
  const root=group(parent,-.108,.78,-.612),body=0x414c55;
  root.rotation.y=.18;
  contact(root,0,.0005,0,.58,.375);
  box(root,body,0,.007,0,.353,.014,.23,.006);
  box(root,0x687682,0,.014,.062,.122,.002,.077);
  const {mat:keyboard,ctx:k}=canvas(512,184);
  k.fillStyle='#516068';k.fillRect(0,0,512,184);k.fillStyle='#111a25';
  for(let i=0;i<5;i++)for(let j=0;j<14;j++)k.fillRect(4+j*36,4+i*36,33,32);
  plane(root,keyboard,0,.0145,-.042,.324,.119);
  const lid=group(root,0,.009,-.11);lid.rotation.x=-.25;
  box(lid,body,0,.117,0,.353,.229,.012,.006);
  const {ctx:c,mat}=canvas(640,396,true);
  mesh(lid,new T.PlaneGeometry(.334,.207),mat,0,.118,.0062);
  let previous;
  return (stage,route,role,side)=>{
    root.position.x=-.096*side;root.rotation.y=side*.51;
    const key=[stage,route,role].join();
    if(key===previous)return;
    previous=key;
    c.fillStyle='#143c40';c.fillRect(0,0,640,396);c.fillStyle='#edc281';c.font='bold 20px sans-serif';
    c.fillText('JIANXIONG    /    CAMPUS WALK',40,52);
    c.font='bold 46px serif';c.fillStyle='#fff2ce';c.fillText('新生校园漫步',40,120);
    c.fillStyle='#84aca4';c.fillRect(87,227,465,4);
    for(const [i,title] of [route||'集合点','李文正图书馆','健雄书院'].entries()){
      c.fillStyle='#ffcc81';c.beginPath();c.arc(88+i*232,229,11,0,pi*2);c.fill();
      c.fillStyle='#e9f5f0';c.textAlign='center';c.font='bold 24px sans-serif';c.fillText(title,88+i*232,283);
    }
    c.textAlign='left';c.fillStyle='#ffa76b';c.font='bold 24px sans-serif';
    c.fillText(role?'分工已确认    /    '+role:['01    选定集合地点','02    安排小组分工'][stage],40,359);
    mat.map.needsUpdate=true;
  };
}

// A pocket guide with three two-page landscape illustrations.
export const chapters=['九龙湖的晨雾','图书馆前的午后','桃园的灯火'];
function panorama(index){
  const {ctx:c,mat}=canvas(1024,680);
  const light=['#ffdd9d','#f8ebbb','#ffad61'][index];
  const shades=[['#7aacae','#a2c0af','#417f7a','#24494c'],['#88babb','#c59769','#794838','#234e47'],['#4e6686','#66566d','#453c59','#252f43']][index];
  const rect=(col,...p)=>{c.fillStyle=col;c.fillRect(...p)};
  const sun=(col,x,y,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()};
  const bg=c.createLinearGradient(0,0,0,490);
  bg.addColorStop(0,shades[0]);bg.addColorStop(1,light);
  rect(bg,0,0,1024,680);sun(light,773,198,79);
  for(let j=0;j<32;j++)sun(shades[1],34*j,427+41*Math.cos(j*.37),57+24*Math.cos(j*3));
  if(index===0){
    rect(shades[2],0,405,1024,275);
    for(let j=0;j<67;j++)rect(j%3?shades[0]:light,529+272*Math.cos(j*43),414+j*3.4,106,3);
    for(let j=0;j<8;j++)rect(shades[3],j*141,373,14,60);
    rect(shades[3],0,366,1024,13);
  }else{
    for(let j=0;j<3;j++){
      const x=56+j*319,h=(j===1?156:258)-index*13;
      rect(shades[2],x,h,301,532-h);rect(shades[3],x-8,h-12,317,14);
      for(let k=0;k<7;k++)for(let row=h+33;row<491;row+=69)rect((k+j)%3?light:shades[1],x+16+40*k,row,27,40);
    }
  }
  for(const d of [1,-1])for(let j=0;j<4;j++){
    const x=512+d*(337+67*j),y=414-31*j;
    rect(shades[3],x-6,y,11,189);sun(shades[3],x,y,51+j*14);
  }
  rect('#fff3cf',0,542,1024,138);
  c.fillStyle=shades[3];c.font='bold 43px serif';c.textAlign='center';c.fillText(chapters[index],315,628);
  c.font='bold 27px sans-serif';c.fillText('SEU    /    0'+(index+1),697,625);
  return mat;
}
export function guide(parent){
  const root=group(parent),maps=chapters.map((_,i)=>panorama(i));
  const spine=group(root);
  function sheet(p,d,offset){
    const o=plane(p,maps[0],d*.082,offset,0,.164,.224);
    const uv=o.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+(d===1?1:0))*.5);
    return o;
  }
  const sides=[-1,1].map(d=>{
    const half=group(root);half.rotation.z=d*.146;
    box(half,0x204d52,d*.084,-.016,0,.169,.006,.238);
    box(half,0xf7e8c6,d*.082,-.007,0,.164,.012,.224);
    for(const z of [-.103,.103])box(half,0xdeac68,d*.083,-.0195,z,.143,.001,.002);
    for(let i=-2;i<=2;i++)box(half,0xecc480,d*.088+i*.014,-.0195,0,.006,.001,.073-Math.abs(i)*.016);
    return sheet(half,d,0);
  });
  const flip=sheet(spine,1,.0007),back=sheet(spine,-1,0);
  back.position.x=.082;back.scale.x=-1;
  return (i,amount,t)=>{
    root.position.set(0,.849+.009*Math.sin(t*1.84),-.345);
    root.rotation.x=.77+.036*Math.sin(t*1.12);root.rotation.z=.016*Math.sin(t);
    sides[0].material=maps[i];sides[1].material=maps[(i+(amount>0?1:0))%maps.length];
    flip.visible=amount>0&&amount<.5;flip.material=maps[i];
    back.visible=amount>=.5;back.material=maps[(i+1)%maps.length];
    spine.rotation.z=.146+(pi-.292)*amount;
    return root.position.y;
  };
}
