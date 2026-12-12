import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,runInNewContext} from 'node:vm';
import {parseOkfDocument} from '../scripts/okf-document.mjs';

const html = readFileSync('dist/static/index.html','utf8');
const script = readFileSync('web/static/review.js','utf8');
const catalog = JSON.parse(readFileSync('data/catalog.json','utf8'));

test('offline HTML contains all catalog entries, sources and no runtime API calls',()=>{
  new Script(script);
  assert.ok(html.includes('<script>'+script+'</script>'));
  assert.doesNotMatch(html, /<script src=|@@\w+@@|\bfetch\(/);
  for(const item of catalog.items) assert.ok(html.includes('<b>'+item.id+'</b>'));
  for(const term of ['PEGI','ESRB','Game Feel','The Gamer’s Brain','G35','C36']) assert.ok(html.includes(term));
});

test('graphics comparison counts threshold equality and ignores transparency',()=>{
  const difference = runInNewContext(script.slice(script.indexOf('function difference'),script.indexOf('const compare='))+'\ndifference');
  const a=new Uint8ClampedArray([0,0,0,255, 0,0,0,255, 255,0,0,0]);
  const b=new Uint8ClampedArray([0,16,0,255, 0,0,15,255, 0,0,0,255]);
  const {changed,compared}=difference(a,b,16);
  assert.deepEqual([changed,compared,a[0],a[11]],[1,2,255,0]);
});

test('submission produces a valid OKF file for the GitHub web editor',()=>{
  const content={},link={},note={},draft={querySelector:key=>key==='a'?link:content};
  const form={querySelector:()=>({selectedOptions:[{value:'C',dataset:{next:'37'},textContent:'共通品質'}]}),
    querySelectorAll:()=>['試験','実装','体験','観察','改善'].map(value=>({value}))};
  runInNewContext(script.slice(script.indexOf('form.onsubmit='),script.indexOf("$('#copy').onclick")),
    {form,draft,note,$:()=>({})});
  form.onsubmit({preventDefault(){}});
  assert.equal(new URL(link.href).searchParams.get('filename'),'quality/items/C-共通品質/C37-試験.md');
  assert.equal(parseOkfDocument(content.value,note.textContent).sections.requiredCriteria,'観察');
});
