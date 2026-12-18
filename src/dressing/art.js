// Line art for the fitting room and the miniature garment buttons.
export const seal=`<svg class="seal" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
  <path d="M4 28a18 18 0 1 1 36 0M12 28a10 10 0 0 1 20 0M3 28h38M7 33h30M14 38h16"/>
  <path d="M22 10v8M9 16l5 6m21-6-5 6M5 22l7 3m27-3-7 3"/>
</svg>`;

function scene(){
  // The library colonnade, distant tree line and a small gingko branch.
  const trees=Array.from({length:31},(_,i)=>{
    const u=(i*83)%17;
    return `<g transform="translate(${i*32-10} ${300-(u%9)}) scale(${.52+u/29})"><path d="M-2 9L1-68 3 9Z"/><ellipse cy="-45" rx="20" ry="32"/><circle cx="-10" cy="-29" r="17"/><circle cx="9" cy="-35" r="17"/></g>`;
  }).join('');
  const cols=Array.from({length:19},(_,i)=>`<g transform="translate(${105+i*41})"><path d="M0 140v137h8V140"/><path d="M13 147h24v127H13z" opacity=".22"/><path d="M13 188h24v2H13zm0 42h24v2H13z"/></g>`).join('');
  return `<svg class="land" viewBox="0 0 960 392" preserveAspectRatio="xMidYMax slice" fill="currentColor" aria-hidden="true">
    <path opacity=".19" d="M0 257Q153 158 256 205T513 184T757 183T960 168V298H0Z"/>
    <path opacity=".26" d="M0 270q80-47 136-37t106-11 233 0 242 9 243-5v67H0Z"/>
    <g opacity=".45">
      <path d="M60 278V105H193V118H73V278ZM53 104H207V110H53zM57 97h145v4H57zM74 89h111v6H74zM755 124V109H884V276H876V119H755ZM747 104h154v6H747zM753 96h145v5H753zM772 87h111v7H772z" />
      <path d="M90 119H877V127H90zM96 132H870V141H96zM91 272H877V280H91z"/>
      ${cols}
      <path d="M387 217h216v10H387zM380 277h220v6H380zM360 286h269v6H360zM340 295h300v6H340z"/>
    </g>
    <g opacity=".58">${trees}</g>
    <path d="M0 306h960v4H0zM0 316h960v2H0z" opacity=".48"/>
    <path d="M0 324h960V392H0z" opacity=".13"/>
    <path opacity=".49" d="M0 343Q260 316 505 331T960 340V373Q639 344 520 350T0 355Z"/>
  </svg>`;
}
export const landscape=scene();
export const leaf=`<path d="M1 0C2-6-8-13-12-12L-14-5-3 1-14 1Q-15 7-7 13Q1 7 4 2L11 5L12 4Z"/>`;
export const breeze=`<svg class="breeze" viewBox="0 0 500 560" fill="#d7a14c" aria-hidden="true">
 <g transform="translate(66 257) rotate(-54) scale(.52)">${leaf}</g><g transform="translate(427 118) rotate(21) scale(.76)">${leaf}</g>
 <g transform="translate(390 383) rotate(240) scale(.51)">${leaf}</g><g transform="translate(121 91) rotate(-14) scale(.3)">${leaf}</g>
 <g transform="translate(78 405) rotate(62) scale(.85)">${leaf}</g>
</svg>`;
export function garmentIcon(id,female,coat){
  const pale='#fff7e7',dark='#20314a',amber='#ebb358';
  const main=coat||({campus:female?'#42647f':pale,suit:'#2c4267',varsity:'#246656',sport:'#c2553e'})[id];
  const sweater=id==='campus',suit=id==='suit',jacket=id==='varsity';
  const athletic=id==='sport';
  const cuff=jacket?dark:suit?pale:sweater?'#2e7475':'#172c47';
  const arm=jacket?pale:main;
  const body=`<path d="M29 22 38 15H62L71 22 69 66H31Z" fill="${main}"/>
    <path d="M31 59h38v7H31z" fill="${jacket?dark:main}"/>
    <path d="M32 22h2v37l-3 4zM68 22h-2v37l3 4z" fill="#102839" opacity=".09"/>`;
  let detail='';
  if(sweater)detail=`<path fill="#182c44" d="M29 21Q27 9 39 7H61Q73 9 71 21L50 29Z"/><path d="m39 14 11 10 11-10" fill="none" stroke="#5a6881" stroke-width="3"/>
    <path d="M40 22v15m20-15v15" stroke="${female?pale:dark}" stroke-width="1.4"/>
    <circle cx="50" cy="43" r="7" fill="#266d74"/><path d="m43 44 5-5 4 4 5-3-1 5z" fill="#e6f0db"/><circle cx="51" cy="39.5" r="2.2" fill="${amber}"/>
    <path stroke="${female?amber:dark}" stroke-width="2.6" d="M31 61H69"/>`;
  if(suit)detail=`<path d="M38 14H62L50 49Z" fill="${pale}"/><path d="M31 24 40 14 50 49 34 30l4-3Zm38 0L60 14 50 49 66 30l-4-3Z" fill="#ffffff" opacity=".31"/>
    <path d="${female?'M42 20 50 23 58 20V28L50 26 42 28Z':'M47 20H53L51 25 53 36 50 43 47 36 49 25Z'}" fill="#9f4052"/><circle cx="50" cy="52" r="1.8" fill="${amber}"/><path d="m35 37 4-3 4 3Z" fill="${pale}"/>`;
  if(jacket)detail=`<path d="M37 15q13 16 26 0M50 23v41" fill="none" stroke="${dark}" stroke-width="4.5"/><path d="M37 33v10h7M31 63h38" fill="none" stroke="${pale}" stroke-width="2"/>${[31,39,47,55].map(y=>`<circle cx="50" cy="${y}" r="1.3" fill="${amber}"/>`).join('')}`;
  if(athletic)detail=`<path d="M39 15q11 13 22 0" stroke="${dark}" fill="none" stroke-width="4"/><path d="M33 30 35 64M67 30 65 64" stroke="${dark}" stroke-width="3"/>
    <path d="M40 21 32 29M60 21 68 29M50 22V66M36 51l5 4m23-4-5 4" fill="none" stroke="${pale}" stroke-width="1.9"/>
    <rect x="48.5" y="24" width="3" height="6" rx="1" fill="#364057"/>`;
  const half=`<path d="M33 20Q21 19 13 57L25 62L36 32Z" fill="${arm}"/>
    ${athletic?`<path d="M28 23Q21 33 16 58" fill="none" stroke="${pale}" stroke-width="2"/>`:''}
    <path d="M13 55l13 5-2 6-13-5Z" fill="${cuff}"/>
    ${sweater?`<path fill="${female?pale:dark}" d="m18 38 13 5-5 17-13-5Z"/><path d="m18 38 13 5" stroke="${amber}" stroke-width="2"/>`:''}
    ${jacket?`<path d="m20 34 11 5m-13-1 12 5" stroke="${main}" stroke-width="2.2"/>`:''}`;
  return `<svg viewBox="0 0 100 76" class="mini" aria-hidden="true"><g stroke-linejoin="round">${half}<g transform="translate(100 0) scale(-1 1)">${half}</g>${body}${detail}</g></svg>`;
}
