// 将制作页打包成一个可双击的离线文件。公开链接和摄像头请用完整网站。
import './build.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {Script} from 'node:vm';

const text = file => readFileSync(file,'utf8');
const html = text('index.html');
const scripts = Array.from(html.matchAll(/<script defer src="\.\/([^"]+)"><\/script>/g),
  match => text(match[1])).join('\n');
new Script(scripts);
const css = ['night','galaxy'].map(name => text('night-v5/'+name+'.css'))
  .join('\n').replace(/url\('\.\.\/(assets\/[^']+\.woff2)'\)/g,
    (_,file) => 'url(data:font/woff2;base64,'+readFileSync(file).toString('base64')+')');
const notices = ['LICENSE','assets/tree-type/OFL-NotoSansSC.txt','assets/tree-type/OFL-WenKai.txt',
  'assets/star-type/OFL-guide.txt','assets/star-type/OFL-detail.txt'].map(text).join('\n');
const output = html
  .replace(/    <link rel="(?:preload|stylesheet)".*?\n/g,'')
  .replace(/    <script defer .*?\n/g,'')
  .replace('    <style>',()=>'<style>'+css+'</style>\n    <style>')
  .replace('</body>',()=>'<script>\n'+scripts.replace(/<\/script/gi,'<\\/script')+'\n</script>\n</body>')
  + '\n<!-- '+notices+' -->\n';

mkdirSync('release',{recursive:true});
writeFileSync('release/starlight-tree.html',output);
console.log('Updated release/starlight-tree.html');
