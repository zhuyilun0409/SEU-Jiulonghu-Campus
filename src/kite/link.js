// A room never receives drawings, names, screenshots, or user-supplied
// text from the kite editor. Only the preset, colours and current pose
// ride on the existing avatar snapshot. No extra transport or timer.
const motifs=[null,'lake','ginkgo','star','swallow'],cuts=['diamond','butterfly','swallow'];
const ranges=[[0,4],[0,2],[0,0xffffff],[0,0xffffff],[25,100],[80,920],[120,820],
  [-510,510],[-750,750],[-300,300],[0,7]];
const hex=n=>'#'+n.toString(16).padStart(6,'0');
export const kiteSample=v=>Array.isArray(v)&&v.length===ranges.length&&
  v.every((n,i)=>Number.isInteger(n)&&n>=ranges[i][0]&&n<=ranges[i][1]);
export const sameKite=(a,b)=>a?.length===11&&b?.length===11&&
  a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]&&a[3]===b[3]&&a[4]===b[4];
export function kiteStyle(a){
  return {motif:motifs[a[0]],shape:cuts[a[1]],base:hex(a[2]),tail:hex(a[3]),tailLength:a[4]/100};
}
export function broadcastStyle(k){
  const fixed=[Math.max(0,motifs.indexOf(k.motif)),cuts.indexOf(k.shape),parseInt(k.base.slice(1),16),
    parseInt(k.tail.slice(1),16),Math.round(100*k.tailLength)];
  return (g,control)=>[...fixed,...[g.x,g.y,g.vx,g.vy,g.wind].map(n=>Math.round(1000*n)),
    (control.reel?1:0)|(control.boost?2:0)|(g.free?4:0)];
}
export function interpolateKite(a,b,t,g,input){
  const valid=sameKite(a,b);
  const lerp=i=>(valid?a[i]+t*(b[i]-a[i]):a[i])*.001;
  g.x=lerp(5);g.y=lerp(6);g.vx=lerp(7);g.vy=lerp(8);g.wind=lerp(9);
  input.reel=!!(a[10]&1);input.boost=!!(a[10]&2);g.free=!!(a[10]&4);
}
