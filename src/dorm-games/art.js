import {rank} from './deal.js';
import {cardName,faces,value} from './landlord.js';
import {tileName} from './tile-shapes.js';

const red='#c53237',ink='#112b39',blue='#1a4992',pine='#097650';
const suits=[
 'M0-14C-3-9-13-5-13 2C-13 10-5 10-2 6C-2 10-3 11-6 14H6C3 11 2 10 2 6C5 10 13 10 13 2C13-5 3-9 0-14',
 'M0-7C-9-21-25-4 0 14C25-4 9-21 0-7',
 'M-4-1C-16-6-17 14-2 8L-6 14H6L2 8C17 14 16-6 4-1C14-18-14-18-4-1',
 'M0-15L11 0L0 15L-11 0Z'
];
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const symbol=(key,w,h,body)=>`<symbol id="dt-${key}" viewBox="0 0 ${w} ${h}">${body}</symbol>`;
const text=(v,x,y,size,color,w=800,face='serif')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" font-weight="${w}" font-family="${face==='serif'?'STKaiti,Kaiti SC,Songti SC,SimSun,serif':face}">${v}</text>`;
const pip=(s,x,y,k=1)=>`<path d="${suits[s]}" fill="${s%2?red:ink}" transform="translate(${x},${y}) scale(${k})"/>`;
const lozenge=(x,y,tone,k=1)=>`<g transform="translate(${x},${y}) scale(${k})"><circle fill="${tone}" r="10"/><circle fill="#fffbe8" r="6.2"/><circle fill="${tone}" r="4.6"/><circle fill="#fffbe8" r="1.8"/></g>`;
function card(id){
  if(id<0)return symbol('back',76,108,`<rect width="70" height="102" x="3" y="3" rx="4" fill="#174e64"/><rect x="6" y="6" width="64" height="96" rx="3" fill="none" stroke="#deb474"/><path fill="none" stroke="#c29d62" stroke-width="1.3" d="M38 9L66 54 38 99 10 54Z M38 22L61 54 38 86 15 54Z"/><path d="M19 62V47L38 38 57 47V62H51V50H44V62H32V50H25V62Z M16 65H60" fill="#f7da99" stroke="#f7da99"/>`);
  const s=id%4,v=value(id),t=s%2?red:ink;
  const label=id>=52?'JOKER'.split('').map((a,j)=>text(a,11,16+j*13.8,14,t,800,'Georgia,serif')).join(''):
    text(faces[v],12.8,23,v===7?22:26,t,800,'Georgia,serif')+pip(s,12.8,36,.61);
  let inside;
  if(id>=52)inside=`<path fill="${t}" d="M17 40L29 48 38 32 48 48 60 40 54 66H23Z"/>${text('王',38,61,17,'#fff3cf')}${text(id===53?'大':'小',38,88,19,t)}`;
  else if(v>=8&&v<=10)inside=`<path d="M26 38L38 43 53 35 48 49H29Z" fill="#c29442"/><path stroke="${t}" fill="none" d="M38 25L57 53 38 83 19 53Z"/>${pip(s,38,58,.71)}${pip(s,38,85,.28)}`;
  else inside=`<path d="M38 23 59 54 38 85 17 54Z" fill="none" stroke="#cba663" opacity=".53" stroke-width="1.5"/>${pip(s,38,54,1.18)}`;
  return symbol('c'+id,76,108,label+inside+'<g transform="rotate(180 38 54)">'+label+'</g>');
}
const patterns=[
 [],[[36,46]],[[36,24],[36,68]],[[18,22],[36,46],[54,70]],
 [[20,23],[52,23],[20,69],[52,69]],[[19,21],[53,21],[36,46],[19,71],[53,71]],
 ...[6,7,8,9].map(n=>Array.from({length:n},(_,i)=>{
   if(n===7)return i<3?[16+i*20,12+i*7]:[21+(i%2)*30,49+(i>4?26:0)];
   if(n===9)return [15+i%3*21,20+Math.floor(i/3)*26];
   return [22+i%2*28,(n===6?18:14)+Math.floor(i/2)*(n===6?28:21)];
 }))
];
function stalk(x,y,tone,k){
  return `<g transform="translate(${x},${y}) scale(${k})"><path d="M-7-13H7L5-3 8-1 5 2 7 13H-7L-5 2-8-1-5-3Z" fill="${tone}"/><path d="M-2-10V-4M-2 4V10" stroke="#fff" stroke-width="1.7"/></g>`;
}
function tile(r){
  if(r<0)return symbol('hidden',72,92,'<rect x="4" y="4" width="64" height="84" rx="7" fill="#118973"/><rect x="9" y="9" width="54" height="74" rx="6" fill="none" stroke="#73cfbb" stroke-width="2"/>');
  const n=r%9+1;
  let body='';
  if(r<9)body=text('一二三四五六七八九'[n-1],36,38,43,ink)+text('萬',36,80,44,red);
  else if(r===9)body=list(8,i=>`<g transform="rotate(${i*45} 36 46)">${lozenge(36,23,i%2?blue:pine,.79)}</g>`)+lozenge(36,46,red,1.36);
  else if(r===18)body=`<path d="M27 42Q7 29 19 15Q25 8 36 13L48 22 33 25Q28 33 45 39Q65 43 62 69L38 57Q16 58 21 81Q10 81 11 67Q12 55 27 42" fill="${pine}"/><circle cx="26" cy="20" r="3" fill="white"/><path d="M36 18L57 24 37 26M32 59V77L25 82H43L36 77 42 60" fill="${red}"/><path d="M40 38L62 26Q61 39 53 46L64 43Q53 58 36 55L18 33Q19 26 40 38" fill="${blue}"/><path d="M20 39L41 48 56 40" stroke="white" stroke-width="3" fill="none"/>`;
  else if(r<27)body=patterns[n].map(([x,y],i)=>{
    const tone=n===5&&i===2||n===3&&i===1||n===7&&i<3||n===9&&i>=3&&i<6?red:r>=18||i%3===1?pine:blue;
    return r>=18?stalk(x,y,tone,n<5?1.03:n===5?.88:n===6?.85:.68):lozenge(x,y,tone,n<5?1.36:n===5?1.23:n===9?.99:1.04);
  }).join('');
  else if(r===33)body=`<rect x="12" y="11" width="48" height="70" rx="3" stroke="${blue}" stroke-width="6" fill="none"/><rect x="19" y="18" width="34" height="56" fill="none" stroke="${blue}" stroke-width="2"/>`;
  else if(r<34)body=text('東南西北中發'[r-27],36,68,63,r===31?red:r===32?pine:ink);
  else body=text(tileName(r),36,39,35,r<38?red:pine)+list(6,j=>`<ellipse transform="rotate(${j*60} 36 65)" cx="36" cy="53" rx="5.5" ry="9" fill="${[red,blue,pine,'#d17b36'][r%4]}"/>`)+lozenge(36,65,'#c39032',.52);
  return symbol('t'+r,72,92,body);
}

