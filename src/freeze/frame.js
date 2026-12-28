// Keep references to the last presented perspective view, not an image
// sequence. No readback or new render target exists while playing.
export function trackFrame(present){
  let scene,camera,quality,day,wet;
  function render(s,c,q,d,rain){
    scene=s;camera=c;quality=q;day=d;wet=rain;
    present(s,c,q,d,rain);
  }
  return {render,get camera(){return camera},expose:c=>present(scene,c,quality,day,wet)};
}

const matchTitles={basket:'半场篮球',rush:'早八冲刺',race:'中央大道赛车'};
export function chooseFrame({$,track,duel,party,lawn,fishing,kite,canRoam,inside,point,clock}){
  let source=track.camera,expose=track.expose,title,depth,room=false,resume;
  function stop(id,back){
    $(id).click();resume=()=>$(back).click();
  }
  if(duel?.active){
    const mode=$('duelSession').dataset.view;
    if(mode!=='pause'&&mode!=='play'&&mode!=='film')return;
    source=duel.scene.camera;expose=duel.scene.expose;
    depth=3.4;title='湖畔石坪 · 异能对决';clock='NIGHT';
    if(mode==='play')stop('duelPause','duelResume');
    if(mode==='film'){
      title='湖畔石坪 · 对决回放';
      if(duel.review.active){duel.review.run(false);resume=()=>duel.review.run(true)}
    }
  }else if(party?.active){
    const game=party.game,mode=party.dialog.dataset.view;
    if(!game||!matchTitles[game.kind]||!party.subject||!['play','break'].includes(mode))return;
    if(game.phase==='end'||game.phase==='break')return;
    title=game.contest?'五点三分赛':matchTitles[game.kind];clock=party.photoTime;
    depth=source.position.distanceTo(party.subject);
    if(mode==='play')stop('cupPause','cupGo');
  }else if(fishing?.active){
    const game=fishing.game;
    if(game.over)return;
    title=$('afWhere').textContent+' · 湖畔垂钓';
    depth=game.phase==='catch'?2.2:['wait','bite'].includes(game.phase)?3:4.2;
    clock=['06:09','14:30','17:16','19:44'][game.slot];
    if(!fishing.dialog.open)stop('afPause','afContinue');
  }else if(lawn?.active){
    if(lawn.game.phase==='end')return;
    title='中央大草坪 · 飞盘接力';depth=5.3;
    if(!lawn.dialog.open)stop('lfPause','lfContinue');
  }else if(kite?.active){
    if(kite.game.finished)return;
    title='中央大草坪 · 放风筝';depth=5.2;
    if(!$('kiteBreak').open)stop('kite3dPause','kite3dContinue');
  }else{
    if(!canRoam||!source?.isPerspectiveCamera)return;
    title=$('area').textContent.trim().slice(0,20)||'九龙湖校园';
    depth=source.position.distanceTo(point);room=inside;
  }
  if(!source?.isPerspectiveCamera){resume?.();return}
  return {source,expose,depth,room,label:{title,clock},resume};
}
