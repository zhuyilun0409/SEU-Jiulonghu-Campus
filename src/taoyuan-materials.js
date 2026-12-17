import {compact,lightMode} from './web-bridge.js';
import {ink} from './calligraphy.js';
import {title as letter,brush,sans} from './lettering.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {axis,campus} from './taoyuan-plan.js';

const up=new T.Vector3(0,1,0), tau=2*Math.PI;
// One shared type atlas for the two colleges, the passage and the courtyard.
// The illustrations are drawn locally and do not need a font or image server.
function typeAtlas(){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=compact?1024:2048;
  const g=sheet.getContext('2d'),cache=new Map(),pieces=[];
  if(compact)g.scale(.5,.5);
  let x=4,y=932,row=0,illustrations=0;
  function stamp(title,sub,bg,tone,format,w,h){
    const key=[title,sub,bg,tone,format].join('/');
    if(cache.has(key))return cache.get(key);
    const cursor=[x,y,row];
    if(format){
      if(illustrations>=12)throw Error('桃园插画图集超出容量');
      x=4+304*(illustrations%6);y=4+464*Math.floor(illustrations++/6);
    }
    if(x+w+4>2048){x=4;y+=row+8;row=0}
    if(y+h+4>2048)throw Error('桃园标牌图集超出容量');
    const rect=[x,y,w,h];cache.set(key,rect);
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}
    g.textAlign='center';g.textBaseline='middle';
    function text(str,k,v,font,weight='600'){
      if(font.includes('Kaiti')){font='CampusBrush,'+font;weight='400'}
      g.fillStyle=tone;g.font=weight+' '+k+'px '+font;if(!ink(g,str,w/2,v,w*.95,h*.88))g.fillText(str,w/2,v,w*.92);
    }
    if(format==='landscape'){
      g.fillStyle='#df8b5e';g.beginPath();g.arc(w*.7,h*.5,w*.108,0,tau);g.fill();
      for(let j=0;j<5;j++){
        g.fillStyle=['#c9c8aa','#8aa29b','#537576','#34545a','#203d42'][j];
        g.beginPath();g.moveTo(0,h);
        for(let i=0;i<=w;i++)g.lineTo(i,h*(.59+.079*j+.08*Math.sin(i*.015+j*3)+.026*Math.sin(i*.041+j*2)+.009*Math.cos(i*.129)));
        g.lineTo(w,h);g.fill();
      }
    }else if(format==='orbit'){
      g.strokeStyle='#87c5c5';g.lineWidth=1.65;
      for(let i=0;i<12;i++){
        g.beginPath();g.ellipse(w*.54,h*.76,w*.51,h*.157,i*.127-.72,0,tau);g.stroke();
      }
      for(let i=0;i<63;i++){
        g.fillStyle=i%3?'#ffd086':'#e4fffe';
        g.beginPath();g.arc(w*(.5+.49*Math.sin(i*31.1)),h*(.66+.32*Math.sin(i*28.7)),i%4+1.8,0,tau);g.fill();
      }
    }
    if(format==='vertical'){
      g.fillStyle=tone;
      if(!ink(g,title,w*.5,h*.5,w*.94,h*.95))
        for(let i=0;i<title.length;i++)text(title[i],h*.215,h*(i+.53)/title.length,'"Kaiti SC","STKaiti","Songti SC",serif','bold');
    }else if(format){
      text(title,Math.floor(w*.14),h*.163,'"Songti SC","STSong",serif');
      text(sub,w*.047,h*.29,'system-ui','500');
    }else{
      const arrow=title.match(/[←→↑]/)?.[0];
      const name=title.replace(/[←→↑]/,'').trim();
      const lh=sub?h*.55:h*.72,cy=sub?h*.388:h*.5;
      const room=arrow?lh*1.12:0;
      const center=(w+(arrow==='←'?room:-room))*.5;
      g.fillStyle=tone;
      if(arrow){
        g.save();g.translate(arrow==='←'?room*.54:w-room*.54,cy);
        g.rotate(arrow==='←'?Math.PI:arrow==='↑'?-Math.PI*.5:0);
        g.scale(lh,lh);g.strokeStyle=tone;g.lineWidth=.06;g.lineCap=g.lineJoin='round';
        g.beginPath();g.moveTo(-.31,0);g.lineTo(.31,0);g.moveTo(.072,-.245);g.lineTo(.31,0);g.lineTo(.072,.245);g.stroke();g.restore();
      }
      const navigation=arrow&&!name.includes('书院');
      letter(g,name,center,cy,w*.94-room,lh,lh*.07,navigation?sans:brush,navigation?600:400);
      if(sub)letter(g,sub,w*.5,h*.84,w*.94,h*.16,h*.015,sans,550);
    }
    g.restore();if(format)[x,y,row]=cursor;
    else{x+=w+8;row=Math.max(row,h)}
    return rect;
  }
  function sign(title,sub,x,y,z,w,h,rot=0,bg='',tone='#ffebbc',format=''){
    const pw=format==='vertical'?Math.round(456*w/h):format?296:w>4?640:w>2?422:252,ph=format?456:Math.round(pw*h/w);
    const [a,b,l,k]=stamp(title,sub,bg,tone,format,pw,ph);
    const plane=new T.PlaneGeometry(w,h),uv=plane.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(a+1+(l-2)*uv.getX(i))/2048,1-(b+1+(k-2)*(1-uv.getY(i)))/2048);
    pieces.push(plane.rotateY(rot).translate(x,y,z));
  }
  function finish(){
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshBasicMaterial({map,alphaTest:.36}));
    pieces.forEach(p=>p.dispose());mesh.name='桃园 · 院名与展陈';return mesh;
  }
  return {sign,finish};
}

