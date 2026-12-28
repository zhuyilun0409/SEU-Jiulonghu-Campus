import * as T from 'three';
import {limb} from '../rider.js';

const {sin}=Math,{damp}=T.MathUtils;
export function kitePose(actor,yaw){
  const bone=n=>actor.root.getObjectByName('J_Bip_'+n);
  const hips=bone('C_Hips'),chest=bone('C_Chest'),spine=bone('C_Spine');
  const head=bone('C_Head'),neck=bone('C_Neck');
  const point=new T.Vector3(),pole=new T.Vector3(),rot=new T.Quaternion(),angles=new T.Euler();
  let pull=0,boost=0,shift=0;
  const limbs=[-1,1].map(d=>{
    const get=part=>bone((d===1?'R_':'L_')+part);
    return {d,hand:get('Hand'),arm:limb(hips,get('UpperArm'),get('LowerArm'),get('Hand')),
      leg:limb(hips,get('UpperLeg'),get('LowerLeg'),get('Foot')),
      digits:['Index','Little','Ring','Middle'].map(n=>[1,2,3].map(i=>get(n+i)))};
  });
  return (game,input,time,dt,lineStart,reel)=>{
    actor.animate(dt,0,false,false,0,0,false,false,false,0,true);
    pull=damp(pull,input.reel?1:0,7.8,dt);
    boost=damp(boost,input.boost?1:0,8.3,dt);
    shift=damp(shift,.5-game.x,8,dt);
    const breath=.008*sin(time*1.9),wind=game.wind,rock=.02*sin(time*1.18);
    const lean=.064+.16*pull+.062*boost;
    actor.root.rotation.set(0,yaw+shift*.96+.064+rock,0);
    hips.position.set(.011*wind+.06*shift,.951+breath-.055*pull,.061*pull);
    hips.rotation.set(.032,shift*.16,.01*shift);
    spine.rotation.set(.53*lean,shift*.25,.024+.093*shift);
    chest.rotation.set(.47*lean,shift*.13,.024*wind);
    neck.rotation.set(.21+.16*(game.y-.48),shift*.108,-.03);
    head.rotation.set(.14+.26*(game.y-.48),shift*.17,-.034);
    for(const {d,hand,arm,leg,digits} of limbs){
      const high=d<0;
      rot.setFromEuler(angles.set(.01,-.154*d,0));
      leg(point.set(.173*d,.096,.137*d),pole.set(.25*d,-.12,-1),rot);
      // Pinch the line with the left hand, grip the spool lower with the
      // right. Pulling in brings both wrists towards the chest.
      const x=d*(high?.202:.174)-shift*.21;
      const y=(high?1.58:1.19)+.21*boost-(high?.22:.105)*pull+breath+(high?.10:0)*game.vy;
      const z=(high?-.442:-.369)+.197*pull+(high?.06:.03)*wind;
      rot.setFromEuler(angles.set(high?.54:.123,d*1.29,-.15*d));
      arm(point.set(x,y,z),pole.set(.66*d,-1,.2),rot);
      for(const [a,b,c] of digits){
        a.rotation.z=-d*.27;b.rotation.z=-d*(high?.51:.69);c.rotation.z=-d*.54;
      }
      hand.getWorldPosition(high?lineStart:reel);
    }
    actor.settle();actor.finishHair();
  };
}
