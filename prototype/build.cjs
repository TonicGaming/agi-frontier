// 把 page.tpl、样式、脚本和肖像图集打包成可离线打开的单文件 index.html。
const fs = require('node:fs');
const path = require('node:path');

function read(file, encoding) {
  return fs.readFileSync(path.join(__dirname, file), encoding);
}

let page = read('page.tpl', 'utf8');
for (const [marker, file] of Object.entries({STYLE: 'style.css', I18N: 'i18n.js', ENGINE: 'engine.js', SHADER: 'shader.js', UI: 'ui.js'})) {
  page = page.replace('/*' + marker + '*/', () => read(file, 'utf8'));
}
// 设计变体：variants/ 下每个 x.css / x.js 一并内联（x.js 往 window.__variants 里注册，?v=x 启用）。
const vdir = path.join(__dirname, 'variants'), vfiles = fs.existsSync(vdir) ? fs.readdirSync(vdir).sort() : [];
const vcat = ext => vfiles.filter(f => f.endsWith(ext)).map(f => read('variants/' + f, 'utf8')).join('\n');
page = page.replace('/*VSTYLE*/', () => vcat('.css')).replace('/*VJS*/', () => 'window.__variants={};\n' + vcat('.js'));
for (const [marker, file] of Object.entries({portraits: 'assets/talent-comics.jpg', portraits2: 'assets/talent-comics-2.jpg', portraits3: 'assets/talent-comics-3.jpg', portraits4: 'assets/talent-comics-4.jpg', cardsC: 'assets/compute-cards.jpg', cardsD: 'assets/data-cards.jpg'})) {
  page = page.replace('@' + marker + '@', () => 'data:image/jpeg;base64,' + read(file, 'base64'));
}
// 字体：assets/fonts 里的 woff2 子集内联成 data URI（单文件，不发外部请求）。
page = page.replace(/@font:([\w-]+)@/g, (_, name) => 'data:font/woff2;base64,' + read('assets/fonts/' + name + '.woff2', 'base64'));
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