// Bake small-scale occlusion and warm ceiling pools in the same metre grid as
// the furniture. This keeps indoor lighting local even with shadows disabled.
function surfaceLight(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=lightMode?512:1024;
  const c=canvas.getContext('2d');c.scale(canvas.width/128,canvas.width/128);c.translate(64,64);
  c.fillStyle='black';c.fillRect(-64,-64,128,128);c.globalCompositeOperation='lighter';
  function dab(x,z,w,d,warm){
    c.save();c.translate(x,z);c.scale(w,d);
    const glow=c.createRadialGradient(0,0,0,0,0,1),ch=warm?'#ed0000':'#00ca00';
    glow.addColorStop(0,ch);glow.addColorStop(.45,ch+'8b');glow.addColorStop(1,ch+'00');
    c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  return {map,dab};
}

export function peachKit(scene,world,light,seats,random){
  const root=new T.Group();root.position.set(656,0,-408);root.rotation.y=axis;
  root.name='桃园 · 七八舍围合';scene.add(root);
  const {map,dab}=surfaceLight(),atlas=typeAtlas();
  const solid=kind=>{
    const material=new T.MeshStandardMaterial({roughness:kind==='wood'?.49:.79});
    material.customProgramCacheKey=()=> 'peach-v3-'+kind;
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{day:light.day,shadeMap:{value:map}});
      shader.vertexShader='varying vec3 courtP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n courtP=(instanceMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='uniform float day;uniform sampler2D shadeMap;varying vec3 courtP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=courtP;
        vec2 uv=p.xz+vec2(0.,1.)*p.y;
        vec2 atlasUV=.5+vec2(p.x,-p.z)/128.;
        vec2 baked=texture2D(shadeMap,atlasUV).rg;
        float outside=smoothstep(-11.,-9.,p.z)+1.-smoothstep(-26.,-24.,p.z);
        float indoor=1.-outside;
        float floorAO=1.-baked.g*.64*(1.-smoothstep(.17,1.,p.y));
        float warmth=baked.x;
        ${kind==='wood'?`
          float lane=floor(uv.y*6.);
          float wave=sin(uv.x*1.42+lane*11.)*.019+sin(uv.x*.41)*.056;
          float grain=uv.y*171.+p.x*.13+wave*7.;
          float t=.94+.06*sin(7.3*lane)+(.078*sin(grain)+.041*sin(grain*3.31))*(1.-smoothstep(.5,4.,fwidth(grain)));
          t-=.16*smoothstep(.966,.999,fract(uv.y*6.));
          diffuseColor.rgb*=t;
        `:kind==='tile'?`
          vec2 cell=uv/vec2(1.18,.59);
          vec2 edge=.5-abs(fract(cell)-.5);
          float joint=1.-smoothstep(.002,.011+fwidth(cell.x),min(edge.x,edge.y));
          diffuseColor.rgb*=.975+.026*sin(dot(floor(cell),vec2(17.1,37.9)))-.28*joint;
        `:''}
        diffuseColor.rgb*=floorAO;
        float passage=step(39.,p.z)*step(p.z,55.)*step(abs(p.x),6.);
        totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.77,.54)*(.25+warmth*.41)*indoor+
           vec3(1.,.66,.31)*(.17*passage+warmth*.81*(1.-day)));
      `);
    };
    return material;
  };
  const bulb=new T.MeshStandardMaterial({emissive:0xffd59f,roughness:.3});
  const glass=new T.MeshPhysicalMaterial({color:0x93ced5,transparent:true,opacity:.16,roughness:.21,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  // Opaque architectural glass: the playable room exists in a different scene.
  const privacy=new T.MeshStandardMaterial({roughness:.29,metalness:.23});
  privacy.onBeforeCompile=shader=>{
    shader.uniforms.day=light.day;
    shader.vertexShader='varying vec3 paneP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npaneP=(instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='uniform float day; varying vec3 paneP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=paneP.x+paneP.z*.51;
      float height=paneP.y;
      float edge=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),2.);
      float ripple=.042*sin(14.*x)+.067*sin(6.4*x)+.12*sin(x*2.4);
      float sky=smoothstep(1.28,2.31,height+ripple+normalize(vViewPosition).y*1.2);
      float etched=1.-smoothstep(.047,.055,abs(height-1.28));
      etched+=.7*(1.-smoothstep(.006,.011,abs(height-1.199)));
      float bronze=smoothstep(.98,.995,sin(5.5*x+5.*height));
      etched*=1.-.28*bronze;
      float lightBay=.32+.24*fract(sin(floor(x*.52)*33.)*45.);
      vec3 tint=mix(vec3(.018,.053,.055),vec3(.13,.22,.27),sky);
      totalEmissiveRadiance+=day*(tint+edge*.22)+(1.-day)*vec3(.71,.43,.19)*lightBay*(.37+.48*sky);
      totalEmissiveRadiance+=vec3(.25,.28,.26)*etched;
    `);
  };
  const materials={paint:solid('paint'),wood:solid('wood'),tile:solid('tile'),bulb,glass,privacy};
  const pieces={box:new T.BoxGeometry(),soft:new RoundedBoxGeometry(1,1,1,1,.09),
    tube:new T.CylinderGeometry(.5,.5,1,12),ball:new T.SphereGeometry(.5,12,8),
    tyre:new T.TorusGeometry(.298,.024,6,24),ring:new T.TorusGeometry(1,.046,8,64),leaf:new T.SphereGeometry(.5,6,4)};
  // A cut-through circular opening in the timber screen, visible from both sides.
  const outline=new T.Shape();
  outline.moveTo(-2,-1.5);outline.lineTo(2,-1.5);outline.lineTo(2,1.5);outline.lineTo(-2,1.5);outline.closePath();
  const cut=new T.Path();cut.absarc(0,0,1.09,0,tau,true);outline.holes.push(cut);
  pieces.window=new T.ExtrudeGeometry(outline,{depth:.11,bevelEnabled:false,curveSegments:36});
  const batches=new Map(),targets=[],q=new T.Object3D(),rgb=new T.Color();
  const rot=a=>new T.Quaternion().setFromAxisAngle(up,a);
  let region='门庭';
  function put(geo,mat,tint,x,y,z,w,h,d,turn=0,detail=false){
    const id=[region,geo,mat,+detail].join('/');
    let list=batches.get(id);if(!list)batches.set(id,list=[]);
    q.position.set(x,y,z);q.scale.set(w,h,d);
    if(typeof turn==='number')q.rotation.set(0,turn,0);else q.quaternion.copy(turn);
    q.updateMatrix();
    list.push(...q.matrix.elements,...rgb.set(tint).toArray());
  }
  function body(x,y,z,w,h,d,turn=0){
    const [a,b]=campus(x,z);
    world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(a,y,b).setRotation(rot(axis+turn)));
    if(y-h*.5<.54&&h>.26&&w<10&&d<6)dab(x,z,.62*w+.22,.69*d+.19,false);
  }
  function box(tint,x,y,z,w,h,d,material='paint',collide=false,angle=0,detail=false){
    put('box',material,tint,x,y,z,w,h,d,angle,detail);
    if(collide)body(x,y,z,w,h,d,angle);
  }
  function pipe(tint,a,b,r,material='paint',detail=false){
    const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p),length=v.length();
    p.addScaledVector(v,.5);
    put('tube',material,tint,p.x,p.y,p.z,2*r,length,2*r,new T.Quaternion().setFromUnitVectors(up,v.normalize()),detail);
  }
  function chair(x,y,z,a=0){
    const [u,v]=campus(x,z);
    seats.push({point:new T.Vector3(u,y,v),yaw:axis+a});
  }
  function finish(){
    for(const [key,list] of batches){
      const [section,shape,mat,detail]=key.split('/');
      const m=new T.InstancedMesh(pieces[shape],materials[mat],list.length/19);
      for(let i=0;i<m.count;i++){
        m.setMatrixAt(i,q.matrix.fromArray(list,19*i));m.setColorAt(i,rgb.fromArray(list,19*i+16));
      }
      m.name=section+' · '+shape+' '+mat;m.receiveShadow=!['bulb','glass'].includes(mat);
      m.computeBoundingSphere();root.add(m);
      targets.push({m,close:detail==='1',shadow:m.receiveShadow&&mat!=='tile'});
    }
    batches.clear();
    const signs=atlas.finish();root.add(signs);
    const local=new T.Vector3();
    return (pos,quality)=>{
      root.visible=Math.abs(pos.x-656)<420&&Math.abs(pos.z+408)<420;
      if(!root.visible)return;
      local.copy(pos).sub(root.position).applyAxisAngle(up,-axis);
      bulb.emissiveIntensity=.73+1.49*(1-light.day.value);
      signs.visible=local.length()<196;
      for(const {m,close,shadow} of targets){
        const dist=m.boundingSphere.distanceToPoint(local);
        m.visible=dist<(close?[22,50,84]:[123,213,327])[quality];
        m.castShadow=m.visible&&shadow&&dist<65;
      }
    };
  }
  return {put,body,box,pipe,chair,sign:atlas.sign,random,finish,zone:name=>region=name,
    pool:(x,z,w=3.7,d=3.7)=>dab(x,z,w,d,true)};
}
