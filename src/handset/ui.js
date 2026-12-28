import {
  createElement,Gamepad2,Trophy,Smartphone,X,Search,ChevronRight,ChevronLeft,Sun,
  Moon,CloudRain,CloudFog,Snowflake,LayoutGrid,UserRound,UsersRound,MessageCircle,
  MessagesSquare,Newspaper,BookOpen,CalendarDays,CalendarRange,GraduationCap,Map as MapIcon,BusFront,
  Landmark,LibraryBig,Clock3,SquarePen,Check,Send,MapPin,MapPinned,
  ArrowUpRight,ArrowRight,BookMarked,Heart,Plus,Bell,BellOff,Coffee,
  Utensils,Armchair,DoorOpen,ClipboardList,ClipboardCheck,CheckCheck,UserRoundCheck,NotebookTabs,
  Navigation,Camera,Images,Mail,CalendarCheck2,Flag,School,CreditCard,
  ReceiptText,LocateFixed,Signal,Wifi,BatteryFull,RotateCcw,CalendarPlus2,MessageSquareText,
  CheckCircle2,Disc3,Fish,Wind,Dice5,Spade,Volleyball,Zap,Target,CarFront,ScanSearch,Star,
  Feather,Footprints,PenLine,BookHeart,MicVocal,MonitorPlay,ShoppingBag
} from 'lucide';
const icons={
  Gamepad2,Trophy,Smartphone,X,Search,ChevronRight,ChevronLeft,Sun,Moon,
  CloudRain,CloudFog,Snowflake,LayoutGrid,UserRound,UsersRound,MessageCircle,MessagesSquare,
  Newspaper,BookOpen,CalendarDays,CalendarRange,GraduationCap,Map:MapIcon,BusFront,Landmark,
  LibraryBig,Clock3,SquarePen,Check,Send,MapPin,MapPinned,ArrowUpRight,
  ArrowRight,BookMarked,Heart,Plus,Bell,BellOff,Coffee,Utensils,
  Armchair,DoorOpen,ClipboardList,ClipboardCheck,CheckCheck,UserRoundCheck,NotebookTabs,Navigation,
  Camera,Images,Mail,CalendarCheck2,Flag,School,CreditCard,ReceiptText,
  LocateFixed,Signal,Wifi,BatteryFull,RotateCcw,CalendarPlus2,MessageSquareText,CheckCircle2,
  Disc3,Fish,Wind,Dice5,Spade,Volleyball,Zap,Target,CarFront,ScanSearch,Star,
  Feather,Footprints,PenLine,BookHeart,MicVocal,MonitorPlay,ShoppingBag
};
const cache=new Map();
export function icon(key){
  if(!cache.has(key)){
    const node=createElement(icons[key]);node.setAttribute('aria-hidden','true');
    cache.set(key,node.outerHTML);
  }
  return cache.get(key);
}
const html={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>html[c]);
export const btn=(id,body,cls='',attrs='')=>`<button type="button" class="${cls}" data-do="${esc(id)}" ${attrs}>${body}</button>`;
export const act=(id,label,glyph='',kind='')=>btn(id,(glyph?icon(glyph):'')+esc(label),'h-act '+kind);
export const line=(id,title,note='',glyph='',tag='',tone=0)=>btn(id,
  (glyph?tile(glyph,tone):'')+`<span class="h-grow"><b>${esc(title)}</b>${note?`<small>${esc(note)}</small>`:''}</span>${tag?`<em>${esc(tag)}</em>`:''}${icon('ChevronRight')}`,'h-line');
export const tile=(key,tone=0)=>`<span class="h-tile h-t${tone}">${icon(key)}</span>`;
export const tag=(name,glyph='')=>`<span class="h-tag">${glyph?icon(glyph):''}${esc(name)}</span>`;
export const pair=(...content)=>`<div class="h-actions">${content.join('')}</div>`;
export const panel=(...content)=>`<section class="h-panel">${content.join('')}</section>`;
export const hint=t=>`<div class="h-hint">${esc(t)}</div>`;
export const title=(s,tail='')=>`<div class="h-title"><strong>${esc(s)}</strong>${tail}</div>`;
export const group=(label,...content)=>title(label)+panel(...content);
export const detail=(head,sub,body='',footer='')=>`<article class="h-detail"><small>${esc(head)}</small><strong>${esc(sub)}</strong>${body?`<p>${esc(body)}</p>`:''}${footer}</article>`;
export const options=(values,pick,action,cls='')=>`<div class="h-options ${cls}">${values.map((s,i)=>btn(action+':'+i,esc(s),'',`aria-pressed="${pick===i}"`)).join('')}</div>`;
export const face=(name,tone=0)=>`<span class="h-face h-t${tone%6}" aria-hidden="true">${esc(name.slice(-1))}</span>`;
export const dot=()=>'<i class="h-unread"></i>';
export const chat=(name,txt,tone=0,me=false)=>`<div class="h-speech${me?' is-me':''}">${me?'':face(name,tone)}<div>${me?'':'<small>'+esc(name)+'</small>'}<p>${esc(txt)}</p></div></div>`;
export const when=s=>`<div class="h-when">${esc(s)}</div>`;

