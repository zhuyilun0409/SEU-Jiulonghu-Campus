import * as T from 'three';
import {relief} from './inscription.js';

export function frontLetters({group,light}){
  const enamel=new T.MeshStandardMaterial({color:0xd11732,vertexColors:true,roughness:.32,metalness:.26});
  enamel.onBeforeCompile=s=>{
    s.uniforms.enamelDay=light.day;
    s.fragmentShader='uniform float enamelDay;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.105+.51*(1.-enamelDay));
    `);
  };
  // The wide lettering on the projecting screen and the close-set characters
  // on the side plaque share the same measured outlines.
  const mesh=relief(group,'taobeiFront','桃园北食堂 · 外廊题字',2.42,7.62,4.978,1.68,.139,.009,enamel);
  const a=mesh.geometry.attributes.normal,tints=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){
    const n=a.getZ(i);
    const tint=n>.96?[1,1,1]:n>.3?[1.34,2.18,1.86]:[.36,.51,.49];
    tints.set(tint,3*i);
  }
  mesh.geometry.setAttribute('color',new T.BufferAttribute(tints,3));
}

// One small atlas, one draw for the floor numbers on the transoms and the
// turn at the head of the stairs. The arrows follow the actual door normals.
export function wayfinding({group,box}){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  c.fillStyle='#193b42';c.fillRect(0,0,1024,512);c.fillStyle='#ffe4ae';
  function level(f,x,y,w){
    c.font='600 '+w+'px "Helvetica Neue", Arial, sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(f+'F',x,y);
  }
  level(1,161,126,191);level(2,498,126,191);level(2,173,387,175);
  c.lineWidth=3;c.strokeStyle='#c1a66b';c.strokeRect(13,270,998,227);
  c.fillRect(346,309,3,148);
  c.fillStyle='#f7f3e4';
  const path=d=>c.fill(new Path2D(d));
  // Fork, spoon, turn right (end wall), stairs up to the left (street).
  path('M472 318v52q0 19 16 22v57h13v-57q16-3 16-22v-52h-8v44h-9v-44h-10v44h-9v-44z');
  c.beginPath();c.ellipse(568,355,24,38,0,0,Math.PI*2);c.fill();c.fillRect(561,377,14,72);
  path('M697 372H900L851 323H886L947 384L886 445H851L900 396H697Z');
  path('M704 67H878V90H744L894 223H852L729 112V196H704Z');
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const positions=[],uvs=[],index=[];
  const tile=(x,y,z,w,h,angle,l,t,r,b)=>{
    const start=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(x+w*(u-.5)*Math.cos(angle),y+h*(v-.5),z-w*(u-.5)*Math.sin(angle));
      uvs.push((u?r:l)/1024,1-(v?t:b)/512);
    }
    index.push(start,start+1,start+2,start,start+2,start+3);
  };
  tile(-19.71,3.368,-3.497,.483,.279,0,2,3,328,252);
  tile(-4.56,7.764,.466,.483,.279,0,337,3,663,252);
  tile(-9.984,7.062,2.37,3.085,.746,Math.PI/2,0,258,1024,512);
  box(0x243c40,-10.045,7.062,2.37,.108,.82,3.154,'metal');
  box(0x263d42,9.998,3.423,.246,1.31,.551,.152,'metal');
  for(const u of [9.54,10.46])box(0x647276,u,4.244,.207,.041,1.152,.046,'metal');
  tile(9.697,3.423,.328,.622,.486,0,669,0,956,251);
  tile(10.285,3.423,.328,.621,.486,0,337,2,663,254);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(index);
  const sign=new T.Mesh(g,new T.MeshBasicMaterial({map}));sign.name='桃北 · 楼层导向';group.add(sign);
}
