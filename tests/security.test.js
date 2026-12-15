// Jalankan dari folder proyek:  node tests/security.test.js
// Memakai Firestore tiruan di memori (tidak menyentuh database asli).
const path=require('path'); const ROOT=require('path').resolve(__dirname,'..'); process.chdir(ROOT);
const L=require(ROOT+'/api/_lib.js');
// ---- Firestore tiruan (di memori) ----
const store=new Map();
function ref(p){ return {path:p,
  collection:(n)=>col(p+'/'+n),
  async get(){ const d=store.get(p); return {exists:d!==undefined,id:p.split('/').pop(),data:()=>d,ref:ref(p)}; },
  async set(v){ store.set(p,JSON.parse(JSON.stringify(v))); }, async update(v){ store.set(p,Object.assign({},store.get(p),v)); }, async delete(){ store.delete(p); } }; }
function col(p){ let flt=[],ord=null,lim=1e9; const q={
  doc:(id)=>ref(p+'/'+id), async add(v){ const id='L'+Math.random().toString(36).slice(2); await ref(p+'/'+id).set(v); return ref(p+'/'+id); },
  where(f,o,v){ flt.push([f,o,v]); return q; }, orderBy(f,d){ ord=[f,d]; return q; }, limit(n){ lim=n; return q; },
  async get(){ let docs=[...store.keys()].filter(k=>k.startsWith(p+'/')&&k.slice(p.length+1).indexOf('/')<0).map(k=>({id:k.split('/').pop(),data:()=>store.get(k),ref:ref(k),exists:true}));
    flt.forEach(([f,o,v])=>{ docs=docs.filter(d=>o==='>'?d.data()[f]>v:d.data()[f]===v); });
    if(ord) docs.sort((a,b)=>ord[1]==='desc'?b.data()[ord[0]]-a.data()[ord[0]]:a.data()[ord[0]]-b.data()[ord[0]]);
    docs=docs.slice(0,lim); return {docs,size:docs.length,forEach:(f)=>docs.forEach(f)}; } }; return q; }
const db={collection:(n)=>col(n)};
L.admin=()=>({firestore:()=>db,auth:()=>({})});
// verifyIdToken tiruan: token "uid:authTimeOffsetSec"
const real=L.getUser; 
L.getUser=async function(req){ const h=String(req.headers.authorization||''); if(!h.startsWith('Bearer ')) return null; const [uid,off]=h.slice(7).split(':'); const u={id:uid,email:uid+'@x',verified:true,authTime:Math.floor(Date.now()/1000)-(+off||0)};
  if(!req._skipSession){ const g=await require(ROOT+'/api/_session.js').gate(req,u.id); if(g!=='ok') return null; } return u; };
const sec=require(ROOT+'/api/security.js');
async function call(tok,body,sess,hdr){ const req={method:'POST',headers:Object.assign({authorization:'Bearer '+tok,'x-session':sess||'','user-agent':'Mozilla/5.0 (Linux; Android 14; K) Chrome/130.0 Mobile','x-vercel-ip-country':'ID','x-vercel-ip-city':'Jakarta'},hdr||{}),body}; let out;
  const res={status(c){out={code:c};return res;},json(j){out.body=j;return res;}}; await sec(req,res); return out; }
