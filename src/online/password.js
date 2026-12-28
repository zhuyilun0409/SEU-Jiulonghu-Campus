import {proofText,validCode,validPassword,reasons} from './protocol.js';

const encoder=new TextEncoder();

export function roomPassword(value){
  if(!validPassword(value))throw Error(reasons.format);
  return value;
}

// Bind each encrypted four-character code to this room and this one challenge.
// WSS authenticates the public server. The same envelope works on the LAN.
export async function answerChallenge(password,code,{publicKey,nonce},seal){
  if(code&&!validCode(code)||typeof publicKey!=='string'||!/^[A-Za-z0-9+/]{392}$/.test(publicKey)||
     typeof nonce!=='string'||!/^[0-9a-f]{64}$/.test(nonce)){
    throw Error('房间验证信息有误，请重新连接。');
  }
  const crypto=globalThis.crypto?.subtle;
  if(!crypto&&seal){
    const input=encoder.encode(roomPassword(password));
    try{return {t:'proof',proof:await seal(publicKey,proofText(code,nonce),input)}}
    finally{input.fill(0)}
  }
  if(!crypto)throw Error('当前环境无法验证房间密码，请使用新版浏览器或正式网址。');
  const input=encoder.encode(roomPassword(password));
  try{
    const spki=Uint8Array.from(atob(publicKey),c=>c.charCodeAt(0));
    const key=await crypto.importKey('spki',spki,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
    const label=encoder.encode(proofText(code,nonce));
    const encrypted=await crypto.encrypt({name:'RSA-OAEP',label},key,input);
    return {t:'proof',proof:btoa(String.fromCharCode(...new Uint8Array(encrypted)))};
  }finally{input.fill(0)}
}
