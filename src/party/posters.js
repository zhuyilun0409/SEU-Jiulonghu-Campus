// Two small printed illustrations for the activity picker. No downloads
// or additional texture packs are needed by a file:// copy.
function campus(id,warm){
  const trees=Array.from({length:12},(_,i)=>{
    const x=(i%6)*28+(i<6?-28:340),y=114+(i*13)%21,s=.65+(i%4)*.16;
    return '<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M0 32V-6" stroke="#714939" stroke-width="4"/><circle r="24" cy="-19" fill="'+(warm?['#c66333','#db8437','#eca234'][i%3]:['#316668','#428578','#739559'][i%3])+'"/><circle r="14" cx="-11" cy="-25" fill="'+(warm?'#ffce64':'#a6c172')+'"/></g>';
  }).join('');
  const columns=Array.from({length:19},(_,i)=>'<path stroke="#ffefcd" stroke-width="7" d="M'+(79+i*13)+' 72v60"/>').join('');
  return `<svg class="cupArt" viewBox="0 0 460 202" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
   <defs><linearGradient id="${id}Sky" x2="0" y2="1"><stop stop-color="${warm?'#ef985a':'#52abb0'}"/><stop offset="1" stop-color="${warm?'#ffdfa1':'#e4efd7'}"/></linearGradient></defs>
   <path fill="url(#${id}Sky)" d="M0 0H460V202H0z"/>
   <circle fill="#fff2b8" cx="318" cy="84" r="66"/>
   <path fill="#fff9d7" opacity=".7" d="M7 62q35-6 57-4Q76 42 97 51q25-21 45 2l52 9zM304 38l28-6q22-28 50-6l50 12z"/>
   <path fill="#e5bb90" d="M54 139V60h34V45h28v20h184V46h34v16h36v78z"/>
   <path fill="#63828a" d="M68 71h254v60H68z"/>
   ${columns}
   <path fill="#ffe6c2" d="M60 63h280v9H60zM80 43h41v5H80zM296 43h43v5h-43zM165 90h72v7h-72zM0 134h460v68H0z"/>
   <path fill="#d8a668" d="M172 119h59l35 23H138z"/>
   <path fill="#5c8971" d="M0 115l105 20h257l98-30v42H0z"/>
   ${trees}
   <path fill="${warm?'#ffe2a3':'#c1d79b'}" d="M0 152l466-12v66H0z"/>`;
}
const wheel=(x,y)=>`<g transform="translate(${x} ${y})">
 <circle r="43" fill="#ffecbc" fill-opacity=".5" stroke="#183941" stroke-width="7"/>
 ${Array.from({length:9},(_,i)=>'<path stroke="#163b3e" opacity=".5" transform="rotate('+i*20+')" d="M-40 0H40"/>').join('')}
 <circle r="4" fill="#435152"/></g>`;
export const hideArt=campus('seek',true)+`
 <ellipse cx="227" cy="182" rx="167" ry="10" fill="#7a4729" opacity=".29"/>
 <g transform="translate(24 7) scale(.96)">${wheel(120,137)}${wheel(263,137)}
 <path d="M120 137l46-57 21 56zM187 137l60-54 16 54m-15-48q-54 17-81-6" fill="none" stroke="#007b78" stroke-linejoin="round" stroke-width="8"/>
 <path d="M187 137l-26-75m-19-1h38m56-9h23m-28 6l31 79" stroke="#143b40" stroke-linecap="round" stroke-width="7"/>
 <path fill="#155257" d="M247 73l64-7-8 35h-45z"/>
 <path d="M253 79l53-6m-50 14l48-6m-44 13l42-6" stroke="#e8b974" stroke-width="3"/>
 <circle cx="187" cy="137" r="13" fill="#204246"/><path d="M180 118l15 38h15" stroke="#ffe6b8" stroke-width="4" fill="none"/>
 </g>
 <path d="M354 130q-36-43-5-39-7-42 24-13 30-21 23 12 33-3 7 32z" fill="#275e44"/>
 <circle cx="372" cy="90" r="20" fill="#7a9c46"/><circle cx="350" cy="109" r="18" fill="#59733d"/>
 <path fill="#ba5135" d="M333 118h79l-10 59h-59z"/><path d="M331 123h83" stroke="#ef9a5a" stroke-width="12"/>
 <g fill="#fffcda"><circle cx="352" cy="108" r="7"/><circle cx="391" cy="108" r="7"/></g>
 <g fill="#103d40"><circle cx="349" cy="109" r="3"/><circle cx="388" cy="109" r="3"/></g></svg>`;
export const raceArt=campus('run',false)+`
 <path fill="#485667" d="M184 202l45-71h44l172 71zM0 202l232-71-38 71z"/>
 <path fill="#fef8cd" d="M23 202l216-71-198 71zM241 202l8-71 9 71zM438 202l-173-71 195 71z"/>
 <path d="M108 0l-88 202M58 0L0 132" stroke="#f2ffde" stroke-width="4" opacity=".32"/>
 <g transform="translate(43 -11) rotate(-5 185 155)">
 <ellipse cx="196" cy="189" rx="151" ry="12" fill="#162733" opacity=".66"/>
 <path fill="#101f30" d="M78 145h39v42q-25 21-39-4zM249 145h39v47q-25 17-39-1zM311 126h19v36l-19 10z"/>
 <path fill="#ae342d" d="M75 116l48-45 113-3 59 35 34 10q13 3 9 35l-55 32-200-6z"/>
 <path fill="#f14e35" d="M71 120l42-48 107-3 48 43 13 59-213-5z"/>
 <path fill="#223744" d="M92 115l29-37h94l39 34zM234 79l47 27 9-3-34-20z"/>
 <path fill="#65808a" d="M107 108l17-27h56l-27 27z"/>
 <path fill="#fe8f45" d="M68 121h197l-8 13H68z"/>
 <path fill="#1a2832" d="M62 159h212l-6 21-202-3zM57 103h196l8 9H62zM96 112h9v13h-9zM224 112h8v14h-8z"/>
 <path fill="#fff6c4" d="M76 130h52v10H76zM200 130h52v10h-52zM142 149h44v12h-44z"/>
 <path stroke="#fed077" stroke-width="7" d="M112 174l-33 39m145-37 11 35"/>
 </g></svg>`;
