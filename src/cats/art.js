import {ivory} from './guide.js';
const color=x=>'#'+x.toString(16).padStart(6,'0');
const strokes={
 paw:'M6 15 Q12 6 18 15 Q23 23 12 20 Q1 23 6 15 M4 8 l1 2 M9 4 l.4 2 M15 4 l-.4 2 M20 8 l-1 2',
 exit:'M5 5L19 19M5 19L19 5',back:'M14 5L7 12l7 7M7 12h14',
 focus:'M3 8V4h5M16 4h5v4M3 16v4h5M16 20h5v-4M12 8a4 4 0 1 0 .01 0',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M12 9a4 4 0 1 1-.01 0',
 low:'M3 20h18 M5 14l7-7 7 7 M12 7v9',
 call:'M4 9h3l6-5v16l-6-5H4z M16 8q4 4 0 8 M19 5q6 7 0 14',
 fly:'M12 11C-3-6 0 13 7 13C1 18 10 23 12 15C14 23 23 18 17 13C24 13 27-6 12 11 M12 11v6 M9 4l3 5 3-5'
};
export const icon=k=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${k==='paw'?3.43:1.86}" aria-hidden="true"><path d="${strokes[k]}"/></svg>`;
export const stars=n=>`<span class="ctStars" aria-label="${n} 星">${'★'.repeat(n)}<i>${'★'.repeat(3-n)}</i></span>`;

export function portrait(cat){
 const [c,s,p,e,b]=cat.colors.map(color),id=cat.pattern,mouth=['mocha','black'].includes(id)?s:color(ivory(cat));
 return `<svg viewBox="0 0 100 94" class="ctPortrait" aria-hidden="true">
 <ellipse cx="50" cy="84" rx="25" ry="4" fill="#51362b" opacity=".13"/>
 <path d="M29 72Q50 67 71 72L63 82Q48 86 35 81Z" fill="${b}"/><circle cx="50" cy="82" r="5" fill="#eab650"/>
 <path d="M17 36L15 9Q15 3 23 8L38 21Q50 18 62 21L79 7Q86 3 85 13L83 36C103 82 50 80 50 80S-3 81 17 36Z" fill="${c}" stroke="#543c3430" stroke-width="1.5"/>
 ${id==='mocha'?`<ellipse cx="50" cy="51" rx="27" ry="23" fill="${s}"/>`:''}
 ${id==='tri'||id==='mottle'?`<path fill="${id==='tri'?p:s}" d="M15 9Q15 3 23 8L38 21Q64 8 35 43T14 37Z"/><path fill="${s}" d="M56 21L78 8Q85 1 85 12L83 36Q76 61 63 47Z"/>`:''}
 ${['ash','sun'].includes(id)?`<path fill="${s}" d="M39 21L43 34L46 20L50 32L55 20L57 32L63 22Q48 17 39 21M15 41L24 46L14 47L23 53L13 53M85 41L76 46L86 47L77 53L87 53"/>`:''}

 <path fill="#fba49b" d="M20 16L33 25L21 31M80 16L67 25L79 31"/>
 <ellipse cx="50" cy="61" rx="18" ry="12" fill="${mouth}"/>
 <path d="M30 59L6 56M30 62L7 65M70 59L94 56M70 62L93 65" stroke="#9c7b6d" stroke-width="1.3"/>
 ${[32,68].map(x=>`<circle cx="${x}" cy="47" r="9" fill="${e}" stroke="#302231" stroke-width="1.6"/><ellipse cx="${x}" cy="46" rx="5.6" ry="7" fill="#211e2d"/><circle cx="${x-2.4}" cy="43" r="2.4" fill="#fff"/>`).join('')}
 <path d="M44 62Q47 66 50 61Q53 66 56 62" stroke="#5e3f47" fill="none" stroke-width="1.5"/><path d="M45 56Q50 54 55 56Q50 65 45 56" fill="#e37f7a"/></svg>`;
}
