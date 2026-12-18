import * as T from 'three';
import {basin} from './term-plan.js';
import {studio,half} from './term-art.js';
import {pi,V} from './academy-kit.js';
import {wavesGLSL} from './water-motion.js';

const X=basin.width/2,Z=basin.length/2,step=basin.width/basin.lanes;
const steel=0x607982,white=0xe6eeee,blue=0x10567d,ink=0x194654,orange=0xdc662e;
const lamp=0xfffae2,wall=0xd8d6c9;
const light={span:38,light(sun,fill,scene,x,state,day){
  const dusk=Math.max(0,1-Math.abs(state.hour-18)/1.56);
  scene.fog.density=.005;fill.intensity=1.43+.39*day;fill.groundColor.set(0x86c2cf);
  fill.color.set(day>.25?0xfff7ee:0xd2e7ff);sun.position.set(x-32,10+day*6,10);
  sun.intensity=(.15+day*2.53)*(state.weather?.42:1);sun.color.set(dusk>.31?0xffbc7e:0xfff4e4);
  scene.background.set(0x183357).lerp(new T.Color(0xaad5ed),day).lerp(new T.Color(0xffc08b),dusk*.84);
  scene.fog.color.copy(scene.background);
}};

function vaults(k){
  const {pipe,box}=k;
  const vertices=[],indices=[],r=33/7,n=40,m=18;
  // Two intersecting barrel vaults per bay. The diagonal groins run all the
  // way down to the columns instead of forming a flat truss over the pool.
  function point(j,u,v){
    const arc=1-Math.min(u*u,v*v),rise=4.56*arc+1.38*(1-u*u);
    return [19*u,6.23+rise,(j-3)*2*r+r*v];
  }
  for(let j=0;j<7;j++){
    const base=vertices.length/3;
    for(let a=0;a<=n;a++)for(let b=0;b<=m;b++){
      const p=base+a*(m+1)+b;
      vertices.push(...point(j,a*2/n-1,b*2/m-1));
      if(a<n&&b<m)indices.push(p,p+m+1,p+1,p+1,p+m+1,p+m+2);
    }
    for(const d of [-1,1]){
      for(let i=0;i<n;i++){
        const u=2*i/n-1,v=2*(i+1)/n-1;
        pipe(0xb5b6b0,point(j,u,d*u),point(j,v,d*v),.093,'paint');
        if(j===0||d===1)pipe(0xb8bab2,point(j,u,d),point(j,v,d),.126,'paint');
      }
      for(let i=0;i<m;i++){
        const p=point(j,d,2*i/m-1),q=point(j,d,2*(i+1)/m-1);
        pipe(steel,p,q,.094);
        for(const h of [p,q])h[1]-=.17;
        pipe(lamp,p,q,.041,'light');
      }
      const z=(j-3)*r*2;
      if(j===0)box(wall,18.64*d,3.33,z-r,.693,6.66,.69,'paint',true);
      box(wall,18.64*d,3.33,z+r,.693,6.66,.69,'paint',true);
      for(const t of [-1,1])pipe(wall,[18.64*d,4.6,z+t*r],[16.01*d,7.81,z+t*r*.86],.242,'paint');
      for(const x of [7.35,14.64]){
        for(const t of [-1,1])pipe(ink,[x*d,7.62,z+t*2.24],[x*d,11.34,z+t*2.24],.017);
        box(steel,x*d,7.58,z,.264,.16,5.08,'metal');box(lamp,x*d,7.48,z,.198,.039,5.02,'light');
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({color:0xdddcd3,roughness:.92,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 concrete;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nconcrete=position;');
    s.fragmentShader='varying vec3 concrete;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=concrete.xz/vec2(2.375,1.5714);
      vec2 panel=abs(fract(uv+.5)-.5);
      float seam=1.-smoothstep(.001,.004+fwidth(uv.x),min(panel.x,panel.y));
      float grain=fract(sin(dot(floor(uv*220.),vec2(6.17,14.721)))*987.1);
      diffuseColor.rgb*=.938+.054*grain+.026*sin(13.*floor(uv.x)+29.*floor(uv.y))-.19*seam;
      totalEmissiveRadiance+=vec3(.034,.081,.09)*(.43+.57*abs(sin(3.14159*concrete.z/9.429)));
    `);
  };
  const roof=new T.Mesh(geo,mat);roof.name='七连跨 · 混凝土交叉拱';roof.receiveShadow=true;k.group.add(roof);
}

function surface(k,motion){
  const clock={value:0};k.anim.push(t=>{clock.value=t});
  const material=new T.ShaderMaterial({uniforms:{...motion,t:clock,sun:k.day,centreX:{value:basin.x}},
    vertexShader:`varying vec3 world;
      void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 world;uniform float t,sun,centreX;
      float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float noise2(vec2 p){vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);}
      ${wavesGLSL}
      void main(){
        vec2 p=world.xz-vec2(centreX,0.);
        vec3 view=normalize(cameraPosition-world);
        float small=noise2(p*3.7+vec2(.64*t,-.39*t))-.5;
        vec3 wake=disturbance(world.xz,small);
        vec2 slope=vec2(sin(4.4*p.x+2.54*p.y+t)+sin(6.2*p.y-1.2*t),cos(5.43*p.y+3.9*p.x-1.6*t));
        slope=.011*slope+.077*vec2(small,noise2(p*4.-.44*t)-.5)+.145*wake.xy;
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 r=reflect(-view,n);vec2 reflected=p+r.xz*(8.7/max(.06,r.y));
        vec2 q=p-view.xz*1.42+slope*1.94;
        vec2 tile=q*5.,joint=abs(fract(tile+.5)-.5);
        float grout=(1.-smoothstep(.011,.054,min(joint.x,joint.y)))*(1.-smoothstep(.12,.67,length(fwidth(tile))));
        float lane=abs(mod(q.x,2.5)-1.25);
        float stripe=1.-smoothstep(.119,.155+fwidth(lane),lane);
        stripe*=1.-smoothstep(23.,23.1,abs(q.y));
        stripe=max(stripe,(1.-smoothstep(.08,.14,abs(abs(q.y)-23.)))*(1.-smoothstep(.39,.54,lane)));
        float glow=sin(q.x*5.1+cos(q.y*3.55-t*.91))+sin(q.y*4.15+sin(q.x*3.+t*.7));
        float caustic=.22*pow(1.-min(1.,abs(glow)*1.29),3.)+.085*small;
        float shade=smoothstep(-11.,8.,p.x+p.y*.22);
        vec3 bottom=mix(vec3(.027,.49,.61),vec3(.015,.217,.374),.24+.62*shade);
        bottom*=.973+.099*hash(floor(tile))-.158*grout+caustic;
        bottom=mix(bottom,vec3(.012,.112,.192),stripe*.77);
        float grid=step(.45,abs(fract((reflected.x+.45*reflected.y)/2.3)-.5));
        float beam=smoothstep(.88,.999,abs(cos((reflected.y+.27*reflected.x)*.334)));
        vec3 sky=mix(vec3(.24,.46,.59),vec3(.74,.891,.94),smoothstep(2.,14.,abs(reflected.x)));
        sky*=1.-.34*grid-.29*beam;
        float glint=pow(max(0.,dot(r,normalize(vec3(-.85,.46,.16)))),235.);
        vec3 c=mix(bottom,sky,.083+.48*pow(1.-max(.0,dot(n,view)),3.));
        c*=.69+.34*sun;c+=vec3(1.,.945,.76)*glint*sun*2.8;
        c=mix(c,vec3(.86,.98,1.),min(.97,wake.z));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const water=new T.Mesh(new T.PlaneGeometry(2*X,2*Z),material);water.name='泳池 · 水纹与马赛克';
  water.rotation.x=-half;water.position.y=basin.level;k.group.add(water);
}

function deck(k){
  const {box,part,pipe,sign,solid}=k;
  for(const d of [-1,1]){
    box(0xcddee0,15.75*d,-.16,0,6.5,.32,50,'floor',true);
    box(0xcddee0,0,-.16,29*d,38,.32,8,'floor',true);
    box(white,12.65*d,-.91,0,.3,1.839,50);
    box(white,0,-.91,25.15*d,25,1.839,.3);
    for(let i=0;i<4;i++){
      box(steel,d*(12.91+i*.048),.006,0,.022,.009,50,'metal');
      box(steel,0,.006,d*(25.39+i*.048),25,.009,.022,'metal');
    }
    box(blue,d*13.4,.006,0,.107,.008,51);box(blue,0,.006,d*25.88,26.9,.008,.11);
    for(const z of [-21,0,21]){
      for(const v of [-.33,.33]){
        const pts=[[13.1,0],[13.1,.57],[13.04,.72],[12.86,.81],[12.55,.81],[12.34,.71],[12.25,.54],[12.25,-1.3]];
        for(let i=1;i<pts.length;i++){
          const [x0,y0]=pts[i-1],[x1,y1]=pts[i];pipe(0xc1cfd4,[x0*d,y0,z+v],[x1*d,y1,z+v],.035);
        }
      }
      for(let i=0;i<4;i++)box(steel,12.23*d,-i*.34-.09,z,.138,.047,.7,'metal');
    }
    for(let j=0;j<basin.lanes;j++){
      const x=-X+step*(j+.5);
      box(white,x,.24,d*25.62,.556,.48,.659,'metal',true);
      box(ink,x,.5,d*25.62,.696,.101,.712,'metal');box(blue,x,.565,d*25.62,.7,.04,.717);
      box(white,x,.63,d*25.88,.701,.13,.102,'metal');
      box(ink,x,.273,d*25.958,.514,.374,.02);
      sign(String(j+1),'',x,.279,d*25.98,.435,.34,d===1?0:pi,'modern','#ffffff');
    }
    for(const z of [-14,-7,7,14]){
      box(ink,d*17.63,.271,z,.44,.477,3.68,'metal',true);
      for(let a=-1;a<2;a++)box(0xb98647,d*(17.63+.189*a),.497,z,.172,.095,3.89,'wood');
      for(const a of [-1,0,1])k.sit(d*17.63,z+a*1.21,-d*half,d*half);
    }
  }
  const floatRotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),half);
  for(let i=0;i<=basin.lanes;i++){
    const x=step*i-X,mid=i===4||i===5||i===6,edge=i===0||i===basin.lanes;
    const c=mid?0xfaca24:edge?0x24a88d:0x1476bd;
    pipe(white,[x,-.12,-25],[x,-.12,25],.022);
    for(let j=0;j<200;j++){
      const z=-Z+.125+j*.25;
      part('hex','paint',Math.abs(z)>20?0xe64533:j%6===0?white:c,x,-.097,z,.133,.226,.133,floatRotation,false);
    }
  }
  for(const z of [-20,20]){
    for(const s of [-1,1])pipe(steel,[s*13.72,0,z],[s*13.72,3.68,z],.043);
    pipe(white,[-13.72,3.64,z],[13.72,3.64,z],.012);
    for(let n=-26;n<=26;n++)part('box','paint',n%2?orange:white,n*.51,3.46,z,.242,.242,.017,
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),pi/4),false);
  }
}

function enclosure(k){
  const {box,part,sign,solid,rand}=k;
  for(const d of [-1,1]){
    solid(19*d,5,0,.24,10,66);solid(0,5,33*d,38,10,.24);
    box(0x9dc4d0,19*d,5.48,0,.03,10.96,66,'glass');
    for(let j=-35;j<=35;j++){
      box(steel,18.89*d,3.06,j*.94,.096,6.12,.077,'metal');
      for(let y=0;y<7;y++)box(0x94a4a5,19.17*d,2.12+y*.594,j*.94,.43,.055,.948,'metal');
    }
    for(const y of [.28,2,6.11])box(steel,18.9*d,y,0,.171,.127,66,'metal');
    box(0x719965,36*d,-.34,0,34,.52,130,'outside');
    for(let i=-11;i<=11;i++){
      const x=d*(25+rand()*8),z=i*4.53+rand(),h=3.6+rand()*3.2;
      box(0x503f34,x,h*.5,z,.365,h,.358,'outside');
      for(let n=0;n<11;n++)part('leaf','outside',[0x57854c,0x7c963f,0x316040,0xac9336][n%4],x+rand()*3-1.5,h+rand()*3-1,z+rand()*3-1.5,2.84,3.29,3.02,n,false);
    }
    box(wall,0,6.11,33*d,38,12.22,.29,'paint',false,0,false);
    for(let n=-48;n<=48;n++)box(n%2?0xb69266:0xc8a16e,n*.39,4.6,32.79*d,.174,8.92,.12,'wood');
    box(ink,0,1.55,32.67*d,37.6,3.09,.23);
    for(let i=-10;i<=10;i++){
      box(steel,i*1.75,1.51,32.47*d,.102,3.02,.21,'metal');
      box(0x487482,i*1.75+.85,1.61,32.54*d,1.57,2.47,.08);
    }
    box(white,0,3.18,32.39*d,37.97,.178,.23,'light');
    box(ink,0,5.43,32.45*d,16.12,3.37,.28);
    sign(d<0?'东南大学':'南门出口',d<0?'SOUTHEAST UNIVERSITY   /   NATATORIUM':'SOUTH EXIT',0,5.43,32.29*d,13.82,2.51,d<0?0:pi);
    for(const s of [-1,1]){
      box(blue,s*2.59,1.47,d*32.39,1.63,2.91,.124);
      box(white,s*2.59,1.46,d*32.31,.047,.55,.073,'metal');
    }
  }
}
function poolside(k){
  const {box,part,group}=k;
  for(const d of [-1,1]){
    const ring=new T.Mesh(new T.TorusGeometry(.336,.086,12,48),new T.MeshStandardMaterial({color:orange}));
    ring.position.set(15.35*d,1.491,-32.031);group.add(ring);
    for(let n=0;n<4;n++){
      const a=n*half;box(white,15.35*d+.331*Math.cos(a),1.491+.331*Math.sin(a),-32.027,.183,.187,.181);
    }
    box(steel,15.35*d,1.863,-32.17,.117,.135,.319,'metal');
    for(const z of [-14.94,7.83]){
      for(let i=0;i<3;i++)box([white,blue,white][i],17.63*d,.578+i*.084,z,.387,.081,.64);
      part('stem','paint',0x245077,17.63*d,.724,z-.479,.094,.38,.094);
    }
  }
  const clock=new T.Group();clock.position.set(-11.42,5.32,-32.02);group.add(clock);
  clock.add(new T.Mesh(new T.CircleGeometry(1.32,64),new T.MeshBasicMaterial({color:0xf3efda})));
  for(let i=0;i<60;i++){
    const a=i*pi/30,rot=new T.Quaternion().setFromAxisAngle(V(0,0,1),-a);
    part('box','paint',ink,-11.42+1.183*Math.sin(a),5.32+1.183*Math.cos(a),-31.97,.031,i%5?.082:.179,.032,rot,false);
    if(i%5===0)k.sign(String(i||60),'',-11.42+.914*Math.sin(a),5.32+.914*Math.cos(a),-31.96,.391,.268,0,'modern','#15414a');
  }
  const hand=new T.Mesh(new T.BoxGeometry(.056,1.19,.04).translate(0,.488,.104),new T.MeshBasicMaterial({color:0xbc3228}));
  clock.add(hand);k.anim.push(t=>{hand.rotation.z=-t*pi/30});
}
export function natatorium(world,seats,id,motion){
  const k=studio(world,seats,id,light);
  vaults(k);enclosure(k);deck(k);surface(k,motion);poolside(k);
  return k.finishRoom();
}
