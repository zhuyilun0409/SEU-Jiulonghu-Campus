// Downloads can retry and some mobile shader passes report overlapping ranges.
// Keep one high-water mark and reserve the finish line for the ready signal.
export function runProgress(stage,fraction){
  const meter=document.getElementById('meter');
  const previous=Number(meter.getAttribute('aria-valuenow'));
  const percent=fraction===1?100:Math.max(previous,Math.min(99,Math.round(fraction*100)));
  meter.setAttribute('aria-valuetext',stage+'，'+percent+'%');
  if(percent===previous)return;
  meter.setAttribute('aria-valuenow',String(percent));
  meter.style.setProperty('--lap',percent/100);
  document.getElementById('percent').textContent=percent+'%';
}