let ok=0,bad=0; function t(n,c){ if(c){ok++;console.log('  OK  '+n);}else{bad++;console.log('  GAGAL '+n);} }
(async()=>{
  // 1. perangkat pertama otomatis aktif
  let r=await call('u1:0',{op:'session',info:{model:'SM-S911B',os:'Android',osv:'14',browser:'Chrome',bv:'130'}});
  t('perangkat pertama aktif, tanpa notifikasi',r.code===200&&r.body.status==='active'&&r.body.isNew===false&&r.body.secret);
  const A=r.body.sid+'.'+r.body.secret;
  // 2. sesi sah bisa lihat daftar
  r=await call('u1:0',{op:'devices'},A); t('daftar perangkat dengan sesi sah',r.code===200&&r.body.devices.length===1&&r.body.devices[0].me===true&&r.body.devices[0].loc==='Jakarta, Indonesia');
  // 3. tanpa header sesi (klien lama), enforce mati: tetap boleh
  r=await call('u1:0',{op:'devices'},''); t('tanpa header diizinkan saat SESSION_ENFORCE tidak diset',r.code===200);
  // 4. login baru interaktif (login segar) -> aktif + peringatan
  r=await call('u1:5',{op:'session',info:{model:'Pixel 8',os:'Android',osv:'15'}},'',{'x-vercel-ip-country':'SG','x-vercel-ip-city':'Singapore'}); t('login baru dengan login segar = aktif dan isNew',r.code===200&&r.body.status==='active'&&r.body.isNew===true);
  const B=r.body.sid+'.'+r.body.secret, Bsid=r.body.sid;
  // 5. perangkat A melihat peringatan login baru
  r=await call('u1:0',{op:'session',info:{model:'SM-S911B'}},A); t('perangkat lama melihat peringatan perangkat baru',r.code===200&&r.body.alert&&r.body.alert.sid===Bsid&&r.body.alert.loc==='Singapore, Singapura'.replace('Singapura',r.body.alert.country));
  // 6. token lama (login tidak segar) tanpa kredensial -> menunggu persetujuan dan diblokir
  r=await call('u1:99999',{op:'session',info:{model:'HP asing',os:'Android'}},'',{'x-vercel-ip-country':'RU'}); t('login tanpa login segar = pending',r.code===200&&r.body.status==='pending');
  const C=r.body.sid+'.'+r.body.secret, Csid=r.body.sid;
  r=await call('u1:99999',{op:'devices'},C); t('perangkat pending tidak bisa akses data',r.code===401);
  // 7. perangkat aktif menyetujui / menolak
  r=await call('u1:0',{op:'deny',sid:Csid},A); t('tolak perangkat pending',r.code===200);
  r=await call('u1:99999',{op:'status'},C); t('perangkat ditolak berstatus revoked',r.body.state==='revoked');
  // 8. cabut sesi perangkat lain
  r=await call('u1:0',{op:'revoke',sid:Bsid},A); t('cabut sesi perangkat B',r.code===200);
  S=require(ROOT+'/api/_session.js');
  r=await call('u1:0',{op:'devices'},B); t('token lama B tidak bisa dipakai lagi',r.code===401);
  r=await call('u1:0',{op:'status'},B); t('status B = revoked',r.body.state==='revoked');
  r=await call('u1:0',{op:'session',info:{}},B); t('B tidak bisa menghidupkan sesinya lagi',r.code===403);
  // 9. rahasia salah / sesi palsu
  r=await call('u1:0',{op:'devices'},A.split('.')[0]+'.'+'x'.repeat(43)); t('rahasia salah ditolak',r.code===401);
  // 10. tidak bisa mencabut sesi sendiri lewat revoke; akun lain tidak terpengaruh
  r=await call('u1:0',{op:'revoke',sid:A.split('.')[0]},A); t('tidak bisa mencabut sesi sendiri',r.code===400);
  r=await call('u2:0',{op:'session',info:{}}); const U2=r.body.sid+'.'+r.body.secret; r=await call('u2:0',{op:'revoke',sid:Bsid},U2); t('akun lain tidak bisa menyentuh sesi akun ini',r.code===404);
  // 11. keluar dari semua perangkat lain
  r=await call('u1:3',{op:'session',info:{model:'Tablet'}}); const D=r.body.sid+'.'+r.body.secret;
  r=await call('u1:0',{op:'revokeothers'},A); t('keluar dari semua perangkat lain',r.code===200&&r.body.count>=1);
  r=await call('u1:0',{op:'devices'},D); t('perangkat lain terputus',r.code===401);
  r=await call('u1:0',{op:'devices'},A); t('perangkat sekarang tetap aktif',r.code===200&&r.body.devices.length===1);
  // 12. batas login baru per jam
  let lim=0; for(let i=0;i<8;i++){ r=await call('u3:0',{op:'session',info:{model:'x'+i}}); if(r.code===429) lim++; }
  t('pembatasan login baru berulang (429)',lim>0);
  // 13. SESSION_ENFORCE=1: tanpa header ditolak
  process.env.SESSION_ENFORCE='1'; r=await call('u1:0',{op:'devices'},''); t('SESSION_ENFORCE=1: tanpa header ditolak',r.code===401); delete process.env.SESSION_ENFORCE;
  // 14. hash di server, rahasia tidak disimpan
  const dump=JSON.stringify([...store.values()]); t('rahasia sesi tidak tersimpan polos di database',!dump.includes(A.split('.')[1])&&!/\d+\.\d+\.\d+\.\d+/.test(dump));
  console.log('\nLULUS '+ok+' / GAGAL '+bad); process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
