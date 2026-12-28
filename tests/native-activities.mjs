// Injected only by the disposable --textures QA copy made by
// tests/native-activities.zsh. No reading of the player's save or album.
(async()=>{
  const sleep=ms=>new Promise(done=>setTimeout(done,ms));
  const check=(ok,note)=>{if(!ok)throw Error(note)};
  const wait=async(fn,ms=10000)=>{
    const end=performance.now()+ms;
    while(!fn()){
      if(window.bootError)throw Error(window.bootError);
      if(performance.now()>=end)throw Error('等待超时 '+window.nativeStage+' '+String(fn));
      await sleep(24);
    }
  };
  const el=id=>document.getElementById(id);
  const click=id=>{const b=el(id);check(b&&!b.disabled,'不可用 '+id);b.click()};
  const action=op=>{
    const b=[...document.querySelectorAll('#dormTable [data-dt="'+op+'"]')].find(btn=>btn.offsetWidth&&!btn.disabled);
    check(b,'找不到牌桌操作 '+op);b.click();
  };
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  window.nativeStage='boot';
  await wait(()=>window.qa&&!el('boot'),48000);
  const {renderer,actor,scene,foot,state,dorm,lawn}=qa;
  const result={browser:navigator.userAgent,levels:[],drawn:0};
  let count=0,triangles=0;
  const render=renderer.render;
  renderer.render=function(...args){
    const val=render.apply(this,args);
    if(args[0]===scene){count++;triangles=Math.max(triangles,this.info.render.triangles)}
    return val;
  };
  const idle=async label=>{
    await sleep(230);
    const start=count;await sleep(660);
    check(count-start===0,label+' 应停止重绘');
    result.levels.push({idle:label,frames:count-start});
  };
  const active=async label=>{
    const start=count,before=performance.now();await sleep(1300);
    const n=count-start,ms=performance.now()-before;
    check(n>3,label+' WebGL 未运行');
    result.levels.push({active:label,fps:Math.round(n/ms*10000)/10,triangles:renderer.info.render.triangles,window:[innerWidth,innerHeight]});
  };
  const saved=()=>JSON.parse(campusSave());
  window.nativeStage='disc';
  click('pause');click('lawnMenu');await wait(()=>el('lawnHub').open);
  document.querySelector('[data-relay="challenge"]').click();click('lfStart');
  await wait(()=>lawn.game?.phase==='ready');
  await active('disc');
  key('Space',true);await wait(()=>lawn.game.power>.365);key('Space',false);
  await wait(()=>lawn.game.phase==='turn');
  key('KeyD',true);await wait(()=>lawn.game.x>1);key('KeyD',false);
  await wait(()=>lawn.game.caught>0);
  result.disc=lawn.game.score;
  click('lfPause');await idle('disc-pause');click('lfHome');
  await wait(()=>!lawn.active);await sleep(215);
  check(actor.root.visible&&!scene.getObjectByName('中央大草坪 · 飞盘接力'),'飞盘资源未清理');
  window.nativeStage='kite';
  click('pause');click('kiteMenu');await wait(()=>el('kiteSession').open);
  document.querySelector('[data-pattern="swallow"]').click();await idle('kite-workshop');
  click('kiteFree');await wait(()=>qa.kite3d?.game.free);
  await active('kite');
  click('kite3dPause');await wait(()=>el('kiteBreak').open);await idle('kite-paused');
  click('kite3dReturn');await wait(()=>!qa.kite3d.active);await sleep(210);
  check(!scene.getObjectByName('九龙湖 · 三维风筝活动'),'风筝资源未清理');
  check(saved().kiteDesign.shape==='swallow','风筝存档');
  window.nativeStage='leisure';
  click('handsetToggle');await wait(()=>el('handset').open);
  const route=action=>document.querySelector('#handset [data-do="'+action+'"]').click();
  route('leisure:all');
  // Compare actual routes on both surfaces so new activities do not leave
  // a stale tally here or silently disappear from the compact menu.
  const handsetIds=[...document.querySelectorAll('#hScreen .h-play-start')].map(b=>b.dataset.do).sort();
  route('browseGallery');await wait(()=>el('activityBook').open);
  const coverIds=[...el('gbList').querySelectorAll('[data-game]')].map(b=>b.dataset.game).sort();
  result.activities=handsetIds.length;
  check(handsetIds.length>=28&&new Set(handsetIds).size===handsetIds.length&&
    coverIds.join('|')===handsetIds.join('|'),'活动列表 '+JSON.stringify({handsetIds,coverIds}));
  click('gbClose');await wait(()=>el('handset').open);
  route('likeGame:tableTile');route('selectGames:liked');
  const liked=[...document.querySelectorAll('#hScreen .h-play-start')];
  check(liked.length===1&&liked[0].dataset.do==='tableTile','常玩恢复');
  await idle('leisure');route('dismiss');await sleep(180);
  window.nativeStage='study';
  dorm.open();await wait(()=>el('dormTable').open);
  action('atlas');
  check(document.querySelectorAll('.fb-entry').length===82,'番种图鉴');
  document.querySelector('.fb-feature:nth-child(2)').click();action('fb-peek');
  check(document.querySelectorAll('.fb-wait').length===9,'九莲听口');
  action('fb-index');action('fb-quiz');action('fb-answer');
  check(document.querySelectorAll('.fb-answer:disabled').length===3,'五题反馈');
  await idle('atlas');action('fb-close');
  document.querySelector('[data-dt="study"][data-kind="mahjong"]').click();
  document.querySelector('[data-dt="study-answer"][data-i="2"]').click();
  action('study-confirm');await idle('study');
  check(saved().dormStats.lessons.mahjong[0]===0,'练习进度');
  check(!saved().dormStats.mahjong.games,'练习误计成绩');
  action('dismiss');action('exit');await sleep(220);
  for(const kind of ['landlord','mahjong']){
    window.nativeStage=kind;
    dorm.open(kind);await wait(()=>dorm.view?.kind===kind&&el('dormTable').open);
    const g=dorm.view;
    check(g.players.length===(kind==='mahjong'?4:3),'人数');
    check(g.players.slice(1).every(p=>!p.hand.length),'手牌不可见');
    if(kind==='mahjong'){
      check(g.players[0].hand.length===14,'麻将起手');
      action('hint');check(document.querySelector('#dtHand [aria-pressed="true"]'),'提示');
    }else document.querySelector('#dormTable [data-bid="3"]').click();
    action('rules');await idle('rules-'+kind);action('dismiss');
    for(let n=0;n<2&&state.dormStats.speed!==2;n++)action('pace');
    check(state.dormStats.speed===2,'托管速度');
    action('auto');
    await wait(()=>dorm.view?.phase==='over',46000);
    const v=dorm.view;
    check(v.delta.reduce((a,b)=>a+b,0)===0,'结算守恒');
    if(kind==='mahjong'&&v.winner>=0)check(v.scored.core>=8,'国标 8 番');
    result[kind]={moves:v.seq,winner:v.winner,fan:v.scored?.core||0,delta:v.delta};
    action('again');await wait(()=>dorm.view?.phase!=='over');
    action('exit');action('back');action('exit');
    await wait(()=>!el('dormTable').open);await sleep(290);
    check(saved().dormStats.held[kind],'断点存局 '+kind);
  }
  window.nativeStage='three-point';
  click('pause');click('partyMenu');await wait(()=>el('party').open);
  const option=q=>{
    const button=document.querySelector((q.startsWith('[data-fc=')?'#freezeCam ':'#party ')+q);
    check(button&&!button.disabled&&button.offsetWidth,'界面选项 '+q);
    button.click();
  };
  option('[data-mode="basket"]');option('[data-basket-venue="gym"]');
  option('[data-basket-type="three"]');click('cupGo');
  const match=()=>qa.party.game;
  await wait(()=>match()?.phase==='live'&&match()?.contest);
  const marks=[];
  for(let i=0;i<3;i++){
    await wait(()=>match().players[0].hasBall&&match().contest.index===i);
    key('KeyE',true);
    await wait(()=>match().players[0].motion==='set'&&match().players[0].mt>=.625);
    key('KeyE',false);
    await wait(()=>match().contest.completed===i+1);
    marks.push(match().contest.values.at(-1));
  }
  result.rack=marks;
  check(marks.join()==='1,1,2','三分赛金球计分 '+marks);
  await active('rack-run');
  click('cupPause');await idle('rack-pause');click('cupGo');
  // Leave just enough time to test the countdown and the rematch path.
  match().left=.31;await wait(()=>el('spotReport')?.offsetWidth);
  check(state.partyRecords.threeGym===4&&!state.partyRecords.threeOutdoor,'球场纪录');
  click('cupGo');await wait(()=>match()?.phase==='ready'&&match()?.players[0].shots===0);
  click('cupPause');click('cupBack');await wait(()=>!qa.party.active);
  window.nativeStage='stamps';
  await sleep(320);
  click('handsetToggle');await wait(()=>el('handset').open);
  route('leisure:all');route('selectGames:album');
  const stampRoutes=[...document.querySelectorAll('#hScreen .h-stamp-item')].map(b=>b.dataset.do);
  check(stampRoutes.length===result.activities&&new Set(stampRoutes).size===result.activities,'集章册');
  check(document.querySelector('[data-do="stamp:basket"]').dataset.level==='1','新纪录解锁');
  route('keepsake:day');route('printStyle:night');
  await wait(()=>el('hCardPreview')?.naturalWidth===1500);
  const preview=el('hCardPreview');
  result.print=[preview.naturalWidth,preview.naturalHeight,preview.src.length];
  route('printCard');await idle('stamps');
  route('back');route('stamp:basket');route('wear:basket');
  await wait(()=>el('kiteSession').open);
  check(qa.kite.design.stamp?.id==='basket','风筝试印');
  click('kiteUndo');check(!qa.kite.design.stamp,'试印撤销');
  click('kiteRedo');click('kiteSave');click('kiteClose');
  await wait(()=>saved().kiteDesign.stamp?.id==='basket');await sleep(240);
  window.nativeStage='freeze';
  click('pause');await sleep(120);
  const before=qa.camera.matrixWorld.clone(),footBefore=foot.clone(),normal=renderer.domElement.width;
  click('fcMenu');await wait(()=>el('freezeCam').open);
  option('[data-fc="stamp"] [data-opt="basket"]');
  option('[data-fc="border"] [data-opt="paper"]');
  option('[data-fc="crop"] [data-opt="wide"]');
  const zoom=el('fcZoom');zoom.value=1.11;zoom.dispatchEvent(new Event('input'));
  await idle('freeze-edit');
  check(before.equals(qa.camera.matrixWorld)&&footBefore.equals(foot),'取景时位置改变');
  click('fcShoot');await wait(()=>el('fcPositive').naturalWidth>1000);
  result.freeze=[el('fcPositive').naturalWidth,el('fcPositive').naturalHeight];
  check(result.freeze[0]*9===result.freeze[1]*16,'照片画幅');
  click('fcAlbum');click('fcDownload');await idle('freeze-preview');
  check(el('fcAlbum').disabled,'未写入相册');
  click('fcReturn');click('fcClose');await sleep(160);
  check(el('panel').open&&renderer.domElement.width===normal,'取景结束后没有还原');
  el('panel').close();await sleep(340);
  window.nativeStage='saved';
  click('save');await sleep(180);
  result.drawn=triangles;result.gl=renderer.getContext().getError();
  check(!result.gl&&triangles>0,'WebGL 出错');
  result.location=foot.toArray();window.nativeResult=result;
})().catch(e=>window.nativeResult={error:e.message,stage:window.nativeStage,stack:e.stack||''});

// WKWebView needs a bridgeable immediate evaluation result.
void 0;
