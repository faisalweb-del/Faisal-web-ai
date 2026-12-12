// Membangun api/persona.js dari RULES + KB di index.html (supaya aturan di server dan klien selalu sama)
const fs = require('fs'), vm = require('vm');
const dir = process.argv[2] || '.';
const src = fs.readFileSync(dir + '/index.html', 'utf8');
const a = src.indexOf('  var KB = [');
const endMarker = "'Pesan berikutnya berasal dari pengunjung. Balas pesan terakhir mereka.'\n  ].join('\\n');";
const b = src.indexOf(endMarker, a);
if (a < 0 || b < 0) throw new Error('blok KB/RULES tidak ditemukan');
const code = src.slice(a, b + endMarker.length);
const ctx = {}; vm.createContext(ctx); vm.runInContext(code + '\nthis.__R = RULES;', ctx);
const out = fs.readFileSync(dir + '/api/persona.js', 'utf8').split('\n')[0] + '\nmodule.exports = ' + JSON.stringify(ctx.__R) + ';\n';
if (process.argv[3] === 'check') { const cur = fs.readFileSync(dir + '/api/persona.js', 'utf8'); console.log(cur === out ? 'IDENTIK dengan persona.js sekarang' : 'BEDA (len ' + cur.length + ' vs ' + out.length + ')'); }
else { fs.writeFileSync(dir + '/api/persona.js', out); console.log('persona.js ditulis,', ctx.__R.length, 'karakter'); }
