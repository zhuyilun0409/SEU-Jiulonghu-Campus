import {MathUtils} from 'three';
const {smoothstep,lerp}=MathUtils;
const {abs,sign,sin,cos,exp}=Math;
const bump=x=>exp(-x*x);

// Work in the same unscaled head space as the guide curves. Separate the
// projection of the fringe from the temporal volume and the nape. The tips
// move with their own guides after the rest silhouette has been shaped.
export function cut(role,vertices,locks){
  if(role==='mentor')return;
  const short=role==='male';
  function sculpt(x,y,z){
    const a=abs(x),s=sign(x);
    const back=smoothstep(z,-.071,.029),temple=smoothstep(a,.05,.114);
    if(short){
      const front=1-smoothstep(z,-.074,-.016);
      const part=1-smoothstep(a,.033,.108);
      const overEar=bump((y-.052)/.062);
      const side=temple*(.0127+.0075*overEar+.0028*back)*(1-.67*front*part);
      const tuck=.0045*back*smoothstep(a,.036,.11)*(1-smoothstep(y,.048,.135));
      const templeEdge=.0041*smoothstep(a,.045,.075)*(1-smoothstep(a,.078,.11))*(1-smoothstep(y,.055,.11));
      const X=x-s*(side+tuck+templeEdge)+.0042*smoothstep(y,.148,.21);
      const Y=y-.0047*smoothstep(y,.135,.214)+.005*temple*overEar+
        .0026*sin(41*x+.4)*smoothstep(y,.106,.201);
      const Z=z*(1-.112*back-.052*(1-back)*temple)-
         .014*back*(1-smoothstep(y,-.015,.088));
      return [X,Y,Z];
    }
    const front=1-smoothstep(z,-.103,-.025),inner=smoothstep(a,.071,.113);
    const fall=1-smoothstep(y,-.097,.057);
    // Hair narrows behind the ears, then clears the hood at the shoulders.
    const aboveHood=1-smoothstep(-y,.036,.146);
    const tuck=.015*inner*bump((y-.012)/.105)+.0076*temple*bump((y-.094)/.102);
    const cover=.014*inner*fall*(1-front);
    const X=x-s*(tuck+cover)+.0025*smoothstep(y,.125,.212);
    const Y=y-.0031*smoothstep(y,.124,.219)+.0023*sin(x*24)*smoothstep(y,.138,.221);
    const Z=z*(1-.084*back*aboveHood)-.0035*back+.014*front*smoothstep(-y,.006,.125);
    return [X,Y,Z];
  }
  for(let i=0;i<vertices.length;i+=3){
    const [x,y,z]=sculpt(vertices[i],vertices[i+1],vertices[i+2]);
    vertices[i]=x;vertices[i+1]=y;vertices[i+2]=z;
  }
  for(const l of locks)for(const {q} of l.rows)q.set(...sculpt(q.x,q.y,q.z));
}
