import {makeProfile} from '../identity.js';
import {arriving} from '../north-arrival.js';
import {roomOutfit} from './outfits.js';
import {roomUI,roomPlayers} from './play-room.js';

// Local characters are intentionally separate from a temporary room avatar.
// Both desktop and the phone edition use the same six arrival marks.
export function roomSession(room,gender,outfit){
  const profile=makeProfile({name:room.name,gender,schoolId:'wjx'});
  const saved={...arriving(),profile,gender,wardrobe:roomOutfit(outfit),awakened:true,cycle:false};
  const side=[0,1.1,-1.1,2.45,-2.55,-4.15][room.slot],front=[0,1.85,2.35,3.15,3.4,3.9][room.slot];
  const c=Math.cos(saved.yaw),s=Math.sin(saved.yaw);
  saved.pos[0]+=side*c-front*s;saved.pos[1]-=side*s+front*c;
  return {key:'room-'+room.self,room,saved,roomUI,roomPlayers};
}
