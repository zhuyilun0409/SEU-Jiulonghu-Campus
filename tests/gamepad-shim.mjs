// Standard-layout reports are supplied through the browser's public interface.
// The application and its input readers do not know this test device exists.
export function virtualPads(){
 const list=[null,null,null,null];
 let polls=0;
 const write=(index,keys=[],axes=[0,0,0,0],mapping='standard')=>{
   const prior=list[index];
   list[index]=keys===null?null:{index,id:'Simulated '+index,mapping,connected:true,timestamp:performance.now(),axes,
     buttons:Array.from({length:17},(_,i)=>({pressed:keys.includes(i),value:keys.includes(i)?1:0,touched:keys.includes(i)}))};
   if(!!prior!==!!list[index])dispatchEvent(new Event(prior?'gamepaddisconnected':'gamepadconnected'));
 };
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value(){polls++;return list.slice()}});
 window.virtual={write,polls:()=>polls};
}
