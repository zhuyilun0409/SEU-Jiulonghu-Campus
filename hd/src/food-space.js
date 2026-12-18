// Bake the same track-facing basis used by the meshes into both HD shaders.
import {taobei} from '../../src/taobei-plan.js';
const [x,z,a]=taobei,c=Math.cos(a),s=Math.sin(a);
const constant=(kind,...values)=>kind+'('+values.map(v=>v.toFixed(8)).join(',')+')';
export const foodOrigin=constant('vec2',x,z);
export const foodSpace=constant('mat2',c,s,-s,c);
export const foodRight=constant('vec2',c,-s);
