// Self contained so file:// and the local app can both ship a single HTML.
// WebKit on a file origin cannot always open a Blob from a worker. In that
// case transfer decoded pixels, with at most two pairs loading on the page.
function painter(){
  let c,buffer,done=0;
  self.onmessage=async({data:{size,count,index,images,files}})=>{
    function pack(index,images){
      if(!c){
        c=new OffscreenCanvas(size,size).getContext('2d',{willReadFrequently:true});
        c.translate(0,size);c.scale(1,-1);
        buffer=new Uint8Array(count*size*size*4);
      }
      const [base,detail]=images.map(image=>{
        c.drawImage(image,0,0,size,size);image.close();
        return c.getImageData(0,0,size,size).data;
      });
      let offset=index*base.length;
      for(let i=0;i<base.length;i+=4){
        buffer[offset++]=base[i+1];buffer[offset++]=detail[i];
        buffer[offset++]=detail[i+1];buffer[offset++]=detail[i+2];
      }
      if(++done===count)self.postMessage(buffer,[buffer.buffer]);
    }
    try{
      if(files){
        for(let i=0;i<count;i++){
          const pair=files.slice(i*2,i*2+2);
          pack(i,await Promise.all(pair.map(file=>createImageBitmap(file))));
        }
      }else pack(index,images);
    }catch{done=0;self.postMessage(files?'decode':null)}
  };
}
export async function bakeDistrict(layers,names,size){
  if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function')return null;
  let job,url,alarm,closed=false;
  async function read(name){
    const image=new Image();
    image.src=layers[name];await image.decode();
    const bitmap=await createImageBitmap(image);
    if(closed)bitmap.close();
    return bitmap;
  }
  async function send(first,renew){
    for(let index=first;index<names.length;index+=2){
      const name=names[index];
      const images=await Promise.all([read(name+'Color'),read(name+'Detail')]);
      if(closed)return;
      renew();
      job.postMessage({images,size,index,count:names.length},images);
    }
  }
  try{
    url=URL.createObjectURL(new Blob(['(',painter.toString(),')();'],{type:'text/javascript'}));
    job=new Worker(url);
    return await new Promise(resolve=>{
      job.onerror=e=>{e.preventDefault();resolve(null)};
      job.onmessageerror=()=>resolve(null);
      const renew=()=>{clearTimeout(alarm);alarm=setTimeout(resolve,4800,null)};
      const decode=()=>Promise.all([send(0,renew),send(1,renew)]).catch(()=>resolve(null));
      job.onmessage=({data})=>{
        if(data==='decode'){renew();decode();return}
        resolve(data instanceof Uint8Array&&data.length===names.length*size*size*4?data:null);
      };
      renew();
      if(!Uint8Array.fromBase64||window.webkit?.messageHandlers?.campus){decode();return}
      const files=names.flatMap(n=>[layers[n+'Color'],layers[n+'Detail']]).map(src=>
        new Blob([Uint8Array.fromBase64(src.slice(src.indexOf(',')+1))],{type:src.slice(5,src.indexOf(';'))}));
      job.postMessage({files,size,count:names.length});
    });
  }catch{return null}
  finally{closed=true;clearTimeout(alarm);job?.terminate();if(url)URL.revokeObjectURL(url)}
}
