// Lossless prefilter for the quantized outdoor mesh. The desktop file
// interleaves XYZ. Store successive deltas in one byte plane per component.
// Unpacking writes the original vertex and triangle order, including padding.
export function meshOrder(bytes,groups,decode=false){
 const out=bytes.slice();
 function block(offset,count,width,stride){
   const source=decode?out:bytes,plane=decode?bytes:out;
   const target=width===2?new Uint16Array(source.buffer,source.byteOffset+offset,count*stride)
     :new Uint32Array(source.buffer,source.byteOffset+offset,count*stride);
   for(let channel=0;channel<stride;channel++){
     const a=offset+channel*count*width;
     let last=0;
     for(let i=0,k=channel;i<count;i++,k+=stride){
       if(decode){
         let d=plane[a+i]|(plane[a+count+i]<<8);
         if(width===4)d|=(plane[a+2*count+i]<<16)|(plane[a+3*count+i]<<24);
         last=target[k]=last+((d>>>1)^-(d&1));
       }else{
         let d=target[k]-last;last=target[k];
         if(width===2)d=d<<16>>16;
         d=(d<<1)^(d>>31);
         plane[a+i]=d;plane[a+count+i]=d>>>8;
         if(width===4){plane[a+2*count+i]=d>>>16;plane[a+3*count+i]=d>>>24}
       }
     }
   }
 }
 for(const [,,n,m,offset] of groups){
   block(offset,n,2,3);
   const index=((((offset+n*6+3)&~3)+n+3)&~3);
   block(index,m,n<65536?2:4,1);
 }
 return out;
}
