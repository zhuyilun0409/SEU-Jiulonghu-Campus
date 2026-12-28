import {kitePin,courtPin} from '../library-plan.js';
import {reelX,reelZ} from './stars.js';
import {defaultKite} from './model.js';
import {kiteRig} from './rig.js';
import {interpolateKite,kiteStyle,sameKite} from './link.js';

// The six reels are staggered laterally and in depth so strings and sails
// never rest on the same plane, even with identical starting controls.
export function station(slot){
  return courtPin('中央大草坪 · 同飞',reelX(slot),302+reelZ(slot));
}
export function guestKite(scene,actor){
  const g={stability:.88},input={};
  let rig=null,sample=null;
  function discard(){
    if(rig)rig.dispose();
    rig=sample=null;
  }
  function draw(a,b,t,anchor,cam,now,dt){
    if(!sameKite(a,sample)){
      discard();
      sample=a;
      const style=kiteStyle(a);
      const strokes=style.motif?defaultKite(style.motif).strokes:[];
      rig=kiteRig(scene,actor,kitePin[3],{...style,strokes},true);
    }
    interpolateKite(a,b,t,g,input);
    rig.show(true);rig.fly(g,input,now*.001,dt,anchor,cam);
  }
  return {draw,hide(){rig?.show(false)},discard,get center(){return rig?.root.visible?rig.root.position:null}};
}
