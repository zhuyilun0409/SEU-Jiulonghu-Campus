import {officeArea} from './office-plan.js';
import {gardenReserve} from './east-bank.js';
import {eastGarden} from './east-garden.js';
import {onPeachLawn} from './peach-lawn.js';
import {onIsland} from './peach-roundabout.js';
import {inBlueCourt} from './peach-sport.js';
import {onTrail} from './lake-trails.js';
import {onCrossing} from './lake-bridge.js';
import {openGround,goldenBank} from './shore-planting.js';
import surveyed from './hd-survey.json';
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {forecourtTree} from './dining.js';
import {solarRoofs} from './roof-survey.js';
import {athletics} from './athletics.js';
import {labGrounds} from './engineering.js';
import {axisGarden,inGarden} from './axis-garden.js';
import {outdoors,places} from './map.js';
import {inApproach} from './gates.js';

const yaw=.063,cs=Math.cos(yaw),sn=Math.sin(yaw);
// Preserve a free sight line between the arrival point and the default
// third-person camera, including locations away from the residence precinct.
const arrivals=places.map(([,x,z,a])=>[x,z,Math.sin(a),Math.cos(a)]);
export function blocksArrival(x,z){
  return arrivals.some(([u,v,s,c])=>{
    const dx=x-u,dz=z-v,t=dx*s+dz*c;
    return t> -1.18&&t<6.63&&Math.abs(dx*c-dz*s)<1.3;
  });
}
const colors=[0x345a45,0x446947,0x567843,0x71873c,0x7d9544];
function avoid(x,z){
  const u=cs*x-sn*z,v=sn*x+cs*z;
  return inGarden(x,z)||Math.abs(u)<41&&v> -355&&v<108||
    Math.abs(u)<90&&v>40&&v<164||v>135&&v<383&&Math.hypot(u+2,v-132)<251||
    Math.abs(u)<48&&v>577&&v<790||x>275&&x<486&&z> -167&&z<131||
    x>565&&x<750&&z< -315&&z> -492||inApproach(x,z,6);
}

// Sparse spatial index of current trunks. Avoid replanting an area where the
// original model already has continuous cover.
function existing(scene){
  const cells=new Map(),tile=(i,j)=>i+j*1024;
  function add(x,z){
    const key=tile(Math.floor(x/6),Math.floor(z/6));
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push([x,z]);
  }
  for(const m of scene.children){
    if(!m.name.startsWith('林带 '))continue;
    const p=m.geometry.attributes.position;
    for(let j=0;j<p.count;j+=39)add(p.getX(j),p.getZ(j));
  }
  function occupied(x,z,r){
    const a=Math.floor(x/6),b=Math.floor(z/6);
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const list=cells.get(tile(i,j));
      if(list)for(const [u,v] of list)if((x-u)**2+(z-v)**2<r*r)return true;
    }
    return false;
  }
  return {add,occupied};
}