function mascot(i){
  const bg=['#f4ac57','#91cabb','#db9180','#8eb8d7'][i];
  const fur=['#c87636','#465667','#f9e8c7','#f7f5de'][i];
  const eye=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="3.2" ry="4.8" fill="${ink}"/><circle cx="${x+1.1}" cy="${y-1.7}" r="1.2" fill="white"/>`;
  let face;
  if(i===1)face=`<path fill="#285157" d="M26 58Q20 23 45 14Q76 5 78 43L67 76 35 73Z"/><path fill="#fff6da" d="M7 99Q5 66 34 60Q45 77 70 54Q93 60 93 99"/><path fill="#f7ac46" d="M42 41L64 40 80 48Q56 62 42 41Z"/>${eye(40,34)}${eye(65,30)}`;
  else if(i===3)face=`<path d="M20 66Q13 9 55 11Q87 14 83 66L92 99H6Z" fill="#263d56"/><path d="M23 99Q10 50 46 40L65 46Q88 63 80 99Z" fill="${fur}"/><path d="M49 40L82 45 56 52Z" fill="#eb9a39"/><path d="M12 67L45 63 11 90Z" fill="#54789c"/><circle cx="47" cy="33" r="4" fill="white"/>`;
  else face=`<path fill="${fur}" d="M12 98L19 69Q5 46 18 13L39 23Q53 20 62 24L84 12Q91 46 80 69L88 98Z"/><path d="M19 30L21 21 30 28M69 29L80 20 80 32" fill="#ce7366"/><path d="M20 52Q24 39 48 49Q75 39 80 52Q75 79 51 78Q27 77 20 52" fill="#fff6e3"/>${eye(34,43)}${eye(66,43)}<path stroke="${ink}" d="M46 53L50 56 54 53Z M50 56Q46 65 41 60M50 56Q54 65 59 60" fill="${ink}" stroke-width="2"/><path d="M18 73Q50 87 81 73L74 85 46 88 23 84" fill="${i===0?'#306476':'#b74046'}"/>${i===2?'<path d="M17 37H42Q50 54 29 55Q17 51 17 37 M56 37H82Q80 54 69 55Q56 52 56 37M42 40H56" fill="none" stroke="#3c4953" stroke-width="3"/>':'<path d="M35 25L37 33 41 25M46 23L51 33 57 23M61 24L65 33 69 24" fill="#7e421d"/>'}`;
  return symbol('pet'+i,100,100,`<rect width="100" height="100" fill="${bg}"/>${face}`);
}
export function artwork(){
  return `<svg aria-hidden="true" width="0" height="0" class="dt-defs"><defs>${card(-1)}${tile(-1)}${list(54,card)}${list(42,tile)}${list(4,mascot)}</defs></svg>`;
}
export const face=(id,tiles=false)=>{
  const hidden=id<0,key=tiles?(hidden?'hidden':'t'+rank(id)):(hidden?'back':'c'+id);
  return `<i class="dt-piece ${tiles?'dt-jade':'dt-paper'}" aria-hidden="true"><svg><use href="#dt-${key}"/></svg></i>`;
};
export const label=(id,tiles)=>tiles?tileName(rank(id)):cardName(id);
export const pet=i=>`<i class="dt-pet"><svg><use href="#dt-pet${i}"/></svg></i>`;
export const strip=(ids,tiles=false)=>ids.map(i=>face(i,tiles)).join('');
export function escape(v){
  return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
