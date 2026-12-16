import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {makeMentor} from './mentor-model.js';
import {origin} from './academy-kit.js';

const $=id=>document.getElementById(id);
const topics=[
  ['想找个安静的地方自习','顺着这条过道往里走，右边的弧形玻璃砖后面有一排卡座。要是想和同学一起写作业，就坐旁边的白色长桌吧。'],
  ['书院里有什么值得看看？','两排书架之间留了一条小路，穿过去就是靠窗的文化展廊。沿着玻璃窗走，找找“积健为雄”这四个字。'],
  ['最近有点跟不上进度','有时候，最难的是说清楚自己卡在了哪一步。挑一道今天没弄懂的题，带上你的草稿，找同学一起看看。咱们明天再聊聊进展，好吗？']
];
export const spot={x:-13.934,z:-2.119};
export function adviser(scene,world,state){
  const x=origin+spot.x,z=spot.z;
  const model=makeMentor(scene,x,z);
  world.createCollider(R.ColliderDesc.capsule(.564,.245).setTranslation(x,.826,z));
  const dialog=$('mentorChat'),text=$('mentorLine'),menu=$('mentorTopics'),tag=$('mentorTag');
  const aim=new T.Vector3(),projected=new T.Vector3();
  // Keep portrait projection independent of the player's orbit and saved zoom.
  const portrait=new T.PerspectiveCamera(34,1,.08,60);
  portrait.userData.portrait=true;
  const shade=document.createElement('canvas');shade.width=shade.height=64;
  const c=shade.getContext('2d'),gradient=c.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#18102399');gradient.addColorStop(1,'#18102300');
  c.fillStyle=gradient;c.fillRect(0,0,64,64);
  const shadow=new T.Mesh(new T.PlaneGeometry(.85,.65),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.011,z);scene.add(shadow);
  for(const [q,a] of topics){
    const b=document.createElement('button');
    b.textContent=q;b.type='button';b.className='action';
    b.onclick=()=>{
      text.textContent=a;model.speak();
      for(const button of menu.children)button.setAttribute('aria-pressed',String(button===b));
    };
    menu.append(b);
  }
  dialog.addEventListener('close',()=>document.body.classList.remove('mentor-speaking'));
  function open(){
    const when=state.hour<6||state.hour>=18?'晚上好':state.hour<11?'早上好':state.hour<14?'中午好':'下午好';
    text.textContent=when+'，同学！刚下课吗？我正好在收拾讲稿。要是有事想聊，咱们就在这儿坐一会儿。';
    for(const b of menu.children)b.setAttribute('aria-pressed','false');
    document.body.classList.add('mentor-speaking');dialog.showModal();model.speak();
  }
  function near(p){
    return Math.abs(p.y)<.5&&p.z> -2.37&&Math.hypot(p.x-x,p.z-z)<2.35;
  }
  function frame(dt,p,camera,actor,busy){
    const speaking=dialog.open;
    model.update(dt,p,speaking);
    tag.hidden=true;
    if(speaking){
      actor.visible=false;
      const mobile=camera.aspect<=1,dist=mobile?1.64:1.348;
      portrait.setViewOffset(innerWidth,innerHeight,mobile?0:innerWidth*.169,0,innerWidth,innerHeight);
      portrait.position.set(x-dist*.976,1.536,z-.215*dist);
      portrait.lookAt(aim.set(x,mobile?1.261:1.411,z));
    }
    if(speaking||busy||Math.abs(p.x-x)>9||p.z< -2.37||p.z>2.5||p.x>origin-9.43)return;
    camera.updateMatrixWorld();
    projected.set(x,1.757,z).project(camera);
    if(projected.z>1||projected.z< -1||Math.abs(projected.x)>.92||Math.abs(projected.y)>.9)return;
    tag.style.left=(.5+.5*projected.x)*100+'%';tag.style.top=(.5-.5*projected.y)*100+'%';
    tag.hidden=false;
  }
  return {model,near,frame,open,portrait};
}