function canopy(ctx,road,data){
  const {scene,type,put,planting,lawn,light,random,frame}=ctx;
  // A distant ground plane and tree belts keep the athletic fields from
  // ending at the sky. This backdrop has no collision beyond the campus.
  const ground=new T.Mesh(new T.PlaneGeometry(5200,5200).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x668049}));
  ground.position.y=-2.1;ground.receiveShadow=true;ground.name='校界外 · 远郊底色';scene.add(ground);
  const trunk=existing(scene),stats=scene.userData.aerial,f=frame(0,0,yaw);
  const crown=new T.DodecahedronGeometry(1,0);
  const cp=crown.getAttribute('position');
  for(let i=0;i<cp.count;i++){const q=new T.Vector3().fromBufferAttribute(cp,i).normalize();cp.setXYZ(i,q.x,q.y,q.z)}
  crown.setAttribute('normal',cp.clone());
  // Share the 24 distinct position / normal / UV tuples across all 36 faces.
  type('林荫',mergeVertices(crown),new T.MeshLambertMaterial({map:light.crownMap.value}),655,3,true,'crown');
  type('行道树干',new T.CylinderGeometry(.55,1,1,10,1,true),new T.MeshLambertMaterial(),530,0,true,'bark');
  function plant(p,h,r,tone){
    const {x,y,z}=p;
    // Consume the original random sequence even for omitted trees. The rest
    // of the lake and the planted streets should stay in their old locations.
    if(y>-.8&&(gardenReserve(x,z)||officeArea(x,z)||onPeachLawn(x,z)||openGround(x,z)||onIsland(x,z)||x>882&&x<923&&z>-374&&z<-177||forecourtTree(x,z)||blocksArrival(x,z)||onTrail(x,z)||onCrossing(x,z)||inBlueCourt(x,z))){
      for(let j=0;j<33;j++)random();
      trunk.add(x,z);return;
    }
    trunk.add(x,z);stats.trees++;
    if(y>-.8)planting.trunks.push([x,y,z,h,r,tone,.022*h]);
    planting.shade(x,z,r*1.31);
    // Consume the 1 + 5*5 + 3 + 4 original random draws so other
    // surveyed trees, props and street furniture don't move.
    if(y>-.8&&goldenBank(x,z)){for(let i=0;i<33;i++)random();return}
    put('行道树干',new T.Vector3(x,y+.31*h,z),0,h*.022,h*.64,h*.022,0x645347);
    const offset=random()*6.28;
    for(let i=0;i<6;i++){
      const a=offset+i*2.4,rad=i===5?.06:r*(.27+.24*random());
      const size=r*(.53+.19*random()),elevation=(i===5?.806:.59+random()*.132)*h;
      const mid=new T.Vector3(x+Math.sin(a)*rad,y+elevation,z+Math.cos(a)*rad);
      const hue=new T.Color(tone).multiplyScalar((i===5?1.19:.71)+random()*.37);
      put('林荫',mid,a,size*.81,.183*h*(.87+.33*random()),size*.79,hue);
      if(i<4){
        const q=mid.clone().add(new T.Vector3(Math.sin(a)*size*.87,-.37*size,Math.cos(a)*size*.87));
        const rot=new T.Quaternion().setFromEuler(new T.Euler(.4+random(),a,0,'YXZ'));
        put('冠',q,rot,2.1*size,2.05*size,1,hue);
      }
    }
  }
  // Other gardens also place instances of these two materials. On small
  // devices retain the mesh tree belts instead of adding a second canopy.
  if(!data.length){labGrounds(ctx,plant);return}
  const edge=frame(0,0,yaw);
  for(let row=0;row<4;row++)for(let k=0;k<164;k++){
    const v=k*8.4-638+random()*4;
    if(Math.abs(v-132)<32)continue;
    const p=edge.point(1067-v*.052+row*10+random()*6,-2.1,v);
    plant(p,11+random()*8,4.7+random()*2.37,colors[k%4]);
  }
  for(let row=0;row<4;row++)for(let k=0;k<111;k++){
    const u=k*8-671+random()*4;
    if(Math.abs(u)<78)continue;
    const p=edge.point(u,-2.1,800-u*.078+row*9+random()*5);
    plant(p,10+random()*7,4.25+random()*2.38,colors[k%4]);
  }
  stats.backdrop=stats.trees;
  stats.trees=0;
  labGrounds(ctx,plant);
  stats.courts=stats.trees;
  // Image 1962 shows a regular tree line along the grass side of the arc road.
  for(let i=0;i<115;i++){
    const a=.066+i*(Math.PI-.132)/114;
    const u=-2+Math.cos(a)*249.15,v=128+Math.sin(a)*249.15;
    if(Math.abs(u)<43||v<145||![.74,1.31,1.84,2.41].every(t=>Math.abs(t-a)>.028))continue;
    const p=f.point(u,0,v);
    if(!lawn(p)||road(p)||trunk.occupied(p.x,p.z,3.4))continue;
    plant(p,5.88+random()*1.94,2.92+random()*.71,colors[2+i%3]);
    stats.arc++;
  }
  const sports=[[985.45,-214.38,-.043,101,172],[942.68,495.33,-.043,90,172],[-420.58,694.9,0,90,164]];
  for(const [u,v,a,w,d] of sports){
    const origin=f.point(u,0,v),pitch=frame(origin.x,origin.z,yaw+a);
    for(let j=-d;j<=d;j++)for(let i=-w;i<=w;i++){
      const p=pitch.point(.5*i,0,.5*j);
      ctx.grass[Math.floor((p.x+900)*2)+4096*Math.floor((p.z+800)*2)]=0;
    }
  }
  // Stereo heights take precedence in the two registered flight strips.
  // Keep the ground test and path exclusions of the pedestrian mesh.
  stats.stereo={lake:0,peach:0};
  for(const key of ['peach','lake']){
   for(const [x,z,height,confidence,chroma] of surveyed[key]){
    if(confidence<.21||height<3.5||avoid(x,z)||blocksArrival(x,z))continue;
    const p=new T.Vector3(x,0,z),h=lawn(p);
    if(!h||h>11||road(p)||!outdoors(x,z)||trunk.occupied(x,z,5.67))continue;
    if(!lawn({x:x+1.8,z})||!lawn({x:x-1.8,z})||!lawn({x,z:z+1.8})||!lawn({x,z:z-1.8}))continue;
    if(key==='lake'&&Math.hypot(x+202,z+49)<14.6)continue;
    p.y=(h-1)*.01-.04;
    const scaled=T.MathUtils.clamp(height*.83+1.5,5.25,12.68);
    plant(p,scaled,Math.min(4.98,scaled*(.31+confidence*.128)),colors[T.MathUtils.clamp(Math.floor((chroma-.217)*11),0,4)]);
    stats.stereo[key]++;
   }
  }
  // The survey is a confidence field, not individual GPS-tagged trees.
  // Sample the most reliable cells first. Keep both shoulders and open lawn clear.
  for(const [lo,hi] of [[177,256],[117,177],[78,117]]){
    for(let i=0;i<data.length;i+=4){
      const value=data[i+2];
      if(value<lo||value>=hi||random()>.3+.45*value/255)continue;
      const p=f.point(data[i]*3-701+2*random(),0,data[i+1]*3-801+2*random());
      const {x,z}=p,h=lawn(p);
      if(!h||h>12||avoid(x,z)||trunk.occupied(x,z,value>168?5.2:5.9))continue;
      if(!lawn({x:x-1.9,z})||!lawn({x:x+1.9,z})||!lawn({x,z:z-1.9})||!lawn({x,z:z+1.9})||road(p)||!outdoors(x,z))continue;
      p.y=(h-1)*.01-.04;
      const hue=Math.max(0,Math.min(4,Math.floor((data[i+3]-72)/16+random()-.45)));
      const height=5.7+value*.014+random()*4.12;
      plant(p,height,Math.min(4.72,height*(.32+random()*.16)),colors[hue]);
    }
  }
}

export function aerial(ctx,grass,road,paths,data){
  const stats=ctx.scene.userData.aerial={trees:0,arc:0,hedges:0,benches:0,roofs:0};
  axisGarden(ctx,grass,paths);
  eastGarden(ctx,grass,paths);

  athletics(ctx);
  solarRoofs(ctx);
  canopy({...ctx,grass},road,data);
  return stats;
}
