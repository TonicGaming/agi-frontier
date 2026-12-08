const fs = require('node:fs');
const path = require('node:path');

function read(file, encoding) {
  return fs.readFileSync(path.join(__dirname, file), encoding);
}

let page = read('page.tpl', 'utf8');
for (const [marker, file] of Object.entries({
  STYLE: 'table.css',
  ENGINE: 'engine.js',
  PRINTS: 'prints.js',
  IDENTITY: 'identity.js',
  TABLE_UI: 'table.js'
})) {
  page = page.replace('/*' + marker + '*/', () => read(file, 'utf8'));
}
for (const [marker, file] of Object.entries({
  portraits: 'assets/talent-comics.jpg',
  portraits2: 'assets/talent-comics-2.jpg'
})) {
  page = page.replace('@' + marker + '@', () => 'data:image/jpeg;base64,' + read(file, 'base64'));
}

fs.writeFileSync(path.join(__dirname, 'index.html'), page);
