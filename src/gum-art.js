import * as T from 'three';

const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
const {PI,cos,sin}=Math,tau=PI*2;
const {smoothstep}=T.MathUtils;
const colors=[0xff619f,0x49e3c1,0xff9851,0xb48afa];
const pearl=0xfffbef;
const gumVertex=`
 varying vec3 tint,n,eye;
 void main(){
   vec3 s=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
     dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
   n=normalMatrix*mat3(instanceMatrix)*(normal/max(s,vec3(.000001)));
   vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);
   eye=-pos.xyz;tint=instanceColor;
   gl_Position=projectionMatrix*pos;
 }`;
const gumFragment=`
 varying vec3 tint,n,eye;
 uniform float daylight;
 void main(){
   vec3 N=normalize(n),E=normalize(eye);
   float rim=1.-max(0.,dot(N,E));
   float key=dot(N,normalize(vec3(-.45,.77,.58)));
   vec3 fill=mix(tint*vec3(.58,.39,.56),tint*1.04,smoothstep(-.63,.71,key));
   fill+=tint*.28*smoothstep(.44,.96,-N.y);
   fill=mix(fill,vec3(1.,.88,.91),.28*rim*rim);
   vec3 R=reflect(-E,N);
   float gloss=dot(R,normalize(vec3(-.51,.78,.24)));
   float spark=dot(R,normalize(vec3(.53,.49,.71)));
   float slash=dot(R,normalize(vec3(.32,-.89,-.25)));
   fill*=.66+.34*daylight;
   fill+=vec3(1.,.94,.87)*(1.4*smoothstep(.937,.991,gloss)+.17*smoothstep(.58,1.,gloss)+
     1.1*smoothstep(.984,.999,spark)+.23*smoothstep(.89,1.,slash));
   fill+=vec3(.36,.32,.32)*smoothstep(.74,.99,rim);
   gl_FragColor=vec4(fill,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

// The hand, projectiles, sticky splats, beads and pop fragments use three
// reusable batches, independent of how many times the player fires.
export function gumArt(scene){
  const root=new T.Group();root.name='异能 · 泡泡糖';scene.add(root);
  const m=new T.Object3D(),tone=new T.Color(),v=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
  const q=new T.Quaternion();
  const daylight={value:1};
  function layer(geo,material,max){
    const mesh=new T.InstancedMesh(geo,material,max);mesh.frustumCulled=false;
    mesh.count=0;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
    mesh.setColorAt(0,tone);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    return mesh;
  }
  const gum=layer(new T.SphereGeometry(1,21,14),new T.ShaderMaterial({
    uniforms:{daylight},vertexShader:gumVertex,fragmentShader:gumFragment
  }),154);
  const flecks=layer(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({toneMapped:false}),216);
  const halo=layer(new T.TorusGeometry(1,.031,5,48).rotateX(-PI/2),new T.MeshBasicMaterial({
    toneMapped:false,transparent:true,depthWrite:false,opacity:.79
  }),36);
  function stamp(batch,p,x,y,z,axis,color){
    if(batch.count>=batch.instanceMatrix.count)return;
    m.position.copy(p);m.scale.set(x,y,z);
    m.quaternion.setFromUnitVectors(up,axis);m.updateMatrix();
    batch.setMatrixAt(batch.count,m.matrix);
    batch.setColorAt(batch.count++,tone.setHex(color));
  }
  const orb=(p,r,color)=>stamp(gum,p,r,r,r,up,color);
  const dot=(p,r,color)=>stamp(flecks,p,r,r,r,up,color);
  const ring=(p,r,axis,color)=>stamp(halo,p,r,r,r,axis,color);
  const bits=[];
  function burst(p,n,color,power,pop=false){
    const count=pop?16:7;
    for(let j=0;j<count;j++){
      const t=j*2.39996,a=(.57+.47*Math.cos(31.18*j));
      const d=new T.Vector3(cos(t),a+.29,sin(t)).normalize();
      d.applyQuaternion(q.setFromUnitVectors(up,n));
      const size=(pop?.07:.05)*(.41+.68*a);
      const o=p.clone().addScaledVector(d,.071);
      bits.push({p:o,v:d.multiplyScalar((1.5+power)*(1.6-.54*a)),life:.33+.21*a,
        age:0,size,color:j%4===0?pearl:color});
    }
    if(bits.length>110)bits.splice(0,bits.length-110);
  }
  function begin(day){
    daylight.value=day;
    for(const mesh of root.children)mesh.count=0;
  }
  function projectile(b){
    const trail=b.trail,r=b.radius;
    w.copy(b.direction);
    stamp(gum,b.p,r*.91,r*1.22,r*.91,w,b.color);
    for(let i=0;i<trail.length;i++){
      const scale=(1-i/trail.length)**1.6;
      dot(trail[trail.length-1-i],r*.55*scale,i%4===2?pearl:b.color);
    }
  }
  function ready(p,color,k,t,direction){
    const r=.119+.107*k+.007*sin(t*21);
    orb(p,r,color);
    q.setFromUnitVectors(up,direction);
    for(let i=0;i<4;i++){
      const a=i*PI*.5+t*3.91;
      v.set(cos(a)*r*1.24,.028*sin(a*2+t*8),sin(a)*r*1.24).applyQuaternion(q).add(p);
      dot(v,.018+.008*k,i%2?pearl:color);
    }
  }
  function puddle(b){
    const {p,n,color,power,age}=b;
    const first=smoothstep(age,0,.124);
    const inflate=smoothstep(age,0,.46),end=smoothstep(age,b.life-.32,b.life);
    const wobble=Math.sin(age*22)*Math.exp(-7*age);
    const r=b.r*(.36+.64*first+.18*wobble)*(1-.22*end);
    const lift=b.actor?.93:b.pad?.67:.79;
    const h=r*(.22+lift*inflate+.041*sin(age*5.5)+.46*end-.12*wobble);
    const lobeY=b.pad?.109:.089;
    if(!b.actor){
      v.copy(p).addScaledVector(n,.018);
      stamp(gum,v,r*.91,r*lobeY,r*.91,n,color);
      q.setFromUnitVectors(up,n);
      for(let j=0;j<7;j++){
        const a=tau*j/7;
        const rate=.22+.14*(1+cos(5*a))*.5;
        u.set(cos(a)*r*.826,.017,sin(a)*r*.826).applyQuaternion(q).add(p);
        stamp(gum,u,r*rate,r*lobeY*.96,r*rate,n,color);
      }
    }
    v.copy(p).addScaledVector(n,h*(b.actor?.54:.29));
    stamp(gum,v,r*.804,h*.88,r*.804,n,color);
    if(b.pad){
      v.copy(p).addScaledVector(n,.027);
      ring(v,r*(1.22+.038*sin(age*5)),n,color);
      // Two buoyant specks travel upwards, hinting that this one can bounce.
      for(let i=0;i<3;i++){
        const f=(age*.76+i/3)%1;
        u.copy(p).addScaledVector(n,r*(.66+f*.96));
        u.x+=cos(i*2.4+age*.8)*r*.63;u.z+=sin(i*2.4+age*.8)*r*.63;
        dot(u,.04*sin(f*PI),pearl);
      }
    }
    if(age<.23){
      v.copy(p).addScaledVector(n,.041);
      ring(v,r*(1.04+age*2.6),n,pearl);
    }
  }
  function finish(dt){
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i];b.age+=dt;
      if(b.age>b.life){bits.splice(i,1);continue}
      b.v.addScaledVector(down,dt*6.2);b.p.addScaledVector(b.v,dt);
      const s=b.size*(1-(b.age/b.life)**2);
      stamp(flecks,b.p,s*.86,s*1.28,s*.86,w.copy(b.v).normalize(),b.color);
    }
    root.visible=false;
    for(const mesh of root.children){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      root.visible=true;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
  }
  function clear(){bits.length=0;root.visible=false}
  return {colors,ready,begin,finish,clear,burst,projectile,puddle,get busy(){return bits.length>0}};
}
