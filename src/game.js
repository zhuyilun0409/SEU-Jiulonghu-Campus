import {gameKey,startGame} from './session.js';
// Online Pages has its own launcher. Local games share the same student library at every quality.
if(typeof __LOCAL_MENU__!=='undefined'&&__LOCAL_MENU__&&location.hash!=='#qa'){
  import('./title/menu.js').then(({title})=>title(gameKey,startGame))
    .catch(e=>{console.error(e);document.getElementById('boot').textContent='标题页加载失败，请重新打开游戏'});
}else startGame();
