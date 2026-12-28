(async()=>{
  const send=msg=>window.webkit.messageHandlers.qaRoom.postMessage(msg),stage=s=>send({stage:s});
  const $=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const wait=async pred=>{while(!pred()){
    if($('oops')?.open)throw Error($('oopsText')?.textContent);
    if($('guestProblem')&&!$('guestProblem').hidden)throw Error($('guestProblem').textContent);
    await sleep(45);
  }};
  const check=(b,msg)=>{if(!b)throw Error(msg)};
  addEventListener('error',e=>{if(e.message)send({error:e.message.slice(0,160)})});
  addEventListener('unhandledrejection',e=>send({error:String(e.reason).slice(0,160)}));
  try{
    stage('loading');
    await wait(()=>$('phoneJoin')?.open);
    stage('invite');history.replaceState(null,'','#qa');
    $('guestName').value='晴空';$('guestPass').value=window.qaPass;delete window.qaPass;
    $('guestKit').value='club';$('guestLook').value='female';$('guestSubmit').click();
    await wait(()=>window.qa?.online?.room.connected&&$('welcome').hidden);
    const {online,renderer,state}=qa;
    check(online.room.locked&&state.gender==='female'&&state.quality===0,'mobile room profile');
    check(window.campusSave()===null,'session created a save');
    stage('first frame');
    await wait(()=>[...online.tracks.values()][0]?.root.visible);
    check(renderer.info.render.triangles>4000&&!renderer.getContext().getError(),'3D drawing');
    $('roomButton').click();
    const say=s=>{$('roomInput').value=s;document.querySelector('#roomSend button[type=submit]').click()};
    say('北门集合');
    await wait(()=>$('roomHistory').textContent.includes('已到北门'));
    stage('round trip');
    say('客户端已收到');
    await wait(()=>!online.room.connected&&!$('roomBack').hidden);
    check(!localStorage.getItem('jiulonghu-letters-v1'),'single player store changed');
    send({ok:true});
  }catch(e){send({error:e.message})}
})();
void 0;
