import * as T from 'three';
import {paint,mesh,vec,pi,batch} from '../range/geometry.js';
import {disc} from './battle.js';
import {seeded,lake} from './lake.js';

const radius=8.12,tau=2*pi;
function mosaic(size){
  const rand=seeded(329);
  return paint(size,size,(c,w)=>{
    c.translate(w*.5,w*.5);c.scale(w/2000,w/2000);
    c.fillStyle='#202e42';c.fillRect(-1000,-1000,2000,2000);
    const ring=(r,col,s=1)=>{
      c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=s;c.stroke();
    };
    const repeat=(n,draw)=>{
      c.save();
      for(let i=0;i<n;i++){draw(i);c.rotate(tau/n)}
      c.restore();
    };
    function kite(y,length,breadth,tint,fill){
      c.beginPath();c.moveTo(0,y-length);c.lineTo(breadth,y);
      c.lineTo(0,y+length);c.lineTo(-breadth,y);c.closePath();
      c.strokeStyle=tint;c.lineWidth=1.7;
      if(fill){c.fillStyle=fill;c.fill()}c.stroke();
    }
    // Cut basalt slabs, beveled seams and speckles in the stone.
    for(let j=-5;j<=5;j++)for(let i=-6;i<=6;i++){
      const x=224*i+(j%2)*112,y=190*j-95;
      const g=c.createLinearGradient(x,y,x+223,y+189);
      g.addColorStop(0,['#394b63','#30445e','#354965'][Math.floor(rand()*3)]);g.addColorStop(1,'#223451');
      c.fillStyle=g;c.fillRect(x+1,y+1,222,188);
      c.fillStyle='#a0b7bc42';c.fillRect(x+1,y+1,222,2);
      c.strokeStyle='#0c1d36';c.lineWidth=2;c.strokeRect(x,y,224,190);
    }
    for(let i=0;i<85000;i++){
      const x=rand()*2000-1000,y=rand()*2000-1000;
      c.fillStyle=i%3===0?'#94bcc71f':'#030c211e';
      c.fillRect(x,y,1+rand()*5,rand()*2.5);
    }
    for(let j=0;j<56;j++){
      const x=rand()*2000-1000,y=rand()*2000-1000;
      const v=c.createRadialGradient(x,y,0,x,y,35+rand()*230);
      v.addColorStop(0,'#65839727');v.addColorStop(1,'#06183300');
      c.fillStyle=v;c.fillRect(x-274,y-274,548,548);
    }
    const bronze='#c59b65',gold='#ffdc9b',sea='#77bfd0',ink='#17314a',ice='#bef4fb';
    ring(932,'#122337',136);ring(932,'#304358',110);ring(945,ink,64);
    ring(293,ink,39);ring(314,bronze,4);ring(269,sea,3);ring(258,sea);
    for(const n of [82,91,183,235,287,298,319,454,461,716,739,843,859,875,903,918,967,985,995])
      ring(n,n%3?bronze:sea,n>830?3:1.6);
    ring(882,gold,6);ring(892,ice,5);
    repeat(256,i=>{
      c.fillStyle=i%8?'#90acb2':gold;
      c.fillRect(-1,884,2.5,i%8?12:26);
      if(i%4===0)kite(943,16,9,bronze,i%16?ink:gold);
      if(i%16===0){
        kite(818,53,24,bronze,ink);kite(818,28,12,sea,sea);
        c.fillStyle=bronze;c.fillRect(-1.4,745,2.8,36);
        c.fillStyle=sea;c.fillRect(-1,484,2,145);
      }
    });
    repeat(8,()=>{
      c.beginPath();c.moveTo(0,70);c.bezierCurveTo(-116,132,-31,178,0,245);
      c.bezierCurveTo(31,178,116,132,0,70);c.strokeStyle=bronze;c.lineWidth=3;c.stroke();
      kite(154,57,16,sea,ink);kite(154,30,8,sea,sea);
      kite(49,45,17,bronze,'#6c6256');
      kite(365,84,30,bronze,ink);kite(365,51,16,sea,ink);
      for(let k=0;k<3;k++){
        c.strokeStyle='#7298ad9b';c.lineWidth=3;c.beginPath();
        c.arc(0,0,520+k*14,pi*.42,pi*.58);c.stroke();
      }
    });
    repeat(64,()=>{kite(292,10,5,bronze);kite(728,10,4,bronze,bronze)});
    ring(37,sea,5);ring(13,gold,18);
  });
}
function flecks(scene){
  const count=240,rand=seeded(93),geo=new T.BufferGeometry();
  const a=new Float32Array(3*count);
  const pos=new T.BufferAttribute(a,3);geo.setAttribute('position',pos);
  const seed=Array.from({length:count},()=>[rand()*tau,8+rand()*13,rand()*5,rand()*3]);
  const mat=new T.PointsMaterial({size:.035,transparent:true,opacity:.8,color:0xffda8a,depthWrite:false,blending:T.AdditiveBlending});
  const dust=new T.Points(geo,mat);scene.add(dust);dust.frustumCulled=false;
  return t=>{
    for(let i=0;i<seed.length;i++){
      const [angle,r,h,s]=seed[i],a=angle+t*.009;
      pos.setXYZ(i,Math.sin(a)*r,h+.53*Math.sin(t*.78+s*2)+.26,Math.cos(a)*r);
    }
    pos.needsUpdate=true;
  };
}
export function platform(scene,low){
  const water=lake(scene),dust=flecks(scene);
  const map=mosaic(low?1024:2048);
  const floor=new T.MeshStandardMaterial({map,roughness:.56,metalness:.25});
  const ground=mesh(scene,new T.CircleGeometry(radius,144),floor);ground.rotation.x=-pi/2;
  const edge=mesh(scene,new T.CylinderGeometry(radius,radius-.12,.6,144),new T.MeshStandardMaterial({color:0x13213e}),0,-.31);
  const rim=mesh(scene,new T.TorusGeometry(disc,.013,6,156),new T.MeshBasicMaterial({color:0x9ce8ff}),0,.012);
  rim.rotation.x=pi/2;
  const emb=batch();
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    const pt=(r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
    emb.box(0xcfa874,...pt(7.9,.018),.112,.04,.22,.006,[0,a,0]);
    emb.box(0x0c2143,...pt(7.9,.043),.076,.019,.19,0,[0,a,0]);
    emb.ball(0xffd894,...pt(7.9,.068),.04,.032,.04);
  }
  emb.finish(scene,.45,.52);
  const key=new T.DirectionalLight(0xffe8db,1.82),back=new T.DirectionalLight(0x93ceff,2.24);
  key.position.set(-6,9,4);back.position.set(3,4,-7);
  scene.add(key,back,new T.HemisphereLight(0xe1eaff,0xb097b9,1.14));
  const lamps=[-1,1].map(d=>{
    const l=new T.PointLight(0x55dcff,9,8,1.8);l.position.copy(vec(5*d,2,-1));
    scene.add(l);return l;
  });
  return (t,colors)=>{
    water(t);dust(t);
    for(const [i,l] of lamps.entries()){
      l.color.set(colors[i]);l.intensity=10+2*Math.sin(t*2+i);
    }
    rim.material.color.set(0x87dbff).multiplyScalar(.97+.15*Math.sin(t*2.3));
  };
}
