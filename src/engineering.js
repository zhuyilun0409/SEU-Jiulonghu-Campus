import * as T from 'three';

// Traced from the aerial sequences around 1958 and 2029. The slab edges
// are offset from these centre lines, including the chamfered end wings.
export const lab='工科综合科研大楼';
const yaw=.063,c=Math.cos(yaw),s=Math.sin(yaw);
const wings=[
  [[-220,360],[-186,378],[-186,438],[-207,460],[-260,460],[-282,438],[-269,394]],
  [[-246,315],[-274,277],[-310,277],[-332,298],[-332,349],[-305,374],[-275,365]]
];
// Make mitres at the corners so that adjoining balconies share an edge.
function profile(points,d){
  const normals=points.slice(1).map(([x,z],i)=>{
    const dx=x-points[i][0],dz=z-points[i][1],l=Math.hypot(dx,dz);
    return [-dz/l,dx/l];
  });
  return points.map(([x,z],i)=>{
    const [a,b]=normals[i]||normals.at(-1),[u,v]=normals[i-1]||normals[0];
    const k=d/(1+a*u+b*v);
    return [x+(a+u)*k,z+(b+v)*k];
  });
}

export function engineering(){
  const positions=[],kinds=[],indices=[],colors=[],sky=[],body=[];
  const stone=[7,0xdddcd6],glass=[4,0x39556c],dark=[16,0x595953],deck=[10,0xa6adb1],pv=[11,0x3b5467],recess=[14,0x8c8887],edge=[10,0xf8f6ec],warm=[10,0x967150];
  function quad(a,b,d,e,mat,level=222,physical=false){
    const n=kinds.length,[kind,col]=mat,t=new T.Color(col);
    for(const [[u,v],y] of [a,b,d,e]){
      positions.push(u*c+v*s,y,v*c-u*s);
      colors.push(t.r,t.g,t.b);sky.push(level);kinds.push(kind);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
    if(physical)body.push(n,n+1,n+2,n,n+2,n+3);
  }
  function face(a,b,y,h,mat,level=222,solid=false){
    quad([a,y],[b,y],[b,y+h],[a,y+h],mat,level,solid);
  }
  function flat(a,b,d,e,y,mat,level,solid){
    quad([a,y],[b,y],[d,y],[e,y],mat,level,solid);
  }
  function ribbon(line,width,y,h,mat,physical=false,cap=false){
    const left=profile(line,width),right=profile(line,-width);
    for(let i=1;i<line.length;i++){
      const a=left[i-1],b=left[i],d=right[i],e=right[i-1];
      face(a,b,y,h,mat,219,physical);face(d,e,y,h,mat,201,physical);
      if(cap){
        flat(a,b,d,e,y+h,mat,245,physical);
        flat(e,d,b,a,y,recess,115,physical);
      }
    }
    face(right[0],left[0],y,h,mat,200,physical);
    face(left.at(-1),right.at(-1),y,h,mat,200,physical);
  }
  for(const [block,line] of wings.entries()){
    const count=block?9:10,storey=4.08,roof=5+count*storey;
    ribbon(line,10.5,.04,.86,dark,true,true);
    ribbon(line,10.1,.9,4.1,glass,true);
    for(let i=0;i<count;i++){
      const y=5+i*storey;
      ribbon(line,11.88,y,.26,edge,false,true);
      ribbon(line,11.34,y+.26,.81,stone,true,true);
      ribbon(line,11.47,y+1.07,.105,deck,false,true);
      ribbon(line,10.82,y+1.16,2.76,glass,true);
      ribbon(line,10.92,y+3.91,.17,recess,true,true);
    }
    ribbon(line,11.92,roof,.32,edge,true,true);
    ribbon(line,11.27,roof+.32,.81,deck,true,true);
    for(const sign of [-1,1]){
      const curb=profile(line,sign*11.04);
      ribbon(curb,.19,roof+1.12,.82,stone,false,true);
      ribbon(curb,.24,roof+1.94,.082,edge,false,true);
      for(const d of [3.3,7.2]){
        ribbon(profile(line,sign*d),1.64,roof+1.16,.16,pv,false,true);
      }
      for(let j=1;j<curb.length;j++){
        const a=curb[j-1],b=curb[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/5.8);
        const p=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
        for(let k=0;k<n;k++){
          const u=(k+.5)/n;
          ribbon([p(u-.24/l),p(u+.24/l)],.47,.13,5,stone,true,true);
          ribbon([p(u-.124/l),p(u+.124/l)],.286,5,roof-5,k%4===1?warm:stone);
        }
      }
    }
    // Axial rooftop services and a raised louvre screen.
    const plant=[line[2],line[3],line[4]];
    ribbon(plant,2.19,roof+1.17,1.41,recess,false,true);
    for(let k=0;k<4;k++)ribbon(plant,2.27,roof+1.35+k*.31,.094,edge);
  }
  // A glazed connection leaves a walk-through passage at ground level.
  const link=[[-273,367],[-268,394]];
  for(const y of [6.7,10.8]){
    ribbon(link,4.53,y,.46,stone,true,true);
    ribbon(link,4.22,y+.46,3.64,glass,true,true);
  }
  ribbon(link,4.54,14.9,.42,edge,true,true);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('skylight',new T.BufferAttribute(new Uint8Array(sky),1,true));
  geo.setAttribute('surface',new T.Uint8BufferAttribute(kinds,1));
  geo.setIndex(indices);geo.computeBoundingSphere();geo.computeVertexNormals();
  return {geo,collider:new Uint32Array(body)};
}

export function labGrounds({put,tree,bloom,frame,random,solidBox},standard){
  const f=frame(0,0,yaw);
  // Keep open side passages and leave room around the columns.
  function garden(x,z,w,d,angle=0){
    const p=f.point(x,0,z),a=frame(p.x,p.z,yaw+angle);
    function block(id,y,w,h,d,color){put(id,a.point(0,y,0),a.yaw,w,h,d,color)}
    block('中轴石径',.215,w,.275,d,0xaba99e);
    block('花园草坪',.35,w-.51,.1,d-.51,0x65814a);
    solidBox(a,0,.224,0,w,.286,d);
    for(let i=-w/2+3.4;i<w/2-2;i+=7.65){
      for(let j=-d/2+3;j<d/2-1.9;j+=8.49){
        const q=a.point(i+random(),.4,j+random());
        standard(q,7.7+4*random(),3.57+random()*.98,random()<.5?0x537b39:0x607d47);
      }
    }
    for(const s of [-1,1])for(let i=-w*.5+.6;i<w*.5-.42;i+=.75){
      bloom(a.point(i,.37,s*(d*.5-.85)),1.34,.55+random()*.44,random()<.22?0xf4ded8:null);
    }
  }
  for(const side of [-1,1]){
    garden(-228,412+side*12,36,14);
    garden(-292,323+side*10,32,11,-.19);
  }
  for(const [u,v,w,d] of [[-228,400,36,14],[-228,424,36,14],[-292,313,32,11],[-292,333,32,11]]){
    for(const side of [-1,1]){
      const at=f.point(u,.395,v+side*d*.5);
      put('花园路缘',at,yaw,w,.092,.2,0xc6c5ba);
    }
  }
  garden(-240,480,54,6.4);
  garden(-165,421,47,6.3,Math.PI/2);
  garden(-211,346,39,6,.69);
  garden(-291,257,48,5.5);
  garden(-351,326,59,6.38,Math.PI/2);
}

export const labFootprints=wings.map(line=>[...profile(line,11.44),...profile(line,-11.44).reverse()].map(([u,v])=>[c*u+s*v,c*v-s*u]));
export function drawLab(g){
  g.save();g.rotate(-yaw);
  for(const line of wings){
    g.beginPath();g.moveTo(...line[0]);for(const p of line.slice(1))g.lineTo(...p);
    g.lineJoin='bevel';g.lineCap='butt';g.strokeStyle='#828c88';g.lineWidth=25;g.stroke();
    g.strokeStyle='#e8e5d7';g.lineWidth=22;g.stroke();
  }
  g.restore();
}
