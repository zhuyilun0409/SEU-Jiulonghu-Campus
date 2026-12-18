import {play} from './play.js';
import {campusType} from './lettering.js';
import {loadMentor} from './mentor-model.js';
import {academy,porch} from './academy.js';
import {exhibits} from './academy-interior.js';
import {flightControls,windWake} from './flight.js';
import {loadCampus,atmosphere,v3,clamp,daylight} from './world.js';
import {finish} from './finish.js';
import {cinema} from './cinema.js';
import {makeActor} from './actor.js';
import {students,contactShadow,conversation} from './life.js';
import {explore} from './explore.js';
import {campusAudio} from './sound.js';
import {shuttle} from './shuttle.js';
import {$,setupMap,places,outdoors} from './map.js';
const options={key:'jiulonghu-letters-v1',campusType,loadMentor,academy,porch,exhibits,flightControls,windWake,
  loadCampus,atmosphere,v3,clamp,daylight,finish,cinema,makeActor,students,contactShadow,conversation,
  explore,campusAudio,shuttle,$,setupMap,places,outdoors};
// Online Pages has its own launcher. Keep the deterministic scene-test entry
// and the optional HD release independent of the personal offline menu.
if(typeof __LOCAL_MENU__!=='undefined'&&__LOCAL_MENU__&&location.hash!=='#qa'){
  import('./title/menu.js').then(({title})=>title(options.key,session=>play({...options,session})))
    .catch(e=>{console.error(e);document.getElementById('boot').textContent='标题页加载失败，请重新打开游戏'});
}else play(options);
