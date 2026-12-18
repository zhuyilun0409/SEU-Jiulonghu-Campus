import {className} from './campus.js';
import {act,btn,chat,esc,icon,panel,line} from './ui.js';

// Location cards point at the playable entrances, with the class flag and
// building sign taken from the same local profile as the in-world lettering.
function marker(fromDorm){
  const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const banner=fromDorm?'桃八 C':'九龙湖体育馆';
  const color=fromDorm?'#b36c4b':'#c3ae89',glazing=fromDorm?'#a8bfbd':'#557988';
  const caption=fromDorm?'桃八 C 楼下':'体育馆南广场';
  const image=`<svg class="h-entrance" viewBox="0 0 440 157" aria-hidden="true">
    <path fill="#ebd9ae" d="M0 0H440V157H0z"/>
    <path fill="#9ac4bf" d="M0 0H440V108H0Z"/>
    <circle fill="#ffedbf" cx="65" cy="50" r="32"/>
    <path fill="#dbeada" d="M12 27h114l-17 4H70l-3 2H32ZM345 13h93l-42 3h-60Z"/>
    <path fill="${color}" d="M85 22H384V118H85Z"/>
    ${row(2,j=>row(10,i=>`<path fill="${glazing}" d="M${95+i*28} ${29+j*21}h22v16H${95+i*28}Z"/>
    <path stroke="#faf1ce" stroke-width="1" opacity=".55" d="M${105+i*28} ${29+j*21}v16"/>`))}
    <path fill="#f1cc92" d="M79 16H390V22H79ZM84 69H384V72H84Z"/>
    ${row(6,i=>`<path stroke="#e1d5ad" stroke-width="6" d="M${89+i*57} 21v93"/>`)}
    <path fill="#324c50" d="M139 63H344V119H139Z"/>
    <path fill="#729595" d="M145 84H338V117H145Z"/>
    ${row(6,i=>`<path fill="#335e63" d="M${151+i*31} 86h26v29h-26Z"/>`)}
    <path fill="#e4b76e" d="M132 61H351V64H132ZM132 80H351V83H132ZM153 119H333L346 127H141Z"/>
    <text text-anchor="middle" x="242" y="77" fill="#fff2c3" font-size="14" font-weight="650" letter-spacing="2">${banner}</text>
    ${[14,36,61,101,378,424,400].map((x,i)=>`<g transform="translate(${x} ${121-i%3*5})"><path fill="#644d39" d="M0 0v-41h3V0Z"/>
    <ellipse cx="2" cy="-43" rx="${20+i%3*2}" ry="${22+i%3*9}" fill="${['#427464','#668853','#347067'][i%3]}"/>
    <path opacity=".32" fill="#d3df82" d="M-16-31Q-28-64 7-65Q-18-58-16-31"/></g>`).join('')}
    <path fill="#819f80" d="M0 117H114L94 130H0ZM358 117H440V130H371Z"/>
    <path fill="#997644" d="M40 139l79-3 54 4-71 3Z" opacity=".32"/>
    <path stroke="#503d36" stroke-width="4" d="M147 139V58"/>
    <path fill="#b44834" d="M62 61H145V99H62Z"/>
    <text x="104" text-anchor="middle" y="86" font-size="18" font-weight="700" fill="#fff5c0">${esc(className)}</text>
    <path fill="#4d7579" d="M159 125v12h9v-12l-2-3h-5Z"/>
    <g stroke="#ffdc5a" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="5">
      <path d="M229 37Q188 25 158 65M161 48l-5 19 17-5"/>
      <path d="M177 119c-30-9-40 26-10 23s25-25 0-24" stroke-width="3"/>
    </g>
    <path stroke="#fff0c2" stroke-linecap="round" stroke-width="3" fill="none" stroke-dasharray="5 8" d="M403 151Q328 111 252 135L193 134"/>
    </svg>`;
  return btn(fromDorm?'pin:dorm':'pin:training',image+`<span>${icon('MapPin')}<b>${caption}</b>标记集合点${icon('ChevronRight')}</span>`,'h-assembly');
}
export function assembly(update,p){
  if(update==='drill-assembly'){
    const walk=p.minutes.find(m=>m.id===0).vote===1;
    return (walk?chat('陈屿','我在桃八楼下等，住附近的一起去体育馆南广场吧。',1):
      chat('林栀','南广场集合！黄箭头指的这面红旗就是咱班的。别忘了带水。',2))+marker(walk);
  }
  if(update!=='exam-notice')return '';
  const prompt=chat('何畅','班长，英语考场是 211 还是 112？我的纸条洗进了迷彩服里。',4);
  const paper=panel(line('pin:teaching','英语分级考试 · 教一 211','今晚 18:30 – 20:30　身份证和一卡通','BookOpen','标记',1));
  return prompt+paper+(p.examPosted?chat('我','教一二楼，211。六点半开考，身份证、校园卡别落在寝室！',0,true)+
    chat('何畅','收到！我正要去一楼呢。',4)+chat('周沅','寝室里几个人的证件都拿好了，教一见。',3)+
    act('card','检查我的校园卡','CreditCard'):act('examPost','把考场和证件提醒发到班群','Send','major'));
}
