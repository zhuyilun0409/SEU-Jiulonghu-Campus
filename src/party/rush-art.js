import * as T from 'three';
import {crowd,dress} from '../people/crowd.js';
import {runPace} from '../people/pose.js';
import {lightPeople} from '../night.js';
import {ring,blob} from './art.js';
import {rushPoint,fountainD,rushLength} from './rush-route.js';
import {rushDistance,rushLane,rushSwatch,isPower} from './rush.js';
import {collectPose,rushBody,turnBank,onBike} from './rush-contact.js';
import {wings,spread} from './rush-wing.js';
import {rushRoad} from './rush-road.js';
import {propFactory,medals,powerTint} from './rush-props.js';
import {rushPose} from './rush-pose.js';
import {runnerTints} from './sprint-ui.js';
import {compact} from '../web-bridge.js';

const {sin,cos,atan2,min,max,PI}=Math;
const {clamp,damp,smoothstep}=T.MathUtils;
const diff=(a,b)=>atan2(sin(b-a),cos(b-a));
function classmates(root,scene){
  const group=crowd(root,o=>lightPeople(o,scene));
  group.group.name='早八 · 同路的同学';
  const looks=[0,1,2,3,8,9,4,5,6,7];
  const wardrobe=Array.from({length:4*looks.length},(_,id)=>{
    const look=looks[id%looks.length];
    const role=look===6||look===7?'bike':look===4||look===5?'run':'walk';
    const swatch=rushSwatch(id%looks.length,Math.floor(id/looks.length));
    const r={look,role,id:id+1,swatch,cruise:role==='bike'?5.1:role==='run'?3.3:1.39};
    dress(r);
    r.pace=role==='bike'?r.cruise/(4.034*r.size):runPace(role==='run',r.cruise/r.size);
    return r;
  });
  const amber=new T.Object3D(),spots=new T.InstancedMesh(new T.RingGeometry(.9,1,48),
    new T.MeshBasicMaterial({color:0xffbd54,transparent:true,opacity:.93,depthWrite:false}),group.pool.length);
  amber.rotation.x=-PI/2;
  spots.name='早八 · 避让黄圈';spots.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(spots);
  let index=0;
  function place(d,lane,look,reverse,t,obstacle=false,turn=0,chat=0){
    if(index>=group.pool.length)return;
    const r=wardrobe[look],p=rushPoint(d,lane),a=group.pool[index++];
    a.lane=r;a.size=r.size;a.speed=chat?0:r.cruise;a.motion=chat?0:1;
    a.stride=chat?0:(t*r.pace+r.id*.67+d*.013)%1;
    a.odometer=t*a.speed;
    a.speaking=!!chat;a.gaze=chat*.16;
    a.root.position.set(p.x,obstacle?p.y+.012:p.y-.123,p.z);
    a.root.rotation.y=p.yaw+(reverse?PI:0)+turn;group.add(a,t);
    if(obstacle){
      amber.position.set(p.x,p.y+.024,p.z);
      amber.rotation.z=p.yaw;amber.scale.set(.45,r.role==='bike'?.96:.48,1);
      amber.updateMatrix();spots.setMatrixAt(spots.count++,amber.matrix);
    }
  }
  return {
    start(){index=spots.count=0;group.begin()},
    walker(o,p,g){
      const d=rushDistance(o,p);
      if(d< -2.32)return;
      const sign=o.lane||Math.sign(sin(o.style+1));
      const aside=o.hit?sign*.49*smoothstep(g.elapsed-o.time,0,.19):0;
      const x=rushLane(o,p)+aside;
      if(g.reviewAngle===2&&d>0&&Math.abs(x-p.lane)<.72)return;
      const turn=o.entering?-.39*sign*sin(PI*clamp((o.d-p.d-8)/15,0,1)):0;
      place(p.d+d,x,o.style+(o.outfit??Math.floor(o.d)%4)*looks.length,!o.same,g.elapsed,true,turn);
    },
    finish(g,p){
      // Visual traffic stays beyond the painted lines. Keep views through
      // both bends clear and don't add decorations across the last doorway.
      // Two streams, in world space. People continue walking in the
      // direction they're facing even if the player stops or slows time.
      for(const side of [-1,1]){
        const origin=10+side*(6+g.elapsed*wardrobe[0].cruise);
        const first=Math.ceil((p.d-4-origin)/25);
        for(let i=first;i<=first+3;i++){
          const d=25*i+origin;
          if(d<0||d>1092||d>216&&d<288||Math.abs(d-fountainD)<93)continue;
          const id=(i*7+side*5+1200)%24;
          place(d,side*1.93,id%6+10*(id%4),side<0,g.elapsed);
          if(i%3===0)place(d+.48,side*2.31,(id+3)%6+10*(id%4),side<0,g.elapsed);
        }
      }
      // Friends waiting for class, outside the finish gate on the paving.
      if(p.d>rushLength-76){
        place(rushLength+2.8,2.19,15,false,g.elapsed,false,.38,-1);
        place(rushLength+4.08,1.92,22,true,g.elapsed,false,.54,1);
        place(rushLength+4.62,-1.89,14,true,g.elapsed,false,-.56,-1);
        place(rushLength+3.32,-2.24,33,false,g.elapsed,false,-.48,1);
      }
      spots.visible=spots.count>0;
      if(spots.visible){spots.instanceMatrix.needsUpdate=true;spots.computeBoundingSphere()}
      group.finish();
    }
  };
}
function follow(){
  let yaw=0,h=0,side=0;
  return (p,g,camera,dt,first)=>{
    const portrait=camera.aspect<.96,bike=onBike(p),ended=g.phase==='arrival';
    const end=smoothstep(g.arrival,0,1.34),approach=smoothstep(p.d,rushLength-12,rushLength);
    const a=rushPoint(p.d-1),b=rushPoint(p.d+6.7);
    const heading=atan2(a.x-b.x,a.z-b.z);
    yaw=first?heading:yaw+diff(yaw,heading)*(1-expDecay(dt,14));
    side=first?g.reviewCut?p.lane:0:damp(side,p.lane,11.5,dt);
    const open=spread(p);
    const rise=p.glide?p.y*.986:min(1.04,p.y*.451);
    h=first?g.reviewCut?rise:0:damp(h,rise,p.glide?14:9.2,dt);
    const scale=portrait?clamp(.61/camera.aspect,1,1.38):1;
    const radius=(portrait?6.57:4.84)*scale+.032*p.speed+end*.73+approach*.57+open*.61;
    const distance=portrait?.52:.677;
    const q=rushPoint(p.d,side*distance);
    const square=1-smoothstep(Math.abs(p.d-fountainD),6,32);
    const height=(portrait?3.64:2.98)+h+(bike?.103:0)-end*.84+square*.92;
    camera.position.set(q.x+sin(yaw)*radius,q.y+height,q.z+cos(yaw)*radius);
    const lean=clamp(-.0034*p.side,-.018,.018);
    camera.rotation.set(-(portrait?.186:.218)+approach*.116+end*.141-square*.108,yaw,lean,'YXZ');
    const fov=(portrait?65:53)+(bike&&!ended?6.7:0)+(ended?0:p.speed*.24);
    camera.fov=first?fov:damp(camera.fov,fov,6,dt);camera.updateProjectionMatrix();
    if(g.reviewAngle){
      const front=g.reviewAngle===2,dist=(front?4.65:4.1)*scale;
      const shift=front?0:portrait?2.45:3.24;
      const up=p.glide?h:min(1.42,p.y*.62);
      const aim=rushPoint(p.d,side*.91);
      const dz=front?-dist:dist;
      camera.position.set(aim.x+sin(yaw)*dz+cos(yaw)*shift,aim.y+(front?1.57:2.14)+up,
        aim.z+cos(yaw)*dz-sin(yaw)*shift);
      camera.lookAt(aim.x,aim.y+1.05+up,aim.z);
      camera.fov=portrait?53:42;camera.updateProjectionMatrix();
    }
  };
}
const expDecay=(dt,k)=>Math.exp(-dt*k);

