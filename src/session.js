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

export const gameKey=options.key;
export function startGame(session){return play({...options,session})}
