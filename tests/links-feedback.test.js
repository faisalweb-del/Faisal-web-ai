// Jalankan dari folder proyek:  node tests/links-feedback.test.js
// Memakai Firestore tiruan di memori (tidak menyentuh database asli).
const ROOT=require('path').resolve(__dirname,'..'); process.chdir(ROOT); process.env.ADMIN_EMAILS='admin@x';
const L=require(ROOT+'/api/_lib.js');
const store=new Map();
function ref(p){ return {path:p,collection:(n)=>col(p+'/'+n),
  async get(){ const d=store.get(p); return {exists:d!==undefined,id:p.split('/').pop(),data:()=>d,ref:ref(p)}; },
  async set(v,o){ store.set(p,o&&o.merge?Object.assign({},store.get(p),JSON.parse(JSON.stringify(v))):JSON.parse(JSON.stringify(v))); },
  async update(v){ store.set(p,Object.assign({},store.get(p),JSON.parse(JSON.stringify(v)))); }, async delete(){ store.delete(p); } }; }
function col(p){ let flt=[],ord=null,lim=1e9; const q={ doc:(id)=>ref(p+'/'+id), async add(v){ const id='L'+Math.random().toString(36).slice(2); await ref(p+'/'+id).set(v); return ref(p+'/'+id); },
  where(f,o,v){ flt.push([f,o,v]); return q; }, orderBy(f,d){ ord=[f,d]; return q; }, limit(n){ lim=n; return q; },
  async get(){ let docs=[...store.keys()].filter(k=>k.startsWith(p+'/')&&k.slice(p.length+1).indexOf('/')<0).map(k=>({id:k.split('/').pop(),data:()=>store.get(k),ref:ref(k),exists:true}));
    flt.forEach(([f,o,v])=>{ docs=docs.filter(d=>o==='>'?d.data()[f]>v:d.data()[f]===v); });
    if(ord) docs.sort((a,b)=>ord[1]==='desc'?b.data()[ord[0]]-a.data()[ord[0]]:a.data()[ord[0]]-b.data()[ord[0]]);
    docs=docs.slice(0,lim); return {docs,size:docs.length}; } }; return q; }
const db={collection:(n)=>col(n), async runTransaction(fn){ return fn({get:(r)=>r.get(),set:(r,v)=>r.set(v),delete:(r)=>r.delete()}); }};
L.admin=()=>({firestore:()=>db});
L.getUser=async function(req){ const h=String(req.headers.authorization||''); if(!h.startsWith('Bearer ')) return null; const uid=h.slice(7); return {id:uid,email:uid+'@x',verified:true,authTime:Math.floor(Date.now()/1000)}; };
const K=require(ROOT+'/api/_links.js'), FB=require(ROOT+'/api/feedback.js'), PUB=require(ROOT+'/api/_links_public.js');
let ok=0,bad=0; const t=(n,c)=>{ if(c){ok++;console.log('  OK  '+n);}else{bad++;console.log('  GAGAL '+n);} };
const prof=(id)=>db.collection('profiles').doc(id), cl=(id)=>db.collection('contacts').doc(id).collection('list'), bl=(id)=>db.collection('blocks').doc(id).collection('list');
async function lk(me,b,hitFn){ const mine=(await prof(me).get()).data(); let out; const res={status(c){out={code:c};return res;},json(j){out.body=j;return res;}};
  await K.handle({op:b.op,b,res,db,me,mine,prof,cl,bl,hit:hitFn||(()=>false),clean:(s,n)=>String(s||'').slice(0,n),L,MAX:100}); return out; }
