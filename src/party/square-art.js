import * as T from 'three';
import {cityCycle} from '../city-cycle.js';
import {axis,campusPoint} from '../library-plan.js';
import {roomOutfit} from '../online/outfits.js';
import {forms,plaza,screens,pick,field} from './square.js';
import {pieces,blob,panelTexture,label,ring} from './art.js';

const {PI,sin,cos}=Math;
const metal=0x2d484b,wood=0xb57843,brass=0xffc467;
function geometry(form){
  const {box,round,add,geometry}=pieces();
  if(form===0)cityCycle(({geometry,color})=>add(geometry,color==='enamel'?0x16a29b:color),true);
  if(form===1){
    for(let i=0;i<6;i++)box(0,.449,-.272+i*.098,1.842,.052,.087,i%2?wood:0xc68954);
    for(let i=0;i<3;i++)box(0,.605+i*.113,-.281-i*.012,1.84,.098,.044,wood,-.1);
    for(const s of [-.731,.731]){
      box(s,.422,0,.069,.07,.644,metal);
      for(const z of [-.23,.236])box(s,.211,z,.075,.422,.083,metal);
      box(s,.622,-.32,.054,.542,.053,metal,-.1);
      box(s,.567,.141,.035,.26,.039,metal);box(s,.692,-.067,.072,.045,.468,metal);
    }
  }
  if(form===2){
    round(0,.281,0,.392,.305,.542,0xb97554,28);
    round(0,.519,0,.419,.412,.093,0xf2c5a0,28);
    round(0,.559,0,.371,.369,.026,0x443732,28);
    round(0,.741,0,.064,.107,.45,0x644836);
    for(let i=0;i<33;i++){
      const a=i*2.39996,r=.359*Math.sqrt(i/33),y=1.131-.433*i/33;
      const x=r*cos(a),z=r*sin(a);
      add(new T.DodecahedronGeometry(.175).scale(1,.951,1).rotateY(a).translate(x,y,z),
        [0x406e3b,0x54864b,0x6e9b4f,0x527c34,0x709c56][i%5]);
      if(i%3===0)add(new T.IcosahedronGeometry(.057).translate(x*1.38,y+.122,z*1.38),i%2?0xffd058:0xffede2);
    }
  }
  if(form===3){
    for(const s of [-1,1]){
      const x=s*.28,t=s>0?0x497870:0x306392;
      box(x,.415,0,.518,.766,.592,t);box(x,.887,0,.548,.224,.63,metal);
      box(x,1.014,0,.55,.069,.657,0x879a99);
      box(x,.873,.321,.388,.132,.018,0x16212a);
      box(x,.791,.328,.405,.028,.036,brass);
      for(const d of [-1,1]){
        box(x,.52,d*.298,.099,.12,.012,0xf6f2d8);
        box(x,.61,d*.298,.14,.029,.012,0xf6f2d8);
        box(x,.37,d*.298,.21,.018,.012,0xf6f2d8);
      }
    }
    box(0,.048,0,1.164,.094,.641,metal);
  }
  return geometry();
}
function billboards(group){
  const {box,solid}=pieces();
  const banners=['图书漂流','校园市集','摄影社','骑行社'];
  screens.forEach(([x,z],i)=>{
    const map=panelTexture(768,418,(g,w,h)=>{
      const bg=[['#15454b','#238a7a'],['#7f3b38','#c55735'],['#233c61','#527d9c'],['#165046','#628447']][i];
      const gradient=g.createLinearGradient(0,h,w,0);gradient.addColorStop(0,bg[0]);gradient.addColorStop(1,bg[1]);
      g.fillStyle=gradient;g.fillRect(0,0,w,h);
      g.fillStyle='#f9c96a';g.beginPath();g.arc(610,179,103,0,PI*2);g.fill();
      g.strokeStyle='#fff5d9';g.lineWidth=8;
      for(let k=0;k<6;k++){
        g.beginPath();g.arc(686,481,162+k*26,PI,PI*2);g.stroke();
      }
      g.fillStyle='#fff6df';g.font='bold 24px system-ui';g.fillText('JIULONGHU    /    0'+(i+1),44,63);
      g.fillRect(44,100,59,5);
      g.font='bold 84px "PingFang SC",sans-serif';g.fillText(banners[i],42,231);
      g.font='34px "PingFang SC",sans-serif';g.fillText('九龙湖  ·  社团开放日',46,360);
    });
    box(x,1.36,z,2.88,1.62,.106,metal);
    for(const s of [-1,1]){
      box(x+s*1.212,.421,z,.078,.849,.081,metal);
      box(x+s*1.212,.059,z,.11,.099,.626,metal);
      label(group,2.81,1.543,map,x,1.36,z+s*.061,s>0?0:PI);
    }
  });
  for(const s of [-1,1]){
    box(0,.019,s*8,46,.023,.087,brass);
    box(23*s,.019,0,.087,.023,16,brass);
    for(let i=0;i<=10;i++){
      const x=-23+i*4.6;
      box(x,.323,s*8,.064,.646,.064,metal);box(x,.659,s*8,.107,.116,.107,brass);
    }
    for(const h of [.32,.52]){
      box(0,h,s*8,46,.023,.026,0x188174);
      box(s*23,h,0,.025,.025,16,0x188174);
    }
    for(const z of [-4,0,4]){
      box(23*s,.323,z,.064,.646,.064,metal);box(23*s,.659,z,.107,.116,.107,brass);
    }
  }
  solid(group,'社团开放日 · 展架与围绳');
}
export function squareArt({scene,makeActor,state,network}){
  const root=new T.Group();root.visible=false;root.rotation.y=axis;
  root.position.set(...campusPoint(0,plaza.y+.009,plaza.v));root.name='校园躲猫猫 · 社团开放日';scene.add(root);
  billboards(root);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
  const geometries=forms.map((_,i)=>geometry(i));
  const shadows=blob(),plane=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const size=[[1.03,2.41],[2.56,1.35],[1.36,1.36],[1.82,1.22]];
  function object(){
    const mesh=new T.Mesh(geometries[0],mat),shade=new T.Mesh(plane,shadows);
    mesh.castShadow=mesh.receiveShadow=true;shade.position.y=.006;mesh.add(shade);root.add(mesh);
    return p=>{
      mesh.visible=!!p;
      if(!p)return;
      mesh.geometry=geometries[p.form];mesh.position.set(p.x,0,p.z);mesh.rotation.y=p.turn*PI/2;
      shade.scale.set(size[p.form][0],1,size[p.form][1]);
    };
  }
  const props=[],students=Array.from({length:6},object);
  const watch=ring(0xffcb58),self=ring(0x38e7c3);
  root.add(watch,self);
  const avatar=makeActor(scene),shade=new T.Mesh(plane,shadows);
  avatar.root.visible=false;shade.scale.set(1.45,1,1.45);root.add(shade);
  let ready=false,uniform='',layout,seed,heading=0;
  avatar.ready.then(()=>ready=true);
  function mark(mesh,target){
    mesh.visible=!!target;
    if(!target)return;
    mesh.position.set(target.x,.024,target.z);
    const s=size[target.form],odd=target.turn%2;
    mesh.scale.set(s[odd?1:0]*.48+.135,s[odd?0:1]*.48+.135,1);
  }
  function draw(g,me,dt,camera,look,first){
    root.visible=true;
    if(first)uniform='';
    if(g.seed!==seed){
      seed=g.seed;layout=field(seed);
      layout.props.forEach((item,i)=>(props[i]??=object())(item));
    }
    const seeker=g.players[g.seeker],blind=me.seeker&&(g.phase==='cover'||g.phase==='ready');
    const focus=me.found?seeker:me;
    for(let i=0;i<students.length;i++){
      const p=g.players[i];students[i](p&&!p.seeker&&!p.found&&!p.out&&!blind&&!me.found?p:null);
    }
    const pos=new T.Vector3(...campusPoint(seeker.x,plaza.y+.019,plaza.v+seeker.z));
    avatar.root.visible=ready&&g.phase==='live';
    if(avatar.root.visible){
      const key=seeker.outfit+seeker.female+seeker.bot+me.seeker;
      if(first||uniform!==key){
        avatar.dress(!network&&me.seeker?state.wardrobe:roomOutfit(seeker.outfit));
        avatar.setGender(seeker.female?'female':'male');uniform=key;
      }
      avatar.root.position.copy(pos);avatar.root.rotation.y=axis+seeker.yaw;
      avatar.animate(dt,seeker.speed,false,false);avatar.finishHair();
    }
    shade.visible=avatar.root.visible;shade.position.set(seeker.x,.009,seeker.z);
    mark(self,focus.seeker?null:focus);
    const target=me.seeker&&g.phase==='live'&&pick({field:layout,players:g.players},me,look.yaw);
    mark(watch,target);
    // A high shoulder keeps nearby bikes on screen. Raise the camera over
    // an exhibition board instead of clipping through its poster.
    const yaw=look.yaw,d=camera.aspect<1?5.45:4.75;
    let distance=d,raise=0;
    const h=focus.seeker?1.11:.73;
    for(const [x,z] of screens){
      for(let t=.12;t<distance;t+=.12){
        if(Math.abs(focus.x+sin(yaw)*t-x)<1.66&&Math.abs(focus.z+cos(yaw)*t-z)<.47){
          if(t>2.25)distance=t-.16;
          else raise=Math.max(raise,Math.min(4.7,(2.4-h)*d/t));
          break;
        }
      }
    }
    const height=Math.max(raise,Math.tan(look.pitch)*distance);
    const desired=Math.atan2(height,distance);
    heading=first||desired>heading?desired:T.MathUtils.damp(heading,desired,7,dt);
    camera.position.set(...campusPoint(focus.x+sin(yaw)*distance,plaza.y+h+Math.tan(heading)*distance,plaza.v+focus.z+cos(yaw)*distance));
    camera.rotation.set(-heading,axis+yaw,0,'YXZ');
    return {centre:new T.Vector3(...campusPoint(focus.x,plaza.y,plaza.v+focus.z)),target,blind,speed:focus.speed};
  }
  return {draw,hide(){avatar.root.visible=root.visible=false}};
}
