import {MathUtils,Vector3} from 'three';
import {broadcastStyle} from './link.js';

// Peer rigs live with the other students, so a walker sees the same kite
// as someone operating a reel. This view only owns camera offsets and HUD.
export function company(online,panel,camera,rig,game,controls,kite,anchor,side,back){
  const players=online.room.players,tracks=online.tracks,self=online.room.self;
  const encode=broadcastStyle(kite);
  const idle={speed:0,lean:0,glide:0,sit:0,rise:0,paused:true};
  const sending={...idle,kite:()=>encode(game,controls.input())};
  const labels=new Map(),projected=new Vector3(),delta=new Vector3();
  let offset=0,extra=0,others=0;
  const me=label(self,'我',true);

  function label(id,name,mine=false){
    const node=document.createElement('b');
    node.textContent=name;node.className='kite-tag'+(mine?' mine':'');
    node.hidden=true;panel.append(node);
    const item={node,x:0,y:0,w:mine?19:Math.min(71,Math.max(28,10+name.length*7))};
    labels.set(id,item);return item;
  }
  function place(item,position){
    projected.copy(position);projected.y+=2.12;
    projected.project(camera);
    if(Math.abs(projected.x)>.96||Math.abs(projected.y)>.97||Math.abs(projected.z)>1){
      item.node.hidden=true;return;
    }
    const px=Math.round((projected.x+1)*innerWidth*.5);
    let x=MathUtils.clamp(px,item.w+6,innerWidth-item.w-6),y=Math.round((1-projected.y)*innerHeight*.5)-6;
    const top=innerHeight<490?74:innerHeight<590?92:128;
    if(y<top&&Math.abs(x-innerWidth*.5)<286+item.w){
      x+=x<innerWidth*.5?-item.w-34:item.w+34;
      y=top+6;
    }
    // Let the local marker win if sails cross.
    for(const peer of labels.values()){
      if(peer===item)break;
      if(!peer.node.hidden&&Math.abs(peer.x-x)<peer.w+item.w+3&&Math.abs(peer.y-y)<29){
        item.node.hidden=true;return;
      }
    }
    if(item.node.hidden||item.x!==x||item.y!==y){
      item.node.hidden=false;item.x=x;item.y=y;
      item.node.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  }
  function view(dt,horizontal,maxD){
    // Frame the stationary players, not each moving sail. Each reel has
    // a fixed 25 m sweep; the camera changes only as friends join / leave.
    let lo=0,hi=0,depth=0;
    for(const guest of tracks.values()){
      if(!guest.kite)continue;
      delta.subVectors(guest.root.position,anchor);
      const across=side.dot(delta);
      lo=Math.min(lo,across);hi=Math.max(hi,across);
      depth=Math.max(depth,back.dot(delta));
    }
    const r=(hi-lo)*.5;
    const distance=Math.max(maxD,(14.5+r)/horizontal,10+(1.7+r)/horizontal)+depth;
    offset=MathUtils.damp(offset,(hi+lo)*.5,3.7,dt);
    extra=MathUtils.damp(extra,distance-maxD,4.4,dt);
  }
  function draw(dt,night,show,stars=false){
    sending.stars=stars;
    online.frame(performance.now(),dt,camera,night,sending);
    for(const [id,item] of labels)if(id!==self&&!tracks.get(id)?.kite){
      item.node.remove();labels.delete(id);
    }
    others=0;
    for(const [id,track] of tracks){
      if(!track.kite)continue;
      if(!labels.has(id))label(id,players.get(id)?.name||'同学');
      others++;
    }
    if(!others||!show){for(const item of labels.values())item.node.hidden=true;return}
    place(me,rig.root.position);
    for(const [id,item] of labels)if(id!==self)place(item,tracks.get(id).kite);
  }
  function dispose(){
    for(const item of labels.values())item.node.remove();
    labels.clear();online.frame(performance.now(),0,camera,0,idle);
  }
  return {view,draw,dispose,get offset(){return offset},get extra(){return extra},get others(){return others}};
}
