import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const V=(...p)=>new T.Vector3(...p);
export const TAU=Math.PI*2;
export function pivot(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function mesh(positions,faces){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}
// Layers: height, half width, depth, centre Z, centre X. Smoothly interpolate jacket and limb profiles.
export function loft(rows,n=24,round=1,steps=1,tailor=null){
  const pts=[],tri=[],ringCount=steps*(rows.length-1);
  const interp=(i,k)=>rows[Math.min(rows.length-1,Math.max(i,0))][k]??0;
  const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),round);
  for(let j=0;j<=ringCount;j++){
    const i=Math.floor(j/steps),u=j/steps-i;
    const values=[];
    for(let k=0;k<5;k++){
      const a=interp(i-1,k),b=interp(i,k),c=interp(i+1,k),d=interp(i+2,k);
      values.push(b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*b-3*c+d-a))));
    }
    const [y,rx,rz,z,x]=values;
    for(let k=0;k<n;k++){
      const a=k/n*TAU;
      const p=[x+rx*curve(Math.sin(a)),y,z-rz*curve(Math.cos(a))];
      if(tailor)tailor(p,a,j/ringCount);
      pts.push(...p);
      if(j){
        const l=(j-1)*n+k,r=(j-1)*n+(k+1)%n;
        tri.push(l,l+n,r,r,l+n,r+n);
      }
    }
  }
  const m=ringCount*n;
  for(let i=1;i<n-1;i++)tri.push(0,i,i+1,m,m+i+1,m+i);
  return mesh(pts,tri);
}
export function strand(points,widths,normal,thickness=.38,res=10){
  const pts=[],indices=[],n=8;
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  for(let i=0;i<=res;i++){
    const u=i/res,mid=path.getPoint(u),t=path.getTangent(u);
    const facing=typeof normal==='function'?normal(mid):V(...normal);
    const side=V().crossVectors(facing,t).normalize(),out=V().crossVectors(t,side).normalize();
    const at=u*(widths.length-1),j=Math.min(Math.floor(at),widths.length-2);
    const w=T.MathUtils.lerp(widths[j],widths[j+1],at-j);
    for(let k=0;k<n;k++){
      const a=k*TAU/n;
      pts.push(...mid.clone().addScaledVector(side,Math.cos(a)*w).addScaledVector(out,Math.sin(a)*w*thickness).toArray());
      if(i){
        const l=(i-1)*n+k,r=(i-1)*n+(k+1)%n;
        indices.push(l,r,l+n,r,r+n,l+n);
      }
    }
  }
  return mesh(pts,indices);
}
const cache=new Map();
const levels=new T.DataTexture(new Uint8Array([76,88,103,150,187,201,208,216]),8,1,T.RedFormat);
levels.magFilter=T.NearestFilter;levels.minFilter=T.NearestFilter;levels.needsUpdate=true;
const paint=new T.MeshToonMaterial({vertexColors:true,gradientMap:levels,side:T.DoubleSide});
// A cool shadow plane and narrow reflected edge keep dark cloth legible at game-camera distance.
paint.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float plane=dot(normal,normalize(vec3(-.48,.65,.59)));
    float lightBand=smoothstep(.03,.10,plane);
    float rim=smoothstep(.62,.94,1.-abs(dot(normal,normalize(vViewPosition))));
    vec3 under=vec3(.59,.68,.83);
    outgoingLight*=mix(under,vec3(1.06,1.04,1.),lightBand);
    outgoingLight+=vec3(.029,.048,.065)*rim*(.56+.44*lightBand);
    #include <opaque_fragment>`);
};
const stroke=new T.MeshBasicMaterial({color:0x171c2c,side:T.BackSide});
stroke.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed = position + normal * 0.00122;')};

// All of a moving joint's trim, cloth, and hardware share one coloured draw batch.
export function part(parent,id,build,outline=false){
  if(!cache.has(id)){
    const layers=[];
    function append(g,color,x=0,y=0,z=0,rotation=[]){
      if(rotation.length)g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
      g.translate(x,y,z);
      if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
      g.deleteAttribute('uv');
      if(color!==null){
        const c=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3);
        for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
        g.setAttribute('color',new T.BufferAttribute(colors,3));
      }
      layers.push(g);
    }
    const ball=(c,x,y,z,w,h,d,rotation)=>append(new T.SphereGeometry(1,14,10).scale(w,h,d),c,x,y,z,rotation);
    const box=(c,x,y,z,w,h,d,r=.003,rotation)=>append(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,rotation);
    const tube=(c,r,...points)=>append(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),Math.max(5,points.length*2),r,6),c);
    const arrow=(c,points,widths,n,thick,res)=>append(strand(points,widths,n,thick,res),c);
    const section=(c,...args)=>append(loft(...args),c);
    build({append,box,ball,tube,arrow,section});
    const merged=mergeGeometries(layers);
    for(const g of layers)g.dispose();
    cache.set(id,merged);
  }
  const shape=new T.Mesh(cache.get(id),paint);
  shape.castShadow=true;
  parent.add(shape);
  if(outline)parent.add(new T.Mesh(shape.geometry,stroke));
  return shape;
}
export function decal(parent,id,w,h,pos,draw,rotation=[0,Math.PI,0]){
  if(!cache.has(id)){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    draw(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    cache.set(id,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.4,side:T.DoubleSide})));
  }
  const m=cache.get(id).clone();m.position.set(...pos);m.rotation.set(...rotation);parent.add(m);
  return m;
}
