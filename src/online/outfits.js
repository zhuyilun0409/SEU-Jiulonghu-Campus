import {restoreWardrobe} from '../dressing/catalog.js';

// Presets are reconstructed on each machine. A room never needs to read a
// student's saved characters, wardrobe slots, names or custom measurements.
export const outfits={
 campus:['卫衣','#4c6582',{}],
 club:['社团','#ad4144',{outfit:'varsity',hat:'phones',coat:'#ad4144',jewel:'star'}],
 team:['运动','#227568',{outfit:'sport',coat:'#227568'}],
 formal:['正装','#273448',{outfit:'suit',glasses:'round',coat:'#273448'}],
 grad:['毕业','#84612d',{outfit:'suit',hat:'grad',coat:'#473540',necklace:'pearls'}]
};
export function roomOutfit(id){
 const preset=outfits[id]?.[2]||{};
 return restoreWardrobe({version:1,male:preset,female:preset});
}
