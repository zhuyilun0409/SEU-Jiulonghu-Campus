// ASTC 4×4 occupies one byte per texel in complete 4×4 blocks. During a
// landing, submit long rows in at most 1 MiB stripes. The player continues
// seeing the old mip chain until both full replacement textures are ready.
const MiB=1024*1024;
export async function flightUpload(renderer,texture,frame,current){
 const gl=renderer.getContext(),state=renderer.state;
 // Allocate immutable storage through Three so it owns the handle, memory
 // accounting, sampler state, context recovery and disposal as usual.
 texture.source.dataReady=false;
 try{renderer.initTexture(texture)}
 finally{texture.source.dataReady=true}
 const handle=renderer.properties.get(texture).__webglTexture;
 if(!handle){
   if(!current()||gl.isContextLost())return false;
   texture.needsUpdate=true;
   renderer.initTexture(texture);return true;
 }
 let bytes=0,start=performance.now();
 for(const [level,mip] of texture.mipmaps.entries()){
   const {data,width:w,height:h}=mip;
   const stride=Math.max(w,4),rows=Math.max(4,Math.floor(MiB/(stride*4))*4);
   for(let y=0;y<h;y+=rows){
     const height=Math.min(rows,h-y),from=y*stride;
     const raw=data.subarray(from,from+stride*Math.max(4,height));
     if(bytes&&(bytes+raw.byteLength>4*MiB||performance.now()-start>3)){
       await frame();
       if(!current()||gl.isContextLost())return false;
       bytes=0;start=performance.now();
     }
     // Binding only inside a synchronous section prevents a stale GL state
     // when another scene is rendered between chunks.
     state.bindTexture(gl.TEXTURE_2D,handle);
     try{
       gl.compressedTexSubImage2D(gl.TEXTURE_2D,level,0,y,w,height,texture.format,raw);
     }finally{state.unbindTexture()}
     bytes+=raw.byteLength;
   }
 }
 return true;
}