// A separate, non-colliding rig. Only allocate it when somebody actually
// retries a completed run. Fade near the camera and whenever the two overlap.
function echoRunner(root,scene,makeActor,live=false){
  const group=new T.Group(),runner=makeActor(scene,0x62e8e1,true);
  group.name=live?'早八冲刺 · 好友':'早八冲刺 · 上次跑法';root.add(group);group.add(runner.root);
  const pose=rushPose(runner),wing=wings(group),halo=ring(0x89fff0);
  const copy=new T.MeshBasicMaterial({color:0x65ffe1,transparent:true,depthWrite:false,side:T.DoubleSide});
  copy.forceSinglePass=true;
  group.visible=false;
  const marker={index:0,point:new T.Vector3()};
  let ready=false;
  runner.ready.then(()=>{
    group.traverse(o=>{if(o.isMesh){o.material=copy;o.castShadow=false}});
    group.add(halo);ready=true;
  });
  return (s,p,dt,time)=>{
    const d=s?s.d-p.d:0;
    const alpha=s?smoothstep(Math.hypot(d,(s.lane-p.lane)*2,s.y-p.y),.68,2.45)*
      smoothstep(d,-2.1,.2)*(1-smoothstep(d,31,48)):0;
    group.visible=ready&&alpha>.012;
    if(!group.visible)return;
    const q=rushPoint(s.d,s.lane),bank=turnBank(s);
    const gender=(live?s.female:p.female)?'female':'male';
    if(runner.gender!==gender)runner.setGender(gender);
    runner.root.position.set(q.x,q.y+.014+s.y,q.z);
    runner.root.rotation.set(0,q.yaw-bank,onBike(s)?0:-.317*bank,'YXZ');
    if(live){
      copy.color.setHex(runnerTints[s.seat]);halo.material.color.copy(copy.color);
      marker.index=s.seat;marker.point.set(q.x,q.y+s.y+2.06,q.z);
    }
    copy.opacity=(live?.49:.22)*alpha;
    halo.position.set(q.x,q.y+.042,q.z);halo.scale.setScalar(.48);
    halo.material.opacity=.79*alpha;
    pose(s,dt);wing(q,s,time);
    if(live&&alpha>.43)return marker;
  };
}