// An original small illustration of the colonnade, entrance and reflecting pool.
export function skyline(night=false){
  const row=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const tree=(x,y,h,c)=>`<g transform="translate(${x} ${y}) scale(${h})"><path d="M0 0l1-26 1 26" fill="#192f36"/>
    <path d="M2-3Q-10-8-6-19Q-7-30 1-33Q9-29 8-18Q13-6 2-3" fill="${c}"/>
    <path d="M-6-12Q-9-23 0-31L-1-13L-4-8" fill="#fff1b3" opacity=".23"/></g>`;
  return `<svg viewBox="0 0 270 138" class="h-sky" aria-hidden="true">
    <circle cx="181" cy="48" r="44" fill="#ffe8ad" opacity=".09"/><circle cx="181" cy="48" r="30" fill="#ffe8ad" opacity=".12"/>
    <circle cx="181" cy="48" r="22" fill="${night?'#fff6db':'#ffdd94'}"/>
    <path d="M96 30l44-2-5 2h21l-9 2H87zM216 41l37-1-5 2h28v2h-71zM86 57l65-2-9 3H62z" fill="#f3dfa8" opacity=".32"/>
    <path d="M119 24q4-2 6 2q0-3 5-5m-23-2q3-1 4 2q0-3 4-4m17 15q3-1 4 2q0-2 3-4" stroke="#ffeac6" stroke-width="1.1" fill="none"/>
    <path d="M0 113Q48 91 69 90Q93 64 113 78L162 68L206 86L276 76V119H0Z" fill="#448584"/>
    <path d="M23 111Q48 95 90 93L173 74L232 87L275 71V122H11Z" fill="#215e60"/>
    <path d="M89 107V64L153 54H266V107Z" fill="#22474c"/>
    <path d="M89 65l62-12H263v5H151L89 69Z" fill="#ddb478"/>
    <path d="M95 78L154 64V107H95Z" fill="#326268"/>
    ${row(7,i=>`<path d="M${98+i*8} ${67-i*1.35}v${40+i*1.35}" stroke="#bc9667" stroke-width="2.8"/>`)}
    <g fill="#d8b27c"><rect x="151" y="59" width="112" height="3"/>
    ${row(12,i=>`<rect x="${153+i*9}" y="61" width="3.2" height="46"/><rect x="${157+i*9}" y="63" width="3.4" height="38" fill="#457074"/>
      ${row(5,j=>`<rect x="${157+i*9}" y="${65+j*7.6}" width="3.5" height="4.5" opacity="${(i*5+j*3)%7<(night?4:2)?.95:.3}" fill="#ffdf94"/>`)}`)}
    <rect x="144" y="51" width="11" height="57"/><rect x="145" y="49" width="12.5" height="2.4" fill="#f7d597"/>
    <rect x="148" y="55" width="3" height="49" fill="#926c4b"/>
    <path d="M143 48H158L156 52H144Z" fill="#ffe6af"/>
    <path d="M179 106V83H237V106" fill="#836447"/><path d="M176 83H240L238 85H178Z" fill="#ffdc9d"/>
    <path d="M183 106V86H232V106" fill="#153c42"/>${row(6,i=>`<rect x="${183+i*9}" y="85" width="3" height="21" fill="#eed1a0"/>`)}
    <rect x="196" y="88" width="17" height="4" fill="#dda659"/>
    <path d="M84 107H268V112H83Z" fill="#91735b"/><path d="M179 106H236L248 115H166Z" fill="#e1bb86"/>
    <path d="M174 110H242M170 113H245" stroke="#966d4b"/></g>
    ${[59,71,78,88,99,119,134,148,258,248,266].map((x,i)=>tree(x,111,i%3===0?1.04:i%2?.78:.62,['#436753','#c59053','#a87344','#649174'][i%4])).join('')}
    <path d="M0 114L155 111L168 114H246L278 110V140H0Z" fill="#0f484e" opacity=".93"/>
    <path d="M50 115h217m-154 3h54m18 0h47m-86 3h56m-40 3h11m9-1h42m-41 5h15m-105-7h22m127 2h26" stroke="#e5d59d" stroke-width=".9" opacity=".65"/>
    <path d="M87 128h51m70 1h45m-98 5h65m-144-14H54" stroke="#77b1a0" opacity=".7"/>
    </svg>`;
}
