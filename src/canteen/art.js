// Pantry illustrations are also used on the order slips, so a colour-blind
// player can match the silhouette and the name to the key below.
const glyphs=[
 `<path d="M42 16C26 7 3 27 10 50S47 77 63 59C79 37 68 12 42 16" fill="#c83c27"/>
  <path d="M40 17C22 9 6 28 11 45S41 66 54 54S73 11 40 17" fill="#fa5735"/>
  <path d="M19 33q4-9 12-8M18 41v1" fill="none" stroke="#ffd9a3" stroke-width="5" stroke-linecap="round"/>
  <path d="M41 16L31 6l2 9-15 4 17 2-4 11 11-10 11 8-4-11 10-5-14 1L46 5z" fill="#368054"/>`,
 `<g transform="rotate(-25 37 36)"><path d="M7 39Q8 15 35 11C62 8 67 30 70 45Q72 70 37 66T7 39" fill="#de9d49"/>
  <path d="M7 34Q12 12 34 10C59 7 67 28 68 40Q71 60 37 62T7 34" fill="#fff9db" stroke="#ebc46c" stroke-width="2"/>
  <circle cx="39" cy="37" r="17" fill="#e99516"/><circle cx="38" cy="34" r="15" fill="#ffbf18"/>
  <path d="M29 32Q30 26 37 26" fill="none" stroke="#fff696" stroke-linecap="round" stroke-width="4"/></g>`,
 `<path d="M26 61Q1 51 12 33Q3 12 29 15Q47 2 58 14Q78 23 64 43Q74 58 43 60Z" fill="#24835d"/>
  <path d="M24 58Q4 46 18 34Q16 11 38 17Q60 10 63 27Q65 46 39 57Z" fill="#78be48"/>
  <path d="M19 70Q30 53 53 20M34 46L33 27M41 35L55 34M20 69L31 54" stroke="#eaffba" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M17 71L30 55" stroke="#eaffba" stroke-width="11" stroke-linecap="round"/>`,
 `<g transform="rotate(-10 40 40)">
  <path d="M8 28L31 15L69 24V52L46 66L8 55Z" fill="#964529"/>
  <path d="M9 28L47 39V61L9 51" fill="#dc6644"/><path d="M9 33L47 44V51L9 40" fill="#ffe2b0"/>
  <path d="M47 44L69 30V37L47 51" fill="#e9af83"/><path d="M7 27L32 13L70 23L46 39" fill="#ff9867"/>
  <path d="M22 24Q34 18 53 26M36 31l6 1" stroke="#ffe0ac" stroke-width="5" stroke-linecap="round" fill="none"/></g>`,
 `<path d="M10 21L37 9L67 20L66 54L39 69L11 55Z" fill="#e4b06c"/>
  <path d="M11 22L40 33L39 66L12 53" fill="#ffdda1"/><path d="M10 21L38 9L67 20L40 34Z" fill="#fff9df" stroke="#eac884"/>
  <path d="M23 21L39 15L48 18" stroke="#fff" stroke-width="5" fill="none"/>
  <g fill="#c38a52"><circle cx="18" cy="36" r="2"/><circle cx="25" cy="48" r="2"/><circle cx="33" cy="45" r="1.5"/><circle cx="52" cy="35" r="2"/></g>`,
 `<g transform="rotate(-25 40 40)">
  <path d="M8 37Q19 13 48 25L57 32L72 19L68 39L72 57L56 46Q24 66 8 37Z" fill="#418a9a"/>
  <path d="M10 39Q27 50 57 38Q43 61 20 51" fill="#f7e6ba"/>
  <path d="M29 24Q37 13 48 14L47 25" fill="#286178"/><circle cx="21" cy="35" r="4" fill="#143a47"/>
  <path d="M31 30Q37 37 30 44M42 30L47 35L42 40" fill="none" stroke="#b5ebe0" stroke-width="3"/></g>`
];
export const drawing=i=>`<svg viewBox="0 0 80 80" aria-hidden="true">${glyphs[i]}</svg>`;
export function plateArt(){
 let rice='',food='',spice='';
 for(let i=0;i<45;i++){
   const a=i*2.399,r=94*Math.sqrt(i/45);
   rice+=`<ellipse cx="${(151+Math.cos(a)*r).toFixed(1)}" cy="${(151+Math.sin(a)*r).toFixed(1)}" rx="9" ry="5" fill="${i%2?'#ffeac0':'#ffffef'}" transform="rotate(${i%7*23} 151 151)"/>`;
 }
 for(let i=0;i<24;i++){
   const a=i*2.399,r=79*Math.sqrt(i/24),x=Math.round(151+Math.cos(a)*r),y=Math.round(151+Math.sin(a)*r);
   food+=`<g transform="translate(${x} ${y}) rotate(${i*76})"><path d="M-25 -8Q-12 -32 22 -8Q24 13 3 15T-25 -8" fill="${i%4<2?'#e55c20':'#dc8616'}"/>
    <path d="M-26 -9Q-8 -37 21 -9Q26 6 3 10T-26 -9" fill="${i%4<2?'#ff6c28':'#ffd039'}"/>
    <path d="M-16 -9Q-8 -20 9 -11" fill="none" stroke="${i%4<2?'#ffa455':'#ffed82'}" stroke-width="5" stroke-linecap="round"/></g>`;
 }
 for(let i=0;i<29;i++){
   const x=Math.round(157+74*Math.cos(i*2.2)),y=Math.round(149+72*Math.sin(i*7.16));
   spice+=`<rect x="${x}" y="${y}" rx="2" width="7" height="14" fill="${i%2?'#20805c':'#8cbf4a'}" transform="rotate(${i*53} ${x} ${y})"/>`;
 }
 return `<svg viewBox="0 0 340 310" aria-hidden="true"><circle cx="151" cy="160" r="140" fill="#812d1a"/>
 <circle cx="151" cy="151" r="139" fill="#fff6d5" stroke="#ffde99" stroke-width="6"/>
 <circle cx="151" cy="151" r="124" fill="none" stroke="#158171" stroke-width="4"/>
 <circle cx="151" cy="151" r="111" fill="#ffdfa0"/>${rice}${food}${spice}
 <g transform="rotate(14 275 150)" stroke-linecap="round">
  <path d="M264 9L267 291M288 9L283 291" stroke="#9a4226" stroke-width="11"/>
  <path d="M265 9L268 291M289 9L284 291" stroke="#efad5c" stroke-width="6"/>
  <path d="M264 9L264 74M288 9L288 74" stroke="#135f54" stroke-width="12"/>
  <path d="M264 59V64M288 59V64" stroke="#fee093" stroke-width="12"/></g></svg>`;
}
