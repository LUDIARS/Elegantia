import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {okfFields} from './okf-document.mjs';
const read = file => readFileSync(file, 'utf8');
const json = name => JSON.parse(read('data/' + name + '.json'));
const catalog = json('catalog');
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const guide = path => esc(read('skills/elegantia-verification/' + path)
  .replace(/^---[\s\S]*?---\n/,'').replace(/^# .*\n/,''))
  .replace(/^## (.+)$/gm,'<h2>$1</h2>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g,'<a href="$2" target="_blank" rel="noreferrer">$1</a>')
  .replace(/\[([^\]]+)\]\(references\/(\w+).md\)/g,'<a href="#$2">$1</a>');
const options = catalog.categories.map(c => {
  const next = 1 + Math.max(...catalog.items.filter(i=>i.categoryId===c.id).map(i=>Number(i.id.slice(1))));
  return '<option value="'+c.id+'" data-next="'+next+'">'+esc(c.name)+'</option>';
}).join('');
function row(id,title,body,md) {
  return '<details><summary><b>'+esc(id)+'</b>'+esc(title)+'</summary>'+body+
    '<button class="save">Markdown 保存</button><template>'+esc(md)+'</template></details>';
}
const rows = catalog.items.map(i=>row(i.id,i.title,okfFields.slice(1).map(([label,key])=>
  '<h3>'+label+'</h3><p>'+esc(i[key])+'</p>').join(''),read(i.documentPath))).join('');
const docs = [...json('library').entries, {id:'policy',title:'共通の評価条件',markdown:read('quality/assessment-policy.md')},
  {id:'AP',title:'アンチパターン',markdown:read('quality/antipatterns.md')}]
  .map(i=>row(i.id,i.title,'<pre>'+esc(i.markdown)+'</pre>',i.markdown)).join('');
const blocks = {options,rows,docs,version:catalog.version,total:catalog.items.length,
  ux:guide('SKILL.md'), graphics:guide('references/graphics.md'), ethics:guide('references/ethics.md')};
const html = read('web/static/page.html').replace(/@@(\w+)@@/g,(_,name)=>blocks[name]);
const js = read('web/static/review.js');
mkdirSync('web/dist/assets',{recursive:true});
writeFileSync('web/dist/assets/review.js',js);
writeFileSync('web/dist/public.html',html);
mkdirSync('dist/static',{recursive:true});
writeFileSync('dist/static/index.html',html.replace('<script src="./assets/review.js"></script>',()=>'<script>'+js+'</script>'));
