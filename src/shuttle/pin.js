import {gymFront as f} from '../term-plan.js';
// The booking stand is outside the main hall. It does not turn the
// basketball court into Hall 3 or replace the existing door trigger.
const local=(u,v)=>[f.x+u*Math.cos(f.yaw)+v*Math.sin(f.yaw),f.z+v*Math.cos(f.yaw)-u*Math.sin(f.yaw)];
export const counter=[...local(5.09,5.98),f.yaw];
export const shuttlePin=['三号馆飞羽 · 约球处',...local(5.91,8.16),f.yaw+.139];
export const nearby=p=>p.y<2.8&&Math.hypot(p.x-counter[0],p.z-counter[1])<2.58;
