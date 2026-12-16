import * as T from 'three';

// Small profiles are attached to existing masonry. Instancing keeps the
// railings, reveals, metal joints and linear lights to a few draws per site.
const bronze=0x836041,brass=0xceab76,slate=0x38434b,steel=0x87918f;
const honey=0xffce82,opal=0xffebbf,ice=0x8bd4ff;
export function fixtures(scene,light){
  const base=new T.BoxGeometry(),o=new T.Object3D(),up=new T.Vector3(0,1,0);
  const metal=new T.MeshStandardMaterial({roughness:.42,metalness:.37});
  const lens=new T.MeshStandardMaterial({roughness:.31,metalness:.14});
  lens.onBeforeCompile=s=>{
    s.uniforms.day=light.day;
    s.fragmentShader='uniform float day;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*2.34*(1.-day);
      diffuseColor.rgb*=.62;
    `);
  };
  let items,origin,rotation;
  const groups=[];
  function start(x=0,z=0,r=.063){
    items=[[],[]];origin=new T.Vector3(x,0,z);
    rotation=new T.Quaternion().setFromAxisAngle(up,r);
  }
  function point(x,y,z){return new T.Vector3(x,y,z).applyQuaternion(rotation).add(origin)}
  function add(w,h,d,c,on){
    o.scale.set(w,h,d);o.updateMatrix();
    items[+on].push([o.matrix.clone(),new T.Color(c)]);
  }
  function box(x,y,z,w,h,d,c,on=false){
    o.position.copy(point(x,y,z));o.quaternion.copy(rotation);
    add(w,h,d,c,on);
  }
  function bar(a,b,w,d,c,on=false){
    const p=point(...a),q=point(...b);
    o.position.lerpVectors(p,q,.5);
    const dir=q.sub(p),h=dir.length();
    // A horizontal segment keeps its broad side vertical, even on a curve.
    if(Math.abs(dir.y)<.00001){
      o.rotation.set(0,Math.atan2(-dir.z,dir.x),0);
      add(h,w,d,c,on);
    }else{
      o.quaternion.setFromUnitVectors(up,dir.normalize());
      add(w,h,d,c,on);
    }
  }
  function commit(name,range){
    for(const [i,list] of items.entries()){
      if(!list.length)continue;
      const m=new T.InstancedMesh(base,i?lens:metal,list.length);
      list.forEach(([matrix,color],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,color)});
      m.name=name+(i?' · 灯带':' · 金工');m.receiveShadow=!i;
      m.computeBoundingSphere();scene.add(m);groups.push({m,range});
    }
  }
  function ring(r,y,n,height,depth,color,lit=false,offset=0,first=0,end=n){
    const p=j=>[r*Math.cos(j*2*Math.PI/n+offset),y,r*Math.sin(j*2*Math.PI/n+offset)];
    for(let j=first;j<end;j++)bar(p(j),p(j+1),height,depth,color,lit);
  }
  function library(){
    start();
    for(const side of [-1,1]){
      // Bronze trim and recessed uplights on both ends of the colonnade.
      for(let j=0;j<8;j++){
        const x=side*(3.64+j*7.28);
        for(const z of [-1,1]){
          for(const d of [-1,1]){
            box(x+d*.15*side,12.56,z*49.077,.041,24.27,.067,bronze);
            box(x+d*.78,24.75,z*49.225,.91,.095,.48,brass);
            box(x+d*.78,24.694,z*49.23,.75,.035,.275,honey,true);
          }
          box(x,24.91,z*49.15,2.66,.083,.34,bronze);
          if(j<2&&z>0)continue;
          box(x,1.1,z*49.26,1.08,.16,.49,slate);
          box(x,1.189,z*49.27,.827,.032,.238,honey,true);
        }
      }
      // Recess, sill tracks and corner spandrels on the entry towers.
      for(const x of [57.825,62.975]){
        for(const u of [-1,1]){
          box(side*(x+u*1.966),15.04,48.88,.046,28.67,.089,bronze);
        }
        for(let i=1;i<=8;i++){
          const y=.724+i*3.19;
          box(side*x,y+.056,48.86,3.89,.077,.074,steel);
        }
        box(side*x,29.39,49.15,3.58,.067,.27,opal,true);
        box(side*x,1.83,49.02,1.05,.14,.39,slate);
        box(side*x,1.912,49.03,.86,.029,.27,honey,true);
      }
      for(let i=0;i<22;i++){
        const y=1.13+i*1.25;
        if(i%3===0)box(side*60.4,y+.07,48.641,.604,.075,.06,0xcca066,true);
      }
      // Recessed nosing lights and metal joints follow both flights.
      for(const [count,height,first,dy,dz,width] of [[26,2.716,71.86,.14615,.52924,10.82],[8,1.511,79.18,.1513,.485,16.69]]){
        for(let i=0;i<count;i++){
          const y=height+i*dy,z=first-i*dz;
          box(side*width,y-.069,z+.01,.81,.086,.033,slate);
          box(side*width,y-.066,z+.032,.664,.041,.033,i%3?0xbf8e4b:honey,true);
          if(i%4===1)box(side*(width*.42),y-.064,z+.012,.42,.038,.029,0xdba565,true);
        }
      }
      for(let k=0;k<8;k++){
        const x=side*(1.23+k*1.55);
        box(x,13.023,54.47,.63,.078,.72,bronze);
        box(x,12.982,54.47,.46,.037,.47,opal,true);
      }
      box(side*6.74,13.218,56.081,13.42,.056,.062,0xd09952,true);
      for(let j=0;j<12;j++){
        const x=side*(.54+j*1.074);
        box(x,13.57,56.073,.031,.606,.061,bronze);
      }
    }
    commit('李文正图书馆 · 台阶与双塔',344);

    start(145*Math.sin(.063),145*Math.cos(.063));
    // Surveyed water steps are arcs of a 96-sided profile centred at v=145.
    for(const [r,y] of [[18.48,.45],[19.4,.13],[20.31,-.19],[21.23,-.51],[22.15,-.84]]){
      ring(r+.014,y-.054,96,.077,.043,bronze,false,0,-4,52);
      if(y===.45||y===-.19)ring(r+.039,y-.058,96,.038,.028,0xe9ae62,true,0,-4,52);
    }
    for(let j=-3;j<=51;j+=3){
      const a=j*Math.PI/48;
      for(const [r,y] of [[19.4,.13],[21.23,-.51]]){
        const step=.007;
        bar([(r+.074)*Math.cos(a-step),y-.067,(r+.074)*Math.sin(a-step)],[(r+.074)*Math.cos(a+step),y-.067,(r+.074)*Math.sin(a+step)],.072,.048,honey,true);
      }
    }
    commit('图书馆 · 半圆水阶',229);
  }
  function pavilion(){
    start(-20,-308);
    // Each ring follows an existing transition in the octagonal soffit.
    const rows=[[3.68,9.365],[2.78,10.10],[2.439,10.378],[2.107,10.654],[1.772,10.926],[1.436,11.203],[.616,11.813]];
    const polar=(r,y,a)=>[r*Math.cos(a),y,r*Math.sin(a)];
    rows.forEach(([r,y],j)=>{
      ring(r,y,8,.057,.064,bronze,false,Math.PI/8);
      ring(r-.011,y-.032,8,.018,.043,j%2?brass:0xde9952,j%2===0,Math.PI/8);
      if(j===0)return;
      const [R,Y]=rows[j-1];
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4+Math.PI/8;
        bar(polar(r,y-.018,a),polar(R,Y-.015,a),.067,.067,bronze);
        const left=polar(r,y-.018,a),right=polar(r,y-.018,a+Math.PI/4);
        const out=polar(R,Y-.02,a),end=polar(R,Y-.02,a+Math.PI/4);
        const along=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
        for(let i=1;i<=5;i++)bar(along(left,right,i/6),along(out,end,i/6),.026,.026,i===3?brass:bronze);
      }
    });
    for(const d of [-1,1])for(const s of [-1,1]){
      const u=d*3.64,v=s*3.64;
      for(const [y,h,w] of [[.907,.145,2.54],[1.06,.048,2.45],[8.785,.067,2.37],[9.03,.079,2.37]]){
        for(const j of [-1,1]){
          box(u+j*w*.5,y,v,.068,h,w,bronze);
          box(u,y,v+j*w*.5,w,h,.068,bronze);
        }
      }
      for(const f of [-1,1]){
        box(u+f*.967,4.97,s*4.81,.038,7.56,.038,brass);
        box(d*4.81,4.97,v+f*.967,.038,7.56,.038,brass);
      }
      for(let j=0;j<2;j++){
        const x=j?d*4.994:u,z=j?v:s*4.994;
        box(x,1.056,z,j?.266:1.12,.198,j?1.12:.266,slate);
        box(x,1.17,z,j?.146:.913,.044,j?.913:.146,honey,true);
      }
    }
    for(const sign of [-1,1]){
      box(0,11.315,sign*4.843,7.74,.034,.059,bronze);
      box(sign*4.868,10.883,0,.18,.065,1.917,0xb98a50,true);
    }
    commit('至善亭 · 八角藻井与柱脚',168);
  }
  function arena(){
    start(708,89,0);
    ring(51.99,28.53,168,.164,.137,steel,false,-.063);
    ring(51.96,28.394,168,.066,.112,ice,true,-.063);
    ring(35.14,36.36,168,.069,.096,0xc1e8fd,true,-.063);
    const p=(a,r,h)=>[Math.cos(a)*r,h,Math.sin(a)*r];
    for(let j=0;j<56;j++){
      const a=j*Math.PI/28-.063;
      bar(p(a,47.16,12.18),p(a,51.85,26.91),.21,.21,steel);
      if(j%2)continue;
      bar(p(a,47.45,12.27),p(a,49.41,18.58),.104,.104,0x79b7e2,true);
      bar(p(a,50.43,22.08),p(a,51.98,26.94),.108,.108,0x79b7e2,true);
      bar(p(a,49.56,31.84),p(a,42.,34.97),.095,.095,0x7babc7,true);
    }
    commit('体育馆 · 银翼灯槽',357);
  }
  function pool(p,ids,materials){
    // Sample the actual front roof course, including the two flat end bays.
    const course=new Map(),c=Math.cos(.063),s=Math.sin(.063);
    for(let i=0;i<ids.length;i++){
      if(!materials[ids[i]][0].includes('泳馆赤陶'))continue;
      const x=p[3*i],z=p[3*i+2],u=x*c-z*s,v=x*s+z*c;
      if(v<18.6)continue;
      const key=Math.round((u-745.93)/1.2);
      course.set(key,Math.max(p[3*i+1],course.get(key)??0));
    }
    start();
    for(const [i,y] of course){
      if(!course.has(i+1))continue;
      const x=745.93+i*1.2,h=course.get(i+1);
      bar([x,y+.028,19.075],[x+1.2,h+.028,19.075],.16,.16,steel);
      bar([x,y-.056,19.122],[x+1.2,h-.056,19.122],.057,.057,0x81cada,true);
      if(i%4===0&&y>10){
        bar([x,y-.17,19.029],[x,8.536,19.029],.074,.168,slate);
        box(x,8.57,19.14,.309,.132,.15,steel);
        box(x,8.58,19.234,.19,.083,.057,ice,true);
      }
    }
    for(let j=0;j<40;j++){
      const x=747.43+3*j;
      box(x,8.526,19.087,2.946,.195,.233,slate);
      box(x,8.586,19.207,2.944,.027,.061,steel);
      if(j%2===0)box(x,8.422,19.169,2.67,.028,.111,0x88bac6,true);
    }
    commit('游泳馆 · 波浪檐口',225);
  }
  function theatre(){
    start(668.284*Math.cos(.063),-668.284*Math.sin(.063));
    // Layer fins over the existing acoustic screen, leaving its windows clear.
    for(const d of [-1,1]){
      box(d*17.12,10.61,-3.183,.344,9.14,.52,bronze);
      box(d*17.12,10.61,-2.907,.081,8.92,.05,0xf4b664,true);
      for(let i=0;i<11;i++){
        const y=6.605+i*.67;
        for(let j=0;j<6;j++){
          const u=d*(16.19-j*.424);
          box(u,y,-2.66,.091,.465,.181,bronze);
        }
        box(d*15.04,y-.108,-2.697,2.34,.04,.088,0xb56f38,true);
      }
    }
    for(let i=-9;i<=9;i++){
      const x=i*1.463;
      box(x,10.277,-3.157,.047,7.64,.084,brass);
      for(let k=0;k<11;k++){
        const width=.54+Math.sin(i*.75+k*.38)*.43;
        box(x,6.541+k*.67,-2.703,width,.036,.071,bronze);
      }
    }
    commit('焦廷标馆 · 铜屏',178);
  }
  function bridge(spans){
    start(0,0,0);
    for(const [[x,z],[u,v]] of spans){
      const dx=u-x,dz=v-z;
      const len=Math.hypot(dx,dz);if(len<.32||len>80)continue;
      const f=(u,y)=>[x+dx*u,y,z+dz*u];
      bar(f(0,1.375),f(1,1.375),.072,.164,bronze);
      bar(f(0,1.33),f(1,1.33),.032,.127,0xebac6d,true);
      for(const y of [.59,.943])bar(f(0,y),f(1,y),.052,.073,bronze);
      const count=Math.ceil(len/.61);
      for(let k=1;k<count;k++){
        const u=k/count;
        bar(f(u,.59),f(u,1.32),.039,.039,bronze);
        if(k%2)continue;
        const delta=.144/len;
        for(const d of [-1,1])for(const v of [-1,1]){
          bar(f(u,.942+d*.152),f(u+v*delta,.942),.026,.026,brass);
        }
      }
    }
    commit('九曲桥 · 铜格与扶手',195);
  }
  library();pavilion();arena();theatre();
  return {bridge,pool,update(pos,quality){
    for(const {m,range} of groups)m.visible=m.boundingSphere.distanceToPoint(pos)<range*[.52,.81,1][quality];
  }};
}