(async()=>{
  await prof('A').set({number:'111111111111',name:'Ana'}); await prof('B').set({number:'222222222222',name:'Budi'}); await prof('C').set({number:'333333333333',name:'Cici'});
  console.log('TAUTAN');
  let r=await lk('A',{op:'lnkset',username:'Ana.Putri',on:true}); t('username dinormalkan + tautan aktif',r.code===200&&r.body.username==='ana.putri'&&r.body.on===true);
  r=await lk('B',{op:'lnkset',username:'ana.putri'}); t('username unik: dipakai orang lain ditolak',r.code===409);
  for (const bad_ of ['ab','1abc','admin','send','a..b','abc.','x'.repeat(31),'budi12345678','abcdefghijklmnopqrstuvwxyz1']) { r=await lk('B',{op:'lnkset',username:bad_}); t('ditolak: '+bad_.slice(0,16),r.code===400); }
  r=await lk('B',{op:'lnkset',username:'222222222222a'}); t('tidak boleh memuat nomor sendiri',r.code===400);
  r=await lk('B',{op:'lnkset',username:'budi_b',on:true}); t('B membuat username',r.code===200);
  r=await lk('A',{op:'lnkset',username:'ana.baru'}); const gone=!(await db.collection('usernames').doc('ana.putri').get()).exists; t('ganti username melepas yang lama',r.code===200&&gone);
  r=await lk('A',{op:'lnkset',username:'ana.putri'});
  // peek / add
  r=await lk('B',{op:'lnkpeek',username:'@ana.putri'}); t('peek tanpa nomor/ID internal bocor',r.code===200&&r.body.name==='Ana'&&!JSON.stringify(r.body).includes('111111111111'));
  r=await lk('B',{op:'lnkpeek',username:'tidak.ada'}); const r404=r; t('username tidak ada = 404 generik',r.code===404);
  r=await lk('B',{op:'lnkadd',username:'ana.putri'}); t('mulai chat membuat kontak dua arah',r.code===200&&(await cl('B').doc('A').get()).exists&&(await cl('A').doc('B').get()).exists);
  const eb=(await cl('B').doc('A').get()).data(), ea=(await cl('A').doc('B').get()).data();
  t('entri kontak TANPA nomor telepon',eb.number===''&&ea.number===''&&eb.name==='Ana'&&ea.name==='Budi');
  t('tidak ada pesan terkirim otomatis',![...store.keys()].some(k=>k.startsWith('threads/')));
  r=await lk('B',{op:'lnkadd',username:'ana.putri'}); t('sudah kontak: tidak dobel',r.code===200&&r.body.already===true);
  // blokir
  await lk('C',{op:'lnkset',username:'cici_c',on:true}); await bl('C').doc('A').set({n:1});
  r=await lk('A',{op:'lnkadd',username:'cici_c'}); t('diblokir pemilik: tampil seperti tidak ada (404 sama)',r.code===404&&r.body.error===r404.body.error);
  await bl('A').doc('C').set({n:1}); await bl('C').doc('A').delete(); r=await lk('A',{op:'lnkadd',username:'cici_c'}); t('saya memblokir dia: ditolak dengan pesan',r.code===400&&r.body.code==='blocked_by_me');
  // pengaturan privasi
  await lk('C',{op:'lnkset',on:false}); await bl('A').doc('C').delete(); r=await lk('A',{op:'lnkpeek',username:'cici_c'}); t('tautan dimatikan = tidak bisa ditemukan',r.code===404);
  r=await lk('B',{op:'lnkset',username:'budi_b',on:true,photo:false}); 
  // undangan
  r=await lk('A',{op:'lnkinvite'}); const code=r.body.invite; t('kode undangan 10 karakter',/^[A-Z2-9]{10}$/.test(code));
  r=await lk('C',{op:'lnkset',on:true}); r=await lk('B',{op:'lnkpeek',code}); t('peek lewat kode undangan',r.code===200&&r.body.username==='ana.putri'||r.body&&r.body.already===true);
  r=await lk('A',{op:'lnkinvite',renew:true}); const r2=await lk('B',{op:'lnkpeek',code}); t('kode lama tidak berlaku setelah diperbarui',r2.code===404&&r.body.invite!==code);
  r=await lk('A',{op:'lnkof',id:'B'}); t('tautan profil kontak (budi_b)',r.code===200&&r.body.username==='budi_b');
  // halaman publik
  async function pub(q){ let out; const res={setHeader(){},status(c){out={code:c};return res;},json(j){out.body=j;return res;}}; await PUB({method:'GET',query:q,headers:{}},res); return out; }
  L.enabled=()=>true; L.rateLimit=async()=>false;
  r=await pub({u:'ana.putri'}); t('halaman publik: hanya nama+username',r.body.found&&r.body.name==='Ana'&&!JSON.stringify(r.body).match(/1111|number|uid/i));
  await lk('C',{op:'lnkset',on:false}); r=await pub({u:'cici_c'}); const r3=await pub({u:'tidak.ada.sama.sekali'}); t('publik: dimatikan dan tidak ada menjawab sama',JSON.stringify(r.body)===JSON.stringify(r3.body)&&!r.body.found);
  await db.collection('photos').doc('A').set({data:'data:image/jpeg;base64,/9j/4AAQ'}); r=await pub({u:'ana.putri'}); t('foto tidak tampil kalau tidak diizinkan',r.body.photo==='');
  await lk('A',{op:'lnkset',photo:true}); r=await pub({u:'ana.putri'}); t('foto tampil kalau diizinkan',r.body.photo.startsWith('data:image/jpeg'));

  console.log('LAPORAN');
  async function fb(tok,body){ let out; const res={status(c){out={code:c};return res;},json(j){out.body=j;return res;}}; await FB({method:'POST',headers:{authorization:'Bearer '+tok},body},res); return out; }
  const png='data:image/png;base64,'+Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(40)]).toString('base64');
  r=await fb('u1',{op:'submit',type:'bug',cat:'login',title:'Gagal login Google',desc:'Setelah memilih akun, layar kembali ke awal terus.',steps:'1. buka\n2. pilih akun',expected:'masuk',actual:'kembali',diag:{app:'1.4',android:'14',model:'Pixel 8',token:'RAHASIA',password:'x'},att:png}); const id=r.body.id;
  t('laporan terkirim dengan ID unik',r.code===200&&/^PM-\d{6}-[0-9A-F]{6}$/.test(id)&&r.body.status==='diterima');
  const saved=(await db.collection('reports').doc(id).get()).data(); t('diagnostik hanya kunci yang diizinkan (token/password dibuang)',saved.diag.app==='1.4'&&!('token' in saved.diag)&&!('password' in saved.diag));
  r=await fb('u1',{op:'submit',type:'bug',cat:'login',title:'x',desc:'pendek'}); t('validasi input di server',r.code===400);
  r=await fb('u1',{op:'submit',type:'bug',cat:'kategori_palsu',title:'Judul ok',desc:'deskripsi cukup panjang'}); t('kategori tidak valid ditolak',r.code===400);
  r=await fb('u1',{op:'submit',type:'idea',cat:'desain',title:'Tema baru',desc:'Tolong tambah tema warna hijau.',att:'data:image/png;base64,AAAA'}); t('lampiran palsu (bukan gambar) ditolak',r.code===400);
  r=await fb('u1',{op:'submit',type:'idea',cat:'desain',title:'Tema baru',desc:'Tolong tambah tema warna hijau.'}); t('saran terkirim',r.code===200);
  r=await fb('u1',{op:'mine'}); t('Laporan Saya: milik sendiri saja',r.body.reports.length===2);
  r=await fb('u2',{op:'mine'}); t('pengguna lain tidak melihat laporan orang',r.body.reports.length===0);
  r=await fb('u2',{op:'get',id}); t('pengguna lain tidak bisa buka laporan orang (404)',r.code===404);
  r=await fb('u2',{op:'alist'}); t('non-admin ditolak dari dashboard (403)',r.code===403);
  r=await fb('u2',{op:'aset',id,status:'selesai'}); t('non-admin tidak bisa ubah status (403)',r.code===403);
  r=await fb('admin',{op:'alist'}); t('admin melihat semua',r.code===200&&r.body.total===2);
  r=await fb('admin',{op:'alist',q:id.slice(-6)}); t('cari berdasarkan ID',r.body.total===1);
  r=await fb('admin',{op:'alist',status:'selesai'}); t('filter status',r.body.total===0);
  r=await fb('admin',{op:'aset',id,status:'ditolak'}); t('ditolak wajib alasan',r.code===400);
  r=await fb('admin',{op:'aset',id,status:'ditinjau',note:'cek log',reply:'Terima kasih, kami cek.'}); const s2=(await db.collection('reports').doc(id).get()).data(); t('ubah status + catatan internal + tanggapan',r.code===200&&s2.status==='ditinjau'&&s2.hist.length===2&&s2.notes.length===1&&s2.replies.length===1);
  r=await fb('u1',{op:'get',id}); t('pelapor melihat tanggapan, TIDAK melihat catatan internal',r.body.report.replies.length===1&&!('notes' in r.body.report)&&!('uid' in r.body.report));
  r=await fb('admin',{op:'adup',id:(await fb('admin',{op:'alist',type:'idea'})).body.reports[0].id,of:id}); t('tandai duplikat',r.code===200);
  r=await fb('u1',{op:'att',id}); t('pemilik membuka lampiran sendiri',r.body.data.startsWith('data:image/png'));
  r=await fb('u2',{op:'att',id}); t('orang lain tidak bisa buka lampiran',r.code===404);
  r=await fb('u1',{op:'whoami'}); const a=await fb('admin',{op:'whoami'}); t('whoami: admin ditentukan backend',r.body.admin===false&&a.body.admin===true);
  let n429=0; L.rateLimit=async(k)=>{ n429++; return n429>4&&k.startsWith('fb:'); }; n429=0; let lim=false; for(let i=0;i<8;i++){ r=await fb('u3',{op:'submit',type:'idea',cat:'desain',title:'Saran '+i,desc:'deskripsi yang cukup panjang'}); if(r.code===429) lim=true; } t('pembatasan spam laporan (429)',lim);
  console.log('\nLULUS '+ok+' / GAGAL '+bad); process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
