import {appProtocol,endpoint,invitation,publicOrigin} from './protocol.js';

// Both published names route to one relay. Never follow an arbitrary
// address embedded in a web invitation.
const official=new Set([publicOrigin,'https://app-34ed3afbccb4e8f07f700a03.poteto.best']);
const roomURL=origin=>origin.replace(/^http/,'ws')+'/rooms';
export function targetFor({hosted,origin,custom,join,text='',address=''}){
  const input=text.trim();
  if(custom&&!hosted){
    const ip=address.trim()||'127.0.0.1:8787';
    return join?invitation(input,ip):{url:endpoint(ip),code:''};
  }
  const site=hosted?origin:publicOrigin;
  const url=roomURL(site)+(hosted?'':'/app');
  let code='';
  if(join){
    const at=input.lastIndexOf('#');
    if(at>=0){
      const source=input.slice(0,at).replace(/\/$/,'');
      if(source!==site&&!(official.has(site)&&official.has(source)))
        throw Error('请粘贴本站邀请链接，或只填写 10 位房间码。');
    }
    code=invitation(input.slice(at+1),url).code;
  }
  return {url,code,invite:site+'/',...(!hosted?{subprotocol:appProtocol}:{})};
}
