// Every answer is ordinary selectable text. Search the rendered copy so
// platform-specific answers and keyboard names stay in sync with the guide.
const fold=text=>text.normalize('NFKC').toLowerCase().replace(/[\s·/＋+\-，。、]/gu,'');
export function bindGuide($,{hosted,online}){
  const pages=$('guidePages'),shelf=$('guideShelf'),input=$('guideFind'),clear=$('guideClear');
  const tabs=[...shelf.querySelectorAll('button')].filter(b=>!b.hidden);
  const topics=[];
  for(const a of pages.querySelectorAll('[data-topic]')){
    const key=a.dataset.topic;
    if(key==='friends'&&!online||a.id==='guideLAN'&&hosted){a.remove();continue}
    const title=a.querySelector('h3').textContent;
    topics.push({a,key,title:fold(title),tags:fold(a.dataset.tags||''),text:fold(a.textContent)});
  }
  let category=tabs[0].dataset.part;
  const status=$('guideHits');
  function render(){
    const phrase=fold(input.value);
    const terms=input.value.trim().split(/\s+/).map(fold).filter(Boolean),query=terms.length>0;
    clear.hidden=!input.value;
    for(const b of tabs)b.setAttribute('aria-pressed',String(!query&&b.dataset.part===category));
    const hits=[];
    for(const info of topics){
      // Multiple search terms are independent. A phrase buried in a
      // paragraph should not outrank matching headings and topic tags.
      let score=query&&info.text.includes(phrase)?(terms.length===1?16:2):0;
      const visible=query?terms.every(q=>{
        const n=info.title.includes(q)?8:info.tags.includes(q)?4:info.text.includes(q)?1:0;
        score+=n;return n;
      }):category===info.key;
      info.a.hidden=!visible;
      if(visible)hits.push([info.a,score]);
    }
    // Always restore author order after clearing a search.
    hits.sort((a,b)=>b[1]-a[1]);
    for(const [a] of hits)pages.append(a);
    status.hidden=!query;
    status.textContent=!query?'':hits.length?'找到 '+hits.length+' 项':'没有找到。试试「飞盘」「麻将」或「拍照」。';
    pages.scrollTop=0;
  }
  for(const b of tabs)b.onclick=()=>{
    category=b.dataset.part;input.value='';render();
  };
  shelf.onkeydown=e=>{
    const i=tabs.indexOf(e.target);
    if(i<0||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    const n=tabs.length;
    e.preventDefault();
    const target=tabs[e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:-1)+n)%n];
    target.click();target.focus();
  };
  clear.onclick=()=>{input.value='';render();input.focus({preventScroll:true})};
  input.oninput=render;
  input.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    if(e.key==='Escape'&&input.value){e.stopPropagation();e.preventDefault();clear.click()}
    if(e.key==='Enter'){e.stopPropagation();e.preventDefault();pages.focus({preventScroll:true})}
    if(e.key==='/')e.stopPropagation();
  };
  render();
}
