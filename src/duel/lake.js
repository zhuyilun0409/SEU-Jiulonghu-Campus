// Distant shore painted in cylindrical coordinates. The water samples the
// very same lights, with a wave-displaced reflection below the horizon.
import * as T from 'three';
import {paint,mesh,pi} from '../range/geometry.js';

const tau=pi*2;
export function seeded(n){
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
function panorama(){
  const rand=seeded(9019);
  const tex=paint(4096,768,(c,w,h)=>{
    const rect=(color,x,y,width,height)=>{c.fillStyle=color;c.fillRect(x,y,width,height)};
    function disc(color,x,y,r){
      c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
    }
    function glow(color,x,y,r){
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
      disc(grad,x,y,r);
    }
    function line(color,x1,y1,x2,y2,l=1){
      c.lineWidth=l;c.strokeStyle=color;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
    }
    const grad=c.createLinearGradient(0,0,0,h);
    for(const [k,col] of [[0,'#030920'],[.63,'#0a1731'],[.8,'#163656'],[.91,'#4f688d'],[.98,'#bc8590'],[1,'#f9c098']])grad.addColorStop(k,col);
    rect(grad,0,0,w,h);
    for(let i=0;i<3600;i++){
      const x=rand()*w,y=rand()*h*.907,r=rand()**5+.25;
      disc('rgba(227,243,255,'+(.25+rand()*.69)+')',x,y,r);
      if(r>1.2){glow('#b7deff66',x,y,7);line('#d3f1ff8a',x,y-3,x,y+3,.7);line('#d3f1ff8a',x-2,y,x+2,y,.7)}
    }
    const mx=w*.424,my=h-119;
    glow('#6ec5f66e',mx,my,178);glow('#cbf3ff70',mx,my,72);glow('#fcffff83',mx,my,39);
    disc('#fffce4',mx,my,24);
    c.save();c.clip();
    for(let i=0;i<155;i++)disc('#b0c9dd17',mx+rand()*60-30,my+rand()*60-30,2+rand()*7);
    c.restore();
    for(let i=0;i<160;i++){
      const cx=rand()*w,cy=h-45-rand()**2*213;
      c.save();c.translate(cx,cy);c.scale(1,.046+.17*rand());
      glow(rand()<.5?'#fba8ab41':'#a2dbfc31',0,0,35+rand()*160);c.restore();
    }
    // Low hills with a handful of antenna lights and distant city blocks.
    for(let k=0;k<3;k++){
      for(let x=0;x<w;x+=2){
        const a=x/w*tau;
        const high=48-12*k+Math.sin(a*9+k*7)*16+Math.cos(a*24-k)*8+Math.cos(a*53+4)*4+rand()*2;
        rect(['#57618d','#394c72','#243959'][k],x,h-high,2,Math.max(1,high));
      }
    }
    for(let i=0;i<208;i++){
      const x=rand()*w,y=h-13-rand()**2*49,width=9+rand()*23;
      rect('#233653',x,y,width,h-y);
      if(i%6===1){line('#2f3954',x+4,y,x+4,y-8);disc('#ff8d7a',x+4,y-8,1)}
      for(let b=y+4;b<h;b+=4)for(let a=x+2;a<x+width-3;a+=4)
        if(rand()<.35)rect(rand()<.6?'#83919c':'#ffce8a9c',a,b,2,1.8);
    }
    const tree=(x,y,r)=>{
      rect('#0c2030',x-1.5,y-r,3,r);
      for(let j=0;j<25;j++){
        const u=rand()*tau;
        disc(['#112432','#182f45','#173652','#172e46','#1e3a4a'][j%5],x+r*.57*Math.cos(u),y-r*1.25+r*.47*Math.sin(u),r*(.21+rand()*.32));
      }
    };
    // A lit causeway, glazed roofs and a stepped reading hall.
    const lamp=(x,y,r=1)=>{
      rect('#312f3e',x-.65*r,y-12*r,1.3*r,12*r);
      disc('#fff2c5',x,y-12*r,1.4*r);glow('#ffad5699',x,y-12*r,7*r);
    };
    function hall(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);
        rect('#253650',0,-55,164,55);rect('#1b2a42',18,-46,140,43);
        for(let j=0;j<4;j++){
          const Y=-44+j*11;
          for(let i=0;i<15;i++){
            const X=24+i*9;
            rect(rand()<.35?'#586685':rand()<.5?'#ffc779':'#fea757',X,Y,7,7);
            rect('#523950',X+2.9,Y,1,7);
          }
          rect('#86615b',18,Y+8,142,1);
        }
        for(let j=0;j<13;j++)rect('#36435e',20+11*j,-48,2.4,47);
        for(let j=0;j<3;j++){
          rect('#212f49',-1,-53-j*3,166-j*2,3.2);
          rect('#d4a174',0,-52-j*3,165-j*2,1);
        }
        for(let i=0;i<5;i++){
          const x=77+i*17;
          rect('#b36e50',x,-49,3,48);
          rect('#ebaf6b',x,-49,1,48);
          glow('#ff9c3c83',x+1,-6,11);
        }
        c.restore();
      }
      rect('#293752',-63,-81,126,82);
      rect('#de9656',-51,-71,102,61);
      for(let i=-50;i<50;i+=6)rect('#522f3d',i,-71,1.55,61);
      for(let i=-63;i<-8;i+=11)rect('#5e4149',-51,i,102,1.4);
      for(let i=-60;i<=60;i+=12){
        rect('#5b4a50',i-3,-76,6,74);
          rect('#d3ad80',i-1.5,-76,2.5,71);
        glow('#ff964482',i,-12,15);
      }
      for(let i=0;i<5;i++){
        rect('#1b2c46',-70+i*4,-77-i*3,140-i*8,3);
        rect('#fabc7d',-70+i*4,-77-i*3,140-i*8,1.16);
      }
      for(let i=0;i<5;i++)rect(i%2?'#a17564':'#4c4952',-45-i*3,-10+i*2,90+i*6,2);
      glow('#ff974525',0,-20,98);c.restore();
    }
    function pavilion(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      for(let i=-2;i<=2;i++){
        rect('#5a3341',i*14-2,-42,4,44);rect('#c98656',i*14-2,-42,1,44);
        if(i<2){rect('#ffcb78',i*14+4,-36,5,10);glow('#ff8925de',i*14+6,-31,14)}
      }
      for(let j=0;j<2;j++){
        const t=-39-j*19,r=46-14*j;
        rect('#2c303e',-r*.63,t-8,r*1.26,13);
        for(let i=-3;i<=3;i++)rect('#c39972',i*r*.17,t-5,2,7);
        rect('#ed9156',-r*.67,t+2,r*1.34,1.6);
        c.beginPath();c.moveTo(-r,t-10);c.quadraticCurveTo(-r*.59,t,0,t-24);c.quadraticCurveTo(r*.59,t,r,t-10);
        c.quadraticCurveTo(0,t+3,-r,t-10);c.fillStyle='#161f36';c.fill();c.strokeStyle='#d99e6d';c.lineWidth=1.5;c.stroke();
        for(let i=-6;i<=6;i++)line('#747388',i*2,t-21+Math.abs(i)*1.22,i*r*.13,t-4-i*i*.091,.7);
        for(const d of [-1,1]){
          line('#ed9851',d*r*.86,t-8,d*r*.86,t+1);
          disc('#ffce75',d*r*.86,t-2,1.79);glow('#ff7717be',d*r*.86,t-2,6);
        }
      }
      line('#eeb57d',0,-78,0,-92,1.3);disc('#ffcb80',0,-87,3);rect('#e09261',-40,-3,80,3);
      c.restore();
    }
    function bridge(x,y,len){
      for(let i=0;i<len;i++){
        const path=y-24*Math.sin(i*pi/len),depth=(i%72)/72;
        rect('#14243c',x+i,path,1,5+24*(1-2*Math.sqrt(depth*(1-depth))));
        if(i%5===0)rect('#ce8767',x+i,path-5,1,6);
        rect('#ffcf8a',x+i,path-5,1,1.6);
        if(i%37===0)lamp(x+i,path);
      }
    }
    for(let i=0;i<530;i++)tree(rand()*w,h,7+rand()*15);
    hall(2094,h-5,.91);hall(658,h-6,.81);hall(3320,h-4,.95);
    for(const x of [324,1260,1643,2645,3655])pavilion(x,h-4,.83+rand()*.21);
    for(const x of [820,1399,2270,2798,3770])bridge(x,h-1,264);
    for(let i=0;i<190;i++){
      const x=rand()*w;
      if(Math.abs(x-2094)>136)tree(x,h,5+rand()*11);
    }
    rect('#152132',0,h-4,w,4);
    for(let i=0;i<w;i+=28){
      lamp(i,h-2,.45+rand()*.45);
      for(let j=0;j<4;j++)rect('#fbab5a',i+rand()*27,h-3,1.7,1);
    }
    // The reverse camera looks through the 0/360 seam. Feather a continuous
    // strip of the far bank around both ends, including sky and reflections.
    const strip=document.createElement('canvas');
    strip.width=128;strip.height=h;
    const s=strip.getContext('2d');
    s.drawImage(c.canvas,94,0,128,h,0,0,128,h);
    const mask=s.createLinearGradient(0,0,128,0);
    for(const [t,a] of [[0,0],[.4,1],[.6,1],[1,0]])mask.addColorStop(t,'rgba(0,0,0,'+a+')');
    s.globalCompositeOperation='destination-in';s.fillStyle=mask;s.fillRect(0,0,128,h);
    c.drawImage(strip,-64,0);c.drawImage(strip,w-64,0);
  });
  tex.wrapS=T.RepeatWrapping;return tex;
}
export function lake(scene){
  const sky=new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,uniforms:{shore:{value:panorama()},time:{value:0}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float time;
      uniform sampler2D shore;
      float grain(vec2 p){return fract(sin(dot(p,vec2(17.3,73.7)))*2057.3);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),
          mix(grain(i+vec2(0.,1.)),grain(i+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec3 dir=normalize(ray);
        float ly=dir.y/length(dir.xz),height=cameraPosition.y+.35;
        float u=atan(dir.x, -dir.z)*.15915494+.5;
        float h=ly+height/70.;
        vec2 uv=vec2(u,h*.848826);
        vec3 col;
        if(h>=0.){
          // A wrapped atan has a 1.0 derivative at its seam. Sampling the
          // coarsest mip there produces a black vertical line in the sky.
          vec2 dx=dFdx(uv),dy=dFdy(uv);
          dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
          col=textureGrad(shore,uv,dx,dy).rgb;
          col*=mix(vec3(.55,.62,.76),vec3(1.),smoothstep(.07,.19,h));
        }else{
          vec2 p=dir.xz*height/-dir.y+cameraPosition.xz;
          float w=noise(p*vec2(2.,7.)+time*vec2(.39,1.2));
          float v=noise(vec2((u-.5)*350.,length(p)*12.-time*1.1));
          float crest=(w+v-1.);
          uv=vec2(u+crest*.009,abs(h)*.85*(1.+.39*crest)+abs(crest)*.032);
          vec3 under=vec3(.003,.018,.056)+vec3(.008,.031,.052)*w;
          col=mix(under,texture2D(shore,uv).rgb,.26+.17*w);
          col+=vec3(.09,.14,.23)*smoothstep(.55,.87,crest);
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const obj=mesh(scene,new T.SphereGeometry(110,32,18),sky);
  obj.frustumCulled=false;obj.renderOrder=-50;
  return t=>{sky.uniforms.time.value=t};
}
