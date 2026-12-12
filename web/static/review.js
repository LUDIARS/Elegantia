const $ = selector => document.querySelector(selector);
function route() {
  const active = [...document.querySelectorAll('nav a')].find(a=>a.hash===location.hash) || $('nav a');
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a===active));
  document.querySelectorAll('section').forEach(section=>section.hidden='#'+section.id!==active.hash);
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
const rows = [...document.querySelectorAll('#catalog details')].map(el=>({
  el, category:el.querySelector('b').textContent[0], text:el.textContent.toLowerCase()
}));
function search() {
  const words = $('#query').value.toLowerCase().trim().split(/\s+/);
  const category = $('#category').value;
  let n = 0;
  for (const row of rows) {
    row.el.hidden = !!(category && category!==row.category) || !words.every(w=>row.text.includes(w));
    if (!row.el.hidden) n++;
  }
  $('#count').textContent = n+' 件';
}
$('#query').oninput = $('#category').onchange = search;
search();
document.querySelectorAll('.save').forEach(button=>button.onclick=()=>{
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([button.nextElementSibling.content.textContent],{type:'text/markdown'}));
  a.download = button.parentElement.querySelector('b').textContent+'.md';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
});

function difference(a,b,threshold) {
  let changed=0, compared=0;
  for(let i=0;i<a.length;i+=4) {
    const opaque=a[i+3]===255 && b[i+3]===255;
    const hit=opaque && Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]))>=threshold;
    if(opaque) compared++;
    if(hit) changed++;
    a[i]=hit?255:a[i]*0.28;
    a[i+1]=hit?78:a[i+1]*0.28;
    a[i+2]=hit?56:a[i+2]*0.28;
    a[i+3]=opaque?255:0;
  }
  return {changed,compared};
}
const compare=$('#compare'), result=compare.querySelector('output'), canvas=$('canvas');
let generation=0;
compare.oninput=()=>{ generation++; canvas.hidden=true; result.textContent=''; };
compare.onsubmit=async event=>{
  event.preventDefault();
  const current=++generation;
  canvas.hidden=true;
  result.textContent='比較中…';
  const images=[];
  try {
    for(const input of compare.querySelectorAll('[type=file]')) {
      const file=input.files[0];
      if(!['image/png','image/jpeg'].includes(file.type) || file.size>32000000) throw Error('32MB以下のPNGまたはJPEGを選んでください。');
      const image=await createImageBitmap(file);
      images.push(image);
      if(current!==generation) return;
      if(image.width*image.height>12000000) throw Error('1200万画素以内の画像を選んでください。');
    }
    const [a,b]=images;
    if(a.width!==b.width || a.height!==b.height) throw Error('画像の縦横サイズをそろえてください。');
    canvas.width=a.width; canvas.height=a.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const [first,second]=images.map(image=>{
      ctx.clearRect(0,0,a.width,a.height);
      ctx.drawImage(image,0,0);
      return ctx.getImageData(0,0,a.width,a.height);
    });
    const {changed,compared}=difference(first.data,second.data,Number(compare.elements[2].value));
    if(!compared) throw Error('両画像で不透明な画素がありません。');
    ctx.putImageData(first,0,0);
    canvas.hidden=false;
    result.textContent='赤橙が差分 '+changed+' / '+compared+' 画素（'+(100*changed/compared).toFixed(2)+'%）。透過を除外。品質の合否は下記の観点で確認してください。';
  } catch(error) {
    if(current===generation) result.textContent=error.name==='Error'?error.message:'画像を読み込めません。形式を確認してください。';
  } finally { images.forEach(image=>image.close()); }
};
const form=$('#proposal'), draft=$('#draft'), note=form.querySelector('output');
form.oninput=()=>{draft.hidden=true; note.textContent='';};
form.onsubmit=event=>{
  event.preventDefault();
  const category=form.querySelector('select').selectedOptions[0];
  const id=category.value+category.dataset.next.padStart(2,'0');
  const values=[...form.querySelectorAll('[required]')].map(el=>el.value.trim().normalize('NFC'));
  const title=values[0];
  if(id.length!==3 || values.some(s=>!s || /^## /m.test(s)) || /[<>:"/\\|?*#%]|\.$/.test(title)) {
    note.textContent='空欄、章見出し、項目名のファイル予約文字、ID上限を確認してください。'; return;
  }
  const path='quality/items/'+category.value+'-'+category.textContent+'/'+id+'-'+title+'.md';
  const lines=['---','title: '+JSON.stringify(title),'type: feature','service: elegantia','domain: quality-catalog','status: planned',
    'tags: [quality, '+category.value+']','x-elegantia:','  id: '+id,'  category: '+category.value,'  revision: 1','---','','# '+id+' '+title,'',
    '共通の記号・数値案・比較審査は[評価条件](../../assessment-policy.md)を適用する。',''];
  ['ポイント','実装内容','達成しうるUX','品質達成要件','追加達成要件'].forEach((label,i)=>lines.push('## '+label,'',values[i],''));
  draft.querySelector('textarea').value=lines.join('\n');
  draft.querySelector('a').href='https://github.com/LUDIARS/Elegantia/new/main?filename='+encodeURIComponent(path);
  note.textContent=path;
  $("#copy").textContent="本文をコピー";
  draft.hidden=false;
};
$('#copy').onclick=async()=>{
  const content=draft.querySelector('textarea');
  content.select();
  try {await navigator.clipboard.writeText(content.value); $('#copy').textContent='コピーしました';}
  catch {$('#copy').textContent='選択した本文を手動でコピー';}
};
