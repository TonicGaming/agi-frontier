// 把 page.tpl、样式、脚本和肖像图集打包成可离线打开的单文件 index.html。
const fs = require('node:fs');
const path = require('node:path');

function read(file, encoding) {
  return fs.readFileSync(path.join(__dirname, file), encoding);
}

let page = read('page.tpl', 'utf8');
for (const [marker, file] of Object.entries({STYLE: 'style.css', I18N: 'i18n.js', ENGINE: 'engine.js', UI: 'ui.js'})) {
  page = page.replace('/*' + marker + '*/', () => read(file, 'utf8'));
}
for (const [marker, file] of Object.entries({portraits: 'assets/talent-comics.jpg', portraits2: 'assets/talent-comics-2.jpg'})) {
  page = page.replace('@' + marker + '@', () => 'data:image/jpeg;base64,' + read(file, 'base64'));
}
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
