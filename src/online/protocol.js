// No profile, filenames, school or story data cross the room boundary.
export const protocol=2,capacity=6;
export const publicOrigin='https://seu-jiulonghu.poteto.best';
export const appProtocol='campus-room-v2';
export const validPassword=s=>typeof s==='string'&&/^[A-Za-z0-9]{4}$/.test(s);
export const proofText=(room,nonce)=>'campus-room-v2/'+(room||'create')+'/'+nonce;
export const validOutfit=id=>['campus','club','team','formal','grad'].includes(id);
export const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const normalizeCode=value=>String(value??'').toUpperCase().replace(/[\s-]/g,'');
export const validCode=value=>typeof value==='string'&&value.length===10&&[...value].every(c=>alphabet.includes(c));
export const pretty=code=>code.slice(0,5)+'-'+code.slice(5);
export function nickname(raw){
 if(typeof raw!=='string')return '';
 const v=raw.normalize('NFC').trim().replace(/ +/g,' ');
 return [...v].length<=12&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ·._-]*$/u.test(v)?v:'';
}
export function message(raw){
 if(typeof raw!=='string'||raw.length>320)return '';
 const v=raw.normalize('NFC').replace(/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim();
 return [...v].length<=100&&/[\p{L}\p{N}\p{P}\p{S}]/u.test(v)?v:'';
}
export const flags={female:1,bike:2,flight:4,skate:8,swim:16,air:32,push:64,car:128,bus:256};
const bounds=[
 [-1450,1450],[-25,580],[-1450,1450],[-3.142,3.142],[-120,120],
 [0,511],[-2,2],[0,1],[0,1],[-180,180],[0,0xffffff]
];
// [foot x,y,z, yaw, speed, flags, lean, glide, sit, vertical, vehicle color]
export function pose(p){
 return Array.isArray(p)&&p.length===bounds.length&&Number.isInteger(p[5])&&Number.isInteger(p[10])&&
   p.every((n,i)=>Number.isFinite(n)&&n>=bounds[i][0]&&n<=bounds[i][1]);
}
export function endpoint(input){
 const value=String(input??'').trim();
 if(!value||value.length>384)throw Error('请填写房间服务器地址');
 let url;
 try{url=new URL(value.includes('://')?value:'ws://'+value)}catch{throw Error('地址格式有误，请检查后重试')}
 const h=url.hostname;
 const local=/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])$/.test(h);
 if(url.protocol!=='wss:'&&!(local&&url.protocol==='ws:'))throw Error('互联网房间请使用 wss:// 地址');
 if(url.username||url.password||url.hash||url.search)throw Error('服务器地址不能包含密码、参数或房间码');
 return url.href;
}
export function invitation(input,address){
 const text=String(input??'').trim(),i=text.lastIndexOf('#');
 const code=normalizeCode(i<0?text:text.slice(i+1));
 if(!validCode(code))throw Error('请输入完整邀请，或 10 位房间码');
 return {code,url:endpoint(i<0?address:text.slice(0,i))};
}
export const reasons={
 missing:'房间不存在或已经关闭，请核对邀请。',full:'房间已满，最多可容纳 6 人。',name:'房间里已有人使用这个昵称。',
 invalid:'资料格式有误，请检查昵称和房间码。',version:'房间服务或游戏版本较旧，请更新后重试。',private:'这是私人房间，请使用房主发来的邀请。',
 locked:'这个房间需要密码，请向房主索取。',password:'房间密码不正确，请重新输入。',unlocked:'这个房间免密码，请清空密码后加入。',
 format:'密码限 4 位数字或英文字母，可混用，区分大小写。',
 cooldown:'密码连续输错多次，请稍等 30 秒后再试。',
 busy:'服务器暂时繁忙，请稍后再试。',slow:'消息发得太快了，请稍后再发。',closed:'房主已关闭房间。'
};
