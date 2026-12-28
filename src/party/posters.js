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

export const basketArt=`<svg class="cupArt" viewBox="0 0 460 202" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="basketSky" x2="0" y2="1"><stop stop-color="#234969"/><stop offset="1" stop-color="#f5a767"/></linearGradient></defs>
 <path fill="url(#basketSky)" d="M0 0h460v124H0z"/>
 <circle fill="#ffdc88" cx="366" cy="49" r="33"/>
 <path fill="#235d63" d="M0 65l48-12 46 13 45-28 92 39 44-16 67 5 40-15 78 17v57H0z"/>
 <path fill="#142f43" d="M0 81h57V55h42v26h24V67h45v17h105V67h44v12h56V61h39v18h48v50H0z"/>
 <path stroke="#62928a" stroke-width="2" d="M0 91h460M26 107V51m87 53V51m234 53V51m87 56V51M0 58h460"/>
 <path fill="#194e5a" d="M0 101h460v101H0z"/>
 <path fill="#41948a" d="M91 112L65 132C16 200 444 200 395 132l-26-20z"/>
 <path fill="#d06441" d="M179 112l-15 42h132l-15-42z"/>
 <g fill="none" stroke="#fff1d2" stroke-width="3.5" stroke-linejoin="round">
  <path d="M-38 204l114-92h308l114 92M91 112L65 132C16 200 444 200 395 132l-26-20"/>
  <path d="M179 112l-15 42h132l-15-42M184 154c0 25 92 25 92 0M202 121c-8 16 64 16 56 0"/>
 </g>
 <path stroke="#182c40" stroke-width="12" d="M230 104V31"/>
 <path fill="#aec7ca" fill-opacity=".82" stroke="#fffae4" stroke-width="5" d="M176 16h108v59H176z"/>
 <path fill="none" stroke="#fffae4" stroke-width="4" d="M211 62V37h38v25M207 64l9 28h28l9-28m-39 0 17 28 14-28m-22 0 17 28m-4-28-17 28"/>
 <ellipse cx="230" cy="63" rx="25" ry="5" stroke="#ff632c" stroke-width="6" fill="#8e3a24"/>
 <path fill="none" stroke="#ffda88" stroke-width="3" stroke-dasharray="7 6" d="M111 63q63-79 119-6"/>
 <circle fill="#ff953e" stroke="#793b26" stroke-width="2" cx="109" cy="68" r="19"/>
 <path fill="none" stroke="#723923" stroke-width="2.5" d="M92 74l35-12m-24-12 12 36m-18-31q17 6 12 31m9-34q-8 9 8 24"/>
</svg>`;

// Moonlit lakeside ring, two students casting in opposite directions.
function challenger(right){
  const spark=right?'#ffc473':'#7ffff0',coat=right?'#ac395b':'#297ac4';
  return `<g transform="${right?'translate(460 0) scale(-1 1)':''}">
    <path fill="#142139" d="M99 129l36-4-3 15 32 32 17 4 1 7h-28l-42-32-31 31H53v-7l17-5z"/>
    <path fill="${coat}" d="M100 85q-12 7-12 21l-15 16 9 8 23-16-13 20q21-4 43 2l-2-27 19-5 14-20-9-4-16 12-25-8z"/>
    <path fill="#ffe2ae" d="M107 80l3 10 10 1 1-5 5-2 1-16-22-1zM151 86l10 3 10-4 1-5-8 1-2-6z"/>
    <path fill="#142139" d="M99 84l4-11-5 1 6-9 8-7 16 2 6 11-12-2-1 6-6-2-4 9z"/>
    <path fill="none" stroke="${spark}" stroke-width="3" d="M92 122l9-26 11-5m-30 76 24-25 33 18m-14-67 19 4 13-11"/>
    <circle cx="175" cy="80" r="30" fill="${spark}" opacity=".18"/>
    <circle cx="175" cy="80" r="17" fill="none" stroke="${spark}" stroke-width="3"/>
    <path d="M20 143l84-39-17 16 89-46 18 5 45-8-24 17-43-2-98 48 15-17z" fill="${spark}" opacity=".8"/>
    <circle cx="175" cy="80" r="9" fill="#fff9df"/>
    <path d="M129 45l31 18-35-11zm36 5-8-25 17 27zm-1 65 39-24-25 23z" fill="${spark}"/>
  </g>`;
}
export const duelArt=`<svg class="cupArt" viewBox="0 0 460 202" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
  <defs><linearGradient id="pvpDusk" x2="0" y2="1"><stop stop-color="#152b54"/><stop offset="1" stop-color="#bc7890"/></linearGradient></defs>
  <path fill="url(#pvpDusk)" d="M0 0h460v202H0z"/>
  <circle fill="#ffda9e" cx="231" cy="53" r="36"/><circle fill="#ffdfaf" opacity=".13" cx="231" cy="53" r="54"/>
  <path fill="#333465" d="M0 94l61-30 38 37 70-11 67 21 76-36 68 8 80-37v93H0z"/>
  <path fill="#23274a" d="M0 110q52-29 104 0l106 12 75-7 68-12 107-39v79H0z"/>
  <path fill="#263e60" d="M0 126h460v76H0z"/>
  <path fill="#fad8a9" opacity=".7" d="M190 129h78l-31 4h-41zm-18 9h68l-48 2zm66-2h53l-53 3z"/>
  <ellipse cx="230" cy="178" rx="217" ry="34" fill="#354f76" stroke="#8ecee3" stroke-width="3"/>
  <ellipse cx="230" cy="175" rx="180" ry="25" fill="none" stroke="#fff1b5" stroke-width="2"/>
  ${challenger(false)}${challenger(true)}
  <path fill="#fff6cc" d="M192 47l35 21 21-41-9 43 41-16-39 27 33 25-43-16-27 36 15-40-47 10 44-20z"/>
  <path fill="#fff" d="M212 54l21 21 18-20-14 24 14 16-23-10-19 13 12-20z"/>
</svg>`;
