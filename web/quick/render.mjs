// Import only the camera and math helpers. The flight view has its own
// WebGL 1 renderer and never needs Three's WebGL 2 program library.
import {PerspectiveCamera} from 'three/src/cameras/PerspectiveCamera.js';
import {Frustum} from 'three/src/math/Frustum.js';
import {Matrix4} from 'three/src/math/Matrix4.js';
import {Matrix3} from 'three/src/math/Matrix3.js';
import {Sphere} from 'three/src/math/Sphere.js';
import {Vector3} from 'three/src/math/Vector3.js';
import sky from './sky.glsl';
import landscape from './terrain.glsl';

function link(gl,vertex,pixel){
 const program=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,pixel]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.bindAttribLocation(program,0,'position');gl.bindAttribLocation(program,1,'tint');
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc={};
 for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
    const {name}=gl.getActiveUniform(program,i);loc[name]=gl.getUniformLocation(program,name);
 }
 return {program,loc};
}

export function engine(canvas,shadow){
 const opts={alpha:false,antialias:false,depth:true,stencil:false,powerPreference:'low-power'};
 const gl=canvas.getContext('webgl',opts)||canvas.getContext('experimental-webgl',opts);
 if(!gl)throw Error('WebGL');
 const high=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision;
 const shader=text=>high?text:text.replace('highp','mediump');
 const derivatives=gl.getExtension('OES_standard_derivatives')?'#extension GL_OES_standard_derivatives : enable\n#define NORMALS\n':'';
 const wide=gl.getExtension('OES_element_index_uint');
 const scene=link(gl,`
   attribute vec3 position;
   attribute vec4 tint;
   uniform mat4 vp;
   uniform vec3 origin,scale;
   uniform float sprayTime;
   varying vec3 wp,base;
   varying float kind;
   void main(){
     wp=origin+position*scale;
     base=tint.rgb/255.;
     kind=tint.a;
     if(kind>5.5){
       float lift=max(0.,wp.y-.727);
       wp.y+=lift*(.028*sin(sprayTime*2.27+base.r*15.)+.097*base.g*sin(sprayTime*1.22));
       wp.x+=lift*.021*sin(sprayTime*.94);
     }
     gl_Position=vp*vec4(wp,1.);
   }`,derivatives+shader(landscape));
 const dome=link(gl,'attribute vec2 position;varying vec2 uv;void main(){uv=position;gl_Position=vec4(position,1.,1.);}',shader(sky));
 function upload(type,v){
   const b=gl.createBuffer();
   gl.bindBuffer(type,b);gl.bufferData(type,v,gl.STATIC_DRAW);return b;
 }
 const skyTriangle=upload(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]));
 const shade=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shade);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 const image=new Image();
 image.onload=()=>{if(!gl.isContextLost()&&image.width<=gl.getParameter(gl.MAX_TEXTURE_SIZE)){
   gl.bindTexture(gl.TEXTURE_2D,shade);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 }};
 image.src='../'+shadow;
 const batches=[];
 function add(pos,tint,index,origin,scale,center,radius,detail=0){
   // WebGL 1 on older phones may accept only 16-bit indices. Split
   // exceptionally large buildings into independent triangle lists there.
   if(!wide&&index instanceof Uint32Array){
     for(let i=0;i<index.length;i+=60000){
       const n=Math.min(60000,index.length-i),p=new pos.constructor(n*3),c=new Uint8Array(n*4),ids=new Uint16Array(n);
       for(let j=0;j<n;j++){
         const k=index[i+j];ids[j]=j;
         for(let q=0;q<3;q++)p[3*j+q]=pos[3*k+q];
         for(let q=0;q<4;q++)c[4*j+q]=tint[4*k+q];
       }
       add(p,c,ids,origin,scale,center,radius,detail);
     }
     return;
   }
   batches.push({
     vertex:upload(gl.ARRAY_BUFFER,pos),positionType:pos instanceof Float32Array?gl.FLOAT:gl.UNSIGNED_SHORT,
     colors:upload(gl.ARRAY_BUFFER,tint),indices:upload(gl.ELEMENT_ARRAY_BUFFER,index),
     origin,scale,length:index.length,type:index instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,
     sphere:new Sphere(new Vector3(...center),radius),detail
   });
 }
 const cam=new PerspectiveCamera(56,1,.5,1800);
 const frustum=new Frustum(),vp=new Matrix4(),basis=new Matrix3();
 function resize(){
   const scale=Math.min(devicePixelRatio||1,1.7,Math.sqrt(500000/(innerWidth*innerHeight)));
   canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
   gl.viewport(0,0,canvas.width,canvas.height);
   cam.aspect=canvas.width/canvas.height;cam.fov=cam.aspect<.8?70:54;
   cam.updateProjectionMatrix();
 }
 resize();addEventListener('resize',resize);
 function render(state,now){
   const {x,y,z,pitch,yaw}=state;
   const near=Math.min(5,Math.max(.35,y*.035));
   if(cam.near!==near){cam.near=near;cam.updateProjectionMatrix()}
   cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();
   vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
   gl.clear(gl.DEPTH_BUFFER_BIT);
   gl.disable(gl.DEPTH_TEST);gl.disableVertexAttribArray(1);
   gl.useProgram(dome.program);gl.enableVertexAttribArray(0);gl.bindBuffer(gl.ARRAY_BUFFER,skyTriangle);
   gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   gl.uniformMatrix3fv(dome.loc.basis,false,basis.setFromMatrix4(cam.matrixWorld).elements);
   const slope=Math.tan(cam.fov*Math.PI/360);
   gl.uniform2f(dome.loc.perspective,slope*cam.aspect,slope);
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.enable(gl.DEPTH_TEST);gl.enableVertexAttribArray(1);
   gl.useProgram(scene.program);
   const l=scene.loc,range=Math.min(1580,630+3.5*y);
   gl.uniformMatrix4fv(l.vp,false,vp.elements);
   gl.uniform3f(l.eye,x,y,z);gl.uniform1f(l.range,range);gl.uniform1f(l.clock,(now*.001)%1000);gl.uniform1f(l.sprayTime,(now*.001)%1000);
   let triangles=0;
   for(const b of batches){
     if(!frustum.intersectsSphere(b.sphere))continue;
     const d=b.sphere.distanceToPoint(cam.position);
     if(d>range||(b.detail&&d>b.detail+y*.78))continue;
     gl.uniform3fv(l.origin,b.origin);gl.uniform3fv(l.scale,b.scale);
     gl.bindBuffer(gl.ARRAY_BUFFER,b.vertex);
     gl.vertexAttribPointer(0,3,b.positionType,false,0,0);
     gl.bindBuffer(gl.ARRAY_BUFFER,b.colors);
     gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,false,0,0);
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.indices);
     gl.drawElements(gl.TRIANGLES,b.length,b.type,0);triangles+=b.length/3;
   }
   return triangles;
 }
 return {add,render,gl};
}
