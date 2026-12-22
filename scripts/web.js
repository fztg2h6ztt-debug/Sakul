// web/ klasöründeki sayfayı ve kodları uygulamanın içine gömer: npm run web
const fs = require('fs');
const path = require('path');
const kok = path.join(__dirname, '..');
const oku = (f) => fs.readFileSync(path.join(kok, 'web', f), 'utf8');
const html = oku('index.html').replace('/*CAD*/', () => oku('cad.js').replace(/<\/script/gi, '<\\/script'))
  .replace('/*OKU*/', () => oku('oku.js').replace(/<\/script/gi, '<\\/script'));
const ek = JSON.stringify(html).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
fs.writeFileSync(path.join(kok, 'src', 'web.js'), `// Elle değiştirmeyin: npm run web ile web/ klasöründen üretilir\nexport default ${ek};\n`);
console.log('src/web.js hazır,', Math.round(html.length / 1024), 'KB');
