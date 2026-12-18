export function vehicleHud({garage,$,keys,sounds,toggle}){
  const use=$('vehicleUse'),label=$('vehicleLabel'),dash=$('dashboard');
  const leave=$('leaveCar'),brake=$('brake'),horn=$('horn');
  const gear=$('gear'),dial=$('dial'),meter=$('motionBar');
  let previousSpeed=-1,previousGear='';
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  use.onclick=leave.onclick=toggle;
  horn.onclick=()=>sounds.horn();
  brake.onpointerdown=e=>{
    brake.setPointerCapture(e.pointerId);keys.add('brake');
  };
  brake.onlostpointercapture=()=>keys.delete('brake');

  function sync(){
    const driving=garage.driving;
    $('controls').classList.toggle('driving',driving);
    brake.hidden=horn.hidden=dash.hidden=!driving;
    use.hidden=true;
    use.classList.toggle('holdingBike',garage.current?.kind==='bike');
    keys.delete('brake');
  }
  function frame(available){
    const v=garage.current;
    if(garage.driving){
      const speed=Math.round(Math.abs(v.speed)*3.6);
      const letter=v.speed<-.04?'R':v.speed>.04?'D':'P';
      if(speed!==previousSpeed){
        text(dial,String(speed));previousSpeed=speed;
        meter.style.setProperty('--rpm',Math.min(100,speed*1.41)+'%');
      }
      if(letter!==previousGear){
        text(gear,letter);previousGear=letter;gear.classList.toggle('reverse',letter==='R');
      }
      text(leave.lastElementChild,v.stopping?'停车中':'下车');
      brake.classList.toggle('pressed',!!v.brake);use.hidden=true;
      return;
    }
    const near=available?garage.nearest():null;
    use.hidden=!near;
    if(!near)return;
    const title=v?'停放单车':near.rider?'抢下单车':near.route?'抢车':near.kind==='bike'?'骑走单车':'开走汽车';
    text(label,title);
  }
  sync();
  return {sync,frame};
}
