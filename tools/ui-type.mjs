import {readFileSync} from 'node:fs';

// Standalone HTML embeds the subsets. On the web they are independently
// cached cover assets, so opening the launcher doesn't fetch every face.
const fonts=[
  ['round','Resource Han Rounded CN 0.990','ResourceHanRounded','Copyright © 2018—2019 Cyano Hao. Portions © 2014, 2015, 2018 Adobe (http://www.adobe.com/).'],
  ['kai','LXGW WenKai Medium 1.530','LXGWWenKai',''],
  ['serif','Noto Serif SC 2.003','NotoSerifSC','(c) 2017-2024 Adobe (http://www.adobe.com/).']
];
const inline=(_,data)=>'data:font/woff2;base64,'+data.toString('base64');
export function uiTypeCss(pack=inline){
  return fonts.map(([key])=>{
    const path=pack('ui-'+key+'.woff2',readFileSync('assets/ui-type/'+key+'.woff2'));
    return '@font-face{font-family:JLH-'+key+';font-display:swap;font-weight:400;src:url("'+path+'") format("woff2")}';
  }).join('\n')+'\n'+readFileSync('src/settings/type.css','utf8');
}
export function uiTypeNotices(){
  return fonts.map(([name,original,licence,copyright])=>[
    'JLH Interface '+name+' · 界面字库，基于 '+original+' 制作的 WOFF2 子集',
    copyright,readFileSync('references/'+licence+'-OFL.txt','utf8')
  ].filter(Boolean).join('\n')).join('\n\n');
}