export function rushArt({scene,actor,makeActor}){
  const root=new T.Group();root.visible=false;root.name='早八冲刺 · 桃园至纪忠楼';scene.add(root);
  rushRoad(root);
  const props=propFactory(root),people=classmates(root,scene),pose=rushPose(actor),trail=medals(root);
  const shade=new T.Mesh(new T.PlaneGeometry(1.52,2.01),blob()),centre=new T.Vector3();
  shade.rotation.x=-PI/2;root.add(shade);
  const pulse=ring(0xffe275),pickup=ring(0x71ead4);root.add(pulse,pickup);
  const cameraFollow=follow(),glider=wings(root);
  const dial=ring(0xc6abff);root.add(dial);
  const ticks=new T.Mesh(new T.RingGeometry(.83,1,60,1,0,Math.PI/48),dial.material);
  const hours=new T.InstancedMesh(ticks.geometry,ticks.material,12);
  for(let i=0;i<12;i++)hours.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*PI/6));
  dial.add(hours);
  let savedBoard,board,echo;
  const friends=[],tags=[];
  function companions(data,p,dt,time,front){
    tags.length=0;
    if(!data)return;
    // A translucent runner can pass through another one. Keep the nearest
    // two ahead in view (one on a compact device); the whole group remains
    // on the course strip. Reuse the rig when a different friend passes.
    let lead=null,next=null;
    for(const s of data.team){
      const d=s.d-p.d;
      if(front&&d>0&&Math.abs(s.lane-p.lane)<.62)continue;
      if(p===s||s.out||d< -1.8||d>48||Math.abs(d)<.69&&Math.abs(s.lane-p.lane)<.4&&Math.abs(s.y-p.y)<.7)continue;
      if(!lead||s.d<lead.d){next=lead;lead=s}
      else if(!next||s.d<next.d)next=s;
    }
    if(next&&(compact||Math.abs(lead.d-next.d)<1.8&&Math.abs(lead.lane-next.lane)<.65))next=null;
    for(let i=0;i<2;i++){
      const s=i?next:lead;
      if(s)friends[i]??=echoRunner(root,scene,makeActor,true);
      const label=friends[i]?.(s,p,dt,time);
      if(label)tags.push(label);
    }
    return tags;
  }
  function draw(g,p,dt,camera,look,first){
    root.visible=actor.root.visible=true;
    if(first){
      board=actor.root.getObjectByName('滑板');
      if(board){savedBoard=board.visible;board.visible=false}
    }
    const bike=onBike(p),q=rushPoint(p.d,p.lane);
    centre.set(q.x,q.y+1,q.z);
    const bank=turnBank(p),body=rushBody(p);
    const pitch=bike?clamp(p.vy*.023,-.12,.165)*smoothstep(p.y,0,.29):0;
    actor.root.position.set(q.x,q.y+.014+p.y,q.z);
    actor.root.rotation.set(pitch,q.yaw-bank,bike?0:-.317*bank,'YXZ');
    pose(p,dt);glider(q,p,g.elapsed);
    if(g.hasPace&&g.paceEnabled)echo??=echoRunner(root,scene,makeActor);
    echo?.(g.phase==='live'&&g.paceEnabled?g.ghost:null,p,dt,g.elapsed);
    const front=g.reviewAngle===2;
    const markers=companions(g.sprint,p,dt,g.elapsed,front);
    dial.visible=p.focus>0;
    if(p.focus){
      dial.position.set(q.x,q.y+.042,q.z);dial.rotation.z=p.focus*PI;
      dial.scale.setScalar(1.08+.074*sin(p.focus*PI*2));dial.material.opacity=.78*min(1,p.focus*3);
    }
    shade.position.set(q.x,q.y+.03,q.z);shade.rotation.z=q.yaw;
    shade.material.opacity=.9/(1+.51*p.y);shade.scale.y=bike?1.3:.71;
    pulse.visible=p.jumps===2&&p.air<.36;
    if(pulse.visible){
      pulse.position.set(q.x,q.y+max(.04,p.y-.31-p.air*2),q.z);
      pulse.scale.setScalar(.35+p.air*3.75);pulse.material.opacity=.94*(1-p.air/.36);
    }
    const elapsed=g.elapsed-g.powerTime;
    pickup.visible=elapsed<.37&&g.phase==='live';
    if(pickup.visible){
      const f=elapsed/.37;
      pickup.position.set(q.x,q.y+.05+p.y,q.z);
      pickup.material.color.setHex(powerTint[g.power]);
      pickup.scale.setScalar(.32+f*1.38);pickup.material.opacity=.94*(1-f*f);
    }
    props.start();people.start();trail.start();
    for(let i=g.first;i<g.objects.length;i++){
      const o=g.objects[i],dist=o.d-p.d;
      if(dist>94)break;
      if(o.kind==='student'){people.walker(o,p,g);continue}
      // In the reverse replay shot the camera runs ahead of the player.
      // Clear its sight line without changing the recorded course.
      if(front&&dist>0&&(o.wide||o.pull||Math.abs(o.lane-p.lane)<.67))continue;
      const badge=o.kind==='badge',power=isPower(o.kind);
      if(o.missed||dist<(badge?-4:-2.28))continue;
      if(o.done&&(badge||power)){
        // The medal vanishes at the contact point. A short burst of
        // leaves follows the runner, never a second copy of the medal.
        const age=g.elapsed-o.time;
        if(badge&&age<.3){
          const k=smoothstep(age,0,.3);
          for(const s of [-1,1])trail.flutter(q,age*15+s+o.d,body.y-q.y+.62*sin(PI*k),s*(.21+k*.59),1.12*sin(PI*k));
        }
        continue;
      }
      const mesh=badge?trail.medal:props.take(o.wide?'wide':o.kind);
      const pos=badge||power?collectPose(o,g.elapsed,body):rushPoint(o.d,o.lane);
      const seen=1-smoothstep(dist,72,94);
      mesh.position.set(pos.x,badge?pos.y:power?pos.y-.88-pos.bob:pos.y+.014,pos.z);
      mesh.rotation.set(0,pos.yaw,0);
      mesh.scale.setScalar(seen);
      if(badge){
        mesh.rotation.y+=pos.turn;mesh.rotation.z=pos.roll;
        // Fade the near ground trail below the glider. From behind it
        // otherwise projects directly over the pilot's legs.
        if(p.glide&&!o.air&&!o.pull){
          const end=max(0,p.glide-.4)*p.speed;
          const high=smoothstep(p.y-o.y,.15,.71);
          mesh.scale.multiplyScalar(1-high*(1-smoothstep(dist,end,end+5)));
        }
        if(dist<0&&!o.pull)mesh.scale.multiplyScalar(smoothstep(dist,-.78,-.22));
        if(mesh.scale.x>.01)trail.place(o.air);
      }else if(power){
        mesh.children[0].position.y=pos.bob;
        if(dist<0)mesh.scale.multiplyScalar(smoothstep(dist,-.78,-.34));
      }else{
        // Keep the poles and crossbar planted while passing underneath.
        // Dissolve them before they can get between the runner and lens.
        const opacity=smoothstep(dist,-2.28,-.48);
        for(const child of mesh.children)child.material.opacity=opacity;
      }
    }
    if(p.wind>0)for(let j=0;j<14;j++){
      const t=(g.elapsed*1.91+j/14)%1,r=rushPoint(p.d-3*t,p.lane);
      trail.flutter(r,j+t*4,.16+p.y*(1-t)+.72*t+.142*sin(3*j+t*4),
        (j%2?1:-1)*(.29+t*(.83+.19*cos(j))),sin(t*PI)*min(1,p.wind*5));
    }
    trail.finish();props.finish();people.finish(g,p);
    cameraFollow(p,g,camera,dt,first||g.reviewCut);
    return {centre,speed:p.speed,car:false,markers};
  }
  function hide(){
    if(!root.visible)return;
    actor.root.rotation.set(0,actor.root.rotation.y,0,'XYZ');
    if(board)board.visible=savedBoard;
    root.visible=actor.root.visible=false;
  }
  return {draw,hide};
}
