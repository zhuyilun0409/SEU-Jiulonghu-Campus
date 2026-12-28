// HTTP on a private Wi-Fi address may have getRandomValues but no
// SubtleCrypto. This adapter exists only in the optional LAN phone build.
// Use Forge's standard OAEP implementation, with the same transport key,
// independent challenge, label, digest and MGF as the native client.
import forge from 'node-forge/lib/forge.js';
import 'node-forge/lib/rsa.js';
import 'node-forge/lib/sha256.js';

export function seal(publicKey,label,input){
  if(!globalThis.crypto?.getRandomValues)throw Error('当前浏览器不支持房间验证，请使用手机系统浏览器。');
  const parsed=forge.asn1.fromDer(atob(publicKey));
  const key=forge.pki.publicKeyFromAsn1(parsed);
  const encrypted=key.encrypt(String.fromCharCode(...input),'RSA-OAEP',{
    label,md:forge.md.sha256.create(),mgf1:{md:forge.md.sha256.create()}
  });
  return btoa(encrypted);
}
