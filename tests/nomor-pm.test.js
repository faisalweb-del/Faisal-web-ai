// Jalankan dari folder proyek:  node tests/nomor-pm.test.js
// Menguji awalan +07 pada nomor Partical (klien, server) dan halaman link.html untuk tautan nomor.
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..');
const idx = fs.readFileSync(ROOT + '/index.html', 'utf8'), srv = fs.readFileSync(ROOT + '/api/contacts.js', 'utf8');
const grab = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } };
const pmC = new Function(grab(idx, 'pmNum') + '; return pmNum;')(), pmS = new Function(grab(srv, 'pmNum') + '; return pmNum;')();
const luhn = (p) => { let sum = 0; for (let i = 0; i < p.length; i++) { let d = +p[p.length - 1 - i]; if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } sum += d; } return String((10 - (sum % 10)) % 10); };
const base = '52664998208', NUM = base + luhn(base);
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : bad++; console.log((c ? '  OK   ' : '  GAGAL ') + n); };
for (const [name, f] of [['klien', pmC], ['server', pmS]]) {
  t(name + ': nomor biasa 12 digit tetap', f(NUM) === NUM);
  t(name + ': "+07" di depan dibuang', f('+07' + NUM) === NUM);
  t(name + ': "+07 4-4-4" dengan spasi', f('+07 ' + NUM.replace(/(\d{4})(?=\d)/g, '$1 ')) === NUM);
  t(name + ': tautan lengkap https://obrolan.chat/+07…', f('https://obrolan.chat/+07' + NUM) === NUM);
  t(name + ': bentuk tanpa garis miring obrolan.chat+07…', f('obrolan.chat+07' + NUM) === NUM);
  t(name + ': bentuk ter-encode %2B07', f('https://obrolan.chat/%2B07' + NUM) === NUM);
  t(name + ': tautan dengan query setelah nomor', f('https://obrolan.chat/+07' + NUM + '?utm=1') === NUM);
  t(name + ': 14 digit berawalan 07 tanpa plus ikut dibuang', f('07' + NUM) === NUM);
  t(name + ': nomor 12 digit yang kebetulan berawalan 07 TIDAK dipotong', f('073456789012') === '073456789012');
  t(name + ': contoh pengguna (11 digit setelah +07) menghasilkan nomor tak valid, bukan crash', f('https://obrolan.chat+0709758628724') === '09758628724');
}
(async () => {
  let JSDOM; try { ({ JSDOM } = require(process.env.JSDOM_PATH || 'jsdom')); } catch (e) { console.log('  (lewati tes halaman link.html: jalankan "npm i --no-save jsdom" untuk menjalankannya)'); console.log('\nLULUS ' + ok + ' / GAGAL ' + bad); process.exit(bad ? 1 : 0); }
  const html = fs.readFileSync(ROOT + '/link.html', 'utf8');
  const run = (url, standalone) => new Promise((res) => { const calls = []; const dom = new JSDOM(html, { url, runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) { w.matchMedia = (q) => ({ matches: !!standalone && /standalone/.test(q) }); w.fetch = (u) => { calls.push(u); return Promise.resolve({ json: () => Promise.resolve({ found: false }) }); }; w.__calls = calls; } }); setTimeout(() => res(dom.window), 60); });
  let w = await run('https://obrolan.chat/+07' + NUM);
  t('halaman: tautan nomor tampil, tanpa memanggil server (tidak ada pencarian)', w.__calls.length === 0 && /\+07 \d{4} \d{4} \d{4}/.test(w.document.getElementById('nm').textContent) && /bukan nomor HP/.test(w.document.querySelector('.sub').textContent));
  t('halaman: tombol menuju aplikasi dengan nomor', decodeURIComponent(w.document.querySelector('.btn.pri').getAttribute('href')) === '/?pm=num|' + NUM + '|');
  w = await run('https://obrolan.chat/%2B07' + NUM); t('halaman: bentuk %2B07 juga dikenali', w.document.getElementById('nm').textContent.startsWith('+07 '));
  w = await run('https://obrolan.chat/+07' + base + '0'.replace('0', String((+luhn(base) + 1) % 10))); t('halaman: angka pemeriksa salah = tautan tidak tersedia', w.document.getElementById('nm').textContent === 'Tautan tidak tersedia');
  w = await run('https://obrolan.chat/+0709758628724'); t('halaman: contoh 11 digit = tautan tidak tersedia (aman)', w.document.getElementById('nm').textContent === 'Tautan tidak tersedia');
  w = await run('https://obrolan.chat/+07<script>'); t('halaman: input aneh ditolak', w.document.getElementById('nm').textContent === 'Tautan tidak tersedia');
  console.log('\nLULUS ' + ok + ' / GAGAL ' + bad); process.exit(bad ? 1 : 0);
})();
