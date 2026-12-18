import {fountainShot} from '../../src/library-plan.js';
import {diningFrame as food} from '../../src/taobei-plan.js';
// The first three camera moves and two later stops in the night tour.
// Each row contains a name, hour, two eye points, two aim points, vertical
// field of view, weather and (optional) end hour, in the game's local time.
export const waterside=[
 fountainShot,
 ['晚风 · 临湖栈道',19.26,[-223.58,1.21,-34.32],[-216.31,1.08,-36.77],[-201.1,1.46,-44.05],[-193.64,1.39,-43.77],46,0,19.51],
 ['水镜 · 九曲桥',19.53,[-208.9,1.45,-14.8],[-202.31,1.23,-12.3],[-204.21,1.69,-46.84],[-208.96,1.54,-42.8],41,0,19.73],
];
export const taoyuan=[
 ['暮归 · 桃园宿舍',19.15,[757.91,1.92,-112.36],[763.92,1.88,-113.27],[763.82,4.23,-123.97],[765.41,3.81,-124.6],52,0,19.24],
 ['晚餐 · 桃园北食堂',19.27,food(-20,2,23),food(-9,2.53,20),food(-2,4,0),food(1.53,4.55,1.2),51,0,19.38]
];
