import survey from '../assets/lawn-profile.json';
import {onStoneCourt} from './stone-court-plan.js';
import {wetCuts} from './cove-line.js';

// The lamp atlas is linear and only used the red channel. A co-located
// 2-metre vegetation index uses green, at a separate UV scale. No extra
// texture units on WebGL 2 phones. Both blades and ground sample it.
export function storeLawn(context){
  storeProfile(context,survey,16,16);
  storeProfile(context,survey.paving,288,16);
}
function storeProfile(context,{width,height,tones},x,y){
  const bytes=atob(tones);
  const pixels=context.createImageData(width,height);
  for(let i=0;i<bytes.length;i++){
    pixels.data[i*4+1]=bytes.charCodeAt(i);
    pixels.data[i*4+3]=255;
  }
  context.putImageData(pixels,x,y);
}

// Remove grass rooted in the former shore. Only overwrite roots below
// 6 cm, preserving the beds, stone steps and trails above ground.
export function clearWetRoots(bytes){
  for(let j=2*(800-105);j<2*(800-40);j++)for(let i=2*(900-364);i<2*(900-291);i++){
    if(onStoneCourt((i+.5)/2-900,(j+.5)/2-800,.76))bytes[j*4096+i]=0;
  }
  for(let row=2*(800-50);row<2*(800+125);row++){
    const cuts=wetCuts((row+.5)/2-800);
    for(let i=0;i<cuts.length;i+=2){
      const left=Math.round((cuts[i]+900)*2),right=Math.round((cuts[i+1]+900)*2);
      for(let col=left;col<right;col++){
        const index=row*4096+col;
        if(bytes[index]<7)bytes[index]=0;
      }
    }
  }
}

export const swardGLSL=`
  float dryness(vec2 axis){
    vec2 uv=clamp((axis-vec2(${survey.minU}.,${survey.minV}.))/${survey.metres}.,
      vec2(.51),vec2(${survey.width}.,${survey.height}.)-.51);
    return texture2D(lampMap,(vec2(16.,1008.)+uv*vec2(1.,-1.))/1024.).g;
  }
  vec3 turfTint(float dry){
    float s=smoothstep(.225,.944,dry);
    return mix(vec3(.61,.762,.54),vec3(1.456,1.031,1.049),s);
  }
`;
export const surveyedGrass=`
  if(fan>.0){
    // Alternate cuts are much subtler than the broad dry patches in
    // frames 1963/1967. Break up the boundary close to the player.
    float dry=dryness(axis+vec2(turf-.66,n-.27)*1.59);
    float fine=texture2D(campusLawn,(axis.yx+field*.009)/vec2(1.77,2.35)).g;
    float swath=smoothstep(-.27,.24,sin(dot(axis,vec2(.679,.134))+.27*turf));
    vec3 swathColor=turfTint(dry+(fine-.29)*.37);
    swathColor*=(.968+.056*swath+.21*(fine-.31)*nearAmount);
    diffuseColor.rgb*=mix(vec3(1.),swathColor,fan);
    float facing=max(0.,dot(normalize(wp-cameraPosition),solar));
    float haze=pow(facing,5.)*smoothstep(.024,.24,solar.y)*day*(1.-overcast);
    totalEmissiveRadiance+=vec3(.137,.099,.027)*fan*haze*(.39+fine);
  }
`;
