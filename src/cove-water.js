import {DataTexture,RGFormat,LinearFilter} from 'three';
import {bankLine,oldEdge} from './cove-line.js';
import {bridgeWalk} from './lake-bridge.js';

// Distance in metres from the actual cut edge. Subpixel filtering keeps the
// waterline continuous without putting a second coplanar mesh on the lake.
// The second channel stores distance to the bridge centreline. As with the
// paving, each corner is a pair of segments.
function raster(points,originX,originZ,stride,scale,paint){
  const w=7;
  for(let i=1;i<points.length;i++){
    const {x,z}=points[i-1],dx=points[i].x-x,dz=points[i].z-z;
    const inv=1/(dx*dx+dz*dz);
    const left=Math.floor((x+Math.min(0,dx)-w-originX)*scale);
    const top=Math.floor((z+Math.min(0,dz)-w-originZ)*scale);
    const right=Math.ceil((x+Math.max(0,dx)+w-originX)*scale);
    const bottom=Math.ceil((z+Math.max(0,dz)+w-originZ)*scale);
    for(let j=top;j<bottom;j++){
      const v=originZ+(j+.5)/scale-z;
      for(let k=left;k<right;k++){
        const u=originX+(k+.5)/scale-x;
        const t=Math.max(0,Math.min(1,(u*dx+v*dz)*inv));
        const q=(u-dx*t)**2+(v-dz*t)**2;
        if(q<w*w)paint(j*stride+k,Math.sqrt(q));
      }
    }
  }
}
export function marginField(){
  const w=320,h=400,pixels=new Uint8Array(w*h*2).fill(255);
  raster(bankLine,-272,-64,w,2,(i,d)=>{pixels[2*i]=Math.min(pixels[2*i],Math.round(d*36.43))});
  raster(bridgeWalk.map(([x,z])=>({x,z})),-272,-64,w,2,(i,d)=>{
    pixels[i*2+1]=Math.min(pixels[i*2+1],Math.round(d*36.43));
  });
  const map=new DataTexture(pixels,w,h,RGFormat);
  map.minFilter=map.magFilter=LinearFilter;
  map.name='月牙湾 · 水深与桥影';map.needsUpdate=true;
  return map;
}

// The HD pack stores a larger depth field in quarter-metre cells. Replace
// just its obsolete margin, keeping the original bridge and canopy shadows.
export function registerMargin(pixels){
  raster(oldEdge.map(([x,z])=>({x,z})),-448,-256,2048,4,(i,d)=>{
    pixels[4*i]=Math.max(pixels[4*i],Math.min(255,Math.round((7-d)*92)));
  });
  raster(bankLine,-448,-256,2048,4,(i,d)=>{
    pixels[4*i]=Math.min(pixels[4*i],128+Math.round(d*16));
  });
}

export const waterMargin=`
  if(p.x> -272.&&p.x< -112.&&p.y> -64.&&p.y<136.){
    vec2 margins=texture2D(nearShore,(p+vec2(272.,64.))/vec2(160.,200.)).rg*7.;
    float bank=margins.r;
    float under=1.-smoothstep(2.71,5.35,margins.g);
    c*=1.-under*vec3(.61,.52,.42);
    if(bank<6.98){
      float rim=1.-smoothstep(0.,.27+fwidth(bank),abs(bank-.36-.116*sin(t*1.89+p.x*.36+p.y*.46)-.146*wave));
      float nearBank=1.-smoothstep(.08,5.65,bank);
      float openSky=1.-.51*nearBank;
      float sand=noise2(p*3.3+wave*.37);
      float lightNet=sin(p.x*6.83-p.y*1.32+t*1.06+wave)+sin(p.y*9.72+t*1.4+.314*p.x);
      float caustic=pow(max(0.,1.-.71*abs(lightNet)),4.)*fine*day*(1.-overcast);
      vec3 bed=mix(vec3(.006,.016,.018),mix(vec3(.046,.144,.104),vec3(.18,.243,.14),sand),day);
      bed+=vec3(.156,.2,.078)*caustic;
      c=mix(c,bed,nearBank*(.59-.3*grazing))*openSky;
      // A broken foam line follows the measured bank. Its gaps keep the
      // waterline natural and make the shallow cove read at walking height.
      float foamNoise=noise2(p*2.45+vec2(t*.11,-t*.07))*.58+
        noise2(p*7.8+vec2(-t*.19,t*.13))*.42;
      float foamEdge=1.-smoothstep(.04,1.24,bank);
      float foamBreak=smoothstep(.34,.73,foamNoise+.17*sin(p.x*1.91-p.y*.72+t*.42));
      float foamPulse=.72+.28*sin(t*1.7+p.x*.43+p.y*.37);
      float foam=foamEdge*foamBreak*foamPulse*(.3+.7*day)*(1.-.48*overcast);
      vec3 foamTint=mix(vec3(.18,.35,.38),vec3(.91,.98,.9),day);
      c=mix(c,foamTint,foam*.34*fine);

      // A damp olive-brown strip sits just under the foam. It softens the
      // hard transition from bank geometry to water without another mesh.
      float siltBand=smoothstep(2.08,.24,bank)*smoothstep(.06,1.15,bank);
      float siltNoise=.76+.24*noise2(p*4.9-t*.08);
      c=mix(c,c*mix(vec3(.69,.76,.57),vec3(.86,.93,.73),day),siltBand*siltNoise*.19);
      c+=vec3(.51,.61,.532)*rim*(.018+.17*day)*noise2(p*6.35+t*.61)*fine;
    }
  }
`;
